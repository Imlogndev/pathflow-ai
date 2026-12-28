import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Flame,
  HardDriveDownload,
  LogIn,
  LogOut,
  MessageSquarePlus,
  Moon,
  Palette,
  Sun,
  UserCog,
  Users,
} from 'lucide-react';
import type { UserAccount } from '../types';
import type { AppThemeDefinition } from '../utils/themeEngine';
import type { ThemeTransitionOrigin } from '../utils/motionEffects';
import { isGuestAccount } from '../utils/guestMode';
import { UserAvatar } from './UserAvatar';
import { NotificationCenterPopover } from './NotificationCenterPopover';
import type { NotificationAction, NotificationItem } from '../utils/notificationCenter';
import {
  getPresenceStatusMeta,
  PRESENCE_STATUS_OPTIONS,
  UserPresenceStatus,
} from '../utils/presenceStatus';

interface TopRightAccountBarProps {
  account: UserAccount;
  streakDays: number;
  presenceStatus: UserPresenceStatus;
  onChangePresenceStatus: (next: UserPresenceStatus) => void;
  onlineFriendsCount: number;
  totalFriendsCount: number;
  activeTheme?: AppThemeDefinition;
  syncMode: 'cloud' | 'local';
  syncStatus: 'idle' | 'saving' | 'saved' | 'error' | 'conflict';
  onOpenFriends: () => void;
  onOpenStreak: () => void;
  onOpenProfile: () => void;
  onOpenThemeStudio: () => void;
  onToggleThemeMode?: (origin?: ThemeTransitionOrigin) => void;
  onOpenBackup: () => void;
  onOpenFeedback?: () => void;
  notifications?: NotificationItem[];
  onMarkAllNotificationsRead?: () => void;
  onMarkNotificationRead?: (id: string) => void;
  onNotificationAction?: (action: NotificationAction) => void;
  onAcceptFriendRequest?: (requestId: string) => Promise<void>;
  onDeclineFriendRequest?: (requestId: string) => Promise<void>;
  onRefreshNotifications?: () => void;
  onGuestSignIn: () => void;
  onLogout: () => void;
}

