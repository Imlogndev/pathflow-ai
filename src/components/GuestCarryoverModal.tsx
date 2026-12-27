import React from 'react';
import { AlertTriangle, GitMerge, ShieldCheck, X } from 'lucide-react';
import { AppData } from '../types';
import {
  detectGuestMergeOverlaps,
  getNewGuestBlocks,
} from '../utils/guestCarryover';
import { formatMinutesToTime } from '../utils/date';

interface GuestCarryoverModalProps {
  cloudData: AppData | null;
  guestData: AppData | null;
  onMerge: () => void;
  onSkip: () => void;
  onLater: () => void;
}

export const GuestCarryoverModal: React.FC<GuestCarryoverModalProps> = ({
  cloudData,
  guestData,
  onMerge,
  onSkip,
  onLater,
}) => {
  if (!cloudData || !guestData) return null;

  const newBlocks = getNewGuestBlocks(cloudData.timelineBlocks, guestData.timelineBlocks);
  const overlaps = detectGuestMergeOverlaps(cloudData.timelineBlocks, guestData.timelineBlocks);

  return (
    <div
      className="pf-backdrop-fade fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-carryover-title"
      data-testid="guest-carryover-modal"
    >
      <div className="pf-modal-enter pf-modal-panel w-full max-w-lg rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-2xl dark:border-indigo-700/60 dark:bg-slate-900 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
              <GitMerge className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="guest-carryover-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Bạn có lịch từ Chế độ Khách trên máy
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Tài khoản Cloud này đã có sẵn dữ liệu. PathFlow <strong>chưa ghi đè</strong> gì lên Cloud — hãy chọn cách xử lý lịch Khách:
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLater}
            aria-label="Để sau"
            data-testid="guest-carryover-later-btn"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="font-semibold text-slate-800 dark:text-slate-100">
              Đang có trên Cloud
            </div>
            <div className="mt-1 text-slate-600 dark:text-slate-300">
              {cloudData.roadmaps.length} lộ trình · {cloudData.timelineBlocks.length} khung giờ
            </div>
          </div>
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3 dark:border-indigo-800/60 dark:bg-indigo-950/30">
            <div className="font-semibold text-indigo-900 dark:text-indigo-100">
              Lịch từ Chế độ Khách
            </div>
            <div className="mt-1 text-indigo-700 dark:text-indigo-300">
              {guestData.roadmaps.length} lộ trình · {guestData.timelineBlocks.length} khung giờ ({newBlocks.length} việc mới)
            </div>
          </div>
        </div>

        {overlaps.length > 0 && (
          <div
            data-testid="guest-carryover-overlap-warning"
            className="rounded-xl border border-amber-300/80 bg-amber-50/80 p-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200 space-y-1"
          >
            <p className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              Cảnh báo trùng giờ ({overlaps.length} khung giờ):
            </p>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
              {overlaps.slice(0, 3).map((ov) => (
                <li key={`${ov.guestBlock.id}-${ov.cloudBlock.id}`}>
                  <strong>{ov.guestBlock.title}</strong> ({formatMinutesToTime(ov.guestBlock.startMinute)}–
                  {formatMinutesToTime(ov.guestBlock.startMinute + ov.guestBlock.durationMinutes)}) trùng với{' '}
                  <strong>{ov.cloudBlock.title}</strong> ({formatMinutesToTime(ov.cloudBlock.startMinute)}–
                  {formatMinutesToTime(ov.cloudBlock.startMinute + ov.cloudBlock.durationMinutes)})
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-500" />
          <span>
            Chọn <strong>Gộp</strong> sẽ giữ nguyên toàn bộ việc trên Cloud và chỉ thêm việc mới từ Khách. Chọn <strong>Bỏ qua</strong> vẫn lưu một bản sao lịch Khách trong mục <em>Tôi → Sao lưu dữ liệu</em> để bạn lấy lại bất cứ lúc nào.
          </span>
        </p>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={onMerge}
            data-testid="guest-carryover-merge-btn"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <GitMerge className="w-4 h-4 shrink-0" />
            Gộp vào lịch Cloud
          </button>
          <button
            type="button"
            onClick={onSkip}
            data-testid="guest-carryover-skip-btn"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Bỏ qua lịch Khách
          </button>
        </div>
      </div>
    </div>
  );
};
