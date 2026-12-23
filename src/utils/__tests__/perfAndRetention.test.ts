import { describe, expect, it, beforeEach } from 'vitest';
import {
  clearActiveFocusSession,
  findNextUpBlock,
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
import { TimelineBlock } from '../../types';

describe('60fps & Retention Upgrade — TDD suite (Focus Recovery + Streak Freeze)', () => {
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

  it('restores exact elapsed Focus Timer seconds after F5/reload while running or paused', () => {
    const uid = 'u_timer_1';
    const startMs = 1_700_000_000_000;

    // Running session: 100s already accumulated + 45s elapsed while page was reloaded
    saveActiveFocusSession(uid, {
      taskTitle: 'Ôn Giải tích',
      totalMinutes: 50,
      species: 'lotus',
      useCustomTreeArtwork: false,
      running: true,
      startedAtMs: startMs,
      accumulatedSec: 100,
      savedAtMs: startMs,
    });

    const restored = restoreActiveFocusSession(uid, startMs + 45_000);
    expect(restored).not.toBeNull();
    expect(restored?.taskTitle).toBe('Ôn Giải tích');
    expect(restored?.elapsedSeconds).toBe(145);
    expect(restored?.running).toBe(true);

    // Paused session: does not advance wall clock
    saveActiveFocusSession(uid, {
      taskTitle: 'Ôn Giải tích',
      totalMinutes: 50,
      species: 'lotus',
      useCustomTreeArtwork: false,
      running: false,
      startedAtMs: null,
      accumulatedSec: 320,
      savedAtMs: startMs,
    });
    const paused = restoreActiveFocusSession(uid, startMs + 120_000);
    expect(paused?.elapsedSeconds).toBe(320);
    expect(paused?.running).toBe(false);

    // Stale (>12h) session auto-expires
    const stale = restoreActiveFocusSession(uid, startMs + 13 * 3600 * 1000);
    expect(stale).toBeNull();

    clearActiveFocusSession(uid);
    expect(restoreActiveFocusSession(uid, startMs + 1000)).toBeNull();
  });

  it('findNextUpBlock returns the next distinct incomplete task today', () => {
    const today = '2026-12-23';
    const blocks: TimelineBlock[] = [
      {
        id: 'b1',
        date: today,
        title: 'Đang học OSI',
        startMinute: 9 * 60,
        durationMinutes: 60,
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b2',
        date: today,
        title: 'Luyện đề IELTS Listening',
        startMinute: 14 * 60,
        durationMinutes: 45,
        category: 'review',
        priority: 'medium',
        completed: false,
      },
    ];
    const next = findNextUpBlock(blocks, today, 9 * 60 + 20, 'Đang học OSI');
    expect(next?.id).toBe('b2');
    expect(next?.title).toBe('Luyện đề IELTS Listening');
  });

  it('Streak Freeze protects 1 missed day without double-consuming and never consumes when user studied', () => {
    const today = '2026-12-23';
    const yesterday = '2026-12-22';
    const twoDaysAgo = '2026-12-21';

    // Case 1: User studied yesterday -> NEVER consumes shield
    const initFreeze = ensureStreakFreezeState(undefined, today);
    expect(initFreeze.freeShieldsAvailable).toBe(1);
    const noConsume = evaluateStreakWithFreeze([twoDaysAgo, yesterday], initFreeze, today);
    expect(noConsume.shieldConsumed).toBe(false);
    expect(noConsume.nextState.freeShieldsAvailable).toBe(1);
    expect(noConsume.streakDays).toBe(2);

    // Case 2: User studied 2 days ago, missed yesterday -> consumes 1 free shield, preserves streak!
    const rescued = evaluateStreakWithFreeze([twoDaysAgo], initFreeze, today);
    expect(rescued.shieldConsumed).toBe(true);
    expect(rescued.nextState.freeShieldsAvailable).toBe(0);
    expect(rescued.nextState.protectedDates).toContain(yesterday);
    expect(rescued.streakDays).toBeGreaterThanOrEqual(2);

    // Case 3: Calling again on same day is idempotent (does NOT consume another shield)
    const repeat = evaluateStreakWithFreeze([twoDaysAgo], rescued.nextState, today);
    expect(repeat.shieldConsumed).toBe(false);
    expect(repeat.nextState.freeShieldsAvailable).toBe(0);
  });

  it('buyStreakFreezeShield deducts 120 points and adds 1 bonus shield', () => {
    const today = '2026-12-23';
    const freeze = ensureStreakFreezeState(undefined, today);
    const poor = ensureRewardsState({ points: 50, totalEarned: 50, streakDays: 1, catalog: [], history: [] });
    expect(buyStreakFreezeShield(poor, freeze).ok).toBe(false);

    const rich = ensureRewardsState({ points: 200, totalEarned: 200, streakDays: 3, catalog: [], history: [] });
    const bought = buyStreakFreezeShield(rich, freeze);
    expect(bought.ok).toBe(true);
    expect(bought.nextRewards.points).toBe(200 - STREAK_FREEZE_COST);
    expect(bought.nextFreeze.bonusShields).toBe(1);
  });
});