export const TopRightAccountBar: React.FC<TopRightAccountBarProps> = ({
  account,
  streakDays,
  presenceStatus,
  onChangePresenceStatus,
  onlineFriendsCount,
  totalFriendsCount,
  activeTheme,
  syncMode,
  syncStatus,
  onOpenFriends,
  onOpenStreak,
  onOpenProfile,
  onOpenThemeStudio,
  onToggleThemeMode,
  onOpenBackup,
  onOpenFeedback,
  notifications = [],
  onMarkAllNotificationsRead,
  onMarkNotificationRead,
  onNotificationAction,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onRefreshNotifications,
  onGuestSignIn,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isGuest = isGuestAccount(account);
  const statusMeta = getPresenceStatusMeta(presenceStatus);

  // Close on Escape and click outside
  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setMenuOpen(false);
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
  }, [menuOpen]);

  return (
    <div ref={containerRef} className="relative flex items-center gap-1 sm:gap-2 shrink-0">
      {/* Quick Feedback Button — visible on sm+ (on mobile 390px it lives inside Avatar Menu so Bell + Friends + Avatar never overflow) */}
      {onOpenFeedback && (
        <button
          type="button"
          data-testid="topbar-feedback-btn"
          onClick={onOpenFeedback}
          aria-label="Góp ý & Báo lỗi"
          title="Góp ý & Báo lỗi cho đội ngũ PathFlow"
          className="pf-topbar-btn pf-pressable hidden sm:inline-flex relative min-h-[38px] px-3 rounded-xl border border-zinc-200/90 dark:border-zinc-700/80 bg-white/90 dark:bg-zinc-900/90 hover:bg-zinc-100/80 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 items-center justify-center gap-1.5 text-xs font-semibold"
        >
          <MessageSquarePlus className="w-4 h-4 shrink-0 text-amber-500" />
          <span className="whitespace-nowrap">Góp ý</span>
        </button>
      )}

      {/* Notification Center Bell Popover */}
      {onMarkAllNotificationsRead && onMarkNotificationRead && onNotificationAction && (
        <NotificationCenterPopover
          items={notifications}
          onMarkAllRead={onMarkAllNotificationsRead}
          onMarkOneRead={onMarkNotificationRead}
          onAction={onNotificationAction}
          onAcceptFriendRequest={onAcceptFriendRequest}
          onDeclineFriendRequest={onDeclineFriendRequest}
          onOpenRefresh={onRefreshNotifications}
        />
      )}

      {/* Friends Button — icon + badge only on mobile (390px), full label on sm+ */}
      <button
        type="button"
        data-testid="topbar-friends-btn"
        onClick={onOpenFriends}
        aria-label={
          onlineFriendsCount > 0
            ? `Bạn bè (${onlineFriendsCount} đang trực tuyến)`
            : `Bạn bè (${totalFriendsCount})`
        }
        title={
          isGuest
            ? 'Bạn bè (Chế độ Khách không nối kênh trực tuyến)'
            : `${onlineFriendsCount} bạn bè đang trực tuyến · Tổng ${totalFriendsCount}`
        }
        className="pf-topbar-btn pf-pressable relative min-w-[44px] min-h-[44px] sm:min-h-[38px] px-1.5 sm:px-3 rounded-xl border border-zinc-200/90 dark:border-zinc-700/80 bg-white/90 dark:bg-zinc-900/90 hover:bg-zinc-100/80 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center gap-1 sm:gap-1.5 text-xs font-semibold"
      >
        <Users className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span className="hidden sm:inline whitespace-nowrap">Bạn bè</span>
        <span
          data-testid="topbar-friends-count"
          className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold tabular-nums ${
            onlineFriendsCount > 0
              ? 'bg-emerald-500 text-white'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
          }`}
        >
          {onlineFriendsCount}
        </span>
      </button>

      {/* Avatar Trigger Button with live status dot */}
      <button
        type="button"
        data-testid="topbar-avatar-btn"
        onClick={() => setMenuOpen((v) => !v)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label={`Menu tài khoản ${account.displayName} (${statusMeta.label})`}
        className="pf-topbar-btn pf-pressable relative min-w-[44px] min-h-[44px] sm:min-h-[38px] p-1 sm:pr-2.5 rounded-xl border border-zinc-200/90 dark:border-zinc-700/80 bg-white/90 dark:bg-zinc-900/90 hover:bg-zinc-100/80 dark:hover:bg-zinc-800 inline-flex items-center justify-center gap-2"
      >
        <span className="relative inline-flex shrink-0">
          <UserAvatar
            displayName={account.displayName}
            avatarColor={account.avatarColor}
            avatarUrl={account.avatarUrl}
            className="w-8 h-8 rounded-lg text-xs"
          />
          <span
            data-testid="topbar-avatar-status-dot"
            title={statusMeta.label}
            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-zinc-900 ${statusMeta.dotClass}`}
          />
        </span>
        <span className="hidden md:flex flex-col items-start leading-tight max-w-[96px] xl:max-w-[116px] min-w-0">
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate w-full text-left">
            {account.displayName}
          </span>
          <span className={`text-[10px] font-medium ${statusMeta.textClass}`}>
            {statusMeta.label}
          </span>
        </span>
      </button>

      {/* Avatar Dropdown Menu — anchored right-0, outside any transform container */}
      {menuOpen && (
        <div
          role="menu"
          data-testid="avatar-dropdown-menu"
          className="pf-menu-enter pf-liquid-glass absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-16px)] rounded-2xl border border-zinc-200/80 dark:border-zinc-700/80 z-50 overflow-hidden"
        >
          {/* Account summary header */}
          <div className="px-3.5 py-3 border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
            <div className="flex items-center gap-2.5">
              <UserAvatar
                displayName={account.displayName}
                avatarColor={account.avatarColor}
                avatarUrl={account.avatarUrl}
                className="w-9 h-9 rounded-xl text-xs"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {account.displayName}
                </p>
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className="truncate">@{account.username}</span>
                  <span>·</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold shrink-0 ${
                      syncMode === 'cloud'
                        ? syncStatus === 'error'
                          ? 'text-rose-500'
                          : syncStatus === 'conflict'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-400'
                    }`}
                  >
                    <Cloud className="w-2.5 h-2.5" />
                    {syncMode === 'cloud'
                      ? syncStatus === 'saving'
                        ? 'Đang lưu...'
                        : syncStatus === 'conflict'
                        ? 'Xung đột'
                        : syncStatus === 'error'
                        ? 'Lỗi sync'
                        : 'Cloud'
                      : 'Local'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-2 space-y-1.5 max-h-[calc(100vh-120px)] overflow-y-auto">
            {/* 1. Chuỗi ngày (Streak) */}
            <button
              type="button"
              role="menuitem"
              data-testid="avatar-menu-streak"
              onClick={() => {
                setMenuOpen(false);
                onOpenStreak();
              }}
              className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/25 text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-500/20 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Chuỗi ngày</span>
              </span>
              <span className="font-bold tabular-nums">{streakDays} ngày</span>
            </button>

            {/* 2. Trạng thái hiện diện (4 options) */}
            <div className="px-2 py-1.5 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800 space-y-1">
              <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Trạng thái
              </p>
              <div className="space-y-0.5">
                {PRESENCE_STATUS_OPTIONS.map((opt) => {
                  const selected = presenceStatus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      data-testid={`presence-opt-${opt.id}`}
                      onClick={() => onChangePresenceStatus(opt.id)}
                      className={`w-full px-2 py-1.5 rounded-lg text-left transition-colors ${
                        selected
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                          : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-medium">
                        <span className="inline-flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dotClass}`} />
                          <span>{opt.label}</span>
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                      {opt.description && (
                        <p
                          className={`pl-4.5 mt-0.5 text-[10px] ${
                            selected
                              ? 'text-zinc-300 dark:text-zinc-600'
                              : 'text-zinc-400 dark:text-zinc-500'
                          }`}
                        >
                          {opt.description}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Hồ sơ · Giao diện · Sao lưu */}
            <div className="space-y-0.5 pt-0.5">
              <button
                type="button"
                role="menuitem"
                data-testid="avatar-menu-profile"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenProfile();
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 transition-colors"
              >
                <UserCog className="w-4 h-4 text-zinc-400 shrink-0" />
                <span>Hồ sơ</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  role="menuitem"
                  data-testid="avatar-menu-theme"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenThemeStudio();
                  }}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Palette className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span>Giao diện</span>
                  </span>
                  {activeTheme && (
                    <span className="text-[11px] text-zinc-400 truncate max-w-[90px]">
                      {activeTheme.emoji} {activeTheme.name}
                    </span>
                  )}
                </button>
                {onToggleThemeMode && (
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="avatar-menu-theme-toggle"
                    title={activeTheme?.isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
                    aria-label={activeTheme?.isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const origin: ThemeTransitionOrigin = {
                        x: e.clientX || rect.left + rect.width / 2,
                        y: e.clientY || rect.top + rect.height / 2,
                      };
                      onToggleThemeMode(origin);
                    }}
                    className="min-w-[36px] min-h-[36px] px-2 rounded-xl border border-zinc-200/80 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-amber-300 flex items-center justify-center shrink-0 transition-colors"
                  >
                    {activeTheme?.isDark ? (
                      <Sun className="w-4 h-4" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>

              <button
                type="button"
                role="menuitem"
                data-testid="avatar-menu-backup"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenBackup();
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 transition-colors"
              >
                <HardDriveDownload className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Sao lưu</span>
              </button>

              {onOpenFeedback && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="avatar-menu-feedback"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenFeedback();
                  }}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 transition-colors"
                >
                  <MessageSquarePlus className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Góp ý &amp; Báo lỗi</span>
                </button>
              )}
            </div>

            {/* 4. Đăng nhập / Đăng xuất */}
            <div className="pt-1.5 border-t border-zinc-200/80 dark:border-zinc-800 space-y-1">
              {isGuest ? (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="avatar-menu-guest-signin"
                    onClick={() => {
                      setMenuOpen(false);
                      onGuestSignIn();
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50/80 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 flex items-center gap-2.5 transition-colors"
                  >
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>Đăng nhập (giữ lịch khách)</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="avatar-menu-guest-exit"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 flex items-center gap-2.5 transition-colors"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Thoát chế độ khách</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="avatar-menu-logout"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 flex items-center gap-2.5 transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Đăng xuất</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
