import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  CalendarPlus,
  BookOpen,
  Sparkles,
  Zap,
  Brain,
  X,
  Command,
  Play,
  Flame,
  RefreshCw,
  Camera,
  Plus,
  Compass,
} from 'lucide-react';
import { isGuestAccount } from '../utils/guestMode';
import {
  CompanionPetSettings,
  LessonItem,
  NavTab,
  Roadmap,
  TimelineBlock,
  UserAccount,
  UserLifestyleProfile,
} from '../types';
import {
  formatDurationVi,
  formatFullDateVi,
  formatMinutesToTime,
  getDayBlockStats,
  getTodayKey,
  getWeekDates,
} from '../utils/date';
import { calculatePillarBreakdown } from '../utils/scheduler';
import { getEffectiveHabits } from '../utils/habits';
import { analyzeWeeklyBurnoutRisk } from '../utils/burnoutRadar';
import { getDueFlashcards } from '../utils/srs';
import { getRoadmapStats } from '../utils/storage';
import {
  ACCENT_STYLES,
  CATEGORY_STYLES,
  FOCUS_STYLE_META,
} from '../utils/styles';
import { PillarRingsCard } from './PillarRingsCard';
import { EnergyWaveChart } from './EnergyWaveChart';
import { LivingGardenScene } from './LivingGardenScene';
import { ThemeMascotId } from '../utils/themeEngine';
import {
  buildSmartReplanProposal,
  detectDeadlineStress,
  pickFocusNowTarget,
} from '../utils/smartReplan';
import { SmartReplanPreviewModal } from './SmartReplanPreviewModal';
import {
  evaluateIslandMistState,
  loadUserDuoIslandsLocal,
} from '../utils/duoIsland';
import {
  evaluateStreakWithFreeze,
  getTotalShields,
  loadStreakFreezeState,
  saveStreakFreezeState,
} from '../utils/streakFreeze';
import { getEffectiveGardenUnlocks, loadFocusGarden } from '../utils/focusGarden';
import {
  getEligiblePetQuotePool,
  getPetGrowthStage,
  loadLocalDailyQuoteOverride,
  normalizeCompanionPetSettings,
  pickDailyPetQuote,
  pickNextDifferentPetQuote,
  saveLocalDailyQuoteOverride,
} from '../data/petQuotes';
import { IslandPetAvatar } from './IslandPetAvatar';
import { PetCompanionModal } from './PetCompanionModal';
import { OverviewPlaygroundMode } from './OverviewPlaygroundMode';
import { OverviewDayClockMode } from './OverviewDayClockMode';
import { useTravelingPill } from '../hooks/useTravelingPill';
import {
  loadOverviewDisplayMode,
  OverviewDisplayMode,
  saveOverviewDisplayMode,
} from '../utils/overviewModes';
import { MiniGardenCard } from './MiniGardenCard';

