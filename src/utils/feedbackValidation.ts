export type FeedbackCategory = 'bug' | 'feature' | 'ux' | 'other';
export type FeedbackMood = 'love' | 'good' | 'confused' | 'frustrated';
export type FeedbackStatus = 'new' | 'reviewing' | 'resolved';
export type FeedbackViewport = 'mobile' | 'desktop';

export interface FeedbackSubmitInput {
  category: FeedbackCategory;
  mood: FeedbackMood;
  message: string;
  contact?: string;
  pageTab?: string;
  viewport?: FeedbackViewport;
}

export interface SanitizedFeedbackPayload {
  category: FeedbackCategory;
  mood: FeedbackMood;
  message: string;
  contact: string | null;
  page_tab: string;
  viewport: FeedbackViewport;
}

export interface UserFeedbackRecord {
  id: string;
  category: FeedbackCategory;
  mood: FeedbackMood;
  message: string;
  contact: string | null;
  page_tab: string;
  viewport: FeedbackViewport;
  user_id: string | null;
  status: FeedbackStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export const FEEDBACK_MIN_LENGTH = 5;
export const FEEDBACK_MAX_LENGTH = 1000;
export const FEEDBACK_CONTACT_MAX_LENGTH = 120;
export const FEEDBACK_PAGE_TAB_MAX_LENGTH = 48;

export const VALID_FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = [
  'bug',
  'feature',
  'ux',
  'other',
];

export const VALID_FEEDBACK_MOODS: readonly FeedbackMood[] = [
  'love',
  'good',
  'confused',
  'frustrated',
];

export const FEEDBACK_CATEGORIES: {
  id: FeedbackCategory;
  emoji: string;
  label: string;
  placeholder: string;
}[] = [
  {
    id: 'bug',
    emoji: '🐛',
    label: 'Báo lỗi',
    placeholder: 'Bạn gặp lỗi ở màn hình nào, bấm nút gì thì xảy ra? Mô tả ngắn giúp mình sửa nhanh nhất nhé...',
  },
  {
    id: 'feature',
    emoji: '💡',
    label: 'Góp ý tính năng',
    placeholder: 'Bạn muốn PathFlow có thêm tính năng hoặc cải tiến gì để học tập thuận tiện hơn?',
  },
  {
    id: 'ux',
    emoji: '🎨',
    label: 'Khó dùng / Giao diện',
    placeholder: 'Chỗ nào làm bạn thấy rối, khó tìm nút hoặc hiển thị chưa đẹp trên điện thoại/máy tính?',
  },
  {
    id: 'other',
    emoji: '💬',
    label: 'Khác',
    placeholder: 'Chia sẻ bất kỳ cảm nhận hoặc câu hỏi nào của bạn cho đội ngũ PathFlow...',
  },
];

export const FEEDBACK_MOODS: {
  id: FeedbackMood;
  emoji: string;
  label: string;
}[] = [
  { id: 'love', emoji: '😍', label: 'Rất thích' },
  { id: 'good', emoji: '🙂', label: 'Ổn áp' },
  { id: 'confused', emoji: '🤔', label: 'Hơi rối' },
  { id: 'frustrated', emoji: '😣', label: 'Gặp lỗi' },
];

export const FEEDBACK_STATUS_META: Record<
  FeedbackStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: 'Mới',
    badgeClass:
      'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  reviewing: {
    label: 'Đang xem',
    badgeClass:
      'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  },
  resolved: {
    label: 'Đã xử lý',
    badgeClass:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
};

export function sanitizePageTab(raw: unknown): string {
  if (typeof raw !== 'string') return 'unknown';
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, FEEDBACK_PAGE_TAB_MAX_LENGTH);
  return cleaned || 'unknown';
}

export function sanitizeViewport(raw: unknown): FeedbackViewport {
  return raw === 'mobile' ? 'mobile' : 'desktop';
}

/**
 * Strictly validates and strips all unexpected fields (Zero PII leak:
 * schedules, PDFs, notes, emails outside optional contact are dropped).
 */
export function validateAndSanitizeFeedback(
  raw: unknown
): { ok: true; data: SanitizedFeedbackPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Dữ liệu góp ý không hợp lệ.' };
  }

  const input = raw as Record<string, unknown>;

  const category = String(input.category ?? '').trim() as FeedbackCategory;
  if (!VALID_FEEDBACK_CATEGORIES.includes(category)) {
    return { ok: false, error: 'Vui lòng chọn loại góp ý hợp lệ.' };
  }

  const moodRaw = String(input.mood ?? 'good').trim() as FeedbackMood;
  const mood: FeedbackMood = VALID_FEEDBACK_MOODS.includes(moodRaw) ? moodRaw : 'good';

  const message = typeof input.message === 'string' ? input.message.trim() : '';
  if (message.length < FEEDBACK_MIN_LENGTH) {
    return {
      ok: false,
      error: `Nội dung cần tối thiểu ${FEEDBACK_MIN_LENGTH} ký tự để đội ngũ hiểu rõ vấn đề.`,
    };
  }
  if (message.length > FEEDBACK_MAX_LENGTH) {
    return {
      ok: false,
      error: `Nội dung tối đa ${FEEDBACK_MAX_LENGTH} ký tự.`,
    };
  }

  const rawContact = typeof input.contact === 'string' ? input.contact.trim() : '';
  if (rawContact.length > FEEDBACK_CONTACT_MAX_LENGTH) {
    return {
      ok: false,
      error: `Thông tin liên hệ tối đa ${FEEDBACK_CONTACT_MAX_LENGTH} ký tự.`,
    };
  }

  return {
    ok: true,
    data: {
      category,
      mood,
      message,
      contact: rawContact || null,
      page_tab: sanitizePageTab(input.pageTab ?? input.page_tab),
      viewport: sanitizeViewport(input.viewport),
    },
  };
}

export function checkSlidingWindowRateLimit(
  buckets: Map<string, number[]>,
  key: string,
  nowMs = Date.now(),
  limit = 5,
  windowMs = 15 * 60 * 1000
): { ok: boolean; remaining: number; retryAfterSec: number } {
  const recent = (buckets.get(key) ?? []).filter((ts) => nowMs - ts < windowMs);
  if (recent.length >= limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (nowMs - oldest)) / 1000));
    buckets.set(key, recent);
    return { ok: false, remaining: 0, retryAfterSec };
  }
  recent.push(nowMs);
  buckets.set(key, recent);
  return { ok: true, remaining: Math.max(0, limit - recent.length), retryAfterSec: 0 };
}
