import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Map,
  CalendarClock,
  Sparkles,
  UserCog,
  Sun,
  Moon,
  LogIn,
  LogOut,
  X,
  FileUp,
  Cloud,
  ShieldCheck,
  Crown,
  Smartphone,
  Trophy,
  Library,
  GraduationCap,
  Users,
  Trees,
  Palette,
  UserPlus,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { AppData, NavTab, Roadmap, UserAccount } from '../types';
import { PathFlowLogo } from './PathFlowLogo';
import { AppThemeDefinition, getSidebarQuickThemes } from '../utils/themeEngine';
import { ACCENT_STYLES } from '../utils/styles';
import { getRoadmapStats } from '../utils/storage';
import { getAiQuotaStatus } from '../utils/planLimits';
import { isGuestAccount } from '../utils/guestMode';

interface SidebarProps {
  account: UserAccount;
  appData: AppData;
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  roadmaps: Roadmap[];
  selectedRoadmapId: string | null;
  onSelectRoadmap: (id: string) => void;
  theme: 'light' | 'dark';
  activeTheme?: AppThemeDefinition;
  pinnedThemeIds?: string[];
  onSelectTheme?: (theme: AppThemeDefinition) => void;
  onOpenThemeStudio?: () => void;
  onOpenFriends?: () => void;
  onlineFriendsCount?: number;
  totalFriendsCount?: number;
  onToggleTheme: () => void;
  onLogout: () => void;
  onGuestSignIn?: () => void;
  onOpenUpgrade: () => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  syncMode: 'cloud' | 'local';
  syncStatus: 'idle' | 'saving' | 'saved' | 'error' | 'conflict';
}

const PRIMARY_NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}[] = [
  { id: 'overview', label: 'Hôm nay', icon: LayoutDashboard },
  { id: 'timeline', label: 'Lịch', icon: CalendarClock },
  { id: 'study-studio', label: 'Ôn tập', icon: GraduationCap },
  { id: 'profile', label: 'Tôi', icon: UserCog },
];

const COMPACT_UTILITY_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'focus-rooms', label: 'Focus Room', icon: Users },
  { id: 'tree-studio', label: 'Đảo Cây', icon: Trees },
  { id: 'roadmaps', label: 'Lộ trình', icon: Map },
  { id: 'ai-coach', label: 'AI Cố vấn', icon: Sparkles },
  { id: 'import', label: 'Quét TKB', icon: FileUp },
  { id: 'library', label: 'Kho mẫu', icon: Library },
  { id: 'rewards', label: 'Thưởng', icon: Trophy },
];

