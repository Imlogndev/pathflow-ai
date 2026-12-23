import { TimelineBlock } from '../types';
import { TreeSpeciesId } from './focusGarden';
import { sortTimelineBlocks } from './date';

export interface PersistedFocusSession {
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
  elapsedSeconds: number;
}

const SESSION_PREFIX = 'pathflow_active_focus_session_v1_';
const MAX_SESSION_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours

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

    return {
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
