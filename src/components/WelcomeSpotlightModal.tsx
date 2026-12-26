import React from 'react';
import { Camera, Compass, Plus, Sparkles, Zap } from 'lucide-react';
import { Modal } from './Modal';

interface WelcomeSpotlightModalProps {
  open: boolean;
  displayName: string;
  onClose: () => void;
  onScanImport: () => void;
  onQuickWizard: () => void;
  onAddManualTask: () => void;
  onExploreRooms: () => void;
}

const DISMISS_PREFIX = 'pathflow_welcome_spotlight_v1_';

export function isWelcomeSpotlightDismissed(userId: string): boolean {
  if (!userId || typeof localStorage === 'undefined') return true;
  try {
    return localStorage.getItem(`${DISMISS_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeSpotlightDismissed(userId: string): void {
  if (!userId || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${DISMISS_PREFIX}${userId}`, '1');
  } catch {
    // ignore
  }
}

export const WelcomeSpotlightModal: React.FC<WelcomeSpotlightModalProps> = ({
  open,
  displayName,
  onClose,
  onScanImport,
  onQuickWizard,
  onAddManualTask,
  onExploreRooms,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Chào mừng ${displayName} đến với PathFlow!`}
      subtitle="Không gian của bạn đang hoàn toàn sạch sẽ — không có thời khóa biểu hay việc ảo. Chọn 1 cách để bắt đầu ngay:"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-2.5" data-testid="welcome-spotlight-modal">
        <button
          type="button"
          data-testid="welcome-cta-import"
          onClick={() => {
            onClose();
            onScanImport();
          }}
          className="w-full min-h-[56px] p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-500/10 hover:bg-emerald-100/70 dark:hover:bg-emerald-500/20 text-left flex items-center gap-3 transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
              📷 Quét ảnh TKB / PDF bằng AI
            </p>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
              Tải ảnh thời khóa biểu, file .ics hoặc đề cương PDF để AI tự xếp lịch chuẩn.
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="welcome-cta-wizard"
          onClick={() => {
            onClose();
            onQuickWizard();
          }}
          className="w-full min-h-[56px] p-3.5 rounded-2xl border border-indigo-200 dark:border-indigo-500/35 bg-indigo-50/60 dark:bg-indigo-500/10 hover:bg-indigo-100/70 dark:hover:bg-indigo-500/20 text-left flex items-center gap-3 transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
              ⚡ Tạo lịch nhanh trong 30 giây (3 câu hỏi)
            </p>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
              Chọn mục tiêu, quỹ giờ rảnh và khung giờ tỉnh táo để lên lịch tuần ngay.
            </p>
          </div>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="welcome-cta-manual"
            onClick={() => {
              onClose();
              onAddManualTask();
            }}
            className="min-h-[52px] p-3 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-left flex items-center gap-2.5 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">➕ Tự thêm việc</p>
              <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400">Bắt đầu từ việc đầu tiên</p>
            </div>
          </button>

          <button
            type="button"
            data-testid="welcome-cta-rooms"
            onClick={() => {
              onClose();
              onExploreRooms();
            }}
            className="min-h-[52px] p-3 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-left flex items-center gap-2.5 transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Phòng học 24/7</p>
              <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400">Học sâu cùng cộng đồng</p>
            </div>
          </button>
        </div>

        <div className="pt-2 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            Mọi thay đổi đều tự động đồng bộ Cloud.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 rounded-lg font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Để sau
          </button>
        </div>
      </div>
    </Modal>
  );
};
