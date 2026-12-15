import { AppData, PlanTier, UserAccount } from '../types';
import { getTodayKey } from './date';

export const FREE_DAILY_AI_LIMIT = 5;
export const FREE_MAX_ROADMAPS = 3;

export interface PricingTierInfo {
  id: 'free' | 'pro-monthly' | 'pro-semester';
  tier: PlanTier;
  name: string;
  priceLabel: string;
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
    periodLabel: 'Miễn phí mãi mãi',
    description: 'Đủ dùng để lập lịch học, đi làm và trải nghiệm AI chuẩn khoa học.',
    features: [
      `Tối đa ${FREE_MAX_ROADMAPS} lộ trình cá nhân`,
      `${FREE_DAILY_AI_LIMIT} lượt Gemini AI Cloud / ngày`,
      'Xếp lịch cả kỳ (Ultradian, Spaced +24h, Quy tắc 70%)',
      'Xuất Google/Apple Calendar (.ics) & Chia sẻ Weekly Wrapped',
      'Đồng bộ Cloud bảo mật & dùng PWA trên điện thoại',
    ],
  },
  {
    id: 'pro-monthly',
    tier: 'pro',
    name: 'PathFlow Pro · Tháng',
    priceLabel: '29.000đ',
    periodLabel: '/ tháng',
    description: 'Linh hoạt cho người đi làm hoặc giai đoạn chạy deadline/ôn thi.',
    features: [
      'Không giới hạn số lượng Lộ trình & Tài liệu',
      'Không giới hạn lượt Gemini AI Cloud hằng ngày',
      'Mở khóa model tư duy sâu (gemini-4-argon)',
      'AI tự tạo Flashcard Active Recall từ ghi chú/slide',
      'Ưu tiên hỗ trợ & huy hiệu Pro trên hồ sơ',
    ],
  },
  {
    id: 'pro-semester',
    tier: 'pro',
    name: 'PathFlow Pro · Gói Học Kỳ',
    priceLabel: '89.000đ',
    periodLabel: '/ 4 tháng (~22k/tháng)',
    badge: 'Phổ biến nhất · Tiết kiệm 24%',
    highlighted: true,
    description: 'Thiết kế riêng cho 1 học kỳ đại học trọn vẹn (từ chạy đà tới thi cuối kỳ).',
    features: [
      'Toàn bộ quyền lợi của PathFlow Pro trong 4 tháng',
      'Quét ảnh TKB, giáo trình & AI Cố vấn không giới hạn',
      'Tạo bộ đề Active Recall & ôn tập theo chuẩn từng trường',
      'Thanh toán 1 lần qua VietQR (không tự động trừ tiền)',
      'Tặng kho mẫu lộ trình học & làm việc chuẩn hóa',
    ],
  },
];

export const SCHOOL_STANDARD_PRESETS = [
  {
    label: 'Chuẩn thực hành PE + Trắc nghiệm FE (Hệ tín chỉ/Công nghệ)',
    value: 'Thi thực hành PE bấm giờ + Trắc nghiệm lý thuyết FE + Assignment nhóm',
  },
  {
    label: 'Chuẩn Đại học công lập (Giữa kỳ + Tự luận/Đồ án Cuối kỳ)',
    value: 'Kiểm tra giữa kỳ + Bài tập lớn/Đồ án + Thi tự luận/vấn đáp cuối kỳ',
  },
  {
    label: 'Chuẩn Chứng chỉ Quốc tế (IELTS / TOEIC / AWS / JLPT)',
    value: 'Luyện 4 kỹ năng & Mock Test chuẩn đề thi quốc tế bấm giờ',
  },
  {
    label: 'Chuẩn Người đi làm (OKR / KPI Quý & Dự án thực tế)',
    value: 'Hoàn thành KPI/OKR theo tuần, Deep Work dự án và nâng cấp kỹ năng chuyên môn',
  },
];

export function isAccountPro(account: UserAccount): boolean {
  if (account.role === 'admin') return true;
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
  const isPro = isAccountPro(account);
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