export const Sidebar: React.FC<SidebarProps> = ({
  account,
  appData,
  activeTab,
  onChangeTab,
  roadmaps,
  selectedRoadmapId,
  onSelectRoadmap,
  theme,
  activeTheme,
  pinnedThemeIds,
  onSelectTheme,
  onOpenThemeStudio,
  onOpenFriends,
  onlineFriendsCount = 0,
  totalFriendsCount = 0,
  onToggleTheme,
  onLogout,
  onGuestSignIn,
  canInstallPwa,
  onInstallPwa,
  mobileOpen,
  onCloseMobile,
  syncMode,
  syncStatus,
}) => {
  const [roadmapsExpanded, setRoadmapsExpanded] = useState(false);
  const [utilitiesExpanded, setUtilitiesExpanded] = useState(() =>
    COMPACT_UTILITY_ITEMS.some((item) => item.id === activeTab)
  );

  // Auto-expand "Tiện ích nhanh" when navigating programmatically (e.g. clone from Kho mẫu -> Lộ trình)
  useEffect(() => {
    if (COMPACT_UTILITY_ITEMS.some((item) => item.id === activeTab)) {
      setUtilitiesExpanded(true);
    }
  }, [activeTab]);

  // Close mobile drawer on Escape & lock background scroll when open
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen, onCloseMobile]);
  const avatarStyle = ACCENT_STYLES[account.avatarColor] || ACCENT_STYLES.indigo;
  const quota = getAiQuotaStatus(account, appData);
  const isGuest = isGuestAccount(account);

  const sidebarContent = (
    <div className="pf-main-sidebar flex flex-col h-full bg-zinc-50/90 dark:bg-zinc-900/95 border-r border-zinc-200/80 dark:border-zinc-800/90 w-64 select-none">
      {/* Brand header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200/70 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          <PathFlowLogo size={30} className="shadow-sm rounded-lg" />
          <div className="leading-tight">
            <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              PathFlow AI
            </span>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Công việc · Học tập · Đời sống
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
          aria-label="Đóng menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Active Account Card */}
      <div className="px-3 pt-3 pb-1">
        <div className="p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg ${avatarStyle.dot} text-white text-xs font-semibold flex items-center justify-center shrink-0`}
          >
            {account.displayName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {account.displayName}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                @{account.username}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">·</span>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-medium shrink-0 ${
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

      {/* Main navigation — Cleanly grouped Linear-style with single smooth scroll */}
      <div className="px-3 pt-2.5 pb-2 space-y-3 flex-1 overflow-y-auto overscroll-contain">
        <div className="space-y-0.5">
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Hằng ngày
          </p>
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const isRoadmapsItem = item.id === 'roadmaps';
            return (
              <div key={item.id} className="space-y-0.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeTab(item.id);
                      onCloseMobile();
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`flex-1 flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all min-w-0 ${
                      active
                        ? 'pf-nav-active bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-2xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-indigo-300 dark:text-indigo-600' : ''
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={`pf-nav-badge text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                          active
                            ? 'bg-white/15 text-white dark:bg-zinc-900/15 dark:text-zinc-900'
                            : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isRoadmapsItem && roadmaps.length > 0 && (
                      <span
                        className={`pf-nav-badge text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                          active
                            ? 'bg-white/15 text-white dark:bg-zinc-900/15 dark:text-zinc-900'
                            : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {roadmaps.length}
                      </span>
                    )}
                  </button>

                  {isRoadmapsItem && roadmaps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRoadmapsExpanded((v) => !v)}
                      title={roadmapsExpanded ? 'Thu gọn Lộ trình riêng' : 'Mở rộng Lộ trình riêng'}
                      aria-label={roadmapsExpanded ? 'Thu gọn Lộ trình riêng' : 'Mở rộng Lộ trình riêng'}
                      aria-expanded={roadmapsExpanded}
                      className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors shrink-0"
                    >
                      {roadmapsExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {/* Collapsible Private Roadmaps Accordion inside Taskbar */}
                {isRoadmapsItem && roadmapsExpanded && roadmaps.length > 0 && (
                  <div className="ml-4 pl-2.5 border-l border-zinc-200/80 dark:border-zinc-800 space-y-0.5 py-1">
                    {roadmaps.map((rm) => {
                      const accent = ACCENT_STYLES[rm.color] || ACCENT_STYLES.indigo;
                      const stats = getRoadmapStats(rm);
                      const isSelected = activeTab === 'roadmaps' && selectedRoadmapId === rm.id;
                      return (
                        <button
                          key={rm.id}
                          type="button"
                          onClick={() => {
                            onSelectRoadmap(rm.id);
                            onChangeTab('roadmaps');
                            onCloseMobile();
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                            isSelected
                              ? 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-semibold'
                              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/45 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-zinc-100'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${accent.dot}`} />
                            <span className="truncate">{rm.title}</span>
                          </div>
                          <span className="text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                            {stats.percent}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bạn bè — luôn hiển thị ngay dưới 4 mục điều hướng chính */}
        {onOpenFriends && (
          <button
            type="button"
            data-testid="sidebar-friends-btn"
            onClick={() => {
              onOpenFriends();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] font-medium border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-500/20 transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <UserPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
              <span className="truncate">Bạn bè ({totalFriendsCount})</span>
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {onlineFriendsCount} online
            </span>
          </button>
        )}

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setUtilitiesExpanded((v) => !v)}
            aria-expanded={utilitiesExpanded}
            className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 transition-colors"
          >
            <span>Tiện ích nhanh</span>
            {utilitiesExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {utilitiesExpanded && (
            <div className="grid grid-cols-2 gap-1">
              {COMPACT_UTILITY_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      onChangeTab(item.id);
                      onCloseMobile();
                    }}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                      active
                        ? 'pf-nav-active bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-2xs'
                        : 'text-zinc-600 dark:text-zinc-400 bg-white/60 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-indigo-300 dark:text-indigo-600' : ''
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Quản trị Admin — tách riêng ở cuối thanh điều hướng */}
        {account.role === 'admin' && (
          <div className="pt-2.5 mt-auto border-t border-zinc-200/70 dark:border-zinc-800/80">
            <button
              type="button"
              data-testid="sidebar-admin-btn"
              onClick={() => {
                onChangeTab('admin');
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[12px] font-medium transition-colors ${
                activeTab === 'admin'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Quản trị Admin</span>
              </span>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                  activeTab === 'admin'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                }`}
              >
                Admin
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="p-3 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5">
        {/* Read-only AI Quota / Pro Status Pill (Payment button hidden until live webhook is verified) */}
        <div
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium border ${
            quota.isPro
              ? 'border-amber-200/80 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200'
              : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Crown className={`w-3.5 h-3.5 shrink-0 ${quota.isPro ? 'text-amber-500' : 'text-zinc-400'}`} />
            <span className="truncate">
              {quota.isPro ? 'PathFlow Pro' : 'Gói Miễn phí'}
            </span>
          </span>
          <span className="text-[10px] font-semibold shrink-0 opacity-90">
            {quota.isPro
              ? 'Không giới hạn'
              : `${quota.remaining}/${quota.limit} AI`}
          </span>
        </div>

        {canInstallPwa && onInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70 transition-colors"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Cài ứng dụng lên máy (PWA)</span>
          </button>
        )}

        {onSelectTheme && onOpenThemeStudio ? (
          <div className="p-1.5 rounded-xl bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 truncate">
                {activeTheme ? `${activeTheme.emoji} ${activeTheme.name}` : 'Giao diện'}
              </span>
              <button
                type="button"
                onClick={() => {
                  onOpenThemeStudio();
                  onCloseMobile();
                }}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
              >
                <Palette className="w-3 h-3" />
                <span>+ Thêm theme</span>
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {getSidebarQuickThemes(pinnedThemeIds).map((t) => {
                const isSelected = activeTheme?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={`${t.emoji} ${t.name} (Ghim trên thanh nhanh)`}
                    aria-label={`Chọn giao diện ${t.name}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectTheme(t)}
                    className={`h-8 lg:h-6 rounded-lg border flex items-center justify-center text-[11px] transition-transform ${
                      isSelected
                        ? 'ring-2 ring-indigo-500 scale-105 border-indigo-400'
                        : 'border-zinc-300/80 dark:border-zinc-700 opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: t.colors.bg }}
                  >
                    <span aria-hidden="true">{t.emoji}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              {theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
              {theme === 'dark' ? 'Dark' : 'Light'}
            </span>
          </button>
        )}

        {isGuest && onGuestSignIn ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="sidebar-guest-signin-btn"
              onClick={() => {
                onGuestSignIn();
                onCloseMobile();
              }}
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
              title="Đăng nhập để lưu lịch khách lên tài khoản"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập</span>
            </button>
            <button
              type="button"
              data-testid="sidebar-guest-exit-btn"
              onClick={() => {
                onLogout();
                onCloseMobile();
              }}
              className="shrink-0 flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-200/80 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-500/30 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 transition-colors"
              title="Thoát Chế độ Khách về trang giới thiệu"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Thoát</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            data-testid="sidebar-logout-btn"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-200/80 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-500/30 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 transition-colors"
            title="Chuyển tài khoản / Đăng xuất"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng"
          className="fixed inset-0 z-40 lg:hidden bg-zinc-950/45 backdrop-blur-[1px] flex"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <div className="h-full pf-safe-top pf-safe-bottom bg-zinc-50 dark:bg-zinc-950">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
