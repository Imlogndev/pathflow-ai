import React, { useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Map,
  CalendarClock,
  Sparkles,
  X,
  FileUp,
  ShieldCheck,
  Crown,
  Smartphone,
  Trophy,
  Library,
  GraduationCap,
  Users,
  Trees,
} from 'lucide-react';
import { AppData, NavTab, Roadmap, UserAccount } from '../types';
import { PathFlowLogo } from './PathFlowLogo';
import { AppThemeDefinition } from '../utils/themeEngine';
import { ACCENT_STYLES } from '../utils/styles';
import { getRoadmapStats } from '../utils/storage';
import { getAiQuotaStatus } from '../utils/planLimits';
import { loadFocusGarden } from '../utils/focusGarden';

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

interface SidebarNavItem {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeTone?: 'emerald' | 'indigo' | 'amber';
}

const STUDY_SCHEDULE_ITEMS: SidebarNavItem[] = [
  { id: 'overview', label: 'Hôm nay', icon: LayoutDashboard },
  { id: 'timeline', label: 'Lịch hằng ngày', icon: CalendarClock },
  { id: 'roadmaps', label: 'Lộ trình học', icon: Map },
  { id: 'focus-rooms', label: 'Phòng học 24/7', icon: Users, badge: 'Live', badgeTone: 'emerald' },
  { id: 'tree-studio', label: 'Đảo Cây của tôi', icon: Trees },
];

const AI_MOTIVATION_ITEMS: SidebarNavItem[] = [
  { id: 'study-studio', label: 'Phòng Ôn Thi AI', icon: GraduationCap, badge: 'PDF', badgeTone: 'indigo' },
  { id: 'ai-coach', label: 'AI Cố vấn', icon: Sparkles },
  { id: 'import', label: 'Quét TKB & Nhập AI', icon: FileUp },
  { id: 'library', label: 'Kho mẫu', icon: Library },
  { id: 'rewards', label: 'Thưởng & Chuỗi', icon: Trophy },
];

export const Sidebar: React.FC<SidebarProps> = ({
  account,
  appData,
  activeTab,
  onChangeTab,
  roadmaps,
  selectedRoadmapId,
  onSelectRoadmap,
  canInstallPwa,
  onInstallPwa,
  mobileOpen,
  onCloseMobile,
}) => {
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

  const quota = getAiQuotaStatus(account, appData);

  const gardenTreeCount = useMemo(() => {
    const cloudCount = Array.isArray(appData.syncedExtras?.gardenTrees)
      ? appData.syncedExtras.gardenTrees.length
      : 0;
    const localCount = loadFocusGarden(account.id).length;
    return Math.max(cloudCount, localCount);
    // Re-evaluate cleanly when syncedExtras/rewards/tab changes
  }, [account.id, appData.syncedExtras?.gardenTrees, appData.rewards?.totalEarned, activeTab]);

  const visibleRoadmaps = useMemo(() => roadmaps.slice(0, 3), [roadmaps]);

  const renderNavRow = (item: SidebarNavItem) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    const dynamicBadge =
      item.id === 'tree-studio' && gardenTreeCount > 0
        ? String(gardenTreeCount)
        : item.badge;
    const badgeTone = item.id === 'tree-studio' ? 'amber' : item.badgeTone ?? 'indigo';

    const badgeClasses = active
      ? 'bg-white/20 text-white dark:bg-zinc-900/15 dark:text-zinc-900'
      : badgeTone === 'emerald'
      ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
      : badgeTone === 'amber'
      ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 tabular-nums'
      : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300';

    return (
      <button
        key={item.id}
        type="button"
        data-testid={`sidebar-nav-${item.id}`}
        onClick={() => {
          onChangeTab(item.id);
          onCloseMobile();
        }}
        aria-current={active ? 'page' : undefined}
        className={`pf-nav-item pf-pressable w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] font-medium min-w-0 ${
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

        {dynamicBadge && (
          <span
            className={`pf-nav-badge inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${badgeClasses}`}
          >
            {item.id === 'focus-rooms' && (
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  active ? 'bg-emerald-300 dark:bg-emerald-600' : 'bg-emerald-500'
                }`}
              />
            )}
            {dynamicBadge}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="pf-main-sidebar flex flex-col h-full bg-zinc-50/90 dark:bg-zinc-900/95 border-r border-zinc-200/80 dark:border-zinc-800/90 w-64 select-none">
      {/* Brand header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200/70 dark:border-zinc-800/80 shrink-0">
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

      {/* Main navigation — 2 spacious groups showcasing flagship features + Active Roadmaps */}
      <div className="px-3 pt-3 pb-3 space-y-4 flex-1 overflow-y-auto overscroll-contain flex flex-col">
        {/* Group 1: HỌC & LÊN LỊCH */}
        <div data-testid="sidebar-group-study" className="space-y-0.5">
          <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Học &amp; Lên lịch
          </p>
          {STUDY_SCHEDULE_ITEMS.map(renderNavRow)}
        </div>

        {/* Group 2: CÔNG CỤ AI & ĐỘNG LỰC */}
        <div data-testid="sidebar-group-ai" className="space-y-0.5">
          <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Công cụ AI &amp; Động lực
          </p>
          {AI_MOTIVATION_ITEMS.map(renderNavRow)}
        </div>

        {/* Active Roadmaps quick-jump (up to 3) */}
        {visibleRoadmaps.length > 0 && (
          <div
            data-testid="sidebar-active-roadmaps"
            className="pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5"
          >
            <div className="px-2.5 flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Lộ trình đang học
              </p>
              {roadmaps.length > 3 && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeTab('roadmaps');
                    onCloseMobile();
                  }}
                  className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Tất cả ({roadmaps.length})
                </button>
              )}
            </div>

            <div className="space-y-1">
              {visibleRoadmaps.map((rm) => {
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
                    className={`pf-card-lift pf-pressable w-full px-2.5 py-2 rounded-xl border text-left space-y-1.5 ${
                      isSelected
                        ? 'border-indigo-300/90 dark:border-indigo-500/50 bg-indigo-50/70 dark:bg-indigo-500/15 text-zinc-900 dark:text-zinc-50'
                        : 'border-zinc-200/70 dark:border-zinc-800 bg-white/70 dark:bg-zinc-950/45 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${accent.dot}`} />
                        <span className="text-xs font-semibold truncate">{rm.title}</span>
                      </span>
                      <span className="text-[10px] font-bold tabular-nums text-zinc-500 dark:text-zinc-400 shrink-0">
                        {stats.percent}%
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${accent.dot} transition-[width] duration-300`}
                        style={{ width: `${stats.percent}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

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
      <div className="p-3 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5 shrink-0">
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
          className="pf-backdrop-fade fixed inset-0 z-40 lg:hidden bg-zinc-950/45 backdrop-blur-[1px] flex"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <div
            data-testid="mobile-sidebar-drawer"
            className="pf-drawer-enter pf-mobile-drawer pf-liquid-glass h-full pf-safe-top pf-safe-bottom"
          >
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
