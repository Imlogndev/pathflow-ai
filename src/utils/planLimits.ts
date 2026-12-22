import { AppData, PlanTier, ProPlanCode, UserAccount, UserRewardsState } from '../types';
import { getTodayKey } from './date';

export const FREE_DAILY_AI_LIMIT = 5;
export const FREE_MAX_ROADMAPS = 3;

export interface PricingTierInfo {
  id: 'free' | ProPlanCode;
  tier: PlanTier;
  name: string;
  priceLabel: string;
  amountVnd: number;
  durationDays: number;
  memoTag?: '1M' | 'HK' | '1Y' | 'WORK';
  periodLabel: string;
  badge?: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export const PRICING_TIERS: PricingTierInfo[] = [
  {
    id: 'free',
    tier: 'free',
    name: 'PathFlow Free',
    priceLabel: '0đ',
    amountVnd: 0,
    durationDays: 0,
    periodLabel: 'Miễn phí mãi mãi',
    description: 'Đủ dùng để lập lịch học, đi làm và trải nghiệm AI chuẩn khoa học.',
    features: [
      `Tối đa ${FREE_MAX_ROADMAPS} lộ trình cá nhân`,
      `${FREE_DAILY_AI_LIMIT} lượt Gemini AI Cloud / ngày`,
      'Xếp lịch tuần khoa học (Ultradian, Spaced +24h)',
      'Tìm giờ rảnh ẩn danh & Phòng Focus nhóm',
      'Đồng bộ Cloud bảo mật & dùng PWA di động',
    ],
  },
  {
    id: 'pro-monthly',
    tier: 'pro',
    name: 'Pro Sinh viên · Tháng',
    priceLabel: '29.000đ',
    amountVnd: 29000,
    durationDays: 30,
    memoTag: '1M',
    periodLabel: '/ tháng',
    description: 'Nhẹ ví như 1 ly trà sữa — phù hợp giai đoạn chạy deadline hoặc ôn thi.',
    features: [
      'Không giới hạn Lộ trình & Kho tài liệu',
      'Không giới hạn lượt Gemini AI Cloud',
      'Đẩy nhiều PDF/Slide → Lộ trình + Đề thi',
      'Flashcard Active Recall SM-2 tự động',
      'Không tự động trừ tiền gia hạn',
    ],
  },
  {
    id: 'pro-semester',
    tier: 'pro',
    name: 'Pro Sinh viên · Học Kỳ',
    priceLabel: '69.000đ',
    amountVnd: 69000,
    durationDays: 90,
    memoTag: 'HK',
    periodLabel: '/ 3 tháng (~23k/tháng)',
    badge: 'Phổ biến nhất',
    highlighted: true,
    description: 'Trọn 1 học kỳ từ tuần chạy đà, chính khóa đến nước rút ôn thi.',
    features: [
      'Toàn bộ quyền lợi PathFlow Pro trong 90 ngày',
      'Xếp lịch trọn kỳ 3 giai đoạn + Nhắc Telegram',
      'Quét ảnh TKB, giáo trình & AI Cố vấn không giới hạn',
      'Tặng kho 12 lộ trình mẫu chuẩn hóa',
      'Thanh toán 1 lần qua VietQR (tự kích hoạt 5s)',
    ],
  },
  {
    id: 'pro-yearly',
    tier: 'pro',
    name: 'Pro Sinh viên · Năm',
    priceLabel: '199.000đ',
    amountVnd: 199000,
    durationDays: 365,
    memoTag: '1Y',
    periodLabel: '/ năm (~16.5k/tháng)',
    badge: 'Tiết kiệm 43%',
    description: 'Tiết kiệm nhất cho cả năm học và phát triển kỹ năng dài hạn.',
    features: [
      '365 ngày sử dụng toàn bộ tính năng Pro',
      'Không giới hạn AI tạo lộ trình, Quiz & Flashcard',
      'Xuất lịch & đồng bộ đa thiết bị không giới hạn',
      'Ưu tiên trải nghiệm các tính năng AI mới sớm nhất',
    ],
  },
  {
    id: 'pro-work',
    tier: 'pro',
    name: 'Pro Đi làm / Freelancer',
    priceLabel: '59.000đ',
    amountVnd: 59000,
    durationDays: 30,
    memoTag: 'WORK',
    periodLabel: '/ tháng',
    badge: 'Deep Work',
    description: 'Thiết kế riêng cho người đi làm tối ưu KPI, Deep Work & cân bằng cuộc sống.',
    features: [
      'Mở khóa model tư duy sâu AI (gemini-4-argon)',
      'Lập kế hoạch OKR/KPI & đa dự án không giới hạn',
      'Đồng bộ Google Calendar & Nhắc lịch Telegram sáng',
      'Hỗ trợ ưu tiên & huy hiệu Pro trên hồ sơ',
    ],
  },
];

export function parseVietQrTransferMemo(
  rawMemo: string,
  amountVnd: number
): {
  planCode: ProPlanCode;
  username: string;
  durationDays: number;
  expectedAmount: number;
  sufficient: boolean;
} | null {
  const upper = rawMemo.toUpperCase();
  const m = upper.match(/PATHFLOW\s+(HK|1M|1Y|WORK)\s+([A-Z0-9._-]+)/);
  if (!m) return null;
  const tag = m[1] as 'HK' | '1M' | '1Y' | 'WORK';
  const username = m[2].toLowerCase();
  const tier = PRICING_TIERS.find((t) => t.memoTag === tag);
  if (!tier || tier.id === 'free') return null;
  return {
    planCode: tier.id,
    username,
    durationDays: tier.durationDays,
    expectedAmount: tier.amountVnd,
    sufficient: amountVnd >= tier.amountVnd,
  };
}

export const SCHOOL_STANDARD_PRESETS = [
  {
    label: 'Hệ tín chỉ Đại học (Thực hành + Thi tổng kết)',
    value: 'Bài tập thực hành + Kiểm tra giữa kỳ + Thi tổng kết cuối kỳ theo hệ tín chỉ',
  },
  {
    label: 'Đồ án / Nghiên cứu / Tự luận & Vấn đáp',
    value: 'Tiểu luận, bài tập lớn/đồ án nhóm và thi tự luận hoặc vấn đáp cuối kỳ',
  },
  {
    label: 'Chứng chỉ Quốc tế (Ngoại ngữ / Chuyên môn)',
    value: 'Luyện kỹ năng trọng tâm và làm bài thi thử bấm giờ theo chuẩn chứng chỉ',
  },
  {
    label: 'Người đi làm (OKR / KPI Quý & Dự án thực tế)',
    value: 'Hoàn thành KPI/OKR theo tuần, Deep Work dự án và nâng cấp kỹ năng chuyên môn',
  },
];

export function isAdminOrTesterAccount(
  account?: UserAccount | null,
  rewards?: UserRewardsState | null
): boolean {
  if (!account) return false;
  if (account.role === 'admin') return true;
  if (rewards?.isTester) return true;
  const u = (account.username || '').trim().toLowerCase();
  return u === 'tester' || u === 'qa' || u === 'admin' || u.startsWith('tester_') || u.startsWith('qa_');
}

export function isAccountPro(account: UserAccount, rewards?: UserRewardsState | null): boolean {
  if (isAdminOrTesterAccount(account, rewards)) return true;
  if (account.planTier !== 'pro') return false;
  if (!account.planExpiresAt) return true;
  return account.planExpiresAt >= getTodayKey();
}

export function getAiQuotaStatus(account: UserAccount, data: AppData): {
  isPro: boolean;
  usedToday: number;
  limit: number | null;
  remaining: number | null;
  canUseServerAi: boolean;
} {
  const isPro = isAccountPro(account, data.rewards);
  const today = getTodayKey();
  const usedToday = data.aiUsage?.date === today ? data.aiUsage.count : 0;

  if (isPro) {
    return {
      isPro: true,
      usedToday,
      limit: null,
      remaining: null,
      canUseServerAi: true,
    };
  }

  // If user brought their own personal Gemini API key, don't block them!
  const hasOwnKey = Boolean(data.aiSettings.geminiApiKey.trim());
  const remaining = Math.max(0, FREE_DAILY_AI_LIMIT - usedToday);
  return {
    isPro: false,
    usedToday,
    limit: FREE_DAILY_AI_LIMIT,
    remaining,
    canUseServerAi: hasOwnKey || remaining > 0,
  };
}

export function incrementLocalAiUsage(data: AppData): AppData {
  const today = getTodayKey();
  const prevCount = data.aiUsage?.date === today ? data.aiUsage.count : 0;
  return {
    ...data,
    aiUsage: {
      date: today,
      count: prevCount + 1,
    },
  };
}
