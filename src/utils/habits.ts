import {
  Chronotype,
  TimelineBlock,
  UserHabitProfile,
  UserLifestyleProfile,
} from '../types';

export const DEFAULT_HABIT_PROFILE: UserHabitProfile = {
  chronotype: 'day-balanced',
  preferredStudyPeriod: 'auto',
  exerciseDays: [1, 3, 5],
  exerciseTimeMinute: 17 * 60 + 30,
  preferredSocialDays: [6, 0],
  maxDailyFocusHours: 3,
  autoAdaptFromHistory: true,
};

export const CHRONOTYPE_META: Record<
  Chronotype,
  {
    label: string;
    tagline: string;
    peakWindows: { start: number; label: string }[];
  }
> = {
  'early-bird': {
    label: 'Chim sớm (Tỉnh táo buổi sáng)',
    tagline: 'Hiệu suất cao nhất 06:30–11:00 · Ưu tiên học/làm khó vào sáng sớm, tối nghỉ sớm',
    peakWindows: [
      { start: 6 * 60 + 30, label: 'Sáng sớm (06:30)' },
      { start: 9 * 60, label: 'Giữa sáng (09:00)' },
      { start: 14 * 60, label: 'Đầu chiều (14:00)' },
      { start: 16 * 60, label: 'Cuối chiều (16:00)' },
    ],
  },
  'day-balanced': {
    label: 'Cân bằng ban ngày',
    tagline: 'Hiệu suất ổn định 08:30–11:30 & 14:15–17:00 · Buổi tối linh hoạt nhẹ nhàng',
    peakWindows: [
      { start: 9 * 60, label: 'Sáng (09:00)' },
      { start: 14 * 60 + 15, label: 'Chiều sau nghỉ trưa (14:15)' },
      { start: 19 * 60 + 30, label: 'Buổi tối (19:30)' },
      { start: 7 * 60 + 30, label: 'Đầu sáng (07:30)' },
    ],
  },
  'night-owl': {
    label: 'Cú đêm tập trung chiều tối',
    tagline: 'Tỉnh táo dần từ chiều đến tối 14:30–22:30 · Tránh ép học nặng sáng sớm',
    peakWindows: [
      { start: 19 * 60 + 30, label: 'Tối tập trung (19:30)' },
      { start: 14 * 60 + 30, label: 'Chiều sâu (14:30)' },
      { start: 21 * 60, label: 'Tối muộn nhẹ (21:00)' },
      { start: 10 * 60, label: 'Cuối sáng (10:00)' },
    ],
  },
};

export function getEffectiveHabits(profile: UserLifestyleProfile): UserHabitProfile {
  return {
    ...DEFAULT_HABIT_PROFILE,
    ...(profile.habits ?? {}),
  };
}

export interface LearnedHabitInsights {
  bestPeriod: 'morning' | 'afternoon' | 'evening' | null;
  bestPeriodLabel: string;
  completionByPeriod: {
    morning: { done: number; total: number; rate: number };
    afternoon: { done: number; total: number; rate: number };
    evening: { done: number; total: number; rate: number };
  };
  summary: string;
}

/**
 * Learns from the user's real completion history across TimelineBlocks so the scheduler
 * automatically places future study/focus blocks in the time window where THIS user
 * actually completes tasks most reliably.
 */
