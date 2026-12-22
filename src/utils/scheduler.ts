import {
  DifficultyLevel,
  FixedWeeklyEvent,
  LessonItem,
  LifePillar,
  Roadmap,
  TermPhase,
  TimelineBlock,
  UserLifestyleProfile,
  WorkShiftTemplate,
} from '../types';
import {
  addDays,
  createId,
  daysBetween,
  formatShortDateVi,
  getDayOfWeek,
  getWeekDates,
  getWeekOfMonth,
} from './date';
import { getStudyProtocolMeta } from '../data/scienceMethods';
import {
  getEffectiveHabits,
  getEnergyMatchedWindowsForDifficulty,
} from './habits';
import { CATEGORY_STYLES, DIFFICULTY_META } from './styles';

export interface TermPhaseInfo {
  phase: TermPhase;
  label: string;
  shortLabel: string;
  detail: string;
  weekNumber?: number;
  daysUntilStart?: number;
  daysUntilEnd?: number;
}

export function getTermPhaseForDate(
  dateKey: string,
  profile: UserLifestyleProfile
): TermPhaseInfo {
  const cfg = profile.termConfig;
  if (!cfg?.termStartDate) {
    return {
      phase: 'standard',
      label: 'Nhịp sinh học & học tập tiêu chuẩn',
      shortLabel: 'Tiêu chuẩn',
      detail: 'Chưa đặt ngày khai giảng/kết thúc kỳ — áp dụng lịch đều hằng tuần.',
    };
  }

  const start = cfg.termStartDate;
  const end = cfg.termEndDate;
  const termName = cfg.termName?.trim() || 'học kỳ';

  if (dateKey < start) {
    const days = daysBetween(dateKey, start);
    return {
      phase: 'pre-term',
      label: `Giai đoạn Chạy đà (Trước ${termName})`,
      shortLabel: `Chạy đà · -${days} ngày`,
      detail: `Còn ${days} ngày đến ngày bắt đầu ${formatShortDateVi(
        start
      )}. Chưa kích hoạt tiết học cố định — ưu tiên chạy đà nền tảng (Priming), làm thêm linh hoạt & nạp năng lượng.`,
      daysUntilStart: days,
    };
  }

  if (end && dateKey > end) {
    return {
      phase: 'post-term',
      label: `Sau kỳ (${termName} đã kết thúc)`,
      shortLabel: 'Sau kỳ học',
      detail: `Đã qua ngày kết thúc ${formatShortDateVi(
        end
      )}. Thời điểm tổng kết, dự án cá nhân và nghỉ phục hồi.`,
    };
  }

  const weekNum = Math.floor(daysBetween(start, dateKey) / 7) + 1;
  const computedExamStart =
    cfg.examStartDate ||
    (end && daysBetween(start, end) >= 28 ? addDays(end, -14) : undefined);

  if (computedExamStart && dateKey >= computedExamStart) {
    const daysLeft = end ? Math.max(0, daysBetween(dateKey, end)) : undefined;
    return {
      phase: 'exam-sprint',
      label: `Nước rút Ôn thi · Tuần ${weekNum}`,
      shortLabel: `Ôn thi · Tuần ${weekNum}`,
      detail:
        'Ưu tiên Practice Testing (tự giải đề), Spaced Repetition & bảo vệ giấc ngủ 7–8.5h để củng cố trí nhớ dài hạn (Mazza et al., 2016).',
      weekNumber: weekNum,
      daysUntilEnd: daysLeft,
    };
  }

  const daysLeft = end ? Math.max(0, daysBetween(dateKey, end)) : undefined;
  return {
    phase: 'active-term',
    label: `Chính khóa (${termName}) · Tuần ${weekNum}`,
    shortLabel: `Tuần ${weekNum} chính khóa`,
    detail: `Đang trong ${termName} (${formatShortDateVi(start)}${
      end ? ` → ${formatShortDateVi(end)}` : ''
    }). Áp dụng lịch cố định + học đan xen & ôn ngắt quãng +24h.`,
    weekNumber: weekNum,
    daysUntilEnd: daysLeft,
  };
}

export function isFixedEventActiveOnDate(
  ev: FixedWeeklyEvent,
  dateKey: string,
  profile: UserLifestyleProfile
): boolean {
  const from =
    ev.effectiveFrom ||
    (ev.category === 'school' ? profile.termConfig?.termStartDate : undefined);
  const until =
    ev.effectiveUntil ||
    (ev.category === 'school' ? profile.termConfig?.termEndDate : undefined);
  if (from && dateKey < from) return false;
  if (until && dateKey > until) return false;
  return true;
}

interface QueuedLesson {
  roadmap: Roadmap;
  milestoneId: string;
  lesson: LessonItem;
  difficulty: DifficultyLevel;
  urgencyScore: number;
}

export function resolveLessonDifficulty(
  roadmap: Roadmap,
  lesson: LessonItem
): DifficultyLevel {
  if (roadmap.difficulty) {
    // Allow an explicit high-priority long lesson inside a medium roadmap to elevate to hard
    if (
      roadmap.difficulty === 'medium' &&
      lesson.priority === 'high' &&
      lesson.estimatedMinutes >= 90
    ) {
      return 'hard';
    }
    return roadmap.difficulty;
  }
  if (lesson.priority === 'high' && lesson.estimatedMinutes >= 75) return 'hard';
  if (lesson.priority === 'low' && lesson.estimatedMinutes <= 60) return 'easy';
  return 'medium';
}

function computeUrgencyScore(
  roadmap: Roadmap,
  milestoneDueDate: string | undefined,
  milestoneIdx: number,
  lesson: LessonItem,
  referenceDateKey: string
): number {
  let score = 0;
  // Lesson priority
  if (lesson.priority === 'high') score += 40;
  else if (lesson.priority === 'medium') score += 20;
  else score += 5;

  // Roadmap priority
  if (roadmap.priority === 'high') score += 25;
  else if (roadmap.priority === 'medium') score += 12;

  // Difficulty weight (harder subjects need earlier start so there's no last-minute panic)
  const diff = resolveLessonDifficulty(roadmap, lesson);
  if (diff === 'hard') score += 22;
  else if (diff === 'medium') score += 10;

  // Deadline proximity
  const due = milestoneDueDate || roadmap.targetDate;
  if (due) {
    const daysLeft = daysBetween(referenceDateKey, due);
    if (daysLeft <= 7) score += 45;
    else if (daysLeft <= 14) score += 30;
    else if (daysLeft <= 30) score += 15;
  }

  // Respect prerequisite milestone order inside the same roadmap
  score -= milestoneIdx * 8;
  return score;
}

