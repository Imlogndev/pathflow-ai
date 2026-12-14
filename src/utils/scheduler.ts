import {
  LessonItem,
  LifePillar,
  Roadmap,
  TimelineBlock,
  UserLifestyleProfile,
  WorkShiftTemplate,
} from '../types';
import {
  addDays,
  createId,
  getDayOfWeek,
  getWeekDates,
  getWeekOfMonth,
} from './date';
import { CATEGORY_STYLES } from './styles';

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
      `Tổng giờ làm việc & sự kiện đang khá cao (${incomeHours}g/tuần), dễ gây quá tải khi kết hợp học 5 môn.`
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
  summary: {
    shiftsCount: number;
    classesCount: number;
    studyBlocksCount: number;
    monthlyEventsTriggered: string[];
  };
}

export function generateBalancedWeekSchedule(
  profile: UserLifestyleProfile,
  roadmaps: Roadmap[],
  centerDateKey: string,
  options?: { forceIncludeMonthlyEvent?: boolean }
): GenerateWeekResult {
  const weekDates = getWeekDates(centerDateKey);
  const generated: TimelineBlock[] = [];
  const dayOccupied: Record<string, Interval[]> = {};
  const dayHasBigEvent: Record<string, boolean> = {};
  const dayHasEarlyClassNextDay: Record<string, boolean> = {};

  for (const dk of weekDates) {
    dayOccupied[dk] = [];
    dayHasBigEvent[dk] = false;
  }

  // Pre-compute whether next day has an early morning class (< 08:30)
  for (let i = 0; i < weekDates.length; i++) {
    const nextDow = (getDayOfWeek(weekDates[i]) + 1) % 7;
    dayHasEarlyClassNextDay[weekDates[i]] = profile.fixedWeeklyEvents.some(
      (ev) => ev.dayOfWeek === nextDow && ev.startMinute < 8 * 60 + 30
    );
  }

  let classesCount = 0;
  const monthlyEventsTriggered: string[] = [];

  // 1. Place Fixed Weekly Events (e.g., School classes)
  for (const dk of weekDates) {
    const dow = getDayOfWeek(dk);
    const fixedToday = profile.fixedWeeklyEvents.filter((ev) => ev.dayOfWeek === dow);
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
      classesCount += 1;
    }
  }

  // 2. Place Monthly Recurring Events (e.g., Garena Liên Quân on mid-month Sunday)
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

  // Prepare uncompleted roadmap tasks / lessons queue (works for both study & work KPIs/projects!)
  const lessonQueue: {
    roadmap: Roadmap;
    milestoneId: string;
    lesson: LessonItem;
  }[] = [];
  for (const rm of roadmaps) {
    for (const ms of rm.milestones) {
      for (const ls of ms.lessons) {
        if (!ls.completed) {
          lessonQueue.push({ roadmap: rm, milestoneId: ms.id, lesson: ls });
        }
      }
    }
  }
  let lessonCursor = 0;
  let studyBlocksCount = 0;

  const pickNextLesson = () => {
    if (lessonQueue.length === 0) return null;
    const item = lessonQueue[lessonCursor % lessonQueue.length];
    lessonCursor += 1;
    return item;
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
      summary: {
        shiftsCount,
        classesCount,
        studyBlocksCount,
        monthlyEventsTriggered,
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
    if (dayHasBigEvent[dk]) continue; // Never overload a day that already has a big event like 10h Garena tournament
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

      // If next day is a big event (e.g., Saturday evening before Garena Sunday), avoid late shift
      const idx = weekDates.indexOf(dk);
      if (idx >= 0 && idx < weekDates.length - 1 && dayHasBigEvent[weekDates[idx + 1]]) {
        if (isEveningShift) score -= 25;
      }

      candidates.push({ date: dk, shift, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const selectedShiftDays = new Set<string>();
  const targetShifts = Math.max(0, profile.targetShiftsPerWeek);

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

    // Special prep/rest for big event day (e.g., Garena Sunday 12:00-22:00)
    if (hasBigEvent) {
      if (isFree(occ, 8 * 60 + 30, 10 * 60)) {
        generated.push({
          id: createId('tb'),
          date: dk,
          title: 'Ngủ đủ giấc & chuẩn bị hậu cần sự kiện',
          description: 'Kiểm tra thiết bị, lịch trình và ăn sáng đầy đủ trước giờ tổ chức giải.',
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

    // Lunch & midday recovery rest (12:00 - 13:15)
    if (isFree(occ, 12 * 60, 13 * 60 + 15)) {
      generated.push({
        id: createId('tb'),
        date: dk,
        title: 'Ăn trưa & ngủ trưa phục hồi',
        description: 'Nghỉ ngắn 20–30 phút giúp não nạp lại năng lượng cho buổi chiều.',
        startMinute: 12 * 60,
        durationMinutes: 75,
        category: 'break',
        priority: 'medium',
        completed: false,
        isAutoGenerated: true,
      });
      occ.push({ start: 12 * 60, end: 13 * 60 + 15 });
    }

    // Realistic 70% Rule: 1 solid 90m focused block/day (only allow a 2nd short 60m review on Tue/Thu if study-first)
    const studyTargetForDay =
      profile.focusStyle === 'study-first' && (dow === 2 || dow === 4) ? 2 : 1;

    const studyWindows: { start: number; duration: number; cat: 'deep-focus' | 'study' | 'review' }[] = [
      { start: 14 * 60, duration: 90, cat: 'deep-focus' },
      { start: 9 * 60, duration: 90, cat: 'deep-focus' },
      { start: 19 * 60 + 30, duration: 75, cat: 'study' },
      { start: 7 * 60 + 30, duration: 75, cat: 'review' },
      { start: 16 * 60 + 15, duration: 60, cat: 'review' },
    ];

    let placedStudyToday = 0;
    for (const win of studyWindows) {
      if (placedStudyToday >= studyTargetForDay) break;
      if (isFree(occ, win.start, win.start + win.duration, 10)) {
        const picked = pickNextLesson();
        generated.push({
          id: createId('tb'),
          date: dk,
          title: picked ? `Tự học: ${picked.lesson.title}` : 'Tự học & làm bài tập trọng tâm',
          description: picked
            ? `Gắn từ lộ trình "${picked.roadmap.title}".`
            : 'Ôn lại kiến thức đã học trên lớp và chuẩn bị bài cho ngày mai.',
          startMinute: win.start,
          durationMinutes: win.duration,
          category: win.cat,
          priority: picked?.lesson.priority ?? 'high',
          completed: false,
          isAutoGenerated: true,
          linkedRoadmapId: picked?.roadmap.id,
          linkedMilestoneId: picked?.milestoneId,
          linkedLessonId: picked?.lesson.id,
        });
        occ.push({ start: win.start, end: win.start + win.duration });
        placedStudyToday += 1;
        studyBlocksCount += 1;
      }
    }

    // Exercise / Personal only on Mon/Wed/Fri (leave Tue/Thu evenings open white space for friends & spontaneous plans!)
    if ((dow === 1 || dow === 3 || dow === 5) && isFree(occ, 17 * 60 + 15, 18 * 60 + 30)) {
      generated.push({
        id: createId('tb'),
        date: dk,
        title: 'Thể dục, tắm rửa & ăn tối',
        description: 'Vận động nhẹ 30 phút giúp giải tỏa căng thẳng và ngủ sâu hơn.',
        startMinute: 17 * 60 + 15,
        durationMinutes: 75,
        category: 'personal',
        priority: 'medium',
        completed: false,
        isAutoGenerated: true,
      });
      occ.push({ start: 17 * 60 + 15, end: 18 * 60 + 30 });
    }

    // Protected Social Hangout slot on weekend (Saturday evening or Sunday afternoon if free)
    if (dow === 6 && isFree(occ, 18 * 60 + 30, 21 * 60 + 30)) {
      generated.push({
        id: createId('tb'),
        date: dk,
        title: 'Đi chơi / Hẹn hò cùng bạn bè, người yêu hoặc gia đình',
        description: 'Thời gian nạp lại năng lượng xã hội — cứ vui hết mình, không lo trễ bài!',
        startMinute: 18 * 60 + 30,
        durationMinutes: 180,
        category: 'social',
        priority: 'medium',
        completed: false,
        isAutoGenerated: true,
      });
      occ.push({ start: 18 * 60 + 30, end: 21 * 60 + 30 });
    } else if (dow === 0 && isFree(occ, 16 * 60, 18 * 60 + 30)) {
      generated.push({
        id: createId('tb'),
        date: dk,
        title: 'Đi chơi / Gặp gỡ người thân, bạn bè hoặc hẹn hò',
        description: 'Thời gian nạp lại năng lượng xã hội — cứ vui hết mình, không lo trễ bài!',
        startMinute: 16 * 60,
        durationMinutes: 150,
        category: 'social',
        priority: 'medium',
        completed: false,
        isAutoGenerated: true,
      });
      occ.push({ start: 16 * 60, end: 18 * 60 + 30 });
    }
  }

  return {
    blocks: generated.sort(
      (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
    ),
    summary: {
      shiftsCount,
      classesCount,
      studyBlocksCount,
      monthlyEventsTriggered,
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

    if (b.category === 'school' || b.category === 'work' || b.category === 'event') {
      fixedConflicts.push(b);
      keptBlocks.push(b);
    } else if (b.category === 'break' || b.category === 'personal') {
      // Hangout replaces routine break/personal time in that overlapping slot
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

    for (let dayOffset = 1; dayOffset <= 4 && !found; dayOffset++) {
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
