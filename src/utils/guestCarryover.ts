import { AppData, TimelineBlock } from '../types';
import { sortTimelineBlocks } from './date';

const GUEST_CARRYOVER_PENDING_KEY = 'pathflow_guest_carryover_pending_v1';

export function markGuestCarryoverPending(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(GUEST_CARRYOVER_PENDING_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export function isGuestCarryoverPending(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(GUEST_CARRYOVER_PENDING_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearGuestCarryoverPending(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(GUEST_CARRYOVER_PENDING_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Cloud workspace is considered truly empty ONLY when it has zero blocks,
 * zero roadmaps, and zero other user-authored data.
 * A failed/null Cloud load is NEVER considered empty.
 */
export function isWorkspaceTrulyEmpty(data: AppData | null | undefined): boolean {
  if (!data) return false;
  if (data.timelineBlocks.length > 0) return false;
  if (data.roadmaps.length > 0) return false;
  if ((data.aiMessages?.length ?? 0) > 0) return false;
  if (
    (data.rewards?.points ?? 0) > 0 ||
    (data.rewards?.totalEarned ?? 0) > 0 ||
    (data.rewards?.streakDays ?? 0) > 0 ||
    (data.rewards?.history?.length ?? 0) > 0
  ) {
    return false;
  }
  if (
    (data.profile.fixedWeeklyEvents?.length ?? 0) > 0 ||
    (data.profile.workShifts?.length ?? 0) > 0 ||
    (data.profile.monthlyEvents?.length ?? 0) > 0
  ) {
    return false;
  }
  return true;
}

function blockSignature(b: TimelineBlock): string {
  return `${b.date}|${b.startMinute}|${b.durationMinutes}|${b.title.trim().toLowerCase()}`;
}

export function getNewGuestBlocks(
  cloudBlocks: TimelineBlock[],
  guestBlocks: TimelineBlock[]
): TimelineBlock[] {
  const existingIds = new Set(cloudBlocks.map((b) => b.id));
  const existingSigs = new Set(cloudBlocks.map(blockSignature));
  const seenGuest = new Set<string>();
  const additions: TimelineBlock[] = [];

  for (const gb of guestBlocks) {
    const sig = blockSignature(gb);
    if (existingIds.has(gb.id) || existingSigs.has(sig) || seenGuest.has(sig)) {
      continue;
    }
    seenGuest.add(sig);
    additions.push(gb);
  }
  return additions;
}

export interface GuestMergeOverlap {
  guestBlock: TimelineBlock;
  cloudBlock: TimelineBlock;
}

export function detectGuestMergeOverlaps(
  cloudBlocks: TimelineBlock[],
  guestBlocks: TimelineBlock[]
): GuestMergeOverlap[] {
  const toAdd = getNewGuestBlocks(cloudBlocks, guestBlocks);
  const overlaps: GuestMergeOverlap[] = [];

  for (const gb of toAdd) {
    const gStart = gb.startMinute;
    const gEnd = gb.startMinute + gb.durationMinutes;
    for (const cb of cloudBlocks) {
      if (cb.date !== gb.date) continue;
      const cStart = cb.startMinute;
      const cEnd = cb.startMinute + cb.durationMinutes;
      if (gStart < cEnd && cStart < gEnd) {
        overlaps.push({ guestBlock: gb, cloudBlock: cb });
        break;
      }
    }
  }
  return overlaps;
}

export function mergeGuestIntoCloudWorkspace(
  cloudData: AppData,
  guestData: AppData
): AppData {
  const newBlocks = getNewGuestBlocks(cloudData.timelineBlocks, guestData.timelineBlocks);
  const existingRoadmapIds = new Set(cloudData.roadmaps.map((r) => r.id));
  const existingRoadmapTitles = new Set(
    cloudData.roadmaps.map((r) => r.title.trim().toLowerCase())
  );
  const newRoadmaps = guestData.roadmaps.filter(
    (gr) =>
      !existingRoadmapIds.has(gr.id) &&
      !existingRoadmapTitles.has(gr.title.trim().toLowerCase())
  );

  return {
    ...cloudData,
    roadmaps: [...cloudData.roadmaps, ...newRoadmaps],
    timelineBlocks: sortTimelineBlocks([...cloudData.timelineBlocks, ...newBlocks]),
  };
}