export function analyzeUserCompletionHabits(
  blocks: TimelineBlock[]
): LearnedHabitInsights {
  const buckets = {
    morning: { done: 0, total: 0 },
    afternoon: { done: 0, total: 0 },
    evening: { done: 0, total: 0 },
  };

  for (const b of blocks) {
    if (b.category !== 'study' && b.category !== 'deep-focus' && b.category !== 'review') {
      continue;
    }
    const key =
      b.startMinute < 12 * 60
        ? 'morning'
        : b.startMinute < 18 * 60
        ? 'afternoon'
        : 'evening';
    buckets[key].total += 1;
    if (b.completed) buckets[key].done += 1;
  }

  const withRate = (k: 'morning' | 'afternoon' | 'evening') => ({
    done: buckets[k].done,
    total: buckets[k].total,
    rate:
      buckets[k].total > 0 ? Math.round((buckets[k].done / buckets[k].total) * 100) : 0,
  });

  const stats = {
    morning: withRate('morning'),
    afternoon: withRate('afternoon'),
    evening: withRate('evening'),
  };

  const candidates = (['morning', 'afternoon', 'evening'] as const).filter(
    (k) => stats[k].done >= 2
  );
  candidates.sort((a, b) => stats[b].rate - stats[a].rate || stats[b].done - stats[a].done);

  const bestPeriod = candidates[0] ?? null;
  const labelMap = {
    morning: 'Buổi sáng (06:00–12:00)',
    afternoon: 'Buổi chiều (12:00–18:00)',
    evening: 'Buổi tối (18:00–23:00)',
  };

  const bestPeriodLabel = bestPeriod
    ? `${labelMap[bestPeriod]} (${stats[bestPeriod].rate}% hoàn thành)`
    : 'Đang học từ thói quen của bạn';

  const summary = bestPeriod
    ? `Dữ liệu thực tế cho thấy bạn hoàn thành việc tốt nhất vào ${labelMap[bestPeriod]} (${stats[bestPeriod].done}/${stats[bestPeriod].total} phiên). Hệ thống sẽ tự ưu tiên khung giờ này khi xếp lịch mới.`
    : 'Hãy tick hoàn thành vài khung giờ trên Timeline — PathFlow sẽ tự nhận diện khung giờ vàng của riêng bạn và tối ưu lịch theo đúng thói quen thật.';

  return {
    bestPeriod,
    bestPeriodLabel,
    completionByPeriod: stats,
    summary,
  };
}

export function getHabitOrderedStudyWindows(
  profile: UserLifestyleProfile,
  primaryDuration: number,
  historyBlocks?: TimelineBlock[]
): { start: number; duration: number; cat: 'deep-focus' | 'study' | 'review' }[] {
  const habits = getEffectiveHabits(profile);
  const learned =
    habits.autoAdaptFromHistory && historyBlocks
      ? analyzeUserCompletionHabits(historyBlocks).bestPeriod
      : null;

  const preferred =
    habits.preferredStudyPeriod !== 'auto'
      ? habits.preferredStudyPeriod
      : learned;

  const morningWins: { start: number; duration: number; cat: 'deep-focus' | 'study' | 'review' }[] =
    habits.chronotype === 'early-bird'
      ? [
          { start: 6 * 60 + 30, duration: primaryDuration, cat: 'deep-focus' },
          { start: 9 * 60, duration: primaryDuration, cat: 'deep-focus' },
        ]
      : [
          { start: 9 * 60, duration: primaryDuration, cat: 'deep-focus' },
          { start: 7 * 60 + 30, duration: Math.min(75, primaryDuration), cat: 'review' },
        ];

  const afternoonWins: { start: number; duration: number; cat: 'deep-focus' | 'study' | 'review' }[] = [
    { start: 14 * 60 + 15, duration: primaryDuration, cat: 'deep-focus' },
    { start: 16 * 60 + 15, duration: 60, cat: 'review' },
  ];

  const eveningWins: { start: number; duration: number; cat: 'deep-focus' | 'study' | 'review' }[] = [
    { start: 19 * 60 + 30, duration: Math.min(90, primaryDuration), cat: 'study' },
    { start: 21 * 60, duration: 60, cat: 'review' },
  ];

  if (preferred === 'morning') return [...morningWins, ...afternoonWins, ...eveningWins];
  if (preferred === 'afternoon') return [...afternoonWins, ...morningWins, ...eveningWins];
  if (preferred === 'evening' || habits.chronotype === 'night-owl') {
    return [...eveningWins, ...afternoonWins, ...morningWins];
  }
  if (habits.chronotype === 'early-bird') {
    return [...morningWins, ...afternoonWins, ...eveningWins];
  }
  return [...morningWins, ...afternoonWins, ...eveningWins];
}