/**
 * Priority + Deadline + Difficulty-Weighted Interleaving Queue:
 * 1. Sorts lessons inside each roadmap respecting milestone order & high priority/deadline first.
 * 2. Weights hard/high-priority roadmaps higher (~2:1 ratio vs easy subjects) so total weekly
 *    study time matches cognitive difficulty.
 * 3. Interleaves across subjects (Rohrer & Taylor, 2007) avoiding consecutive identical subjects.
 */
function buildInterleavedLessonQueue(
  roadmaps: Roadmap[],
  referenceDateKey: string
): QueuedLesson[] {
  interface RoadmapBucket {
    roadmapId: string;
    weight: number;
    topUrgency: number;
    items: QueuedLesson[];
    cursor: number;
  }

  const buckets: RoadmapBucket[] = [];

  for (const rm of roadmaps) {
    const items: QueuedLesson[] = [];
    rm.milestones.forEach((ms, msIdx) => {
      const sortedLessons = [...ms.lessons]
        .filter((ls) => !ls.completed)
        .sort((a, b) => {
          const prioRank = (p: string) => (p === 'high' ? 3 : p === 'medium' ? 2 : 1);
          return prioRank(b.priority) - prioRank(a.priority);
        });

      for (const ls of sortedLessons) {
        const diff = resolveLessonDifficulty(rm, ls);
        const urgency = computeUrgencyScore(rm, ms.dueDate, msIdx, ls, referenceDateKey);
        items.push({
          roadmap: rm,
          milestoneId: ms.id,
          lesson: ls,
          difficulty: diff,
          urgencyScore: urgency,
        });
      }
    });

    if (items.length > 0) {
      const rmDiff: DifficultyLevel = rm.difficulty ?? items[0].difficulty;
      const baseWeight = DIFFICULTY_META[rmDiff].weight;
      const prioBonus = rm.priority === 'high' ? 1 : 0;
      buckets.push({
        roadmapId: rm.id,
        weight: Math.min(4, baseWeight + prioBonus),
        topUrgency: Math.max(...items.map((it) => it.urgencyScore)),
        items,
        cursor: 0,
      });
    }
  }

  // Order roadmap buckets by highest urgency / priority first
  buckets.sort((a, b) => b.topUrgency - a.topUrgency || b.weight - a.weight);

  // Weighted interleaved schedule cycle (e.g. Hard=3, Medium=2, Easy=1) without consecutive repeats
  const weightedQueue: QueuedLesson[] = [];
  const totalSlotsNeeded = Math.max(
    buckets.reduce((s, b) => s + b.items.length, 0),
    buckets.reduce((s, b) => s + b.weight, 0) * 3
  );
  const credits = buckets.map((b) => b.weight);
  let lastRoadmapId = '';

  for (let step = 0; step < Math.min(totalSlotsNeeded, 120); step++) {
    if (buckets.length === 0) break;
    // Reset round credits when all exhausted
    if (credits.every((c) => c <= 0)) {
      buckets.forEach((b, idx) => {
        credits[idx] = b.weight;
      });
    }

    // Pick bucket with highest remaining credit & urgency, avoiding consecutive duplicate if possible
    let bestIdx = -1;
    for (let i = 0; i < buckets.length; i++) {
      if (credits[i] <= 0) continue;
      if (buckets.length > 1 && buckets[i].roadmapId === lastRoadmapId) continue;
      if (
        bestIdx === -1 ||
        credits[i] > credits[bestIdx] ||
        (credits[i] === credits[bestIdx] && buckets[i].topUrgency > buckets[bestIdx].topUrgency)
      ) {
        bestIdx = i;
      }
    }
    if (bestIdx === -1) {
      bestIdx = credits.findIndex((c) => c > 0);
    }
    if (bestIdx === -1) break;

    const bucket = buckets[bestIdx];
    const nextItem = bucket.items[bucket.cursor % bucket.items.length];
    bucket.cursor += 1;
    credits[bestIdx] -= 1;
    lastRoadmapId = bucket.roadmapId;
    weightedQueue.push(nextItem);
  }

  return weightedQueue;
}

export interface PillarBreakdown {
  minutes: Record<LifePillar, number>;
  totalMinutes: number;
  shiftsScheduled: number;
  hasMonthlyEvent: boolean;
  monthlyEventNames: string[];
  balanceScore: number;
  insights: string[];
}

export function calculatePillarBreakdown(
  blocks: TimelineBlock[],
  weekDates: string[],
  profile: UserLifestyleProfile
): PillarBreakdown {
  const dateSet = new Set(weekDates);
  const weekBlocks = blocks.filter((b) => dateSet.has(b.date));

  const minutes: Record<LifePillar, number> = {
    study: 0,
    income: 0,
    life: 0,
    rest: 0,
  };

  let shiftsScheduled = 0;
  const monthlyEventNames: string[] = [];

  for (const b of weekBlocks) {
    const cat = CATEGORY_STYLES[b.category] || CATEGORY_STYLES.work;
    minutes[cat.pillar] += b.durationMinutes;
    if (b.category === 'work') shiftsScheduled += 1;
    if (b.category === 'event') monthlyEventNames.push(b.title);
  }

  const totalMinutes =
    minutes.study + minutes.income + minutes.life + minutes.rest;

  // Calculate health & balance score (0..100)
  let score = 70;
  const insights: string[] = [];

  const studyHours = Math.round((minutes.study / 60) * 10) / 10;
  const incomeHours = Math.round((minutes.income / 60) * 10) / 10;
  const lifeRestHours = Math.round(((minutes.life + minutes.rest) / 60) * 10) / 10;

  if (studyHours >= 18) {
    score += 10;
  } else if (studyHours < 10 && weekBlocks.length > 0) {
    score -= 10;
    insights.push(
      `Thời lượng học tuần này mới đạt ${studyHours}g — nên bổ sung thêm khung tự học buổi chiều hoặc sáng cuối tuần.`
    );
  }

  if (lifeRestHours >= 14) {
    score += 10;
    insights.push(
      `Nhịp sinh hoạt & nghỉ ngơi tốt (${lifeRestHours}g/tuần), giúp duy trì sức bền cả học kỳ.`
    );
  } else if (weekBlocks.length > 0) {
    score -= 12;
    insights.push(
      `Thời gian sinh hoạt & nghỉ ngơi đang hơi ít (${lifeRestHours}g/tuần). Hãy giữ ít nhất 1–1.5 giờ nghỉ trưa và thể dục mỗi ngày.`
    );
  }

  if (incomeHours > 35) {
    score -= 15;
    insights.push(
      `Tổng giờ làm việc & sự kiện đang khá cao (${incomeHours}g/tuần), dễ gây quá tải khi kết hợp học tập và nghỉ ngơi.`
    );
  } else if (shiftsScheduled >= Math.max(1, profile.targetShiftsPerWeek - 1)) {
    score += 10;
  }

  if (monthlyEventNames.length > 0) {
    insights.push(
      `Tuần này có sự kiện đặc biệt (${monthlyEventNames[0]}) — nên giữ trống buổi sáng trước sự kiện và tránh xếp ca làm thêm cùng ngày.`
    );
  }

  if (weekBlocks.length === 0) {
    score = 0;
    insights.push(
      'Tuần này chưa có khung giờ nào. Bấm "AI Tự xếp lịch cân bằng tuần này" để hệ thống tạo lịch tự động theo hồ sơ của bạn.'
    );
  }

  return {
    minutes,
    totalMinutes,
    shiftsScheduled,
    hasMonthlyEvent: monthlyEventNames.length > 0,
    monthlyEventNames,
    balanceScore: Math.max(0, Math.min(100, score)),
    insights,
  };
}

