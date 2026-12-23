import {
  ActiveRecallCard,
  StudyPack,
  TimelineBlock,
  UserLifestyleProfile,
} from '../types';
import { addDays, daysBetween, getDayOfWeek, getTodayKey, sortTimelineBlocks } from './date';
import { REST_GAP_MINUTES } from './smartReplan';

export interface ExamReviewScheduleProposal {
  status: 'ok' | 'exam_passed' | 'no_cards';
  examDate: string;
  daysAvailable: number;
  maxMinutesPerDay: number;
  totalRequiredMinutes: number;
  scheduledMinutes: number;
  overloadMinutes: number;
  prioritySuggestions: string[];
  createdBlocks: TimelineBlock[];
  replacedCount: number;
  nextBlocks: TimelineBlock[];
}

function roundUp15(minute: number): number {
  return Math.ceil(minute / 15) * 15;
}

function findCollisionFreeSlot(
  durationMinutes: number,
  wake: number,
  sleep: number,
  occupied: { start: number; end: number }[]
): number | null {
  const sorted = [...occupied].sort((a, b) => a.start - b.start);
  // Prefer biological study windows first (09:00, 15:00, 19:30), then scan full [wake..sleep]
  const preferredStarts = [9 * 60, 15 * 60, 19 * 60 + 30, 10 * 60 + 30, 16 * 60 + 30];

  const isFree = (cand: number) => {
    if (cand < wake || cand + durationMinutes > sleep) return false;
    return !sorted.some(
      (iv) =>
        cand < iv.end + REST_GAP_MINUTES &&
        cand + durationMinutes + REST_GAP_MINUTES > iv.start
    );
  };

  for (const cand of preferredStarts) {
    if (isFree(cand)) return cand;
  }

  let cursor = roundUp15(wake);
  for (const iv of sorted) {
    if (iv.end + REST_GAP_MINUTES <= cursor) continue;
    if (cursor + durationMinutes + REST_GAP_MINUTES <= iv.start) {
      if (cursor + durationMinutes <= sleep) return cursor;
      return null;
    }
    cursor = Math.max(cursor, roundUp15(iv.end + REST_GAP_MINUTES));
  }
  if (cursor + durationMinutes <= sleep) return cursor;
  return null;
}

/**
 * Pure Exam Review Scheduler:
 * - Distributes SM-2 spaced review blocks evenly from `todayKey` through `examDate`.
 * - Strictly caps each day at `maxMinutesPerDay` and respects sleep/wake/fixed events + 15m rest gap.
 * - Reports `overloadMinutes` + actionable priority suggestions when flashcards exceed budget.
 * - Handles `examDate === todayKey` (rapid same-day review) and `examDate < todayKey` (`exam_passed`).
 * - Idempotent via `sourcePackId` and `sourceKey` (re-applying replaces old pack blocks, never duplicates).
 */
