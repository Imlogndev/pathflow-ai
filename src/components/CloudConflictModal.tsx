import React from 'react';
import { AlertTriangle, CloudDownload, Download, Save } from 'lucide-react';
import { CloudSyncConflict } from '../hooks/useCloudWorkspaceSync';
import {
  downloadBackupSnapshot,
  summarizeWorkspaceDiff,
} from '../utils/cloudConflictBackup';

interface CloudConflictModalProps {
  conflict: CloudSyncConflict | null;
  resolving: boolean;
  onUseRemote: () => void;
  onKeepLocal: () => void;
}

export const CloudConflictModal: React.FC<CloudConflictModalProps> = ({
  conflict,
  resolving,
  onUseRemote,
  onKeepLocal,
}) => {
  if (!conflict) return null;

  const diff = summarizeWorkspaceDiff(conflict.localData, conflict.remoteData);
  const remoteTimeLabel = conflict.remoteUpdatedAt
    ? new Date(conflict.remoteUpdatedAt).toLocaleString('vi-VN')
    : 'vừa mới đây';

  return (
    <div
      className="pf-backdrop-fade fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-conflict-title"
      data-testid="cloud-conflict-modal"
    >
      <div className="pf-modal-enter pf-modal-panel w-full max-w-lg rounded-2xl border border-amber-300/60 bg-white p-5 shadow-2xl dark:border-amber-700/60 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="cloud-conflict-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Phát hiện xung đột đồng bộ Cloud
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Tài khoản này vừa được cập nhật ở một tab hoặc thiết bị khác lúc{' '}
              <span className="font-semibold">{remoteTimeLabel}</span>. PathFlow đã{' '}
              <strong>dừng ghi đè</strong> và giữ nguyên bản đang sửa trên máy của bạn.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="font-semibold text-slate-800 dark:text-slate-100">
              Bản trên máy này
            </div>
            <div className="mt-1 text-slate-600 dark:text-slate-300">
              {diff.localBlockCount} khung giờ
            </div>
            {diff.onlyInLocal.length > 0 && (
              <div className="mt-1.5 truncate text-[11px] text-indigo-600 dark:text-indigo-300">
                + {diff.onlyInLocal.join(', ')}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="font-semibold text-slate-800 dark:text-slate-100">
              Bản mới nhất trên Cloud
            </div>
            <div className="mt-1 text-slate-600 dark:text-slate-300">
              {diff.remoteBlockCount} khung giờ
            </div>
            {diff.onlyInRemote.length > 0 && (
              <div className="mt-1.5 truncate text-[11px] text-emerald-600 dark:text-emerald-300">
                + {diff.onlyInRemote.join(', ')}
              </div>
            )}
          </div>
        </div>

        {(diff.changedSections.length > 0 || diff.modifiedInBoth.length > 0) && (
          <div
            data-testid="conflict-diff-summary"
            className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200 space-y-1"
          >
            <div>
              Khác nhau ở:{' '}
              <span className="font-semibold">
                {diff.changedSections.join(' · ')}
              </span>
            </div>
            {diff.modifiedInBoth.length > 0 && (
              <div className="text-[10.5px] opacity-90">
                Việc khác giữa 2 bản: {diff.modifiedInBoth.join(', ')}
              </div>
            )}
          </div>
        )}

        <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          Dù bạn chọn phương án nào, PathFlow tự động lưu một <strong>bản sao dự phòng</strong> của
          phiên bản bị thay trên máy để tránh mất dữ liệu.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={resolving}
            onClick={onUseRemote}
            data-testid="conflict-use-remote-btn"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <CloudDownload className="h-4 w-4 shrink-0" />
            Tải bản mới từ Cloud
          </button>
          <button
            type="button"
            disabled={resolving}
            onClick={onKeepLocal}
            data-testid="conflict-keep-local-btn"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Save className="h-4 w-4 shrink-0" />
            Giữ bản của tôi
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
          <button
            type="button"
            onClick={() =>
              downloadBackupSnapshot({ label: 'local', data: conflict.localData })
            }
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            Tải JSON bản trên máy
          </button>
          <button
            type="button"
            onClick={() =>
              downloadBackupSnapshot({ label: 'cloud', data: conflict.remoteData })
            }
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            Tải JSON bản trên Cloud
          </button>
        </div>
      </div>
    </div>
  );
};
