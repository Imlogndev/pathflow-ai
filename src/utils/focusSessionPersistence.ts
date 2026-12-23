import { TimelineBlock } from '../types';
import { TreeSpeciesId } from './focusGarden';
import { sortTimelineBlocks } from './date';

export interface PersistedFocusSession {
  sessionId?: string;
  taskTitle: string;
  totalMinutes: number;
  species: TreeSpeciesId;
  useCustomTreeArtwork: boolean;
  running: boolean;
  startedAtMs: number | null;
  accumulatedSec: number;
  savedAtMs: number;
}

export interface RestoredFocusSession extends PersistedFocusSession {
  sessionId: string;
  elapsedSeconds: number;
}

const SESSION_PREFIX = 'pathflow_active_focus_session_v1_';
const CLAIMED_PREFIX = 'pathflow_claimed_focus_sessions_v1_';
const MAX_SESSION_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours

export function getActiveFocusSessionStorageKey(userId: string): string {
  return `${SESSION_PREFIX}${userId}`;
}

export function createFocusSessionId(): string {
  return `fs_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isFocusSessionClaimed(userId: string, sessionId?: string | null): boolean {
  if (!userId || !sessionId || typeof localStorage === 'undefined') return false;
  try {
    const raw = localStorage.getItem(`${CLAIMED_PREFIX}${userId}`);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(sessionId);
  } catch {
    return false;
  }
}

/**
 * Atomic cross-tab idempotency guard: returns true ONLY on the first claim for a given sessionId.
 */
export function claimFocusSessionOnce(userId: string, sessionId?: string | null): boolean {
  if (!userId || !sessionId || typeof localStorage === 'undefined') return true;
  if (isFocusSessionClaimed(userId, sessionId)) return false;
  try {
    const raw = localStorage.getItem(`${CLAIMED_PREFIX}${userId}`);
    const existing = raw ? (JSON.parse(raw) as string[]) : [];
    const list = Array.isArray(existing) ? existing : [];
    if (list.includes(sessionId)) return false;
    const next = [...list, sessionId].slice(-40);
    localStorage.setItem(`${CLAIMED_PREFIX}${userId}`, JSON.stringify(next));
    return true;
  } catch {
    return true;
  }
}

export function saveActiveFocusSession(
  userId: string,
  session: PersistedFocusSession
): void {
  if (!userId || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${SESSION_PREFIX}${userId}`, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearActiveFocusSession(userId: string): void {
  if (!userId || typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(`${SESSION_PREFIX}${userId}`);
  } catch {
    // ignore
  }
}

export function restoreActiveFocusSession(
  userId: string,
  nowMs = Date.now()
): RestoredFocusSession | null {
  if (!userId || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${SESSION_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedFocusSession>;
    if (
      !parsed ||
      typeof parsed.taskTitle !== 'string' ||
      typeof parsed.totalMinutes !== 'number' ||
      parsed.totalMinutes <= 0
    ) {
      return null;
    }

    const savedAt = typeof parsed.savedAtMs === 'number' ? parsed.savedAtMs : nowMs;
    if (nowMs - savedAt > MAX_SESSION_AGE_MS) {
      clearActiveFocusSession(userId);
      return null;
    }

    const totalSeconds = Math.round(parsed.totalMinutes * 60);
    const acc = Math.max(0, Math.floor(Number(parsed.accumulatedSec) || 0));
    const isRunning = Boolean(parsed.running && typeof parsed.startedAtMs === 'number');
    const liveDelta =
      isRunning && typeof parsed.startedAtMs === 'number'
        ? Math.max(0, Math.floor((nowMs - parsed.startedAtMs) / 1000))
        : 0;
    const elapsedSeconds = Math.min(totalSeconds, acc + liveDelta);

    const sid = typeof parsed.sessionId === 'string' && parsed.sessionId ? parsed.sessionId : createFocusSessionId();
    if (isFocusSessionClaimed(userId, sid)) {
      clearActiveFocusSession(userId);
      return null;
    }

    return {
      sessionId: sid,
      taskTitle: parsed.taskTitle,
      totalMinutes: parsed.totalMinutes,
      species: (parsed.species as TreeSpeciesId) || 'sprout',
      useCustomTreeArtwork: Boolean(parsed.useCustomTreeArtwork),
      running: isRunning,
      startedAtMs: isRunning ? nowMs : null,
      accumulatedSec: elapsedSeconds,
      savedAtMs: savedAt,
      elapsedSeconds,
    };
  } catch {
    return null;
  }
}

export function findNextUpBlock(
  blocks: TimelineBlock[],
  todayKey: string,
  nowMinute: number,
  currentTaskTitle?: string
): TimelineBlock | null {
  const normalizedCurrent = (currentTaskTitle || '').trim().toLowerCase();
  const todayPending = sortTimelineBlocks(
    blocks.filter(
      (b) =>
        b.date === todayKey &&
        !b.completed &&
        b.title.trim().toLowerCase() !== normalizedCurrent
    )
  );
  if (todayPending.length === 0) return null;
  const upcoming = todayPending.find((b) => b.startMinute >= nowMinute);
  return upcoming ?? todayPending[0];
}