export function buildExamReviewScheduleProposal(params: {
  pack: StudyPack;
  flashcards: ActiveRecallCard[];
  existingBlocks: TimelineBlock[];
  profile?: UserLifestyleProfile;
  examDate: string;
  maxMinutesPerDay: number;
  todayKey?: string;
}): ExamReviewScheduleProposal {
  const { pack, flashcards, existingBlocks, profile, examDate } = params;
  const todayKey = params.todayKey ?? getTodayKey();
  const safeCap = Math.max(15, Math.min(240, Math.floor(params.maxMinutesPerDay / 15) * 15 || 30));

  if (!flashcards || flashcards.length === 0) {
    return {
      status: 'no_cards',
      examDate,
      daysAvailable: 0,
      maxMinutesPerDay: safeCap,
      totalRequiredMinutes: 0,
      scheduledMinutes: 0,
      overloadMinutes: 0,
      prioritySuggestions: ['Hãy duyệt ít nhất 1 thẻ Flashcard trước khi xếp lịch ôn.'],
      createdBlocks: [],
      replacedCount: 0,
      nextBlocks: existingBlocks,
    };
  }

  const rawDiff = daysBetween(todayKey, examDate);
  if (rawDiff < 0) {
    return {
      status: 'exam_passed',
      examDate,
      daysAvailable: 0,
      maxMinutesPerDay: safeCap,
      totalRequiredMinutes: 0,
      scheduledMinutes: 0,
      overloadMinutes: 0,
      prioritySuggestions: [
        `Ngày thi ${examDate} đã qua — hãy cập nhật ngày thi mới để hệ thống xếp lịch ôn.`,
      ],
      createdBlocks: [],
      replacedCount: 0,
      nextBlocks: existingBlocks,
    };
  }

  const daysAvailable = rawDiff + 1; // Inclusive of today and examDate
  const hardCards = flashcards.filter((c) => c.difficulty === 'hard');
  const normalCards = flashcards.filter((c) => c.difficulty !== 'hard');

  // SM-2 spaced review workload: initial pass (~2m/normal, ~2.5m/hard) + spaced reviews fitting in window
  const basePassMinutes = Math.max(
    15,
    Math.ceil((normalCards.length * 2 + hardCards.length * 2.5) / 15) * 15
  );
  // SM-2 intervals (+1d, +3d, +7d) that fit before examDate
  const sm2Offsets = [1, 3, 7].filter((d) => d < daysAvailable);
  const reviewPassMinutes = sm2Offsets.reduce(
    (sum, _, idx) =>
      sum + Math.max(15, Math.ceil((basePassMinutes * (idx === 0 ? 0.75 : 0.5)) / 15) * 15),
    0
  );
  const totalRequiredMinutes = basePassMinutes + reviewPassMinutes;

  // Separate existing blocks belonging to this pack (for idempotent replacement) vs unrelated blocks
  const unrelatedBlocks = existingBlocks.filter((b) => b.sourcePackId !== pack.id);
  const replacedCount = existingBlocks.length - unrelatedBlocks.length;

  const wake = Math.max(0, Math.min(22 * 60, profile?.wakeTimeMinute ?? 7 * 60));
  const sleep = Math.max(wake + 60, Math.min(24 * 60, profile?.sleepTimeMinute ?? 23 * 60));

  const occupiedByDay = new Map<string, { start: number; end: number }[]>();
  const getDayOccupied = (dateKey: string) => {
    const cached = occupiedByDay.get(dateKey);
    if (cached) return cached;
    const dow = getDayOfWeek(dateKey);
    const fixed = (profile?.fixedWeeklyEvents ?? [])
      .filter((ev) => ev.dayOfWeek === dow)
      .map((ev) => ({ start: ev.startMinute, end: ev.startMinute + ev.durationMinutes }));
    const existing = unrelatedBlocks
      .filter((b) => b.date === dateKey)
      .map((b) => ({ start: b.startMinute, end: b.startMinute + b.durationMinutes }));
    const merged = [...fixed, ...existing];
    occupiedByDay.set(dateKey, merged);
    return merged;
  };

  // Distribute required minutes evenly across available days, capped at safeCap per day
  const totalBudget = daysAvailable * safeCap;
  let remainingToSchedule = Math.min(totalRequiredMinutes, totalBudget);
  const createdBlocks: TimelineBlock[] = [];

  for (let offset = 0; offset < daysAvailable && remainingToSchedule > 0; offset++) {
    const targetDate = addDays(todayKey, offset);
    const daysLeftIncludingToday = daysAvailable - offset;
    const idealToday = Math.ceil(remainingToSchedule / daysLeftIncludingToday / 15) * 15;
    const dayDuration = Math.max(15, Math.min(safeCap, remainingToSchedule, idealToday));

    const slotStart = findCollisionFreeSlot(
      dayDuration,
      wake,
      sleep,
      getDayOccupied(targetDate)
    );
    if (slotStart === null) continue;

    getDayOccupied(targetDate).push({ start: slotStart, end: slotStart + dayDuration });

    const stageLabel =
      daysAvailable === 1
        ? 'Ôn cấp tốc ngày thi'
        : offset === 0
        ? hardCards.length > 0
          ? `Ôn Active Recall (Ưu tiên ${hardCards.length} thẻ khó)`
          : 'Ôn Active Recall vòng 1'
        : offset === daysAvailable - 1
        ? 'Tổng duyệt SM-2 trước giờ thi'
        : `Ôn ngắt quãng SM-2 · Ngày ${offset + 1}/${daysAvailable}`;

    const sourceKey = `exam_pack:${pack.id}:${targetDate}:0`;
    createdBlocks.push({
      id: `exblk_${pack.id}_${targetDate}_0`,
      date: targetDate,
      title: `${stageLabel}: ${pack.title}`,
      description: `Lịch ôn SM-2 cho ${flashcards.length} thẻ Flashcard (thi ngày ${examDate}, giới hạn ${safeCap}p/ngày).`,
      startMinute: slotStart,
      durationMinutes: dayDuration,
      category: offset === 0 ? 'deep-focus' : 'review',
      priority: 'high',
      completed: false,
      isAutoGenerated: true,
      scienceTag: 'Exam SM-2 · Active Recall',
      sourcePackId: pack.id,
      sourceKey,
    });

    remainingToSchedule -= dayDuration;
  }

  const scheduledMinutes = createdBlocks.reduce((s, b) => s + b.durationMinutes, 0);
  const overloadMinutes = Math.max(0, totalRequiredMinutes - scheduledMinutes);

  const prioritySuggestions: string[] = [];
  if (overloadMinutes > 0) {
    if (hardCards.length > 0) {
      prioritySuggestions.push(
        `Ưu tiên ôn trước ${hardCards.length} thẻ đánh dấu Khó và tạm giảm tần suất ${normalCards.length} thẻ cơ bản.`
      );
    } else {
      prioritySuggestions.push(
        'Đánh dấu các thẻ trọng tâm / dễ sai là "Thẻ khó" để hệ thống ưu tiên xếp vào các buổi đầu.'
      );
    }
    const extraPerDay = Math.ceil(overloadMinutes / daysAvailable / 5) * 5;
    prioritySuggestions.push(
      `Quá tải ${overloadMinutes} phút so với trần ${safeCap}p/ngày — tăng thêm khoảng +${extraPerDay}p/ngày hoặc lọc bớt khoảng trang PDF ít ra thi.`
    );
  }

  return {
    status: 'ok',
    examDate,
    daysAvailable,
    maxMinutesPerDay: safeCap,
    totalRequiredMinutes,
    scheduledMinutes,
    overloadMinutes,
    prioritySuggestions,
    createdBlocks,
    replacedCount,
    nextBlocks: sortTimelineBlocks([...unrelatedBlocks, ...createdBlocks]),
  };
}
