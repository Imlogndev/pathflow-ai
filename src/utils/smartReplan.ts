import { FixedWeeklyEvent, Roadmap, TimelineBlock, UserLifestyleProfile } from '../types';
import { addDays, formatMinutesToTime, getDayOfWeek, sortTimelineBlocks } from './date';

export const REST_GAP_MINUTES = 15;

export interface FocusNowTarget {
  title: string;
  subtitle: string;
  badge: string;
  durationMinutes: number;
  urgency: 'live' | 'upcoming' | 'overdue' | 'exam' | 'starter';
  blockId?: string;
  roadmapId?: string;
}

export interface DeadlineStressSummary {
  needsRescue: boolean;
  overdueCount: number;
  urgentExamTitle?: string;
  urgentExamDays?: number;
  summary: string;
}

export interface ReplanChangeItem {
  blockId: string;
  title: string;
  beforeDate: string;
  afterDate: string;
  beforeLabel: string;
  afterLabel: string;
  movedToTomorrow: boolean;
}

export interface SmartReplanProposal {
  changes: ReplanChangeItem[];
  nextBlocks: TimelineBlock[];
  preservedCount: number;
}

function isFixedWeeklyEventActiveOnDate(
  ev: FixedWeeklyEvent,
  dateKey: string,
  profile?: UserLifestyleProfile
): boolean {
  const from =
    ev.effectiveFrom ||
    (ev.category === 'school' ? profile?.termConfig?.termStartDate : undefined);
  const until =
    ev.effectiveUntil ||
    (ev.category === 'school' ? profile?.termConfig?.termEndDate : undefined);
  if (from && dateKey < from) return false;
  if (until && dateKey > until) return false;
  return true;
}

/**
 * Fixed or locked blocks MUST NEVER be moved by Smart Replan:
 * - Explicit `isLocked === true`
 * - Fixed commitment categories: `school`, `work`, `event`
 * - Any block matching an active `FixedWeeklyEvent` on that day
 */
export function isBlockFixedOrLocked(
  block: TimelineBlock,
  profile?: UserLifestyleProfile
): boolean {
  if (block.isLocked) return true;
  if (
    block.category === 'school' ||
    block.category === 'work' ||
    block.category === 'event'
  ) {
    return true;
  }
  const fixedEvents = profile?.fixedWeeklyEvents ?? [];
  if (fixedEvents.length === 0) return false;

  const dow = getDayOfWeek(block.date);
  const blockEnd = block.startMinute + block.durationMinutes;
  return fixedEvents.some((ev) => {
    if (ev.dayOfWeek !== dow) return false;
    if (!isFixedWeeklyEventActiveOnDate(ev, block.date, profile)) return false;
    const evEnd = ev.startMinute + ev.durationMinutes;
    const sameSlot =
      ev.startMinute === block.startMinute && ev.durationMinutes === block.durationMinutes;
    const sameTitleOverlapping =
      ev.title.trim().toLowerCase() === block.title.trim().toLowerCase() &&
      block.startMinute < evEnd &&
      ev.startMinute < blockEnd;
    return sameSlot || sameTitleOverlapping;
  });
}

export function getOverdueMovableBlocks(
  blocks: TimelineBlock[],
  profile: UserLifestyleProfile | undefined,
  todayKey: string,
  nowMinute: number
): TimelineBlock[] {
  return sortTimelineBlocks(
    blocks.filter(
      (b) =>
        b.date === todayKey &&
        !b.completed &&
        b.category !== 'break' &&
        !isBlockFixedOrLocked(b, profile) &&
        b.startMinute + b.durationMinutes <= nowMinute
    )
  );
}

