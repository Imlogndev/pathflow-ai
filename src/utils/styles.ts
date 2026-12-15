import {
  AccentColor,
  BlockCategory,
  DifficultyLevel,
  FocusStyle,
  LifePillar,
  Priority,
  UserMode,
} from '../types';

export const ACCENT_STYLES: Record<
  AccentColor,
  {
    label: string;
    dot: string;
    bgSoft: string;
    text: string;
    border: string;
    bar: string;
  }
> = {
  indigo: {
    label: 'Chàm',
    dot: 'bg-indigo-500',
    bgSoft: 'bg-indigo-50 dark:bg-indigo-500/10',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-200/80 dark:border-indigo-500/25',
    bar: 'bg-indigo-500',
  },
  emerald: {
    label: 'Ngọc lục bảo',
    dot: 'bg-emerald-500',
    bgSoft: 'bg-emerald-50 dark:bg-emerald-500/10',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200/80 dark:border-emerald-500/25',
    bar: 'bg-emerald-500',
  },
  amber: {
    label: 'Hổ phách',
    dot: 'bg-amber-500',
    bgSoft: 'bg-amber-50 dark:bg-amber-500/10',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-200/80 dark:border-amber-500/25',
    bar: 'bg-amber-500',
  },
  rose: {
    label: 'Hồng san hô',
    dot: 'bg-rose-500',
    bgSoft: 'bg-rose-50 dark:bg-rose-500/10',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-200/80 dark:border-rose-500/25',
    bar: 'bg-rose-500',
  },
  sky: {
    label: 'Xanh dương',
    dot: 'bg-sky-500',
    bgSoft: 'bg-sky-50 dark:bg-sky-500/10',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-200/80 dark:border-sky-500/25',
    bar: 'bg-sky-500',
  },
  violet: {
    label: 'Tím',
    dot: 'bg-violet-500',
    bgSoft: 'bg-violet-50 dark:bg-violet-500/10',
    text: 'text-violet-700 dark:text-violet-300',
    border: 'border-violet-200/80 dark:border-violet-500/25',
    bar: 'bg-violet-500',
  },
};

export const CATEGORY_STYLES: Record<
  BlockCategory,
  {
    label: string;
    pillar: LifePillar;
    dot: string;
    cardBg: string;
    cardBorder: string;
    accentBar: string;
    badge: string;
  }
