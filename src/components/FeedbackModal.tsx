import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Send, ShieldCheck } from 'lucide-react';
import { Modal } from './Modal';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CONTACT_MAX_LENGTH,
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_MIN_LENGTH,
  FEEDBACK_MOODS,
  FeedbackCategory,
  FeedbackMood,
  sanitizePageTab,
} from '../utils/feedbackValidation';
import { submitUserFeedback } from '../services/feedbackService';

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  pageTab?: string;
  onSubmitted?: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  open,
  onClose,
  pageTab = 'overview',
  onSubmitted,
}) => {
  const [category, setCategory] = useState<FeedbackCategory>('feature');
  const [mood, setMood] = useState<FeedbackMood>('good');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const safeTab = sanitizePageTab(pageTab);
  const activeCategoryMeta =
    FEEDBACK_CATEGORIES.find((item) => item.id === category) ?? FEEDBACK_CATEGORIES[0];

  useEffect(() => {
    if (!open) {
      setError(null);
      setSubmitted(false);
      setSubmitting(false);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const trimmed = message.trim();
    if (trimmed.length < FEEDBACK_MIN_LENGTH) {
      setError(`Vui lòng nhập ít nhất ${FEEDBACK_MIN_LENGTH} ký tự để đội ngũ hiểu rõ góp ý của bạn.`);
      return;
    }

    setSubmitting(true);
    const res = await submitUserFeedback({
      category,
      mood,
      message: trimmed,
      contact: contact.trim() || undefined,
      pageTab: safeTab,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Không gửi được góp ý lúc này. Vui lòng thử lại sau.');
      return;
    }

    setSubmitted(true);
    setMessage('');
    setContact('');
    onSubmitted?.();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Hỗ trợ & Góp ý PathFlow"
      subtitle="Mọi phản hồi của bạn gửi thẳng tới tác giả để cải thiện app tốt hơn mỗi tuần."
      maxWidthClass="max-w-lg"
    >
      {submitted ? (
        <div
          data-testid="feedback-success-state"
          className="py-6 text-center space-y-4"
        >
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Cảm ơn bạn đã góp ý!
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
              Phản hồi đã được chuyển thẳng vào Hộp thư Quản trị PathFlow. Nếu bạn để lại liên hệ,
              mình sẽ phản hồi sớm nhất có thể.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="min-h-[44px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              Gửi thêm góp ý khác
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" data-testid="feedback-form">
          {/* 1. 4 Category Chips (>= 44px touch target) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Bạn muốn gửi nội dung gì?
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FEEDBACK_CATEGORIES.map((item) => {
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`feedback-cat-${item.id}`}
                    aria-pressed={active}
                    onClick={() => setCategory(item.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition-[transform,opacity,background-color,border-color] ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/15 dark:text-emerald-200 shadow-xs'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className="text-base leading-none shrink-0" aria-hidden="true">
                      {item.emoji}
                    </span>
                    <span className="leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Quick Mood Emojis (4 levels, >= 44px touch target) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Cảm nhận của bạn lúc này
            </label>
            <div className="grid grid-cols-4 gap-2">
              {FEEDBACK_MOODS.map((item) => {
                const active = mood === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`feedback-mood-${item.id}`}
                    aria-pressed={active}
                    onClick={() => setMood(item.id)}
                    className={`min-h-[48px] px-2 py-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-[transform,opacity,background-color,border-color] ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/15 dark:text-emerald-200'
                        : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className="text-lg leading-none" aria-hidden="true">
                      {item.emoji}
                    </span>
                    <span className="text-[11px] font-medium leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Message Textarea */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="feedback-message-input"
                className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Chi tiết góp ý / báo lỗi
              </label>
              <span
                className={`text-[11px] tabular-nums ${
                  message.length > FEEDBACK_MAX_LENGTH
                    ? 'text-rose-600 font-semibold'
                    : 'text-zinc-400'
                }`}
              >
                {message.length}/{FEEDBACK_MAX_LENGTH}
              </span>
            </div>
            <textarea
              id="feedback-message-input"
              data-testid="feedback-message-input"
              rows={4}
              maxLength={FEEDBACK_MAX_LENGTH}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={activeCategoryMeta.placeholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-600 resize-y"
              required
            />
          </div>

          {/* 4. Optional Contact */}
          <div className="space-y-1">
            <label
              htmlFor="feedback-contact-input"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Zalo hoặc Email liên hệ{' '}
              <span className="font-normal text-zinc-400">(không bắt buộc — nếu bạn muốn nhận phản hồi)</span>
            </label>
            <input
              id="feedback-contact-input"
              data-testid="feedback-contact-input"
              type="text"
              maxLength={FEEDBACK_CONTACT_MAX_LENGTH}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Ví dụ: zalo 09xx... hoặc ten@email.com"
              className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-600"
            />
          </div>

          {/* Lightweight Privacy Note */}
          <div className="px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-800 flex items-start gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Chỉ đính kèm màn hình hiện tại (<code className="font-mono">{safeTab}</code>) và loại thiết bị.
              Tuyệt đối không gửi lịch học, tài liệu PDF hay ghi chú cá nhân của bạn.
            </span>
          </div>

          {error && (
            <p
              role="alert"
              data-testid="feedback-error-msg"
              className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl px-3 py-2"
            >
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              data-testid="feedback-submit-btn"
              disabled={submitting || message.trim().length < FEEDBACK_MIN_LENGTH}
              className="h-12 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-xs"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Gửi góp ý</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-center text-[11px] text-zinc-500 dark:text-zinc-400">
        Cần hỗ trợ trực tiếp?{' '}
        <a
          href="https://web.facebook.com/im.logn2202"
          target="_blank"
          rel="noopener noreferrer"
          data-testid="feedback-fb-admin-link"
          className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          Nhắn Facebook Admin →
        </a>
      </div>
    </Modal>
  );
};