function diffDays(fromKey: string, toKey: string): number {
  const a = new Date(`${fromKey}T00:00:00`).getTime();
  const b = new Date(`${toKey}T00:00:00`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 999;
  return Math.round((b - a) / 86400000);
}

function findNearestUrgentExam(
  roadmaps: Roadmap[],
  todayKey: string
): { roadmap: Roadmap; daysLeft: number; nextLessonTitle?: string; nextLessonMins: number } | null {
  let best: {
    roadmap: Roadmap;
    daysLeft: number;
    nextLessonTitle?: string;
    nextLessonMins: number;
  } | null = null;

  for (const rm of roadmaps) {
    if (!rm.targetDate) continue;
    const daysLeft = diffDays(todayKey, rm.targetDate);
    if (daysLeft < 0) continue;
    let nextLessonTitle: string | undefined;
    let nextLessonMins = 50;
    for (const ms of rm.milestones) {
      const pending = ms.lessons.find((l) => !l.completed);
      if (pending) {
        nextLessonTitle = pending.title;
        nextLessonMins = Math.max(25, Math.min(90, pending.estimatedMinutes || 50));
        break;
      }
    }
    if (!nextLessonTitle) continue;
    if (!best || daysLeft < best.daysLeft) {
      best = { roadmap: rm, daysLeft, nextLessonTitle, nextLessonMins };
    }
  }
  return best;
}

export function pickFocusNowTarget(
  blocks: TimelineBlock[],
  roadmaps: Roadmap[],
  todayKey: string,
  nowMinute: number
): FocusNowTarget {
  const todayPending = sortTimelineBlocks(
    blocks.filter((b) => b.date === todayKey && !b.completed)
  );

  // 1. Live block happening right now
  const live = todayPending.find(
    (b) => b.startMinute <= nowMinute && b.startMinute + b.durationMinutes > nowMinute
  );
  if (live) {
    const liveEnd = live.startMinute + live.durationMinutes;
    return {
      title: live.title,
      subtitle: `Đang diễn ra (${formatMinutesToTime(live.startMinute)}–${formatMinutesToTime(liveEnd)}) · Bấm để vào nhịp Flow ngay`,
      badge: 'ĐANG DIỄN RA',
      durationMinutes: Math.max(15, Math.min(90, live.durationMinutes || 50)),
      urgency: 'live',
      blockId: live.id,
      roadmapId: live.linkedRoadmapId,
    };
  }

  // 2. Next upcoming block today
  const upcoming = todayPending.find((b) => b.startMinute > nowMinute);
  if (upcoming) {
    const minsUntil = upcoming.startMinute - nowMinute;
    const upEnd = upcoming.startMinute + upcoming.durationMinutes;
    return {
      title: upcoming.title,
      subtitle:
        minsUntil <= 60
          ? `Sắp tới sau ${minsUntil} phút (${formatMinutesToTime(upcoming.startMinute)})`
          : `Khung giờ tiếp theo lúc ${formatMinutesToTime(upcoming.startMinute)}–${formatMinutesToTime(upEnd)}`,
      badge: 'VIỆC TIẾP THEO',
      durationMinutes: Math.max(15, Math.min(90, upcoming.durationMinutes || 50)),
      urgency: 'upcoming',
      blockId: upcoming.id,
      roadmapId: upcoming.linkedRoadmapId,
    };
  }

  // 3. Overdue incomplete block today
  const overdue = todayPending.find((b) => b.startMinute + b.durationMinutes <= nowMinute);
  if (overdue) {
    const odEnd = overdue.startMinute + overdue.durationMinutes;
    return {
      title: overdue.title,
      subtitle: `Đã qua khung ${formatMinutesToTime(overdue.startMinute)}–${formatMinutesToTime(odEnd)} · Chốt nhanh hoặc bấm Cứu Deadline`,
      badge: 'TRỄ HẠN HÔM NAY',
      durationMinutes: Math.max(15, Math.min(90, overdue.durationMinutes || 45)),
      urgency: 'overdue',
      blockId: overdue.id,
      roadmapId: overdue.linkedRoadmapId,
    };
  }

  // 4. Nearest exam roadmap pending lesson
  const urgentExam = findNearestUrgentExam(roadmaps, todayKey);
  if (urgentExam?.nextLessonTitle) {
    return {
      title: `${urgentExam.roadmap.title}: ${urgentExam.nextLessonTitle}`,
      subtitle:
        urgentExam.daysLeft <= 10
          ? `Còn ${urgentExam.daysLeft} ngày tới mục tiêu ${urgentExam.roadmap.targetDate} · Ưu tiên ôn ngay`
          : `Bài kế tiếp trong lộ trình ${urgentExam.roadmap.title}`,
      badge: urgentExam.daysLeft <= 10 ? `CÒN ${urgentExam.daysLeft} NGÀY` : 'BÀI KẾ TIẾP',
      durationMinutes: urgentExam.nextLessonMins,
      urgency: 'exam',
      roadmapId: urgentExam.roadmap.id,
    };
  }

  // 5. Starter fallback
  return {
    title: 'Phiên Tập trung Sâu 25 phút khởi động',
    subtitle: 'Chưa có khung giờ hôm nay — mở nhanh 1 phiên Focus để giữ chuỗi Streak!',
    badge: 'KHỞI ĐỘNG NHANH',
    durationMinutes: 25,
    urgency: 'starter',
  };
}

export function detectDeadlineStress(
  blocks: TimelineBlock[],
  roadmaps: Roadmap[],
  todayKey: string,
  nowMinute: number,
  profile?: UserLifestyleProfile
): DeadlineStressSummary {
  const overdueBlocks = getOverdueMovableBlocks(blocks, profile, todayKey, nowMinute);
  const urgentExam = findNearestUrgentExam(roadmaps, todayKey);
  const hasUrgentExam = Boolean(urgentExam && urgentExam.daysLeft <= 10);

  if (overdueBlocks.length > 0) {
    return {
      needsRescue: true,
      overdueCount: overdueBlocks.length,
      urgentExamTitle: hasUrgentExam ? urgentExam?.roadmap.title : undefined,
      urgentExamDays: hasUrgentExam ? urgentExam?.daysLeft : undefined,
      summary: `Có ${overdueBlocks.length} việc hôm nay đã lỡ giờ — xếp gọn vào khung trống còn lại hoặc chuyển sang ngày mai, không bỏ sót bài.`,
    };
  }

  if (hasUrgentExam && urgentExam) {
    return {
      needsRescue: false,
      overdueCount: 0,
      urgentExamTitle: urgentExam.roadmap.title,
      urgentExamDays: urgentExam.daysLeft,
      summary: `Mục tiêu "${urgentExam.roadmap.title}" còn ${urgentExam.daysLeft} ngày — lịch hôm nay vẫn đang đúng tiến độ.`,
    };
  }

  return {
    needsRescue: false,
    overdueCount: 0,
    summary: 'Lịch trình đang đúng nhịp, chưa có việc bị trễ hạn.',
  };
}

function roundUp15(minute: number): number {
  return Math.ceil(minute / 15) * 15;
}

function findFreeSlotOnDate(
  durationMinutes: number,
  earliestStart: number,
  latestEnd: number,
  occupiedIntervals: { start: number; end: number }[],
  buffer: number = REST_GAP_MINUTES
): number | null {
  const sorted = [...occupiedIntervals].sort((a, b) => a.start - b.start);
  let cursor = roundUp15(earliestStart);

  for (const iv of sorted) {
    // Already past this occupied interval with sufficient rest buffer after it
    if (iv.end + buffer <= cursor) continue;
    // Fits cleanly BEFORE this occupied interval with sufficient rest buffer before it
    if (cursor + durationMinutes + buffer <= iv.start) {
      if (cursor + durationMinutes <= latestEnd) {
        return cursor;
      }
      return null;
    }
    // Advance cursor past this occupied interval plus rest buffer
    cursor = Math.max(cursor, roundUp15(iv.end + buffer));
  }

  if (cursor + durationMinutes <= latestEnd) {
    return cursor;
  }
  return null;
}

function formatDayLabel(dateKey: string, todayKey: string): string {
  const diff = diffDays(todayKey, dateKey);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Ngày mai';
  const parts = dateKey.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateKey;
}

export function buildSmartReplanProposal(
  blocks: TimelineBlock[],
  profile: UserLifestyleProfile,
  todayKey: string,
  nowMinute: number
): SmartReplanProposal {
  const overdueBlocks = getOverdueMovableBlocks(blocks, profile, todayKey, nowMinute);
  const overdueIds = new Set(overdueBlocks.map((b) => b.id));

  if (overdueIds.size === 0) {
    return {
      changes: [],
      nextBlocks: blocks,
      preservedCount: blocks.length,
    };
  }

  const wake = Math.max(0, Math.min(22 * 60, profile.wakeTimeMinute || 7 * 60));
  const sleep = Math.max(
    wake + 60,
    Math.min(24 * 60, profile.sleepTimeMinute || 23 * 60)
  );
  const tomorrowKey = addDays(todayKey, 1);

  // Build occupied intervals per day from active fixed events + all non-overdue blocks
  const occupiedByDay = new Map<string, { start: number; end: number }[]>();
  const getDayIntervals = (dateKey: string): { start: number; end: number }[] => {
    const existing = occupiedByDay.get(dateKey);
    if (existing) return existing;
    const dow = getDayOfWeek(dateKey);
    const fixed = (profile.fixedWeeklyEvents ?? [])
      .filter(
        (fe) =>
          fe.dayOfWeek === dow &&
          isFixedWeeklyEventActiveOnDate(fe, dateKey, profile)
      )
      .map((fe) => ({ start: fe.startMinute, end: fe.startMinute + fe.durationMinutes }));
    const dayBlocks = blocks
      .filter((b) => b.date === dateKey && !overdueIds.has(b.id))
      .map((b) => ({ start: b.startMinute, end: b.startMinute + b.durationMinutes }));
    const merged = [...fixed, ...dayBlocks];
    occupiedByDay.set(dateKey, merged);
    return merged;
  };

  // Precompute rescheduled slots in chronological order of overdue blocks
  const rescheduledMap = new Map<string, TimelineBlock>();
  const changes: ReplanChangeItem[] = [];

  for (const blk of overdueBlocks) {
    const dur = Math.max(15, blk.durationMinutes || 45);
    let chosenDate = todayKey;
    let chosenStart: number | null = null;

    // 1. Try remaining free slots TODAY (starting after nowMinute + REST_GAP_MINUTES, strictly <= sleep)
    const todayEarliest = Math.max(wake, nowMinute + REST_GAP_MINUTES);
    const todaySlot = findFreeSlotOnDate(
      dur,
      todayEarliest,
      sleep,
      getDayIntervals(todayKey),
      REST_GAP_MINUTES
    );
    if (todaySlot !== null) {
      chosenDate = todayKey;
      chosenStart = todaySlot;
      getDayIntervals(todayKey).push({ start: todaySlot, end: todaySlot + dur });
    } else {
      // 2. Does not fit today -> propose moving to TOMORROW (respecting wake, sleep, fixed events & rest gap)
      chosenDate = tomorrowKey;
      const tomorrowSlot = findFreeSlotOnDate(
        dur,
        wake,
        sleep,
        getDayIntervals(tomorrowKey),
        REST_GAP_MINUTES
      );
      if (tomorrowSlot !== null) {
        chosenStart = tomorrowSlot;
        getDayIntervals(tomorrowKey).push({ start: tomorrowSlot, end: tomorrowSlot + dur });
      } else {
        // 3. Tomorrow is completely packed: NEVER delete the task and NEVER overlap sleepTimeMinute
        chosenStart = Math.max(wake, Math.min(wake, sleep - dur));
        getDayIntervals(tomorrowKey).push({ start: chosenStart, end: chosenStart + dur });
      }
    }

    const updated: TimelineBlock = {
      ...blk,
      date: chosenDate,
      startMinute: chosenStart,
      durationMinutes: dur,
    };
    rescheduledMap.set(blk.id, updated);

    const prevEnd = blk.startMinute + blk.durationMinutes;
    const nextEnd = updated.startMinute + updated.durationMinutes;
    changes.push({
      blockId: blk.id,
      title: blk.title,
      beforeDate: blk.date,
      afterDate: updated.date,
      beforeLabel: `${formatDayLabel(blk.date, todayKey)} ${formatMinutesToTime(blk.startMinute)}–${formatMinutesToTime(prevEnd)}`,
      afterLabel: `${formatDayLabel(updated.date, todayKey)} ${formatMinutesToTime(updated.startMinute)}–${formatMinutesToTime(nextEnd)}`,
      movedToTomorrow: updated.date === tomorrowKey,
    });
  }

  // Build immutable nextBlocks preserving every original block (fixed/completed/future untouched)
  const nextBlocks = blocks.map((blk) => rescheduledMap.get(blk.id) ?? blk);

  return {
    changes,
    nextBlocks: sortTimelineBlocks(nextBlocks),
    preservedCount: nextBlocks.length,
  };
}