> = {
  school: {
    label: 'Lịch cố định / Họp',
    pillar: 'study',
    dot: 'bg-blue-600',
    cardBg: 'bg-blue-50/85 dark:bg-blue-950/50',
    cardBorder: 'border-blue-200/90 dark:border-blue-500/35',
    accentBar: 'bg-blue-600',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  },
  study: {
    label: 'Học / Upskill',
    pillar: 'study',
    dot: 'bg-indigo-500',
    cardBg: 'bg-indigo-50/80 dark:bg-indigo-950/45',
    cardBorder: 'border-indigo-200/90 dark:border-indigo-500/30',
    accentBar: 'bg-indigo-500',
    badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  'deep-focus': {
    label: 'Tập trung sâu',
    pillar: 'study',
    dot: 'bg-violet-500',
    cardBg: 'bg-violet-50/80 dark:bg-violet-950/45',
    cardBorder: 'border-violet-200/90 dark:border-violet-500/30',
    accentBar: 'bg-violet-500',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  },
  review: {
    label: 'Ôn tập / Review',
    pillar: 'study',
    dot: 'bg-amber-500',
    cardBg: 'bg-amber-50/80 dark:bg-amber-950/40',
    cardBorder: 'border-amber-200/90 dark:border-amber-500/30',
    accentBar: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  work: {
    label: 'Công việc / Ca làm',
    pillar: 'income',
    dot: 'bg-sky-500',
    cardBg: 'bg-sky-50/85 dark:bg-sky-950/45',
    cardBorder: 'border-sky-200/90 dark:border-sky-500/35',
    accentBar: 'bg-sky-500',
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  },
  event: {
    label: 'Sự kiện / Job ngoài',
    pillar: 'income',
    dot: 'bg-rose-500',
    cardBg: 'bg-rose-50/85 dark:bg-rose-950/45',
    cardBorder: 'border-rose-200/90 dark:border-rose-500/35',
    accentBar: 'bg-rose-500',
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
  social: {
    label: 'Đi chơi / Hẹn hò',
    pillar: 'life',
    dot: 'bg-pink-500',
    cardBg: 'bg-pink-50/85 dark:bg-pink-950/45',
    cardBorder: 'border-pink-200/90 dark:border-pink-500/35',
    accentBar: 'bg-pink-500',
    badge: 'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-300',
  },
  personal: {
    label: 'Sinh hoạt',
    pillar: 'life',
    dot: 'bg-emerald-500',
    cardBg: 'bg-emerald-50/80 dark:bg-emerald-950/40',
    cardBorder: 'border-emerald-200/90 dark:border-emerald-500/30',
    accentBar: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  break: {
    label: 'Nghỉ ngơi',
    pillar: 'rest',
    dot: 'bg-zinc-400',
    cardBg: 'bg-zinc-100/85 dark:bg-zinc-800/65',
    cardBorder: 'border-zinc-200 dark:border-zinc-700',
    accentBar: 'bg-zinc-400',
    badge: 'bg-zinc-200/80 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300',
  },
};

export const PILLAR_META: Record<
  LifePillar,
  {
    label: string;
    description: string;
    colorBar: string;
    text: string;
    dot: string;
  }
> = {
  study: {
    label: 'Học tập & Phát triển',
    description: 'Lịch học, Deep Work, dự án & nâng cấp kỹ năng',
    colorBar: 'bg-indigo-500',
    text: 'text-indigo-600 dark:text-indigo-400',
    dot: 'bg-indigo-500',
  },
  income: {
    label: 'Công việc & Thu nhập',
    description: 'Giờ hành chính, ca làm thêm & job dự án ngoài',
    colorBar: 'bg-sky-500',
    text: 'text-sky-600 dark:text-sky-400',
    dot: 'bg-sky-500',
  },
  life: {
    label: 'Sinh hoạt',
    description: 'Ăn uống, thể dục, gia đình, bạn bè & cá nhân',
    colorBar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  rest: {
    label: 'Nghỉ ngơi',
    description: 'Ngủ trưa, giải trí & phục hồi năng lượng',
    colorBar: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-500',
  },
};

export const USER_MODE_META: Record<
  UserMode,
  {
    label: string;
    shortDesc: string;
    badge: string;
  }
> = {
  professional: {
    label: 'Người đi làm (Full-time)',
    shortDesc: 'Timeline giờ hành chính (Deep Work, họp, dự án) + cân bằng thể thao & nâng cấp kỹ năng.',
    badge: 'Công sở / Toàn thời gian',
  },
  student: {
    label: 'Sinh viên',
    shortDesc: 'Thời khóa biểu trường + ca làm thêm linh hoạt + lộ trình ôn thi & dự án.',
    badge: 'Học tập & Làm thêm',
  },
  freelancer: {
    label: 'Freelancer / Tự do',
    shortDesc: 'Chia block tập trung sâu cho khách hàng, quản trị công việc và chống quá tải.',
    badge: 'Linh hoạt / Dự án',
  },
};

export const FOCUS_STYLE_META: Record<
  FocusStyle,
  {
    label: string;
    shortDesc: string;
    recommendedShifts: string;
  }
> = {
  'study-first': {
    label: 'Ưu tiên học & phát triển',
    shortDesc: 'Dành nhiều quỹ thời gian cho học tập, nâng cấp kỹ năng hoặc dự án trọng tâm.',
    recommendedShifts: '2–3 ca/tuần · Học sâu',
  },
  balanced: {
    label: 'Cân bằng Công việc & Cuộc sống',
    shortDesc: 'Giữ hiệu suất làm việc tốt, vẫn đủ thời gian thể thao, gia đình và nghỉ ngơi.',
    recommendedShifts: 'Cân bằng 4 trụ cột',
  },
  'income-first': {
    label: 'Tăng tốc Công việc & Thu nhập',
    shortDesc: 'Tối ưu năng suất làm việc, tăng ca/dự án thêm trong ngưỡng giữ sức khoẻ.',
    recommendedShifts: 'Tối đa hiệu suất',
  },
};

export const PRIORITY_STYLES: Record<
  Priority,
  {
    label: string;
    className: string;
  }
> = {
  high: {
    label: 'Cao',
    className:
      'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/25',
  },
  medium: {
    label: 'Trung bình',
    className:
      'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25',
  },
  low: {
    label: 'Thấp',
    className:
      'bg-zinc-100 text-zinc-600 border-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
  },
};

export const DIFFICULTY_META: Record<
  DifficultyLevel,
  {
    label: string;
    shortLabel: string;
    recommendedMinutes: number;
    energyHint: string;
    weight: number;
    className: string;
  }
> = {
  hard: {
    label: 'Khó / Nặng tư duy',
    shortLabel: 'Môn khó',
    recommendedMinutes: 90,
    energyHint: 'Ưu tiên Đỉnh năng lượng · 90p Deep Focus · Tỷ trọng cao (~2x)',
    weight: 3,
    className:
      'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  },
  medium: {
    label: 'Trung bình',
    shortLabel: 'Trung bình',
    recommendedMinutes: 75,
    energyHint: 'Khung năng lượng ổn định · 60–75p · Tỷ trọng cân bằng',
    weight: 2,
    className:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  easy: {
    label: 'Dễ / Nhẹ nhàng',
    shortLabel: 'Môn nhẹ',
    recommendedMinutes: 45,
    energyHint: 'Khung nhẹ / chuyển tiếp · 45–60p · Nhường giờ vàng cho môn khó',
    weight: 1,
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
};
