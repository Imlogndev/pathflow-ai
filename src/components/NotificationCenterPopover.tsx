import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  GraduationCap,
  Loader2,
  Megaphone,
  UserPlus,
  X,
} from 'lucide-react';
import type { NotificationAction, NotificationItem } from '../utils/notificationCenter';
import { UserAvatar } from './UserAvatar';

interface NotificationCenterPopoverProps {
  items: NotificationItem[];
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
  onAction: (action: NotificationAction) => void;
  onAcceptFriendRequest?: (requestId: string) => Promise<void>;
  onDeclineFriendRequest?: (requestId: string) => Promise<void>;
  onOpenRefresh?: () => void;
}

export const NotificationCenterPopover: React.FC<NotificationCenterPopoverProps> = ({
  items,
  onMarkAllRead,
  onMarkOneRead,
  onAction,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onOpenRefresh,
}) => {
  const [open, setOpen] = useState(false);
  const [busyReqId, setBusyReqId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = items.filter((item) => item.unread).length;

  useEffect(() => {
    if (!open) return;
    onOpenRefresh?.();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open, onOpenRefresh]);

  const handleAccept = async (reqId: string, notifId: string) => {
    if (!onAcceptFriendRequest || busyReqId) return;
    setBusyReqId(reqId);
    try {
      await onAcceptFriendRequest(reqId);
      onMarkOneRead(notifId);
    } finally {
      setBusyReqId(null);
    }
  };

  const handleDecline = async (reqId: string, notifId: string) => {
    if (!onDeclineFriendRequest || busyReqId) return;
    setBusyReqId(reqId);
    try {
      await onDeclineFriendRequest(reqId);
      onMarkOneRead(notifId);
    } finally {
      setBusyReqId(null);
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="topbar-notifications-btn"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Trung tâm thông báo'
        }
        title="Trung tâm Thông báo"
        className="pf-topbar-btn pf-pressable relative min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] px-2 rounded-xl border border-zinc-200/90 dark:border-zinc-700/80 bg-white/90 dark:bg-zinc-900/90 hover:bg-zinc-100/80 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center"
      >
        <Bell className="w-4 h-4 shrink-0" />
        {unreadCount > 0 && (
          <span
            data-testid="topbar-notifications-badge"
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums shadow-xs border-2 border-white dark:border-zinc-900"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Trung tâm thông báo"
          data-testid="notification-center-popover"
          className="pf-menu-enter pf-liquid-glass fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[340px] max-w-[calc(100vw-24px)] rounded-2xl border border-zinc-200/80 dark:border-zinc-700/80 z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                Thông báo
              </h3>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 tabular-nums">
                  {unreadCount} mới
                </span>
              )}
            </div>
            {items.length > 0 && unreadCount > 0 && (
              <button
                type="button"
                data-testid="notif-mark-all-read-btn"
                onClick={onMarkAllRead}
                className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Đã đọc tất cả</span>
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="max-h-[70dvh] sm:max-h-[420px] overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {items.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  Mọi thứ đều gọn gàng!
                </p>
                <p className="text-[11px] text-zinc-400">
                  Chưa có lời mời kết bạn, nhắc lịch hay deadline nào cần xử lý lúc này.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const isBusy =
                  Boolean(item.friendRequest) && busyReqId === item.friendRequest?.requestId;

                return (
                  <div
                    key={item.id}
                    data-testid={`notif-item-${item.source}`}
                    className={`p-3.5 transition-colors ${
                      item.unread
                        ? 'bg-emerald-50/40 dark:bg-emerald-500/5'
                        : 'bg-white dark:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {item.friendRequest ? (
                        <UserAvatar
                          displayName={item.friendRequest.peerDisplayName}
                          avatarColor={item.friendRequest.peerAvatarColor}
                          avatarUrl={item.friendRequest.peerAvatarUrl}
                          className="w-9 h-9 rounded-xl text-xs shrink-0"
                        />
                      ) : (
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            item.source === 'admin'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                              : item.source === 'schedule'
                              ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                              : 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                          }`}
                        >
                          {item.source === 'admin' ? (
                            <Megaphone className="w-4 h-4" />
                          ) : item.source === 'schedule' ? (
                            <CalendarClock className="w-4 h-4" />
                          ) : item.source === 'exam_srs' ? (
                            <GraduationCap className="w-4 h-4" />
                          ) : (
                            <UserPlus className="w-4 h-4" />
                          )}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                            {item.title}
                          </p>
                          {item.unread && (
                            <span
                              aria-label="Chưa đọc"
                              className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1"
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                          {item.body}
                        </p>

                        {/* Friend Request Inline Accept / Decline Buttons */}
                        {item.friendRequest && (
                          <div className="pt-1.5 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid="notif-accept-friend-btn"
                              onClick={() =>
                                void handleAccept(item.friendRequest!.requestId, item.id)
                              }
                              className="min-h-[36px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              <span>Chấp nhận</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid="notif-decline-friend-btn"
                              onClick={() =>
                                void handleDecline(item.friendRequest!.requestId, item.id)
                              }
                              className="min-h-[36px] px-3 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 text-zinc-600 dark:text-zinc-300 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Từ chối</span>
                            </button>
                          </div>
                        )}

                        {/* Deep-link Action Button for Schedule / Exam / SRS */}
                        {item.action && item.actionLabel && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                onMarkOneRead(item.id);
                                setOpen(false);
                                onAction(item.action!);
                              }}
                              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              {item.actionLabel} →
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
