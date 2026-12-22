import {
  RewardItem,
  TimelineBlock,
  UserRewardsState,
} from '../types';
import { addDays, createId, getTodayKey } from './date';

export const DEFAULT_REWARD_CATALOG: RewardItem[] = [
  {
    id: 'rw_coffee',
    title: 'Tự thưởng 1 ly cà phê / trà sữa yêu thích',
    description: 'Phần thưởng nhỏ sau vài phiên tập trung chất lượng.',
    costPoints: 100,
    category: 'treat',
    emoji: '🧋',
    durationMinutes: 45,
  },
  {
    id: 'rw_movie',
    title: 'Xem phim / Chơi game / Giải trí thả ga 2 tiếng',
    description: 'Thư giãn hoàn toàn không áy náy vì bạn đã hoàn thành mục tiêu!',
    costPoints: 180,
    category: 'fun',
    emoji: '🎬',
    durationMinutes: 120,
  },
  {
    id: 'rw_hangout',
    title: 'Đi ăn ngon / Hẹn hò cùng bạn bè hoặc người thân',
    description: 'Nạp đầy năng lượng xã hội sau 1 tuần giữ nhịp tốt.',
    costPoints: 250,
    category: 'fun',
    emoji: '🍜',
    durationMinutes: 150,
  },
  {
    id: 'rw_dayoff',
    title: 'Nửa ngày nghỉ xả hơi hoàn toàn (Guilt-Free Break)',
    description: 'Tắt toàn bộ việc học/làm, ngủ nướng, đọc truyện hoặc đi dạo.',
    costPoints: 350,
    category: 'rest',
    emoji: '🌿',
    durationMinutes: 240,
  },
  {
    id: 'rw_gift',
    title: 'Mua 1 món đồ, cuốn sách hoặc phụ kiện yêu thích',
    description: 'Phần thưởng xứng đáng khi hoàn thành 1 giai đoạn/lộ trình lớn.',
    costPoints: 600,
    category: 'shopping',
    emoji: '🎁',
  },
];

export function getDefaultRewardsState(): UserRewardsState {
  return {
    points: 0,
    totalEarned: 0,
    streakDays: 0,
    catalog: DEFAULT_REWARD_CATALOG.map((item) => ({ ...item })),
    history: [],
  };
}

export function ensureRewardsState(raw?: UserRewardsState): UserRewardsState {
  if (!raw) return getDefaultRewardsState();
  return {
    points: typeof raw.points === 'number' ? raw.points : 0,
    totalEarned: typeof raw.totalEarned === 'number' ? raw.totalEarned : 0,
    streakDays: typeof raw.streakDays === 'number' ? raw.streakDays : 0,
    lastActiveDate: raw.lastActiveDate,
    unlockedAllGarden: raw.unlockedAllGarden,
    unlockedItems: Array.isArray(raw.unlockedItems)
      ? Array.from(new Set(raw.unlockedItems.filter((x): x is string => typeof x === 'string')))
      : [],
    isTester: raw.isTester,
    catalog:
      Array.isArray(raw.catalog) && raw.catalog.length > 0
        ? raw.catalog
        : DEFAULT_REWARD_CATALOG.map((item) => ({ ...item })),
    history: Array.isArray(raw.history) ? raw.history : [],
  };
}

export function calculateBlockPoints(block: TimelineBlock): number {
  let base = block.durationMinutes >= 90 ? 35 : block.durationMinutes >= 60 ? 25 : 15;
  if (block.category === 'deep-focus' || block.category === 'review') base += 10;
  if (block.priority === 'high') base += 5;
  return base;
}

export function getLevelInfo(totalEarned: number): {
  level: number;
  title: string;
  currentXpInLevel: number;
  xpForNextLevel: number;
  percent: number;
} {
  const xpPerLevel = 250;
  const level = Math.floor(totalEarned / xpPerLevel) + 1;
  const currentXpInLevel = totalEarned % xpPerLevel;
  const percent = Math.round((currentXpInLevel / xpPerLevel) * 100);

  const titles = [
    'Người khởi hành',
    'Người giữ nhịp',
    'Kiến trúc sư thời gian',
    'Bậc thầy tập trung',
    'Chuyên gia cân bằng',
    'Huyền thoại PathFlow',
  ];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];
  return {
    level,
    title,
    currentXpInLevel,
    xpForNextLevel: xpPerLevel,
    percent,
  };
}

export function awardPoints(
  rawState: UserRewardsState | undefined,
  points: number,
  reasonTitle: string
): { nextState: UserRewardsState; streakBonus: number } {
  const state = ensureRewardsState(rawState);
  const today = getTodayKey();
  const yesterday = addDays(today, -1);

  let nextStreak = state.streakDays;
  let streakBonus = 0;

  if (state.lastActiveDate !== today) {
    if (state.lastActiveDate === yesterday) {
      nextStreak = state.streakDays + 1;
    } else {
      nextStreak = 1;
    }
    if (nextStreak >= 2) {
      streakBonus = Math.min(50, nextStreak * 10);
    }
  }

  const totalAdd = points + streakBonus;
  const newEntries = [
    {
      id: createId('rwh'),
      type: 'earn' as const,
      title:
        streakBonus > 0
          ? `${reasonTitle} (+${streakBonus}đ thưởng chuỗi ${nextStreak} ngày)`
          : reasonTitle,
      points: totalAdd,
      createdAt: new Date().toISOString(),
    },
    ...state.history,
  ].slice(0, 60);

  return {
    streakBonus,
    nextState: {
      ...state,
      points: state.points + totalAdd,
      totalEarned: state.totalEarned + totalAdd,
      streakDays: nextStreak,
      lastActiveDate: today,
      history: newEntries,
    },
  };
}

export function redeemReward(
  rawState: UserRewardsState | undefined,
  reward: RewardItem
): { ok: true; nextState: UserRewardsState } | { ok: false; error: string } {
  const state = ensureRewardsState(rawState);
  if (state.points < reward.costPoints) {
    return {
      ok: false,
      error: `Bạn cần thêm ${reward.costPoints - state.points} điểm để đổi "${reward.title}".`,
    };
  }

  return {
    ok: true,
    nextState: {
      ...state,
      points: state.points - reward.costPoints,
      history: [
        {
          id: createId('rwh'),
          type: 'redeem' as const,
          title: `Đổi thưởng: ${reward.emoji} ${reward.title}`,
          points: -reward.costPoints,
          createdAt: new Date().toISOString(),
        },
        ...state.history,
      ].slice(0, 60),
    },
  };
}
