import React from 'react';
import { RotateCcw } from 'lucide-react';
import { Modal } from './Modal';
import { REST_GAP_MINUTES, SmartReplanProposal } from '../utils/smartReplan';

interface SmartReplanPreviewModalProps {
  open: boolean;
  onClose: () => void;
  proposal: SmartReplanProposal;
  onApply: () => void;
  canUndo?: boolean;
  onUndo?: () => void;
}

export const SmartReplanPreviewModal: React.FC<SmartReplanPreviewModalProps> = ({
  open,
  onClose,
  proposal,
  onApply,
  canUndo = false,
  onUndo,
}) => {
  const movedTodayCount = proposal.changes.filter((c) => !c.movedToTomorrow).length;
  const movedTomorrowCount = proposal.changes.filter((c) => c.movedToTomorrow).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="⚡ Xếp lại hôm nay — Xem trước thay đổi"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
          Tự động xếp <strong>{proposal.changes.length} việc lỡ giờ</strong> vào khung giờ trống còn lại
          (giữ nguyên tuyệt đối lịch cố định, giờ ngủ và chừa nghỉ tối thiểu {REST_GAP_MINUTES} phút giữa các khối; không tự xóa bất kỳ việc nào).
          {movedTodayCount > 0 && (
            <>
              {' '}
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                {movedTodayCount} việc xếp lại trong hôm nay
              </span>
              {movedTomorrowCount > 0 ? ', ' : '.'}
            </>
          )}
          {movedTomorrowCount > 0 && (
            <span className="font-semibold text-amber-700 dark:text-amber-300">
              {movedTomorrowCount} việc chuyển sang ngày mai.
            </span>
          )}
        </p>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {proposal.changes.map((chg) => (
            <div
              key={chg.blockId}
              className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {chg.title}
                </p>
                {chg.movedToTomorrow && (
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 whitespace-nowrap">
                    Chuyển sang ngày mai
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through">
                  {chg.beforeLabel}
                </span>
                <span className="text-zinc-400">→</span>
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    chg.movedToTomorrow
                      ? 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200'
                      : 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {chg.afterLabel}
                </span>
              </div>
            </div>
          ))}
        </div>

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
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                onApply();
                onClose();
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
            >
              Áp dụng
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
