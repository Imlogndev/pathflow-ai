import { describe, expect, it, beforeEach } from 'vitest';
import {
  claimFocusSessionOnce,
  clearActiveFocusSession,
  isFocusSessionClaimed,
  restoreActiveFocusSession,
  saveActiveFocusSession,
} from '../focusSessionPersistence';
import {
  buyStreakFreezeShield,
  ensureStreakFreezeState,
  evaluateStreakWithFreeze,
  STREAK_FREEZE_COST,
} from '../streakFreeze';
import { ensureRewardsState } from '../rewards';

describe('V11 Verification & Edge-Case TDD Suite', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => store.clear(),
      },
    });
  });

  it('Focus Timer: paused + F5 keeps exact remaining seconds & paused state; over-duration caps to totalMinutes & blocks double-claim across 2 tabs', () => {
    const uid = 'u_v11_focus';
    const t0 = 1_700_000_000_000;

    // 1) Paused at 600s of 50m (3000s), F5 after 5 minutes -> still paused at 600s (2400s remaining)
    saveActiveFocusSession(uid, {
      sessionId: 'fs_pause_1',
      taskTitle: 'Ôn Giải tích',
      totalMinutes: 50,
      species: 'lotus',
      useCustomTreeArtwork: false,
      running: false,
      startedAtMs: null,
      accumulatedSec: 600,
      savedAtMs: t0,
    });
    const pausedRestored = restoreActiveFocusSession(uid, t0 + 300_000);
    expect(pausedRestored).not.toBeNull();
    expect(pausedRestored?.running).toBe(false);
    expect(pausedRestored?.elapsedSeconds).toBe(600);
    expect(pausedRestored!.totalMinutes * 60 - pausedRestored!.elapsedSeconds).toBe(2400);

    // 2) Tab closed way past totalMinutes (e.g., 3 hours later on a 25m session) -> strictly capped to 25m (1500s)
    saveActiveFocusSession(uid, {
      sessionId: 'fs_over_2',
      taskTitle: 'Đọc tài liệu',
      totalMinutes: 25,
      species: 'sprout',
      useCustomTreeArtwork: false,
      running: true,
      startedAtMs: t0,
      accumulatedSec: 0,
      savedAtMs: t0,
    });
    const overRestored = restoreActiveFocusSession(uid, t0 + 3 * 3600 * 1000);
    expect(overRestored).not.toBeNull();
    expect(overRestored?.elapsedSeconds).toBe(25 * 60); // NEVER > totalMinutes!

    // 3) Cross-tab idempotency key: Tab A claims once -> true; Tab B tries same sessionId -> false!
    expect(isFocusSessionClaimed(uid, 'fs_over_2')).toBe(false);
    expect(claimFocusSessionOnce(uid, 'fs_over_2')).toBe(true);
    expect(isFocusSessionClaimed(uid, 'fs_over_2')).toBe(true);
    expect(claimFocusSessionOnce(uid, 'fs_over_2')).toBe(false); // Blocked double reward!

    clearActiveFocusSession(uid);
  });

  it('Streak Freeze: resets weekly free shield cleanly on new week Monday (local 00:00)', () => {
    // Sunday Dec 27, 2026 (week of Mon Dec 21) -> free shield already used (0)
    const sundayState = ensureStreakFreezeState(
      {
        freeShieldsAvailable: 0,
        lastFreeGrantWeekKey: '2026-12-21',
        bonusShields: 2,
        protectedDates: ['2026-12-22'],
      },
      '2026-12-27'
    );
    expect(sundayState.freeShieldsAvailable).toBe(0);
    expect(sundayState.bonusShields).toBe(2);

    // Monday Dec 28, 2026 (00:00 new week!) -> free shield refreshes to 1, bonusShields preserved
    const mondayState = ensureStreakFreezeState(sundayState, '2026-12-28');
    expect(mondayState.freeShieldsAvailable).toBe(1);
    expect(mondayState.lastFreeGrantWeekKey).toBe('2026-12-28');
    expect(mondayState.bonusShields).toBe(2);
  });

  it('Streak Freeze: handles 2 consecutive missed days accurately (consumes 2 shields if available, resets streak if only 1 shield)', () => {
    const today = '2026-12-23';
    const threeDaysAgo = '2026-12-20';
    // Missed BOTH 2026-12-21 and 2026-12-22 (2 consecutive missed days)

    // Case A: User has 2 shields (1 free + 1 bonus) -> protects BOTH missed days and keeps streak alive!
    const twoShields = ensureStreakFreezeState(
      { freeShieldsAvailable: 1, lastFreeGrantWeekKey: '2026-12-21', bonusShields: 1, protectedDates: [] },
      today
    );
    const rescued2 = evaluateStreakWithFreeze([threeDaysAgo], twoShields, today);
    expect(rescued2.shieldConsumed).toBe(true);
    expect(rescued2.nextState.freeShieldsAvailable).toBe(0);
    expect(rescued2.nextState.bonusShields).toBe(0);
    expect(rescued2.nextState.protectedDates).toContain('2026-12-21');
    expect(rescued2.nextState.protectedDates).toContain('2026-12-22');
    expect(rescued2.streakDays).toBe(3);

    // Case B: User has ONLY 1 shield -> cannot bridge 2-day gap -> streak resets to 0!
    const oneShield = ensureStreakFreezeState(
      { freeShieldsAvailable: 1, lastFreeGrantWeekKey: '2026-12-21', bonusShields: 0, protectedDates: [] },
      today
    );
    const broken = evaluateStreakWithFreeze([threeDaysAgo], oneShield, today);
    expect(broken.streakDays).toBe(0);
  });

  it('Streak Freeze: rapid repeated purchases never cause negative points or double-spend', () => {
    const today = '2026-12-23';
    let rw = ensureRewardsState({ points: 250, totalEarned: 250, streakDays: 2, catalog: [], history: [] });
    let fr = ensureStreakFreezeState(undefined, today);

    // 1st buy (250 -> 130) succeeds
    const r1 = buyStreakFreezeShield(rw, fr, STREAK_FREEZE_COST, today);
    expect(r1.ok).toBe(true);
    rw = r1.nextRewards;
    fr = r1.nextFreeze;
    expect(rw.points).toBe(130);
    expect(fr.bonusShields).toBe(1);

    // 2nd buy (130 -> 10) succeeds
    const r2 = buyStreakFreezeShield(rw, fr, STREAK_FREEZE_COST, today);
    expect(r2.ok).toBe(true);
    rw = r2.nextRewards;
    fr = r2.nextFreeze;
    expect(rw.points).toBe(10);
    expect(fr.bonusShields).toBe(2);

    // 3rd rapid buy (10 < 120) MUST fail and keep points at 10 (never negative!)
    const r3 = buyStreakFreezeShield(rw, fr, STREAK_FREEZE_COST, today);
    expect(r3.ok).toBe(false);
    expect(r3.nextRewards.points).toBe(10);
    expect(r3.nextFreeze.bonusShields).toBe(2);
  });
});
