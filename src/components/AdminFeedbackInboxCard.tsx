import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  Monitor,
  RefreshCw,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_MOODS,
  FEEDBACK_STATUS_META,
  FeedbackStatus,
  UserFeedbackRecord,
} from '../utils/feedbackValidation';
import {
  deleteAdminFeedback,
  fetchAdminFeedbackList,
  updateAdminFeedbackStatus,
} from '../services/feedbackService';

interface AdminFeedbackInboxCardProps {
  onNotify?: (text: string, type?: 'success' | 'error') => void;
}

const FILTER_OPTIONS: { id: FeedbackStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'new', label: 'Mới' },
  { id: 'reviewing', label: 'Đang xem' },
  { id: 'resolved', label: 'Đã xử lý' },
];

export const AdminFeedbackInboxCard: React.FC<AdminFeedbackInboxCardProps> = ({
  onNotify,
}) => {
  const [items, setItems] = useState<UserFeedbackRecord[]>([]);
  const [filter, setFilter] = useState<FeedbackStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const res = await fetchAdminFeedbackList('all');
    setLoading(false);
    if (!res.ok) {
      setLoadError(res.error || 'Không tải được hộp thư góp ý.');
      return;
    }
    setItems(res.items);
  }, []);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const counts = useMemo(() => {
    return {
      all: items.length,
      new: items.filter((i) => i.status === 'new').length,
      reviewing: items.filter((i) => i.status === 'reviewing').length,
      resolved: items.filter((i) => i.status === 'resolved').length,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => i.status === filter);
  }, [items, filter]);

  const handleSetStatus = async (id: string, nextStatus: FeedbackStatus) => {
    setBusyId(id);
    const res = await updateAdminFeedbackStatus(id, nextStatus);
    setBusyId(null);
    if (!res.ok) {
      onNotify?.(res.error || 'Không cập nhật được trạng thái.', 'error');
      return;
    }
    setItems((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, status: nextStatus, updated_at: new Date().toISOString() }
          : row
      )
    );
    onNotify?.(`Đã chuyển góp ý sang "${FEEDBACK_STATUS_META[nextStatus].label}".`);
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    const res = await deleteAdminFeedback(id);
    setBusyId(null);
    if (!res.ok) {
      onNotify?.(res.error || 'Không xóa được góp ý.', 'error');
      return;
    }
    setItems((prev) => prev.filter((row) => row.id !== id));
    onNotify?.('Đã xóa góp ý.');
  };

  return (
    <section
      data-testid="admin-feedback-inbox"
      className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Inbox className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Hộp thư Góp ý người dùng
          </h2>
          {counts.new > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 tabular-nums">
              {counts.new} mới
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void loadInbox()}
          disabled={loading}
          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`admin-feedback-filter-${opt.id}`}
              onClick={() => setFilter(opt.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                active
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              <span>{opt.label}</span>
              <span className="text-[11px] opacity-75 tabular-nums">{counts[opt.id]}</span>
            </button>
          );
        })}
      </div>

      {loadError && (
        <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg px-3 py-2">
          {loadError}
        </p>
      )}

      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-zinc-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Đang tải hộp thư góp ý...</span>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="py-8 text-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
          Chưa có góp ý nào trong mục này.
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const catMeta =
              FEEDBACK_CATEGORIES.find((c) => c.id === item.category) ?? FEEDBACK_CATEGORIES[3];
            const moodMeta =
              FEEDBACK_MOODS.find((m) => m.id === item.mood) ?? FEEDBACK_MOODS[1];
            const statusMeta = FEEDBACK_STATUS_META[item.status] ?? FEEDBACK_STATUS_META.new;
            const isBusy = busyId === item.id;
            const createdLabel = new Date(item.created_at).toLocaleString('vi-VN', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={item.id}
                data-testid="admin-feedback-item"
                className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-full border font-semibold ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 font-medium text-zinc-700 dark:text-zinc-300">
                      {catMeta.emoji} {catMeta.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
                      {moodMeta.emoji} {moodMeta.label}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                      {item.viewport === 'mobile' ? (
                        <Smartphone className="w-3 h-3" />
                      ) : (
                        <Monitor className="w-3 h-3" />
                      )}
                      <code className="font-mono text-[10px]">{item.page_tab}</code>
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 tabular-nums">
                    <Clock className="w-3 h-3" />
                    {createdLabel}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-100 whitespace-pre-wrap break-words leading-relaxed">
                  {item.message}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-200/60 dark:border-zinc-800/80">
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {item.contact ? (
                      <span>
                        Liên hệ: <strong className="text-zinc-700 dark:text-zinc-200">{item.contact}</strong>
                      </span>
                    ) : (
                      <span>Góp ý ẩn danh (không để lại liên hệ)</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.status !== 'reviewing' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSetStatus(item.id, 'reviewing')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 text-[11px] font-semibold hover:bg-sky-100 dark:hover:bg-sky-500/20 disabled:opacity-50 transition-colors"
                      >
                        Đang xem
                      </button>
                    )}
                    {item.status !== 'resolved' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        data-testid="admin-feedback-resolve-btn"
                        onClick={() => void handleSetStatus(item.id, 'resolved')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Đã xử lý</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSetStatus(item.id, 'new')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 text-[11px] font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors"
                      >
                        Mở lại
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-label="Xóa góp ý"
                      onClick={() => void handleDelete(item.id)}
                      className="min-h-[34px] min-w-[34px] px-2 py-1 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 inline-flex items-center justify-center disabled:opacity-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
