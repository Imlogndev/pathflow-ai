import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Map,
  CalendarClock,
  Sparkles,
  UserCog,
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
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { AppData, NavTab, Roadmap, UserAccount } from '../types';
import { PathFlowLogo } from './PathFlowLogo';
import { AppThemeDefinition } from '../utils/themeEngine';
import { ACCENT_STYLES } from '../utils/styles';
import { getRoadmapStats } from '../utils/storage';
import { getAiQuotaStatus } from '../utils/planLimits';
import { getTodayKey } from '../utils/date';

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
  canInstallPwa,
  onInstallPwa,
  mobileOpen,
  onCloseMobile,
}) => {
  const [roadmapsExpanded, setRoadmapsExpanded] = useState(false);
  const [utilitiesExpanded, setUtilitiesExpanded] = useState(() =>
    (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true) ||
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
  const quota = getAiQuotaStatus(account, appData);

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

      {/* Main navigation — Cleanly grouped Linear-style with single smooth scroll */}
      <div className="px-3 pt-3 pb-2 space-y-3 flex-1 overflow-y-auto overscroll-contain">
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

        {/* Compact Today & Active Roadmap Progress Card (fills desktop sidebar gracefully) */}
        {(() => {
          const todayKey = getTodayKey();
          const todayBlocks = appData.timelineBlocks.filter((b) => b.date === todayKey);
          const doneToday = todayBlocks.filter((b) => b.completed).length;
          const todayPct =
            todayBlocks.length > 0 ? Math.round((doneToday / todayBlocks.length) * 100) : 0;
          const activeRoadmap =
            roadmaps.find((r) => r.id === selectedRoadmapId) ?? roadmaps[0] ?? null;
          const rmStats = activeRoadmap ? getRoadmapStats(activeRoadmap) : null;
          return (
            <div
              data-testid="sidebar-mini-progress"
              className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white/75 dark:bg-zinc-950/50 p-3 space-y-2.5"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                    Tiến độ hôm nay
                  </span>
                  <span className="font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {doneToday}/{todayBlocks.length} việc
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                    style={{ width: `${todayPct}%` }}
                  />
                </div>
              </div>

              {activeRoadmap && rmStats && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectRoadmap(activeRoadmap.id);
                    onChangeTab('roadmaps');
                    onCloseMobile();
                  }}
                  className="w-full pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80 text-left group space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-500 dark:text-zinc-400">
                    <span className="uppercase font-semibold tracking-wider">Lộ trình đang học</span>
                    <span className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {rmStats.percent}%
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                    {activeRoadmap.title}
                  </p>
                </button>
              )}
            </div>
          );
        })()}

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
