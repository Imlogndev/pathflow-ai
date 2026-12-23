import React from 'react';
import { AlertTriangle, CalendarCheck, RotateCcw } from 'lucide-react';
import { Modal } from './Modal';
import { ExamReviewScheduleProposal } from '../utils/examReviewScheduler';
import { formatMinutesToTime, formatShortDateVi } from '../utils/date';

interface ExamSchedulePreviewModalProps {
  open: boolean;
  onClose: () => void;
  packTitle: string;
  proposal: ExamReviewScheduleProposal | null;
  onApply: () => void;
  canUndo?: boolean;
  onUndo?: () => void;
}

export const ExamSchedulePreviewModal: React.FC<ExamSchedulePreviewModalProps> = ({
  open,
  onClose,
  packTitle,
  proposal,
  onApply,
  canUndo = false,
  onUndo,
}) => {
  if (!proposal) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`📅 Xem trước lịch ôn SM-2 — ${packTitle}`}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {proposal.status === 'exam_passed' ? (
          <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-500/15 text-xs text-rose-800 dark:text-rose-200 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Ngày thi ({proposal.examDate}) đã qua
            </p>
            <p>Hãy cập nhật ngày thi mới để hệ thống xếp lịch ôn từ hôm nay đến ngày thi.</p>
          </div>
        ) : proposal.status === 'no_cards' ? (
          <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/15 text-xs text-amber-800 dark:text-amber-200">
            Chưa có thẻ Flashcard nào để xếp lịch ôn. Hãy duyệt ít nhất 1 thẻ trước.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800">
                <p className="text-[10px] text-zinc-500">Số ngày ôn</p>
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {proposal.daysAvailable} ngày
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800">
                <p className="text-[10px] text-zinc-500">Trần mỗi ngày</p>
                <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  ≤ {proposal.maxMinutesPerDay}p/ngày
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800">
                <p className="text-[10px] text-zinc-500">Đã xếp được</p>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {proposal.scheduledMinutes}p ({proposal.createdBlocks.length} buổi)
                </p>
              </div>
            </div>

            {proposal.replacedCount > 0 && (
              <p className="text-[11px] px-3 py-2 rounded-lg bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-200">
                🔄 Đã phát hiện {proposal.replacedCount} buổi ôn cũ của bộ này — khi áp dụng sẽ{' '}
                <strong>cập nhật gọn thay thế</strong> (không tạo trùng block).
              </p>
            )}

            {proposal.overloadMinutes > 0 && (
              <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50/90 dark:bg-amber-500/15 space-y-1.5">
                <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Cảnh báo quá tải: thiếu {proposal.overloadMinutes} phút so với trần {proposal.maxMinutesPerDay}p/ngày
                </p>
                <ul className="list-disc pl-4 space-y-1 text-[11px] text-amber-800 dark:text-amber-200/90">
                  {proposal.prioritySuggestions.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {proposal.createdBlocks.map((blk) => (
                <div
                  key={blk.sourceKey || blk.id}
                  className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {blk.title}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatShortDateVi(blk.date)} · {formatMinutesToTime(blk.startMinute)}–
                      {formatMinutesToTime(blk.startMinute + blk.durationMinutes)}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 tabular-nums">
                    {blk.durationMinutes}p
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <div>
            {canUndo && onUndo && (
              <button
                type="button"
                onClick={() => {
                  onUndo();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hoàn tác (Undo)</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Đóng
            </button>
            {proposal.status === 'ok' && proposal.createdBlocks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onApply();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                <span>Áp dụng vào Timeline</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
