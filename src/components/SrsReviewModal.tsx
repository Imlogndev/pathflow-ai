import React, { useMemo, useState } from 'react';
import { Brain, CheckCircle2, Eye, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { Roadmap } from '../types';
import {
  getDueFlashcards,
  getSrsRatingPreviewDays,
  SrsRating,
} from '../utils/srs';
import { Modal } from './Modal';

interface SrsReviewModalProps {
  open: boolean;
  onClose: () => void;
  roadmaps: Roadmap[];
  onRateCard: (
    roadmapId: string,
    milestoneId: string,
    lessonId: string,
    cardId: string,
    rating: SrsRating
  ) => void;
  onFinishSession: (reviewedCount: number) => void;
}

export const SrsReviewModal: React.FC<SrsReviewModalProps> = ({
  open,
  onClose,
  roadmaps,
  onRateCard,
  onFinishSession,
}) => {
  const dueCards = useMemo(() => getDueFlashcards(roadmaps), [roadmaps]);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const current = dueCards[0] ?? null;
  const previewDays = current ? getSrsRatingPreviewDays(current.card.srs) : null;

  const handleRate = (rating: SrsRating) => {
    if (!current) return;
    onRateCard(
      current.roadmapId,
      current.milestoneId,
      current.lessonId,
      current.card.id,
      rating
    );
    const nextReviewed = reviewedCount + 1;
    setReviewedCount(nextReviewed);
    setRevealed(false);
    if (dueCards.length <= 1) {
      onFinishSession(nextReviewed);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setRevealed(false);
        setReviewedCount(0);
        onClose();
      }}
      title="Ôn tập thông minh hôm nay (Spaced Repetition SM-2)"
      subtitle="Đánh giá mức độ ghi nhớ — hệ thống tự lên lịch ôn lại vào ngày +1, +3, +7, +14, +30"
      maxWidthClass="max-w-xl"
    >
      {!current ? (
        <div className="py-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            {reviewedCount > 0 ? (
              <Trophy className="w-6 h-6" />
            ) : (
              <CheckCircle2 className="w-6 h-6" />
            )}
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {reviewedCount > 0
              ? `Xuất sắc! Bạn đã ôn xong ${reviewedCount} thẻ hôm nay!`
              : 'Hôm nay chưa có thẻ Flashcard nào đến hạn ôn tập'}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
            {reviewedCount > 0
              ? 'Trí nhớ dài hạn của bạn vừa được củng cố theo đường cong quên Ebbinghaus. Điểm thưởng đã được cộng vào ví của bạn!'
              : 'Mở bất kỳ bài học nào trong phòng Học ngay → bấm "AI Tạo Flashcard" để nạp thẻ vào hàng đợi ôn tập SM-2.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setReviewedCount(0);
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
          >
            Hoàn tất
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Progress header */}
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400">
              <Brain className="w-3.5 h-3.5" />
              Còn {dueCards.length} thẻ cần ôn hôm nay
            </span>
            <span className="truncate max-w-[260px]">
              {current.roadmapTitle} · {current.lessonTitle}
            </span>
          </div>

          {/* Flashcard Box */}
          <div className="rounded-2xl border border-violet-200/80 dark:border-violet-500/30 bg-gradient-to-br from-violet-50/60 to-white dark:from-violet-950/25 dark:to-zinc-900 p-5 space-y-4 min-h-[210px] flex flex-col justify-between">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300">
                <Sparkles className="w-3 h-3" /> Active Recall
              </span>
              <p className="text-base font-semibold text-zinc-900 dark:text-zinc-50 leading-relaxed">
                {current.card.question}
              </p>
              {!revealed && current.card.hint && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">
                  Gợi ý: {current.card.hint}
                </p>
              )}
            </div>

            {revealed ? (
              <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                <p className="font-semibold text-[11px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                  Đáp án chuẩn
                </p>
                {current.card.answer}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>Tự nghĩ câu trả lời xong → Hiện đáp án</span>
              </button>
            )}
          </div>

          {/* SM-2 Rating Buttons */}
          {revealed && previewDays && (
            <div className="space-y-1.5">
              <p className="text-[11px] text-center text-zinc-500 dark:text-zinc-400">
                Bạn nhớ câu này tốt đến mức nào?
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    {
                      id: 'again' as const,
                      label: 'Quên mất',
                      days: previewDays.again,
                      cls: 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-100',
                    },
                    {
                      id: 'hard' as const,
                      label: 'Hơi khó',
                      days: previewDays.hard,
                      cls: 'border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100',
                    },
                    {
                      id: 'good' as const,
                      label: 'Nhớ tốt',
                      days: previewDays.good,
                      cls: 'border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100',
                    },
                    {
                      id: 'easy' as const,
                      label: 'Rất dễ',
                      days: previewDays.easy,
                      cls: 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100',
                    },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => handleRate(btn.id)}
                    className={`py-2 px-2 rounded-xl border text-center transition-colors ${btn.cls}`}
                  >
                    <p className="text-xs font-semibold">{btn.label}</p>
                    <p className="text-[10px] opacity-80 mt-0.5">
                      {btn.id === 'again' ? (
                        <span className="inline-flex items-center gap-0.5">
                          <RotateCcw className="w-2.5 h-2.5" /> +{btn.days} ngày
                        </span>
                      ) : (
                        `+${btn.days} ngày`
                      )}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