interface OverviewViewProps {
  account: UserAccount;
  profile: UserLifestyleProfile;
  roadmaps: Roadmap[];
  timelineBlocks: TimelineBlock[];
  onToggleBlockComplete: (blockId: string) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenRoadmap: (roadmapId: string) => void;
  onQuickScheduleLesson: (
    roadmap: Roadmap,
    milestoneId: string,
    lesson: LessonItem
  ) => void;
  onOpenSrsReview: () => void;
  onOpenCommandPalette?: () => void;
  onRebalanceWeek?: () => void;
  onOpenSanctuary?: (taskTitle?: string, minutes?: number) => void;
  onFocusSessionCompleted?: (minutes: number, lessonTitle: string, overridePoints?: number) => void;
  onApplySmartReplan?: (nextBlocks: TimelineBlock[], movedCount: number) => void;
  canUndoSmartReplan?: boolean;
  onUndoSmartReplan?: () => void;
  onOpenVoiceReplanner?: () => void;
  onOpenThemeStudio?: () => void;
  onOpenFriends?: () => void;
  onOpenDuoIsland?: () => void;
  onlineFriendsCount?: number;
  totalFriendsCount?: number;
  fullUnlockGarden?: boolean;
  activeMascot?: ThemeMascotId;
  availablePoints?: number;
  onUpdateCompanionPet?: (next: CompanionPetSettings) => void;
  onFeedCompanionPet?: () => { ok: boolean; message: string };
  onOpenQuickWizard?: () => void;
  onOpenAddBlock?: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  account,
  profile,
  roadmaps,
  timelineBlocks,
  onToggleBlockComplete,
  onNavigateTab,
  onOpenRoadmap,
  onQuickScheduleLesson,
  onOpenSrsReview,
  onOpenCommandPalette,
  onRebalanceWeek,
  onOpenSanctuary,
  onFocusSessionCompleted,
  onApplySmartReplan,
  canUndoSmartReplan = false,
  onUndoSmartReplan,
  onOpenVoiceReplanner,
  onOpenDuoIsland,
  fullUnlockGarden = false,
  availablePoints = 0,
  onUpdateCompanionPet,
  onFeedCompanionPet,
  onOpenQuickWizard,
  onOpenAddBlock,
}) => {
  const [petModalOpen, setPetModalOpen] = useState(false);
  const [feedNotice, setFeedNotice] = useState<string | null>(null);
  const [gardenUnlockTick, setGardenUnlockTick] = useState(0);
  const [quoteCycleCount, setQuoteCycleCount] = useState(0);
  const [localQuoteOverride, setLocalQuoteOverride] = useState<string | null>(null);
  const [petBouncing, setPetBouncing] = useState(false);
  useEffect(() => {
    const onGardenUpd = () => setGardenUnlockTick((v) => v + 1);
    window.addEventListener('pathflow:garden-updated', onGardenUpd);
    return () => window.removeEventListener('pathflow:garden-updated', onGardenUpd);
  }, []);
  const today = getTodayKey();
  const weekDates = useMemo(() => getWeekDates(today), [today]);
  const [replanPreviewOpen, setReplanPreviewOpen] = useState(false);
  const [displayMode, setDisplayMode] = useState<OverviewDisplayMode>(() =>
    loadOverviewDisplayMode(account.id)
  );
  const {
    containerRef: modeSwitcherRef,
    setItemRef: setModeTabRef,
    pillRect: modePillRect,
  } = useTravelingPill<HTMLDivElement>(displayMode);

  useEffect(() => {
    setDisplayMode(loadOverviewDisplayMode(account.id));
  }, [account.id]);

  const handleChangeDisplayMode = (nextMode: OverviewDisplayMode) => {
    setDisplayMode(nextMode);
    saveOverviewDisplayMode(account.id, nextMode);
  };

  // Memoize current minute (updates once per 60s instead of creating new Date() on every render)
  const [nowMin, setNowMin] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });
  useEffect(() => {
    const id = window.setInterval(() => {
      const d = new Date();
      const m = d.getHours() * 60 + d.getMinutes();
      setNowMin((prev) => (prev === m ? prev : m));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const focusNow = useMemo(
    () => pickFocusNowTarget(timelineBlocks, roadmaps, today, nowMin),
    [timelineBlocks, roadmaps, today, nowMin]
  );

  const deadlineStress = useMemo(
    () => detectDeadlineStress(timelineBlocks, roadmaps, today, nowMin, profile),
    [timelineBlocks, roadmaps, today, nowMin, profile]
  );

  const replanProposal = useMemo(
    () => buildSmartReplanProposal(timelineBlocks, profile, today, nowMin),
    [timelineBlocks, profile, today, nowMin]
  );

  const primaryDuoIsland = useMemo(
    () => loadUserDuoIslandsLocal(account.id)[0] ?? null,
    [account.id]
  );
  const duoMist = primaryDuoIsland ? evaluateIslandMistState(primaryDuoIsland, today) : null;

  // Daily Check-In Streak (persisted per user in localStorage)
  const checkinKey = `pathflow_daily_checkins_v1_${account.id}`;
  const [checkedDays, setCheckedDays] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(checkinKey);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const isCheckedInToday = checkedDays.includes(today);
  const handleDailyCheckIn = () => {
    if (isCheckedInToday) return;
    const next = Array.from(new Set([...checkedDays, today])).slice(-60);
    setCheckedDays(next);
    try {
      localStorage.setItem(checkinKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const [freezeTick, setFreezeTick] = useState(0);
  useEffect(() => {
    const onUpd = () => setFreezeTick((v) => v + 1);
    window.addEventListener('pathflow:freeze-updated', onUpd);
    return () => window.removeEventListener('pathflow:freeze-updated', onUpd);
  }, []);

  const streakEval = useMemo(() => {
    const rawFreeze = loadStreakFreezeState(account.id, today);
    return evaluateStreakWithFreeze(checkedDays, rawFreeze, today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.id, checkedDays, today, freezeTick]);

  useEffect(() => {
    if (streakEval.shieldConsumed) {
      saveStreakFreezeState(account.id, streakEval.nextState);
    }
  }, [account.id, streakEval.shieldConsumed, streakEval.nextState]);

  const currentStreakDays = Math.max(streakEval.streakDays, isCheckedInToday ? 1 : 0);
  const totalShields = getTotalShields(streakEval.nextState);
  const unlockedPets = useMemo(
    () => getEffectiveGardenUnlocks(account.id, fullUnlockGarden).unlockedPets,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account.id, fullUnlockGarden, gardenUnlockTick]
  );
  const petSettings = useMemo(
    () => normalizeCompanionPetSettings(profile.companionPet, unlockedPets),
    [profile.companionPet, unlockedPets]
  );
  const dailyPetQuote = useMemo(
    () => pickDailyPetQuote(petSettings, today, account.id),
    [petSettings, today, account.id]
  );
  const eligibleQuotePool = useMemo(
    () => getEligiblePetQuotePool(petSettings),
    [petSettings]
  );
  const canCycleQuote = eligibleQuotePool.length > 1;
  const savedDailyOverride = useMemo(
    () => loadLocalDailyQuoteOverride(account.id, today, petSettings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account.id, today, petSettings, quoteCycleCount]
  );
  const activePetQuoteText =
    localQuoteOverride && eligibleQuotePool.includes(localQuoteOverride)
      ? localQuoteOverride
      : savedDailyOverride ?? dailyPetQuote.text;

  // Clear in-memory override whenever tone/sourceMode/customQuotes invalidate it
  useEffect(() => {
    setLocalQuoteOverride(null);
  }, [account.id, today, petSettings.tone, petSettings.sourceMode, petSettings.customQuotes]);

  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);

  // Bounce companion pet + pop task row whenever user ticks a task completed
  useEffect(() => {
    const onTaskDone = (ev: Event) => {
      const detail = (ev as CustomEvent<{ blockId?: string }>).detail;
      if (detail?.blockId) {
        setJustCompletedId(detail.blockId);
        setTimeout(() => {
          setJustCompletedId((cur) => (cur === detail.blockId ? null : cur));
        }, 240);
      }
      setPetBouncing(true);
      setTimeout(() => setPetBouncing(false), 380);
    };
    window.addEventListener('pathflow:task-completed', onTaskDone);
    return () => window.removeEventListener('pathflow:task-completed', onTaskDone);
  }, []);

  const handleCyclePetQuote = () => {
    if (!canCycleQuote) return;
    const nextStep = quoteCycleCount + Math.floor(Math.random() * 1000) + 1;
    const next = pickNextDifferentPetQuote(petSettings, activePetQuoteText, nextStep);
    if (!next.changed) return;
    setLocalQuoteOverride(next.text);
    setQuoteCycleCount((c) => c + 1);
    saveLocalDailyQuoteOverride(account.id, today, petSettings, next.text);
    setPetBouncing(false);
    window.requestAnimationFrame(() => {
      setPetBouncing(true);
    });
  };

  useEffect(() => {
    if (!petBouncing) return;
    const timer = window.setTimeout(() => setPetBouncing(false), 420);
    return () => window.clearTimeout(timer);
  }, [petBouncing]);
  const petGrowth = useMemo(
    () => getPetGrowthStage(petSettings.feedCount ?? 0),
    [petSettings.feedCount]
  );
  const gardenTrees = useMemo(
    () => loadFocusGarden(account.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account.id, gardenUnlockTick]
  );
  const handleFeedClick = () => {
    if (!onFeedCompanionPet) return;
    const res = onFeedCompanionPet();
    setFeedNotice(res.message);
  };
  const weekdayShortLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const dueFlashcardsCount = useMemo(
    () => getDueFlashcards(roadmaps, today).length,
    [roadmaps, today]
  );

  const burnout = useMemo(
    () => analyzeWeeklyBurnoutRisk(timelineBlocks, roadmaps, profile, today),
    [timelineBlocks, roadmaps, profile, today]
  );

  const effectiveHabits = useMemo(() => getEffectiveHabits(profile), [profile]);

  const onboardingKey = `pathflow_onboarding_dismissed_${account.id}`;
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(onboardingKey) === '1';
    } catch {
      return false;
    }
  });

  const onboardingSteps = useMemo(
    () => [
      {
        id: 'roadmap',
        done:
          roadmaps.length > 0 &&
          roadmaps.some((r) => r.milestones.some((m) => m.lessons.length > 0)),
        title: '1. Tạo / Nhập Lộ trình hoặc chọn Mẫu cộng đồng',
        cta: 'Vào Kho mẫu',
        tab: 'library' as NavTab,
      },
      {
        id: 'habits',
        done: Boolean(profile.habits?.chronotype),
        title: '2. Thiết lập Nhịp sinh học & Thói quen cá nhân',
        cta: 'Chỉnh Hồ sơ',
        tab: 'profile' as NavTab,
      },
      {
        id: 'timeline',
        done: timelineBlocks.length >= 3,
        title: '3. Tự động xếp lịch Timeline chuẩn khoa học',
        cta: 'Mở Timeline',
        tab: 'timeline' as NavTab,
      },
    ],
    [roadmaps, profile.habits, timelineBlocks.length]
  );
  const completedOnboarding = onboardingSteps.filter((s) => s.done).length;
  const showOnboarding =
    !onboardingDismissed && completedOnboarding < onboardingSteps.length;

  const breakdown = useMemo(
    () => calculatePillarBreakdown(timelineBlocks, weekDates, profile),
    [timelineBlocks, weekDates, profile]
  );

  const todayBlocks = timelineBlocks
    .filter((b) => b.date === today)
    .sort((a, b) => a.startMinute - b.startMinute);

  const todayStats = useMemo(
    () => getDayBlockStats(timelineBlocks, today),
    [timelineBlocks, today]
  );

  const findNextLesson = (roadmap: Roadmap) => {
    for (const ms of roadmap.milestones) {
      const next = ms.lessons.find((l) => !l.completed);
      if (next) return { milestone: ms, lesson: next };
    }
    return null;
  };

  return (
    <div className="pf-view-enter max-w-6xl mx-auto space-y-4">
      {/* Unified Greeting + 3-Mode Switcher on ONE horizontal row on Desktop (no floating empty bar) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 px-0.5">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 truncate">
            Chào {account.displayName}.
          </h1>
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            {formatFullDateVi(today)} · {todayStats.completedCount}/{todayStats.totalCount} việc ·{' '}
            {formatDurationVi(todayStats.activeMinutes)}
          </p>
        </div>

        <div
          ref={modeSwitcherRef}
          role="tablist"
          aria-label="Chế độ hiển thị màn Hôm nay"
          data-testid="overview-mode-switcher"
          className="relative inline-flex items-center self-start sm:self-auto p-1 rounded-xl border border-zinc-200/85 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900/80 gap-0.5 shrink-0"
        >
          {modePillRect.ready && (
            <span
              aria-hidden="true"
              data-testid="overview-mode-traveling-pill"
              className={`pf-traveling-pill rounded-lg ${
                modePillRect.animated ? 'pf-traveling-pill-animated' : ''
              } ${displayMode === 'playground' ? 'pf-traveling-pill-violet' : ''}`}
              style={{
                width: `${modePillRect.width}px`,
                height: `${modePillRect.height}px`,
                transform: `translate3d(${modePillRect.x}px, ${modePillRect.y}px, 0)`,
              }}
            />
          )}
          {(
            [
              { id: 'standard', label: 'Tiêu chuẩn', shortLabel: 'Chuẩn' },
              { id: 'playground', label: 'Sân chơi', shortLabel: 'Sân chơi' },
              { id: 'day-clock', label: 'Đồng hồ ngày', shortLabel: 'Đồng hồ' },
            ] as { id: OverviewDisplayMode; label: string; shortLabel: string }[]
          ).map((tab) => {
            const active = displayMode === tab.id;
            return (
              <button
                key={tab.id}
                ref={setModeTabRef(tab.id)}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`overview-mode-tab-${tab.id}`}
                onClick={() => handleChangeDisplayMode(tab.id)}
                className={`relative z-10 min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? tab.id === 'playground'
                      ? 'text-white'
                      : 'text-zinc-900 dark:text-zinc-50'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {displayMode === 'playground' && (
        <OverviewPlaygroundMode
          userId={account.id}
          petSettings={petSettings}
          petGrowth={petGrowth}
          petBouncing={petBouncing}
          activePetQuoteText={activePetQuoteText}
          canCycleQuote={canCycleQuote}
          onCyclePetQuote={handleCyclePetQuote}
          onOpenPetModal={() => setPetModalOpen(true)}
          streakDays={currentStreakDays}
          todayBlocks={todayBlocks}
          focusNow={{
            title: focusNow.title,
            subtitle: focusNow.subtitle,
            durationMinutes: focusNow.durationMinutes,
            block: todayBlocks.find((b) => b.id === focusNow.blockId),
          }}
          overdueTodayCount={replanProposal.changes.length}
          onCompleteFocusSession={(mins, title) => {
            onFocusSessionCompleted?.(mins, title);
          }}
          onOpenStudyRooms={() => onNavigateTab('focus-rooms')}
          onToggleBlockComplete={onToggleBlockComplete}
          onOpenSmartReplan={
            replanProposal.changes.length > 0 && onApplySmartReplan
              ? () => setReplanPreviewOpen(true)
              : undefined
          }
        />
      )}

      {displayMode === 'day-clock' && (
        <OverviewDayClockMode
          todayBlocks={todayBlocks}
          onStartFocusBlock={(blk) => {
            if (onOpenSanctuary) {
              onOpenSanctuary(blk.title, blk.durationMinutes);
            } else {
              onNavigateTab('focus-rooms');
            }
          }}
          onToggleBlockComplete={onToggleBlockComplete}
        />
      )}

      {displayMode === 'standard' && (
      <>
      {/* Shared Island Companion Pet & Daily Quote — balanced full-width banner aligned with Focus Now + Mini Island */}
      <div
        data-testid="overview-pet-strip"
        className="pf-pet-strip w-full rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/90 px-3.5 py-3 sm:px-4 sm:py-3.5 shadow-2xs flex items-center gap-3 sm:gap-4"
      >
        {/* Balanced Pet Avatar (48x48 Mobile, 56x56 Desktop) */}
        <button
          type="button"
          data-testid="overview-pet-btn"
          onClick={() => setPetModalOpen(true)}
          aria-label={`Tùy chỉnh thú đồng hành ${petSettings.customName}`}
          title={`${petSettings.customName} · Bấm để đổi thú, giọng nói hoặc câu động lực`}
          className={`w-12 h-12 sm:w-14 sm:h-14 p-1.5 rounded-2xl border border-amber-200/90 dark:border-amber-500/35 bg-amber-50/90 dark:bg-amber-500/15 hover:bg-amber-100/90 dark:hover:bg-amber-500/25 shadow-2xs flex items-center justify-center shrink-0 transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50 ${
            petBouncing ? 'pf-pet-bounce' : ''
          }`}
        >
          <IslandPetAvatar
            petId={petSettings.petId}
            stage={petGrowth.stage}
            size={52}
            className="w-full h-full"
          />
        </button>

        {/* Full-width legible daily message block + cycle button */}
        {petSettings.showBubble ? (
          <button
            type="button"
            data-testid="pet-quote-bubble-desktop"
            onClick={handleCyclePetQuote}
            aria-disabled={!canCycleQuote}
            aria-label={
              canCycleQuote
                ? 'Đổi sang câu động lực khác'
                : `Lời nhắn từ ${petSettings.customName}`
            }
            title={
              canCycleQuote
                ? 'Bấm để đổi sang câu động lực khác'
                : 'Chỉ có 1 câu trong danh sách hiện tại'
            }
            className={`group flex items-center justify-between gap-3 flex-1 min-w-0 text-left rounded-xl py-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50 ${
              canCycleQuote ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                {petSettings.customName} · Lời nhắn hôm nay
              </p>
              <p className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100 leading-relaxed line-clamp-2">
                {activePetQuoteText}
              </p>
            </div>
            {canCycleQuote && (
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-xl border border-zinc-200/80 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/70 group-hover:border-indigo-300 dark:group-hover:border-indigo-500/50 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 text-zinc-400 flex items-center justify-center shrink-0 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </span>
            )}
          </button>
        ) : (
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              {petSettings.customName}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Bấm vào thú để bật lại lời nhắn động lực hoặc tùy chỉnh.
            </p>
          </div>
        )}

        {dueFlashcardsCount > 0 && (
          <button
            type="button"
            onClick={onOpenSrsReview}
            className="hidden sm:inline-flex shrink-0 pf-btn-outline px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 whitespace-nowrap"
          >
            Ôn {dueFlashcardsCount} thẻ SM-2
          </button>
        )}
      </div>

      {/* Clean New Cloud Account Empty-Start Card (Zero fake schedules!) */}
      {!isGuestAccount(account) && roadmaps.length === 0 && timelineBlocks.length === 0 && (
        <section
          data-testid="overview-clean-empty-state"
          className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 sm:p-5 space-y-3"
        >
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Không gian học tập sạch sẽ đã sẵn sàng!</span>
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300">
              PathFlow không tự gắn thời khóa biểu hay việc mẫu ảo. Chọn 1 trong 3 cách bên dưới để bắt đầu đúng theo lịch thật của bạn:
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="empty-cta-import"
              onClick={() => onNavigateTab('import')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Quét ảnh TKB / PDF bằng AI</span>
            </button>
            {onOpenQuickWizard && (
              <button
                type="button"
                data-testid="empty-cta-wizard"
                onClick={onOpenQuickWizard}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-indigo-500" />
                <span>Tạo lịch nhanh trong 30 giây (3 câu hỏi)</span>
              </button>
            )}
            {onOpenAddBlock && (
              <button
                type="button"
                data-testid="empty-cta-add-block"
                onClick={onOpenAddBlock}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tự thêm việc</span>
              </button>
            )}
            <button
              type="button"
              data-testid="empty-cta-rooms"
              onClick={() => onNavigateTab('focus-rooms')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-amber-500" />
              <span>Khám phá Phòng học 24/7</span>
            </button>
          </div>
        </section>
      )}

      {/* 1. FOCUS NOW + MINI TREE ISLAND (Side-by-side on Desktop; Focus Now first on Mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
      <section className="lg:col-span-7 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3.5">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase ${
                focusNow.urgency === 'overdue'
                  ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200'
                  : focusNow.urgency === 'live'
                  ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-200'
                  : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
              }`}
            >
              <Zap className="w-3 h-3" />
              Focus Now · {focusNow.badge}
            </span>
            <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              {focusNow.durationMinutes} phút đề xuất
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-zinc-900 dark:text-white leading-snug line-clamp-3">
            {focusNow.title}
          </h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {focusNow.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenSanctuary && (
            <button
              type="button"
              onClick={() => onOpenSanctuary(focusNow.title, focusNow.durationMinutes)}
              className="pf-btn-primary px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Bắt đầu Focus ngay</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigateTab('focus-rooms')}
            className="pf-btn-outline px-3.5 py-2.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Phòng học chung</span>
          </button>

          {onOpenVoiceReplanner && (
            <button
              type="button"
              onClick={onOpenVoiceReplanner}
              className="pf-btn-outline px-3.5 py-2.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Đổi lịch giọng nói</span>
            </button>
          )}

          {deadlineStress.needsRescue && replanProposal.changes.length > 0 && onApplySmartReplan && (
            <button
              type="button"
              onClick={() => setReplanPreviewOpen(true)}
              className="pf-btn-outline px-3.5 py-2.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Xếp lại hôm nay ({replanProposal.changes.length})</span>
            </button>
          )}

          {canUndoSmartReplan && onUndoSmartReplan && replanProposal.changes.length === 0 && (
            <button
              type="button"
              onClick={onUndoSmartReplan}
              className="pf-btn-outline px-3.5 py-2.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>↺ Hoàn tác xếp lịch</span>
            </button>
          )}
        </div>
      </section>

      <div className="lg:col-span-5 flex flex-col">
        <MiniGardenCard
          petSettings={petSettings}
          trees={gardenTrees}
          availablePoints={availablePoints}
          todayKey={today}
          onFeedPet={handleFeedClick}
          onOpenFullGarden={() => onNavigateTab('tree-studio')}
          onOpenPetModal={() => setPetModalOpen(true)}
          feedNotice={feedNotice}
        />
      </div>
      </div>

      {/* 2. Single-Line Compact Attendance & Streak Strip */}
      <section className="px-3.5 py-2.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <Flame className="w-4 h-4 text-amber-500 fill-current shrink-0" />
          <span className="text-xs font-extrabold text-zinc-900 dark:text-white whitespace-nowrap">
            {currentStreakDays} ngày
          </span>
          <span
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 whitespace-nowrap"
            title="Khiên Giữ Chuỗi bảo vệ streak khi bận nghỉ 1 ngày"
          >
            🛡️ {totalShields}
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          {weekDates.map((dKey, i) => {
            const checked = checkedDays.includes(dKey);
            const isTodayDot = dKey === today;
            return (
              <span
                key={dKey}
                title={`${weekdayShortLabels[i]} (${dKey})`}
                className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[9px] font-bold ${
                  checked
                    ? 'bg-emerald-500 text-white'
                    : isTodayDot
                    ? 'border-2 border-indigo-500 text-indigo-600 dark:text-indigo-300'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400'
                }`}
              >
                {checked ? '✓' : weekdayShortLabels[i]}
              </span>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleDailyCheckIn}
          disabled={isCheckedInToday}
          className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            isCheckedInToday
              ? 'border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'pf-btn-outline text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{isCheckedInToday ? 'Đã điểm danh' : 'Điểm danh'}</span>
        </button>
      </section>

      {/* Secondary Quick Utilities Row — compact wrap, zero scrollbar & zero blank gap on mobile */}
      <div className="flex flex-wrap items-center gap-1.5">
        {onOpenDuoIsland && (
          <button
            type="button"
            onClick={onOpenDuoIsland}
            className="pf-btn-outline px-2.5 py-1.5 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 inline-flex items-center gap-1.5 whitespace-nowrap"
            title={duoMist ? duoMist.label : 'Đảo Chung 2 người'}
          >
            <span>💞</span>
            <span>
              {primaryDuoIsland
                ? `${primaryDuoIsland.name} · ${primaryDuoIsland.streakDays}🔥`
                : 'Đảo Chung'}
            </span>
          </button>
        )}
        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="pf-btn-outline px-2.5 py-1.5 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Command className="w-3.5 h-3.5 text-zinc-500" />
            <span>Lệnh nhanh</span>
          </button>
        )}
      </div>

      {/* BENTO ROW 1: 4-Pillar Concentric Rings + Illustrated Floating Island Garden */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6">
          <PillarRingsCard
            balanceScore={breakdown.balanceScore}
            minutes={breakdown.minutes}
            focusLabel={FOCUS_STYLE_META[profile.focusStyle].label}
          />
        </div>
        <div className="lg:col-span-6">
          <LivingGardenScene
            userId={account.id}
            fullUnlock={fullUnlockGarden}
            onOpenSanctuary={() => onOpenSanctuary?.()}
          />
        </div>
      </div>

      {/* BENTO ROW 2: 24h Biological Energy Wave SVG + Burnout Pill */}
      <div>
        <EnergyWaveChart
          chronotype={effectiveHabits.chronotype}
          blocks={timelineBlocks}
          burnout={burnout}
          onSelectBlockFocus={onOpenSanctuary}
          onRebalanceWeek={onRebalanceWeek}
        />
      </div>

      {/* Compact First-Run Checklist (Auto-hides once completed or dismissed) */}
      {showOnboarding && (
        <section className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Khởi động nhanh PathFlow ({completedOnboarding}/{onboardingSteps.length} bước)
              </p>
              <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                Hoàn thành 3 bước ngắn để hệ thống cá nhân hoá hoàn toàn lịch học &amp; làm việc của bạn.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOnboardingDismissed(true);
                try {
                  localStorage.setItem(onboardingKey, '1');
                } catch {
                  // ignore
                }
              }}
              className="p-1 rounded-md text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-200"
              aria-label="Ẩn hướng dẫn"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {onboardingSteps.map((step) => (
              <div
                key={step.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                  step.done
                    ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-200'
                    : 'border-white/80 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/80 text-zinc-800 dark:text-zinc-100'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 font-medium">
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-zinc-300 shrink-0" />
                  )}
                  <span className="truncate">{step.title}</span>
                </span>
                {!step.done && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(step.tab)}
                    className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    {step.cta}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* BENTO ROW 3: Today's Execution Feed (7 cols) + Active Roadmaps & AI Coach Card (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Today's Timeline preview */}
        <section className="lg:col-span-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Lịch trình hôm nay
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {todayStats.completedCount}/{todayStats.totalCount} việc ·{' '}
                {formatDurationVi(todayStats.activeMinutes)} · Bấm ▶ để vào Phòng Focus ngay
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('timeline')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              <span>Xem tuần</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 flex-1">
            {todayBlocks.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Hôm nay chưa có khung giờ nào.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('ai-coach')}
                  className="mt-3 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Nhờ AI tự xếp lịch ngay
                </button>
              </div>
            ) : (
              todayBlocks.map((block) => {
                const cat = CATEGORY_STYLES[block.category] || CATEGORY_STYLES.work;
                const isPopping = justCompletedId === block.id;
                return (
                  <div
                    key={block.id}
                    className={`group px-5 py-3 flex items-center gap-3.5 hover:bg-zinc-50/75 dark:hover:bg-zinc-800/35 transition-colors ${
                      isPopping ? 'pf-task-pop' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleBlockComplete(block.id)}
                      className="min-w-[36px] min-h-[36px] -ml-2 flex items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shrink-0"
                      aria-label={`Đánh dấu hoàn thành ${block.title}`}
                    >
                      {block.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>

                    <div className="hidden sm:block w-24 shrink-0 text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                      {formatMinutesToTime(block.startMinute)}–
                      {formatMinutesToTime(block.startMinute + block.durationMinutes)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium leading-snug truncate ${
                          block.completed
                            ? 'line-through text-zinc-400 dark:text-zinc-500'
                            : 'text-zinc-800 dark:text-zinc-100'
                        }`}
                      >
                        {block.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="sm:hidden text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
                          {formatMinutesToTime(block.startMinute)}–
                          {formatMinutesToTime(block.startMinute + block.durationMinutes)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium ${cat.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`} />
                          {cat.label}
                        </span>
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {formatDurationVi(block.durationMinutes)}
                        </span>
                        {block.linkedRoadmapId && (
                          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1">
                            <BookOpen className="w-3 h-3" />
                            Từ lộ trình
                          </span>
                        )}
                      </div>
                    </div>

                    {!block.completed && onOpenSanctuary && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSanctuary(block.title, block.durationMinutes)
                        }
                        className="opacity-95 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100 min-h-[36px] min-w-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-[transform,opacity,background-color,border-color] inline-flex items-center justify-center gap-1 shrink-0"
                        title="Vào Phòng Focus Đắm Chìm cho khung giờ này"
                        aria-label={`Tập trung cho ${block.title}`}
                      >
                        <Play className="w-3 h-3" />
                        <span className="hidden sm:inline">Focus</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active Roadmaps + Quick AI & SM-2 Launchers */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          {/* Quick AI Coach & SM-2 Action Duo */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenSrsReview}
              className="p-3.5 rounded-2xl border border-violet-200/80 dark:border-violet-500/25 bg-gradient-to-br from-violet-50/80 to-white dark:from-violet-950/30 dark:to-zinc-900/80 hover:border-violet-300 dark:hover:border-violet-500/50 text-left transition-[transform,opacity,background-color,border-color] shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <Brain className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 tabular-nums">
                  {dueFlashcardsCount} thẻ
                </span>
              </div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-2">
                Ôn tập SM-2
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                Nhớ sâu ngắt quãng
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('ai-coach')}
              className="p-3.5 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/25 bg-gradient-to-br from-indigo-50/80 to-white dark:from-indigo-950/30 dark:to-zinc-900/80 hover:border-indigo-300 dark:hover:border-indigo-500/50 text-left transition-[transform,opacity,background-color,border-color] shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                  AI Coach
                </span>
              </div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-2">
                Hỏi AI Cố vấn
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                Phân tích &amp; tối ưu lịch
              </p>
            </button>
          </div>

          {/* Roadmaps Card */}
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 shadow-xs overflow-hidden flex flex-col flex-1">
            <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Lộ trình của bạn
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Tiến độ &amp; bài học tiếp theo đề xuất
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('roadmaps')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
              >
                <span>Tất cả</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-4 space-y-3 flex-1">
              {roadmaps.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Hãy tạo lộ trình học đầu tiên của bạn.
                  </p>
                </div>
              ) : (
                roadmaps.map((rm) => {
                  const stats = getRoadmapStats(rm);
                  const accent = ACCENT_STYLES[rm.color] || ACCENT_STYLES.indigo;
                  const next = findNextLesson(rm);

                  return (
                    <div
                      key={rm.id}
                      className="p-3.5 rounded-xl border border-zinc-200/75 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenRoadmap(rm.id)}
                          className="text-left group min-w-0"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${accent.dot}`}
                            />
                            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                              {rm.title}
                            </h3>
                          </div>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {rm.category} · {stats.completedLessons}/
                            {stats.totalLessons} bài · Còn{' '}
                            {formatDurationVi(stats.remainingMinutes)}
                          </p>
                        </button>
                        <span className="text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-300 shrink-0">
                          {stats.percent}%
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-zinc-200/70 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${accent.bar} transition-[width] duration-300`}
                          style={{ width: `${stats.percent}%` }}
                        />
                      </div>

                      {next ? (
                        <div className="pt-2 flex items-center justify-between gap-2 border-t border-zinc-200/60 dark:border-zinc-800">
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                              Bài tiếp theo
                            </p>
                            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-200 truncate">
                              {next.lesson.title}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onQuickScheduleLesson(
                                rm,
                                next.milestone.id,
                                next.lesson
                              )
                            }
                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                            title="Đưa bài học này vào Timeline"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            <span>Xếp lịch</span>
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium pt-1">
                          Đã hoàn thành tất cả bài học!
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>
      </>
      )}

      {/* Smart Replan Before -> After Preview Modal (shared across Standard & Playground modes) */}
      <SmartReplanPreviewModal
        open={replanPreviewOpen}
        onClose={() => setReplanPreviewOpen(false)}
        proposal={replanProposal}
        onApply={() => {
          onApplySmartReplan?.(replanProposal.nextBlocks, replanProposal.changes.length);
        }}
        canUndo={canUndoSmartReplan}
        onUndo={onUndoSmartReplan}
      />

      <PetCompanionModal
        open={petModalOpen}
        onClose={() => setPetModalOpen(false)}
        settings={petSettings}
        unlockedPets={unlockedPets}
        currentQuoteText={activePetQuoteText}
        onChange={(next) => onUpdateCompanionPet?.(next)}
        onOpenGarden={() => onNavigateTab('tree-studio')}
      />
    </div>
  );
};