interface Interval {
  start: number;
  end: number;
}

function overlaps(a: Interval, b: Interval, buffer = 0): boolean {
  return a.start < b.end + buffer && b.start < a.end + buffer;
}

function isFree(intervals: Interval[], start: number, end: number, buffer = 0): boolean {
  return !intervals.some((iv) => overlaps(iv, { start, end }, buffer));
}

export interface GenerateWeekResult {
  blocks: TimelineBlock[];
  nextLessonCursor: number;
  summary: {
    shiftsCount: number;
    classesCount: number;
    studyBlocksCount: number;
    spacedReviewCount: number;
    monthlyEventsTriggered: string[];
    phase: TermPhase;
  };
}

export function generateBalancedWeekSchedule(
  profile: UserLifestyleProfile,
  roadmaps: Roadmap[],
  centerDateKey: string,
  options?: {
    forceIncludeMonthlyEvent?: boolean;
    initialLessonCursor?: number;
    existingFixedIntervalsByDate?: Record<string, Interval[]>;
    historyBlocks?: TimelineBlock[];
  }
): GenerateWeekResult {
  const weekDates = getWeekDates(centerDateKey);
  const generated: TimelineBlock[] = [];
  const dayOccupied: Record<string, Interval[]> = {};
  const dayHasBigEvent: Record<string, boolean> = {};
  const dayHasEarlyClassNextDay: Record<string, boolean> = {};
  const dayPrimaryTopic: Record<
    string,
    {
      title: string;
      roadmapId?: string;
      milestoneId?: string;
      lessonId?: string;
    } | null
  > = {};

  const protocol = getStudyProtocolMeta(profile.studyMethod);
  const habits = getEffectiveHabits(profile);
  const exerciseDaySet = new Set(habits.exerciseDays);
  const socialDaySet = new Set(habits.preferredSocialDays);
  const spacedEnabled = profile.enableSpacedRepetition !== false;
  const weekMidPhase = getTermPhaseForDate(weekDates[3], profile).phase;

  for (const dk of weekDates) {
    dayOccupied[dk] = [...(options?.existingFixedIntervalsByDate?.[dk] ?? [])];
    dayHasBigEvent[dk] = false;
    dayPrimaryTopic[dk] = null;
  }

  // Pre-compute whether next day has an active early morning class (< 08:30)
  for (let i = 0; i < weekDates.length; i++) {
    const nextDate = addDays(weekDates[i], 1);
    const nextDow = getDayOfWeek(nextDate);
    dayHasEarlyClassNextDay[weekDates[i]] = profile.fixedWeeklyEvents.some(
      (ev) =>
        ev.dayOfWeek === nextDow &&
        ev.startMinute < 8 * 60 + 30 &&
        isFixedEventActiveOnDate(ev, nextDate, profile)
    );
  }

  let classesCount = 0;
  let spacedReviewCount = 0;
  const monthlyEventsTriggered: string[] = [];

  // 1. Place Date-Aware Fixed Weekly Events (ONLY when active on that exact date!)
  for (const dk of weekDates) {
    const dow = getDayOfWeek(dk);
    const fixedToday = profile.fixedWeeklyEvents.filter(
      (ev) => ev.dayOfWeek === dow && isFixedEventActiveOnDate(ev, dk, profile)
    );
    for (const ev of fixedToday) {
      generated.push({
        id: createId('tb'),
        date: dk,
        title: ev.title,
        description: ev.subtitle,
        startMinute: ev.startMinute,
        durationMinutes: ev.durationMinutes,
        category: ev.category,
        priority: 'high',
        completed: false,
        isAutoGenerated: true,
      });
      dayOccupied[dk].push({
        start: ev.startMinute,
        end: ev.startMinute + ev.durationMinutes,
      });
      if (ev.category === 'school') {
        if (!dayPrimaryTopic[dk]) dayPrimaryTopic[dk] = { title: ev.title };
        classesCount += 1;
      }
    }
  }

  // 2. Place Monthly Recurring Events (e.g., mid-month Sunday special event)
  for (const dk of weekDates) {
    const dow = getDayOfWeek(dk);
    const wom = getWeekOfMonth(dk);
    const matchingMonthly = profile.monthlyEvents.filter(
      (me) =>
        me.enabled &&
        me.dayOfWeek === dow &&
        (me.weekOfMonth === wom || options?.forceIncludeMonthlyEvent)
    );
    for (const me of matchingMonthly) {
      generated.push({
        id: createId('tb'),
        date: dk,
        title: me.title,
        description: me.description,
        startMinute: me.startMinute,
        durationMinutes: me.durationMinutes,
        category: me.category,
        priority: 'high',
        completed: false,
        isAutoGenerated: true,
      });
      dayOccupied[dk].push({
        start: me.startMinute,
        end: me.startMinute + me.durationMinutes,
      });
      if (me.durationMinutes >= 240) {
        dayHasBigEvent[dk] = true;
      }
      monthlyEventsTriggered.push(me.title);
    }
  }

  // 3. Branch scheduling strategy by userMode (professional / freelancer / student)
  const userMode = profile.userMode ?? 'student';
  let shiftsCount = 0;

  // Prepare priority + deadline + difficulty-weighted interleaved queue
  const lessonQueue = buildInterleavedLessonQueue(roadmaps, weekDates[0]);
  let lessonCursor = options?.initialLessonCursor ?? 0;
  let studyBlocksCount = 0;

  const peekNextLesson = () => {
    if (lessonQueue.length === 0) return null;
    return lessonQueue[lessonCursor % lessonQueue.length];
  };
  const advanceLessonCursor = () => {
    if (lessonQueue.length > 0) lessonCursor += 1;
  };
  const pickNextLesson = () => {
    const item = peekNextLesson();
    if (item) advanceLessonCursor();
    return item;
  };

  // Helper: scientific study block duration based on user's chosen protocol
  const primaryStudyDuration =
    protocol.id === 'pomodoro-50'
      ? 60
      : protocol.id === 'pomodoro-25'
      ? 60
      : 90;
  const primaryBreakBuffer = protocol.breakMinutes;

  const studyTagForPhase = (phase: TermPhase): string => {
    if (phase === 'pre-term') return 'Pre-Term Priming';
    if (phase === 'exam-sprint') return 'Active Recall · Luyện đề';
    return protocol.shortLabel;
  };

  if (userMode === 'professional' || userMode === 'freelancer') {
    const workingDays = new Set(
      profile.workingDays && profile.workingDays.length > 0
        ? profile.workingDays
        : [1, 2, 3, 4, 5]
    );
    const workStart = profile.workStartMinute ?? (userMode === 'professional' ? 8 * 60 + 30 : 9 * 60);
    const workEnd = profile.workEndMinute ?? (userMode === 'professional' ? 17 * 60 + 30 : 17 * 60 + 30);

    for (const dk of weekDates) {
      const occ = dayOccupied[dk];
      const dow = getDayOfWeek(dk);
      const isWorkDay = workingDays.has(dow);
      const hasBigEvent = dayHasBigEvent[dk];

      if (hasBigEvent) continue;

      // Midday lunch & recovery rest (12:00 - 13:00)
      if (isFree(occ, 12 * 60, 13 * 60)) {
        generated.push({
          id: createId('tb'),
          date: dk,
          title: 'Ăn trưa & nghỉ trưa tái tạo năng lượng',
          description: 'Nghỉ ngắn 20–30 phút giúp giữ sự tỉnh táo cho buổi chiều.',
          startMinute: 12 * 60,
          durationMinutes: 60,
          category: 'break',
          priority: 'medium',
          completed: false,
          isAutoGenerated: true,
        });
        occ.push({ start: 12 * 60, end: 13 * 60 });
      }

      if (isWorkDay) {
        // Morning Deep Work block (90-120m inside office window if free)
        const deepStart = Math.max(workStart, 8 * 60);
        const deepEnd = Math.min(11 * 60 + 30, deepStart + 105);
        if (deepEnd - deepStart >= 60 && isFree(occ, deepStart, deepEnd, 5)) {
          const picked = pickNextLesson();
          generated.push({
            id: createId('tb'),
            date: dk,
            title: picked
              ? `Deep Work: ${picked.lesson.title}`
              : userMode === 'freelancer'
              ? 'Deep Work: Tập trung dự án khách hàng'
              : 'Deep Work: Công việc trọng tâm nhất trong ngày',
            description: picked
              ? `Gắn từ kế hoạch "${picked.roadmap.title}". Tắt thông báo để đạt hiệu suất cao nhất.`
              : 'Ưu tiên xử lý đầu việc khó và quan trọng nhất khi năng lượng cao nhất.',
            startMinute: deepStart,
            durationMinutes: deepEnd - deepStart,
            category: 'deep-focus',
            priority: 'high',
            completed: false,
            isAutoGenerated: true,
            linkedRoadmapId: picked?.roadmap.id,
            linkedMilestoneId: picked?.milestoneId,
            linkedLessonId: picked?.lesson.id,
          });
          occ.push({ start: deepStart, end: deepEnd });
          studyBlocksCount += 1;
        }

        // Late morning collaboration / emails / admin ONLY on Mon/Wed/Fri (leave Tue/Thu open buffer!)
        const isCollabDay = dow === 1 || dow === 3 || dow === 5;
        const adminStart = Math.max(deepEnd + 15, 10 * 60 + 30);
        if (isCollabDay && adminStart <= 11 * 60 && isFree(occ, adminStart, 11 * 60 + 45)) {
          generated.push({
            id: createId('tb'),
            date: dk,
            title:
              userMode === 'freelancer'
                ? 'Trao đổi khách hàng, báo giá & quản trị'
                : 'Email, phối hợp nhóm & xử lý đầu việc vận hành',
            startMinute: adminStart,
            durationMinutes: 11 * 60 + 45 - adminStart,
            category: 'work',
            priority: 'medium',
            completed: false,
            isAutoGenerated: true,
          });
          occ.push({ start: adminStart, end: 11 * 60 + 45 });
        }

        // Afternoon core project execution
        const pmStart = 13 * 60 + 30;
        const pmEnd = Math.min(workEnd - 45, 16 * 60 + 15);
        if (pmEnd - pmStart >= 60 && isFree(occ, pmStart, pmEnd, 5)) {
          generated.push({
            id: createId('tb'),
            date: dk,
            title:
              userMode === 'freelancer'
                ? 'Triển khai sản phẩm & bàn giao milestone'
                : 'Triển khai dự án & hoàn thiện KPI buổi chiều',
            startMinute: pmStart,
            durationMinutes: pmEnd - pmStart,
            category: 'work',
            priority: 'high',
            completed: false,
            isAutoGenerated: true,
          });
          occ.push({ start: pmStart, end: pmEnd });
          shiftsCount += 1;
        }

        // End of workday wrap-up (last 30 mins of workday)
        const wrapStart = Math.max(16 * 60 + 30, workEnd - 30);
        if (workEnd - wrapStart >= 30 && isFree(occ, wrapStart, workEnd)) {
          generated.push({
            id: createId('tb'),
            date: dk,
            title: 'Tổng kết tiến độ & chốt 3 việc ưu tiên ngày mai',
            startMinute: wrapStart,
            durationMinutes: workEnd - wrapStart,
            category: 'review',
            priority: 'medium',
            completed: false,
            isAutoGenerated: true,
          });
          occ.push({ start: wrapStart, end: workEnd });
        }

        // After-work exercise & personal ONLY on Mon/Wed/Fri (leave Tue/Thu evenings genuinely open for hangouts!)
        const lifeStart = Math.max(workEnd + 15, 17 * 60 + 45);
        if (isCollabDay && isFree(occ, lifeStart, lifeStart + 75)) {
          generated.push({
            id: createId('tb'),
            date: dk,
            title: 'Thể dục, vận động & ăn tối thư giãn',
            description: 'Tách biệt công việc sau giờ hành chính để hồi phục năng lượng.',
            startMinute: lifeStart,
            durationMinutes: 75,
            category: 'personal',
            priority: 'medium',
            completed: false,
            isAutoGenerated: true,
          });
          occ.push({ start: lifeStart, end: lifeStart + 75 });
        }

        // Light evening upskilling max 2 evenings/week (Tue/Thu, or Mon/Wed if study-first)
        const isUpskillDay =
          profile.focusStyle === 'study-first' ? dow === 1 || dow === 3 : dow === 2 || dow === 4;
        if (isUpskillDay && isFree(occ, 20 * 60, 21 * 60)) {
          const picked = pickNextLesson();
          generated.push({
            id: createId('tb'),
            date: dk,
            title: picked
              ? `Phát triển kỹ năng: ${picked.lesson.title}`
              : 'Đọc sách / Học nâng cấp kỹ năng chuyên môn',
            startMinute: 20 * 60,
            durationMinutes: 60,
            category: 'study',
            priority: 'medium',
            completed: false,
            isAutoGenerated: true,
            linkedRoadmapId: picked?.roadmap.id,
            linkedMilestoneId: picked?.milestoneId,
            linkedLessonId: picked?.lesson.id,
          });
          occ.push({ start: 20 * 60, end: 21 * 60 });
          studyBlocksCount += 1;
        }
      } else {
        // Weekend / Day off: 1 light morning learning block on Saturday, 1 dedicated Social Hangout block, and generous breathing room
        if (dow === 6 && isFree(occ, 9 * 60 + 30, 11 * 60)) {
          const picked = pickNextLesson();
          generated.push({
            id: createId('tb'),
            date: dk,
            title: picked
              ? `Học nhẹ cuối tuần: ${picked.lesson.title}`
              : 'Dự án cá nhân / Đọc sách cuối tuần',
            startMinute: 9 * 60 + 30,
            durationMinutes: 75,
            category: 'study',
            priority: 'medium',
            completed: false,
            isAutoGenerated: true,
            linkedRoadmapId: picked?.roadmap.id,
            linkedMilestoneId: picked?.milestoneId,
            linkedLessonId: picked?.lesson.id,
          });
          occ.push({ start: 9 * 60 + 30, end: 10 * 60 + 45 });
          studyBlocksCount += 1;
        }

        // Built-in guilt-free Social Hangout slot on Saturday evening (18:30-21:30) or Sunday afternoon (15:30-18:30)
        if (dow === 6 && isFree(occ, 18 * 60 + 30, 21 * 60 + 30)) {
          generated.push({
            id: createId('tb'),
            date: dk,
            title: 'Đi chơi, cà phê / Hẹn hò cùng bạn bè hoặc người yêu',
            description: 'Khoảng thời gian vui chơi tự do — nạp lại năng lượng xã hội không áp lực.',
            startMinute: 18 * 60 + 30,
            durationMinutes: 180,
            category: 'social',
            priority: 'medium',
            completed: false,
            isAutoGenerated: true,
          });
          occ.push({ start: 18 * 60 + 30, end: 21 * 60 + 30 });
        } else if (dow === 0 && isFree(occ, 15 * 60 + 30, 18 * 60 + 30)) {
          generated.push({
            id: createId('tb'),
            date: dk,
            title: 'Gặp gỡ gia đình / người thân & thư giãn cuối tuần',
            description: 'Dành thời gian chất lượng cho người thân hoặc nghỉ ngơi hoàn toàn.',
            startMinute: 15 * 60 + 30,
            durationMinutes: 180,
            category: 'social',
            priority: 'low',
            completed: false,
            isAutoGenerated: true,
          });
          occ.push({ start: 15 * 60 + 30, end: 18 * 60 + 30 });
        }

        if (dow === 0 && isFree(occ, 20 * 60, 20 * 60 + 30)) {
          generated.push({
            id: createId('tb'),
            date: dk,
            title: 'Lập kế hoạch tuần mới (Weekly Review)',
            description: 'Chọn 3 ưu tiên lớn nhất cho tuần làm việc sắp tới.',
            startMinute: 20 * 60,
            durationMinutes: 30,
            category: 'review',
            priority: 'medium',
            completed: false,
            isAutoGenerated: true,
          });
          occ.push({ start: 20 * 60, end: 20 * 60 + 30 });
        }
      }
    }

    return {
      blocks: generated.sort(
        (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
      ),
      nextLessonCursor: lessonCursor,
      summary: {
        shiftsCount,
        classesCount,
        studyBlocksCount,
        spacedReviewCount,
        monthlyEventsTriggered,
        phase: weekMidPhase,
      },
    };
  }

  // Student Mode: Score & select optimal Work Shifts respecting classes, commute buffer & big events
  const enabledShifts = profile.workShifts.filter((s) => s.enabled);
  interface ShiftCandidate {
    date: string;
    shift: WorkShiftTemplate;
    score: number;
  }

  const candidates: ShiftCandidate[] = [];
  for (const dk of weekDates) {
    if (dayHasBigEvent[dk]) continue; // Never overload a day that already has a big monthly event
    const dow = getDayOfWeek(dk);
    const isWeekend = dow === 0 || dow === 6;
    const isFriday = dow === 5;
    const earlyTomorrow = dayHasEarlyClassNextDay[dk];

    for (const shift of enabledShifts) {
      const start = shift.startMinute;
      const end = shift.endMinute;
      if (!isFree(dayOccupied[dk], start, end, profile.commuteMinutes)) {
        continue;
      }

      let score = 50;
      const isMorningShift = start < 10 * 60;
      const isAfternoonShift = start >= 11 * 60 && start < 16 * 60;
      const isEveningShift = start >= 16 * 60;

      // Weekend shifts are golden for students
      if (isWeekend) {
        score += 35;
        if (isAfternoonShift) score += 12; // Lets student sleep well & study in the morning
        if (isMorningShift && dow === 6) score += 6;
        if (isEveningShift && dow === 0 && earlyTomorrow) score -= 25; // Don't stay up late Sun before Mon 7am
      }

      // Friday evening is awesome because Saturday has no 7am class
      if (isFriday && isEveningShift && !earlyTomorrow) {
        score += 28;
      }

      // Avoid late evening shift before 7am class if focusStyle is study-first
      if (isEveningShift && earlyTomorrow) {
        score -= profile.focusStyle === 'study-first' ? 30 : 12;
      }

      // If next day is a big event, avoid late shift
      const idx = weekDates.indexOf(dk);
      if (idx >= 0 && idx < weekDates.length - 1 && dayHasBigEvent[weekDates[idx + 1]]) {
        if (isEveningShift) score -= 25;
      }

      candidates.push({ date: dk, shift, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const selectedShiftDays = new Set<string>();
  // In exam-sprint, cap shifts gently (-1) so student doesn't burn out before finals
  const baseTargetShifts = Math.max(0, profile.targetShiftsPerWeek);
  const targetShifts =
    weekMidPhase === 'exam-sprint' && baseTargetShifts > 2
      ? baseTargetShifts - 1
      : baseTargetShifts;

  for (const cand of candidates) {
    if (shiftsCount >= targetShifts) break;
    // Limit to 1 shift per day unless user explicitly asks for > 6 shifts
    if (selectedShiftDays.has(cand.date) && targetShifts <= 6) continue;
    if (
      !isFree(
        dayOccupied[cand.date],
        cand.shift.startMinute,
        cand.shift.endMinute,
        profile.commuteMinutes
      )
    ) {
      continue;
    }

    generated.push({
      id: createId('tb'),
      date: cand.date,
      title: `Đi làm · ${cand.shift.name}`,
      description: 'Ca làm việc được AI chọn tối ưu không trùng lịch học và đủ thời gian di chuyển.',
      startMinute: cand.shift.startMinute,
      durationMinutes: cand.shift.endMinute - cand.shift.startMinute,
      category: 'work',
      priority: 'high',
      completed: false,
      isAutoGenerated: true,
    });
    dayOccupied[cand.date].push({
      start: cand.shift.startMinute,
      end: cand.shift.endMinute,
    });
    selectedShiftDays.add(cand.date);
    shiftsCount += 1;
  }

  // 5. Fill each day with realistic 70% capacity (Rest, 1 Focused Study block, open breathing space & protected Social Hangout)
  for (const dk of weekDates) {
    const occ = dayOccupied[dk];
    const dow = getDayOfWeek(dk);
    const hasBigEvent = dayHasBigEvent[dk];

    // Special prep/rest for big event day
    if (hasBigEvent) {
      if (isFree(occ, 8 * 60 + 30, 10 * 60)) {
        generated.push({
          id: createId('tb'),
          date: dk,
          title: 'Ngủ đủ giấc & chuẩn bị hậu cần sự kiện',
          description: 'Kiểm tra thiết bị, lịch trình và ăn sáng đầy đủ trước khi bắt đầu sự kiện.',
          startMinute: 8 * 60 + 30,
          durationMinutes: 90,
          category: 'personal',
          priority: 'medium',
          completed: false,
          isAutoGenerated: true,
        });
        occ.push({ start: 8 * 60 + 30, end: 10 * 60 });
      }
      if (isFree(occ, 10 * 60 + 30, 11 * 60 + 30)) {
        generated.push({
          id: createId('tb'),
          date: dk,
          title: 'Ăn trưa sớm & di chuyển đến địa điểm',
          startMinute: 10 * 60 + 30,
          durationMinutes: 60,
          category: 'break',
          priority: 'medium',
          completed: false,
          isAutoGenerated: true,
        });
        occ.push({ start: 10 * 60 + 30, end: 11 * 60 + 30 });
      }
      if (isFree(occ, 22 * 60 + 15, 23 * 60 + 15)) {
        generated.push({
          id: createId('tb'),
          date: dk,
          title: 'Hồi sức, vệ sinh cá nhân & ngủ sớm sau sự kiện',
          startMinute: 22 * 60 + 15,
          durationMinutes: 60,
          category: 'break',
          priority: 'low',
          completed: false,
          isAutoGenerated: true,
        });
        occ.push({ start: 22 * 60 + 15, end: 23 * 60 + 15 });
      }
      continue;
    }

    // Lunch & midday recovery rest (12:00 - 13:15) — Sleep Consolidation Power Nap (20m)
    if (isFree(occ, 12 * 60, 13 * 60 + 15)) {
      generated.push({
        id: createId('tb'),
        date: dk,
        title: 'Ăn trưa & ngủ trưa Power Nap 20 phút',
        description:
          'Chợp mắt 20–25 phút giúp xả adenosine và cải thiện khả năng ghi nhớ cho phiên chiều (Khoa học giấc ngủ).',
        startMinute: 12 * 60,
        durationMinutes: 75,
        category: 'break',
        priority: 'medium',
        completed: false,
        isAutoGenerated: true,
        scienceTag: 'Power Nap 20p',
      });
      occ.push({ start: 12 * 60, end: 13 * 60 + 15 });
    }

    const dayPhase = getTermPhaseForDate(dk, profile).phase;

    // Realistic 70% Rule + Phase-Aware Study Capacity:
    // - Pre-term: 1 gentle priming session/day (leave plenty of space for work/rest/hobbies)
    // - Active term: 1 solid scientific focus block (2 on Tue/Thu if study-first)
    // - Exam sprint: 2 focused Active Recall / Practice Testing sessions on non-work days
    const hasShiftToday = selectedShiftDays.has(dk);
    const studyTargetForDay =
      dayPhase === 'exam-sprint'
        ? hasShiftToday
          ? 1
          : 2
        : dayPhase === 'pre-term'
        ? 1
        : profile.focusStyle === 'study-first' && (dow === 2 || dow === 4)
        ? 2
        : 1;

    // Cognitive-Energy-Matched Placement:
    // - Pick next prioritized/weighted lesson first, then place Hard -> Peak (90p),
    //   Medium -> Steady/Peak (60-75p), Easy -> Low/Transition (45-60p)!
    let placedStudyToday = 0;
    for (let slotAttempt = 0; slotAttempt < studyTargetForDay; slotAttempt++) {
      const picked = peekNextLesson();
      const effectiveDiff: DifficultyLevel =
        picked?.difficulty ?? (slotAttempt === 0 ? 'hard' : 'easy');

      const matchedWindows = getEnergyMatchedWindowsForDifficulty(
        profile,
        effectiveDiff,
        primaryStudyDuration,
        options?.historyBlocks
      );

      const chosenWin = matchedWindows.find((w) =>
        isFree(occ, w.start, w.start + w.duration, Math.max(10, primaryBreakBuffer))
      );

      if (!chosenWin) continue;
      if (picked) advanceLessonCursor();

      const diffMeta = DIFFICULTY_META[effectiveDiff];
      const phasePrefix =
        dayPhase === 'pre-term'
          ? 'Chạy đà trước kỳ'
          : dayPhase === 'exam-sprint'
          ? 'Luyện đề & Tự kiểm tra'
          : effectiveDiff === 'hard'
          ? 'Học sâu (Môn khó)'
          : effectiveDiff === 'easy'
          ? 'Học nhẹ'
          : 'Tự học';

      const title = picked
        ? `${phasePrefix}: ${picked.lesson.title}`
        : dayPhase === 'pre-term'
        ? 'Chạy đà trước kỳ: Đọc trước khung kiến thức & kỹ năng nền'
        : dayPhase === 'exam-sprint'
        ? 'Practice Testing: Giải đề tổng hợp không nhìn tài liệu'
        : 'Tự học & Gợi nhớ chủ động (Active Recall)';

      const energyExplanation = `Khớp năng lượng: ${diffMeta.shortLabel} → ${chosenWin.label} (${chosenWin.duration}p).`;
      const scienceNote =
        dayPhase === 'pre-term'
          ? `${energyExplanation} Priming trước khai giảng nhẹ nhàng, không áp lực.`
          : dayPhase === 'exam-sprint'
          ? `${energyExplanation} Testing Effect (Roediger & Karpicke, 2006): Tự giải đề & kiểm tra lỗ hổng.`
          : `${energyExplanation} ${protocol.shortLabel}: 15p cuối gấp sách tự nhắc lại (Active Recall), nghỉ ${protocol.breakMinutes}p.`;

      const computedTag =
        dayPhase === 'pre-term'
          ? `Pre-Term · ${diffMeta.shortLabel}`
          : dayPhase === 'exam-sprint'
          ? `Ôn thi · ${diffMeta.shortLabel}`
          : effectiveDiff === 'hard'
          ? `Khó · ${chosenWin.label}`
          : effectiveDiff === 'easy'
          ? `Nhẹ · ${chosenWin.label}`
          : `${studyTagForPhase(dayPhase)}`;

      generated.push({
        id: createId('tb'),
        date: dk,
        title,
        description: picked
          ? `Lộ trình "${picked.roadmap.title}". ${scienceNote}`
          : scienceNote,
        startMinute: chosenWin.start,
        durationMinutes: chosenWin.duration,
        category: dayPhase === 'exam-sprint' ? 'review' : chosenWin.cat,
        priority: picked?.lesson.priority ?? (effectiveDiff === 'hard' ? 'high' : 'medium'),
        completed: false,
        isAutoGenerated: true,
        scienceTag: computedTag,
        linkedRoadmapId: picked?.roadmap.id,
        linkedMilestoneId: picked?.milestoneId,
        linkedLessonId: picked?.lesson.id,
      });
      occ.push({ start: chosenWin.start, end: chosenWin.start + chosenWin.duration });
      if (!dayPrimaryTopic[dk] || !dayPrimaryTopic[dk].lessonId) {
        dayPrimaryTopic[dk] = {
          title: picked?.lesson.title ?? title,
          roadmapId: picked?.roadmap.id,
          milestoneId: picked?.milestoneId,
          lessonId: picked?.lesson.id,
        };
      }
      placedStudyToday += 1;
      studyBlocksCount += 1;
    }

    // Spaced Repetition (+24h Active Recall after overnight Sleep Consolidation — Cepeda 2006 & Mazza 2016)
    const dayIdx = weekDates.indexOf(dk);
    const prevDateKey = dayIdx > 0 ? weekDates[dayIdx - 1] : null;
    const prevTopic = prevDateKey ? dayPrimaryTopic[prevDateKey] : null;
    if (
      spacedEnabled &&
      prevTopic &&
      dow !== 0 &&
      dayPhase !== 'post-term'
    ) {
      const reviewSlots = [8 * 60, 13 * 60 + 30, 16 * 60 + 30, 21 * 60];
      for (const rs of reviewSlots) {
        if (isFree(occ, rs, rs + 30, 10)) {
          generated.push({
            id: createId('tb'),
            date: dk,
            title: `Ôn ngắt quãng (+24h): ${prevTopic.title.slice(0, 48)}`,
            description:
              'Spaced Repetition (Cepeda et al., 2006): Ôn lại sau 1 đêm ngủ giúp nhân đôi độ bền trí nhớ. Bấm "Học ngay" để mở lại Flashcard & Bài tập của bài này!',
            startMinute: rs,
            durationMinutes: 30,
            category: 'review',
            priority: 'medium',
            completed: false,
            isAutoGenerated: true,
            scienceTag: 'Spaced +24h',
            linkedRoadmapId: prevTopic.roadmapId,
            linkedMilestoneId: prevTopic.milestoneId,
            linkedLessonId: prevTopic.lessonId,
          });
          occ.push({ start: rs, end: rs + 30 });
          spacedReviewCount += 1;
          break;
        }
      }
    }

    // Personalized Exercise / Personal routine based on user's habit profile
    const exStart = Math.max(6 * 60, Math.min(20 * 60, habits.exerciseTimeMinute));
    if (exerciseDaySet.has(dow) && isFree(occ, exStart, exStart + 75)) {
      generated.push({
        id: createId('tb'),
        date: dk,
        title: 'Thể dục, tắm rửa & ăn tối',
        description: 'Sắp theo đúng thói quen vận động cá nhân của bạn giúp giảm stress và ngủ sâu hơn.',
        startMinute: exStart,
        durationMinutes: 75,
        category: 'personal',
        priority: 'medium',
        completed: false,
        isAutoGenerated: true,
      });
      occ.push({ start: exStart, end: exStart + 75 });
    }

    // Protected Social Hangout slot on user's preferred social days
    if (socialDaySet.has(dow)) {
      const socialSlot =
        dow === 0
          ? { start: 16 * 60, duration: 150 }
          : { start: 18 * 60 + 30, duration: 180 };
      if (isFree(occ, socialSlot.start, socialSlot.start + socialSlot.duration)) {
        generated.push({
          id: createId('tb'),
          date: dk,
          title:
            dow === 0
              ? 'Đi chơi / Gặp gỡ người thân, bạn bè hoặc hẹn hò'
              : 'Đi chơi / Hẹn hò cùng bạn bè, người yêu hoặc gia đình',
          description: 'Khung thời gian xã hội được bảo vệ theo thói quen riêng của bạn — cứ tận hưởng thoải mái!',
          startMinute: socialSlot.start,
          durationMinutes: socialSlot.duration,
          category: 'social',
          priority: 'medium',
          completed: false,
          isAutoGenerated: true,
        });
        occ.push({ start: socialSlot.start, end: socialSlot.start + socialSlot.duration });
      }
    }
  }

  return {
    blocks: generated.sort(
      (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
    ),
    nextLessonCursor: lessonCursor,
    summary: {
      shiftsCount,
      classesCount,
      studyBlocksCount,
      spacedReviewCount,
      monthlyEventsTriggered,
      phase: weekMidPhase,
    },
  };
}

export interface TermGenerationResult {
  nextBlocks: TimelineBlock[];
  summary: {
    totalWeeks: number;
    preTermWeeks: number;
    activeTermWeeks: number;
    examSprintWeeks: number;
    generatedBlocksCount: number;
    spacedReviewCount: number;
    preservedManualCount: number;
    fromDate: string;
    toDate: string;
  };
}

/**
 * Generates a full science-optimized schedule week-by-week from `fromDateKey`
 * (e.g., today) through `toDateKey` (e.g., end of semester/term).
 * - Automatically handles Pre-Term Prep (before termStartDate) -> Active Term -> Exam Sprint.
 * - Preserves all user-created manual blocks (custom hangouts, personal appointments).
 * - Caps safely at 26 weeks (6 months) so storage & sync stay fast.
 */
export function generateTermScheduleRange(
  profile: UserLifestyleProfile,
  roadmaps: Roadmap[],
  existingBlocks: TimelineBlock[],
  fromDateKey: string,
  toDateKey: string
): TermGenerationResult {
  const safeEnd = toDateKey >= fromDateKey ? toDateKey : addDays(fromDateKey, 28);
  const maxWeeks = 26;

  // Collect unique Monday-anchored weeks covering [fromDateKey .. safeEnd]
  const weekAnchors: string[] = [];
  const seenMonday = new Set<string>();
  let cursorDate = fromDateKey;

  while (cursorDate <= safeEnd && weekAnchors.length < maxWeeks) {
    const wk = getWeekDates(cursorDate);
    const mon = wk[0];
    if (!seenMonday.has(mon)) {
      seenMonday.add(mon);
      weekAnchors.push(mon);
    }
    cursorDate = addDays(mon, 7);
  }

  // Strictly bound coveredDates to [fromDateKey .. safeEnd] so history before start & plans after end are never wiped
  const coveredDates = new Set<string>();
  for (const mon of weekAnchors) {
    for (const dk of getWeekDates(mon)) {
      if (dk >= fromDateKey && dk <= safeEnd) {
        coveredDates.add(dk);
      }
    }
  }

  // Preserve ALL manual (non-auto-generated), completed blocks, and blocks outside [fromDateKey .. safeEnd]
  const keptBlocks: TimelineBlock[] = [];
  const manualIntervalsByDate: Record<string, Interval[]> = {};
  let preservedManualCount = 0;

  for (const b of existingBlocks) {
    if (!coveredDates.has(b.date)) {
      keptBlocks.push(b);
    } else if (!b.isAutoGenerated || b.completed) {
      keptBlocks.push(b);
      if (!b.isAutoGenerated) preservedManualCount += 1;
      if (!manualIntervalsByDate[b.date]) manualIntervalsByDate[b.date] = [];
      manualIntervalsByDate[b.date].push({
        start: b.startMinute,
        end: b.startMinute + b.durationMinutes,
      });
    }
  }

  const allGenerated: TimelineBlock[] = [];
  let lessonCursor = 0;
  let preTermWeeks = 0;
  let activeTermWeeks = 0;
  let examSprintWeeks = 0;
  let spacedReviewCount = 0;

  for (const mon of weekAnchors) {
    const res = generateBalancedWeekSchedule(profile, roadmaps, mon, {
      initialLessonCursor: lessonCursor,
      existingFixedIntervalsByDate: manualIntervalsByDate,
      historyBlocks: existingBlocks,
    });
    lessonCursor = res.nextLessonCursor;
    if (res.summary.phase === 'pre-term') preTermWeeks += 1;
    else if (res.summary.phase === 'exam-sprint') examSprintWeeks += 1;
    else activeTermWeeks += 1;

    // Only keep generated blocks strictly within [fromDateKey .. safeEnd]
    for (const blk of res.blocks) {
      if (blk.date >= fromDateKey && blk.date <= safeEnd) {
        allGenerated.push(blk);
        if (blk.scienceTag === 'Spaced +24h') spacedReviewCount += 1;
      }
    }
  }

  return {
    nextBlocks: [...keptBlocks, ...allGenerated].sort(
      (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
    ),
    summary: {
      totalWeeks: weekAnchors.length,
      preTermWeeks,
      activeTermWeeks,
      examSprintWeeks,
      generatedBlocksCount: allGenerated.length,
      spacedReviewCount,
      preservedManualCount,
      fromDate: fromDateKey,
      toDate: safeEnd,
    },
  };
}

export interface MovedBlockInfo {
  id: string;
  title: string;
  fromDate: string;
  toDate: string;
  toStartMinute: number;
}

export interface HangoutRescheduleResult {
  nextBlocks: TimelineBlock[];
  hangoutBlock: TimelineBlock;
  movedBlocks: MovedBlockInfo[];
  fixedConflicts: TimelineBlock[];
}

export function insertHangoutAndReschedule(
  allBlocks: TimelineBlock[],
  hangout: {
    date: string;
    title: string;
    description?: string;
    startMinute: number;
    durationMinutes: number;
  }
): HangoutRescheduleResult {
  const hStart = hangout.startMinute;
  const hEnd = hangout.startMinute + hangout.durationMinutes;

  const hangoutBlock: TimelineBlock = {
    id: createId('tb'),
    date: hangout.date,
    title: hangout.title.trim() || 'Đi chơi / Gặp gỡ bạn bè, người thân',
    description:
      hangout.description?.trim() ||
      'Kèo đi chơi ngoài dự kiến — PathFlow đã tự dời gọn các việc linh hoạt sang ngày trống.',
    startMinute: hangout.startMinute,
    durationMinutes: hangout.durationMinutes,
    category: 'social',
    priority: 'medium',
    completed: false,
  };

  const fixedConflicts: TimelineBlock[] = [];
  const toReschedule: TimelineBlock[] = [];
  const keptBlocks: TimelineBlock[] = [];

  for (const b of allBlocks) {
    if (b.date !== hangout.date) {
      keptBlocks.push(b);
      continue;
    }

    const bStart = b.startMinute;
    const bEnd = b.startMinute + b.durationMinutes;
    const isOverlapping = bStart < hEnd && hStart < bEnd;

    if (!isOverlapping) {
      keptBlocks.push(b);
      continue;
    }

    if (
      b.completed ||
      b.category === 'school' ||
      b.category === 'work' ||
      b.category === 'event' ||
      (!b.isAutoGenerated && b.category === 'personal')
    ) {
      fixedConflicts.push(b);
      keptBlocks.push(b);
    } else if (b.isAutoGenerated && (b.category === 'break' || b.category === 'personal')) {
      // Hangout replaces auto-generated routine break/personal time in that overlapping slot
      continue;
    } else {
      // Reschedulable: study, deep-focus, review, social
      toReschedule.push(b);
    }
  }

  const candidateStartTimes = [
    14 * 60,
    19 * 60 + 30,
    9 * 60,
    16 * 60,
    20 * 60,
    8 * 60,
  ];
  const workingBlocks = [...keptBlocks, hangoutBlock];
  const movedBlocks: MovedBlockInfo[] = [];

  for (const task of toReschedule) {
    let placedDate = addDays(hangout.date, 1);
    let placedStart = 19 * 60 + 30;
    let found = false;

    for (let dayOffset = 1; dayOffset <= 7 && !found; dayOffset++) {
      const candDate = addDays(hangout.date, dayOffset);
      const dayIntervals: Interval[] = workingBlocks
        .filter((wb) => wb.date === candDate)
        .map((wb) => ({
          start: wb.startMinute,
          end: wb.startMinute + wb.durationMinutes,
        }));

      for (const candStart of candidateStartTimes) {
        const candEnd = candStart + task.durationMinutes;
        if (candStart >= 6 * 60 && candEnd <= 22 * 60 + 30) {
          if (isFree(dayIntervals, candStart, candEnd, 10)) {
            placedDate = candDate;
            placedStart = candStart;
            found = true;
            break;
          }
        }
      }
    }

    const movedTask: TimelineBlock = {
      ...task,
      date: placedDate,
      startMinute: placedStart,
    };
    workingBlocks.push(movedTask);
    movedBlocks.push({
      id: task.id,
      title: task.title,
      fromDate: task.date,
      toDate: placedDate,
      toStartMinute: placedStart,
    });
  }

  return {
    nextBlocks: workingBlocks.sort(
      (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
    ),
    hangoutBlock,
    movedBlocks,
    fixedConflicts,
  };
}
