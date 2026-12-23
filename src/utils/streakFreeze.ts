import { UserRewardsState } from '../types';
import { addDays, createId, getTodayKey, getWeekDates } from './date';
import { ensureRewardsState } from './rewards';

export interface StreakFreezeState {
  freeShieldsAvailable: number; // 1 free shield refreshed every week
  lastFreeGrantWeekKey: string; // Monday YYYY-MM-DD of that week
  bonusShields: number; // Purchased with Focus points
  protectedDates: string[]; // YYYY-MM-DD dates saved by shield
}

export const STREAK_FREEZE_COST = 120;
const FREEZE_PREFIX = 'pathflow_streak_freeze_v1_';

function getWeekAnchorKey(dateKey: string): string {
  const week = getWeekDates(dateKey);
  return week[0] || dateKey;
}

export function ensureStreakFreezeState(
  raw?: Partial<StreakFreezeState> | null,
  todayKey = getTodayKey()
): StreakFreezeState {
  const weekKey = getWeekAnchorKey(todayKey);
  if (!raw || typeof raw !== 'object') {
    return {
      freeShieldsAvailable: 1,
      lastFreeGrantWeekKey: weekKey,
      bonusShields: 0,
      protectedDates: [],
    };
  }

  const sameWeek = raw.lastFreeGrantWeekKey === weekKey;
  return {
    freeShieldsAvailable: sameWeek
      ? Math.max(0, Math.min(1, Number(raw.freeShieldsAvailable ?? 0)))
      : 1,
    lastFreeGrantWeekKey: weekKey,
    bonusShields: Math.max(0, Math.floor(Number(raw.bonusShields) || 0)),
    protectedDates: Array.isArray(raw.protectedDates)
      ? Array.from(new Set(raw.protectedDates.filter((d): d is string => typeof d === 'string'))).slice(-30)
      : [],
  };
}

export function loadStreakFreezeState(userId: string, todayKey = getTodayKey()): StreakFreezeState {
  if (!userId || typeof localStorage === 'undefined') {
    return ensureStreakFreezeState(undefined, todayKey);
  }
  try {
    const raw = localStorage.getItem(`${FREEZE_PREFIX}${userId}`);
    return ensureStreakFreezeState(raw ? (JSON.parse(raw) as Partial<StreakFreezeState>) : undefined, todayKey);
  } catch {
    return ensureStreakFreezeState(undefined, todayKey);
  }
}

export function saveStreakFreezeState(userId: string, state: StreakFreezeState): void {
  if (!userId || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${FREEZE_PREFIX}${userId}`, JSON.stringify(state));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pathflow:freeze-updated'));
    }
  } catch {
    // ignore
  }
}

export function getTotalShields(state: StreakFreezeState): number {
  return Math.max(0, state.freeShieldsAvailable) + Math.max(0, state.bonusShields);
}

/**
 * Evaluates consecutive streak days with automatic Streak Freeze protection:
 * - Never consumes a shield if the user studied yesterday or had no prior streak.
 * - Automatically protects yesterday if user studied 2 days ago, missed yesterday, and has >= 1 shield.
 * - Idempotent on repeated calls for the same day.
 */
export function evaluateStreakWithFreeze(
  checkedDates: string[],
  rawFreeze: StreakFreezeState | undefined,
  todayKey = getTodayKey()
): {
  streakDays: number;
  shieldConsumed: boolean;
  protectedYesterday: boolean;
  nextState: StreakFreezeState;
} {
  const state = ensureStreakFreezeState(rawFreeze, todayKey);
  const checkedSet = new Set(checkedDates);
  const protectedSet = new Set(state.protectedDates);

  const yesterdayKey = addDays(todayKey, -1);

  let shieldConsumed = false;
  let nextState = state;

  // Scan backward from yesterday up to 7 days to find consecutive missed days before prior streak
  const gapDates: string[] = [];
  let foundPriorActivity = false;
  for (let d = 1; d <= 7; d++) {
    const dk = addDays(todayKey, -d);
    if (checkedSet.has(dk) || protectedSet.has(dk)) {
      foundPriorActivity = true;
      break;
    }
    gapDates.push(dk);
  }

  // Only consume shields if user has enough shields to bridge the entire missed gap
  if (foundPriorActivity && gapDates.length > 0 && gapDates.length <= getTotalShields(state)) {
    shieldConsumed = true;
    let freeLeft = state.freeShieldsAvailable;
    let bonusLeft = state.bonusShields;
    const nextProtected = [...state.protectedDates];
    for (const gd of gapDates) {
      if (freeLeft > 0) {
        freeLeft -= 1;
      } else {
        bonusLeft = Math.max(0, bonusLeft - 1);
      }
      nextProtected.push(gd);
      protectedSet.add(gd);
    }
    nextState = {
      ...state,
      freeShieldsAvailable: freeLeft,
      bonusShields: bonusLeft,
      protectedDates: Array.from(new Set(nextProtected)).slice(-30),
    };
  }

  // Count consecutive active/protected days ending today (or yesterday if today not yet checked)
  let streakDays = 0;
  let cursor = checkedSet.has(todayKey) ? todayKey : yesterdayKey;
  for (let i = 0; i < 90; i++) {
    if (checkedSet.has(cursor) || protectedSet.has(cursor)) {
      streakDays++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  return {
    streakDays,
    shieldConsumed,
    protectedYesterday: protectedSet.has(yesterdayKey),
    nextState,
  };
}

export function buyStreakFreezeShield(
  rawRewards: UserRewardsState | undefined,
  rawFreeze: StreakFreezeState | undefined,
  costPoints = STREAK_FREEZE_COST,
  todayKey = getTodayKey()
): {
  ok: boolean;
  nextRewards: UserRewardsState;
  nextFreeze: StreakFreezeState;
  error?: string;
} {
  const rw = ensureRewardsState(rawRewards);
  const freeze = ensureStreakFreezeState(rawFreeze, todayKey);
  if (rw.points < costPoints) {
    return {
      ok: false,
      nextRewards: rw,
      nextFreeze: freeze,
      error: `Bạn cần thêm ${costPoints - rw.points} điểm thưởng để đổi Khiên Giữ Chuỗi.`,
    };
  }

  const nextRewards: UserRewardsState = {
    ...rw,
    points: Math.max(0, rw.points - costPoints),
    history: [
      {
        id: createId('rwh'),
        type: 'redeem' as const,
        points: -costPoints,
        title: 'Đổi 1 Khiên Giữ Chuỗi (Streak Freeze)',
        createdAt: new Date().toISOString(),
      },
      ...rw.history,
    ].slice(0, 60),
  };

  const nextFreeze: StreakFreezeState = {
    ...freeze,
    bonusShields: freeze.bonusShields + 1,
  };

  return { ok: true, nextRewards, nextFreeze };
}
