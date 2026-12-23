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
  FileUp,
  Camera,
  Flame,
  Users,
  Trees,
  CalendarClock,
  Map as MapIcon,
  Palette,
} from 'lucide-react';
import {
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
  getTodayKey,
  getWeekDates,
} from '../utils/date';
import { calculatePillarBreakdown } from '../utils/scheduler';
import { getEffectiveHabits } from '../utils/habits';
import { analyzeWeeklyBurnoutRisk } from '../utils/burnoutRadar';
import { getDueFlashcards } from '../utils/srs';
import { getRoadmapStats } from '../utils/storage';
import {
  getNearestExamCountdown,
  loadStudyPacks,
} from '../services/studyStudioService';
import {
  ACCENT_STYLES,
  CATEGORY_STYLES,
  FOCUS_STYLE_META,
} from '../utils/styles';
import { LiveNowBanner } from './LiveNowBanner';
import { PillarRingsCard } from './PillarRingsCard';
import { EnergyWaveChart } from './EnergyWaveChart';
import { LivingGardenScene } from './LivingGardenScene';
import { ThemeMascotCompanion } from './ThemeMascot';
import { ThemeMascotId } from '../utils/themeEngine';
import {
  buildSmartReplanProposal,
  detectDeadlineStress,
  pickFocusNowTarget,
} from '../utils/smartReplan';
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
import { Modal } from './Modal';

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
  onApplySmartReplan?: (nextBlocks: TimelineBlock[], movedCount: number) => void;
  onOpenVoiceReplanner?: () => void;
  onOpenThemeStudio?: () => void;
  onOpenFriends?: () => void;
  onOpenDuoIsland?: () => void;
  onlineFriendsCount?: number;
  fullUnlockGarden?: boolean;
  activeMascot?: ThemeMascotId;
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
  onApplySmartReplan,
  onOpenVoiceReplanner,
  onOpenThemeStudio,
  onOpenFriends,
  onOpenDuoIsland,
  onlineFriendsCount = 0,
  fullUnlockGarden = false,
  activeMascot = 'none',
}) => {
  const today = getTodayKey();
  const weekDates = useMemo(() => getWeekDates(today), [today]);
  const [replanPreviewOpen, setReplanPreviewOpen] = useState(false);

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
    () => detectDeadlineStress(timelineBlocks, roadmaps, today, nowMin),
    [timelineBlocks, roadmaps, today, nowMin]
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

  const weekCheckedCount = useMemo(
    () => weekDates.filter((d) => checkedDays.includes(d)).length,
    [weekDates, checkedDays]
  );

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

  const todayDateObj = new Date(`${today}T00:00:00`);
  const monthLabel = `Tháng ${todayDateObj.getMonth() + 1}`;
  const dayNumLabel = todayDateObj.getDate();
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

  const nearestExam = useMemo(
    () =>
      getNearestExamCountdown(
        loadStudyPacks(account.id),
        profile.termConfig?.examStartDate,
        today
      ),
    [account.id, profile.termConfig?.examStartDate, today]
  );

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

  const completedToday = todayBlocks.filter((b) => b.completed).length;
  const totalTodayMinutes = todayBlocks
    .filter((b) => b.category !== 'break')
    .reduce((acc, b) => acc + b.durationMinutes, 0);

  const allLessonStats = roadmaps.reduce(
    (acc, rm) => {
      const s = getRoadmapStats(rm);
      return {
        total: acc.total + s.totalLessons,
        completed: acc.completed + s.completedLessons,
      };
    },
    { total: 0, completed: 0 }
  );

  const overallPercent =
    allLessonStats.total === 0
      ? 0
      : Math.round((allLessonStats.completed / allLessonStats.total) * 100);

  const findNextLesson = (roadmap: Roadmap) => {
    for (const ms of roadmap.milestones) {
      const next = ms.lessons.find((l) => !l.completed);
      if (next) return { milestone: ms, lesson: next };
    }
    return null;
  };

  return (
    <div className="pf-view-enter max-w-6xl mx-auto space-y-5">
      {/* GenZ Scrapbook Greeting + 7-Day Attendance Streak Header Card */}
      <header className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              Chào {account.displayName}.
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {formatFullDateVi(today)} · {FOCUS_STYLE_META[profile.focusStyle].label}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeMascot !== 'none' && <ThemeMascotCompanion mascot={activeMascot} />}
            {onOpenFriends && (
              <button
                type="button"
                onClick={onOpenFriends}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-200/90 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors inline-flex items-center gap-1.5"
                title="Xem bạn bè đang online & ghép phòng học chung"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  {onlineFriendsCount > 0 ? `${onlineFriendsCount} bạn online` : 'Bạn bè'}
                </span>
              </button>
            )}
            {onOpenThemeStudio && (
              <button
                type="button"
                onClick={onOpenThemeStudio}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-zinc-200/90 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 hover:border-indigo-400 transition-colors inline-flex items-center gap-1.5"
                title="Đổi theme Sổ Tay Pastel, Matcha, Sakura, Đêm Tối hoặc tự tạo theme riêng"
              >
                <Palette className="w-3.5 h-3.5 text-rose-500" />
                <span>Đổi Theme</span>
              </button>
            )}
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="px-3 py-1.5 rounded-xl text-xs font-medium border border-zinc-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors inline-flex items-center gap-1.5"
                title="Mở bảng lệnh nhanh (Ctrl+K)"
              >
                <Command className="w-3.5 h-3.5 text-indigo-500" />
                <span>Lệnh nhanh</span>
              </button>
            )}
          </div>
        </div>

        {/* 7-Day Attendance Streak Strip (T2 – CN) */}
        <div className="p-2.5 sm:p-3 rounded-2xl border border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-center shrink-0">
              <p className="text-[9px] font-bold uppercase tracking-wider text-rose-500">
                {monthLabel}
              </p>
              <p className="text-base font-extrabold leading-tight text-zinc-900 dark:text-white tabular-nums">
                {dayNumLabel}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 fill-current" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-zinc-900 dark:text-white leading-tight">
                  {currentStreakDays} ngày
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                  <span>Chuỗi điểm danh</span>
                  <span
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 whitespace-nowrap"
                    title="Khiên Giữ Chuỗi tự động bảo vệ streak nếu bạn bận nghỉ 1 ngày (miễn phí 1 khiên/tuần)"
                  >
                    🛡️ {totalShields} khiên
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {weekDates.map((dKey, i) => {
              const checked = checkedDays.includes(dKey);
              const isTodayDot = dKey === today;
              return (
                <div
                  key={dKey}
                  className={`flex flex-col items-center gap-1 px-1.5 py-1 rounded-xl ${
                    isTodayDot ? 'bg-rose-50 dark:bg-rose-500/15' : ''
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold ${
                      isTodayDot
                        ? 'text-rose-600 dark:text-rose-300'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {weekdayShortLabels[i]}
                  </span>
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold transition-all ${
                      checked
                        ? 'bg-rose-500 text-white shadow-2xs'
                        : isTodayDot
                        ? 'border-2 border-rose-400 bg-white dark:bg-zinc-900'
                        : 'bg-zinc-200/80 dark:bg-zinc-800'
                    }`}
                  >
                    {checked ? '✓' : ''}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 ml-auto sm:ml-0">
            <div className="hidden md:block text-right">
              <p className="text-[10px] text-zinc-400">Tuần này</p>
              <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 tabular-nums">
                {weekCheckedCount}/7 ngày
              </p>
            </div>
            <button
              type="button"
              onClick={handleDailyCheckIn}
              disabled={isCheckedInToday}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                isCheckedInToday
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30'
                  : 'bg-rose-500 hover:bg-rose-600 text-white shadow-xs'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isCheckedInToday ? 'Đã điểm danh' : 'Điểm danh ngay'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* FOCUS NOW 1-TAP CARD + SMART DEADLINE RESCUE (Immediate Daily Retention) */}
      <section className="rounded-3xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-r from-indigo-50/90 via-white to-emerald-50/75 dark:from-[#10182E] dark:via-[#0E1526] dark:to-[#0C1D24] p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-zinc-900 dark:text-white leading-snug">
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
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Bắt đầu Focus ngay</span>
            </button>
          )}

          {deadlineStress.needsRescue && replanProposal.changes.length > 0 && onApplySmartReplan && (
            <button
              type="button"
              onClick={() => setReplanPreviewOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Cứu Deadline ({replanProposal.changes.length})</span>
            </button>
          )}

          {onOpenDuoIsland && (
            <button
              type="button"
              onClick={onOpenDuoIsland}
              className="px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              title={duoMist ? duoMist.label : 'Lập Đảo Chung 2 người cùng bạn thân'}
            >
              <span>💞</span>
              <span>
                {primaryDuoIsland
                  ? `${primaryDuoIsland.name} · ${primaryDuoIsland.streakDays}🔥`
                  : 'Đảo Chung 2 người'}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Smart Replan Before -> After Preview Modal */}
      <Modal
        open={replanPreviewOpen}
        onClose={() => setReplanPreviewOpen(false)}
        title="⚡ Cứu Deadline — Xem trước lịch sắp lại (1 chạm)"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            AI đã tìm khung giờ rảnh (giữ khoảng nghỉ Ultradian 15p) để dời{' '}
            <strong>{replanProposal.changes.length} việc quá giờ</strong> mà không bỏ sót bất kỳ mục tiêu nào. Bạn luôn có thể bấm <strong>Hoàn tác (Undo)</strong> ngay sau khi áp dụng.
          </p>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {replanProposal.changes.map((chg) => (
              <div
                key={chg.blockId}
                className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 space-y-1"
              >
                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{chg.title}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through">
                    {chg.beforeLabel}
                  </span>
                  <span className="text-zinc-400">→</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {chg.afterLabel}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setReplanPreviewOpen(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                onApplySmartReplan?.(replanProposal.nextBlocks, replanProposal.changes.length);
                setReplanPreviewOpen(false);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
            >
              Áp dụng lịch mới
            </button>
          </div>
        </div>
      </Modal>

      {/* GenZ Pastel Washi-Tape Bento Hub: "Hôm nay học gì?" */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-zinc-900 dark:text-white">
              Hôm nay học gì?
            </h2>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              — Mỗi ngày một chút, đều đặn là được.
            </span>
          </div>
          <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            Hôm nay: {completedToday}/{todayBlocks.length} việc xong
          </span>
        </div>

        {/* Row 1: 4 Tactile Pastel Washi-Tape Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
          <button
            type="button"
            onClick={() => onNavigateTab('focus-rooms')}
            className="group relative rounded-3xl p-4 pt-5 text-left border border-sky-200/90 dark:border-sky-500/25 bg-gradient-to-br from-[#e2f1ff] to-[#f1f8ff] dark:from-sky-950/50 dark:to-zinc-900/90 hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between min-h-[142px]"
          >
            <span className="pf-washi-tape bg-sky-400/75" />
            <div>
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/80 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300">
                5 PHÒNG LIVE
              </span>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-white mt-1.5">
                Focus Room
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5 leading-snug">
                Học chung, chia sẻ link mời &amp; bật nhạc Piano mưa cực chill
              </p>
            </div>
            <div className="flex items-center justify-between pt-3">
              <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 inline-flex items-center gap-1">
                Vào sảnh <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </span>
              <span className="pf-icon-badge w-9 h-9 rounded-2xl bg-white/85 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 flex items-center justify-center shadow-2xs">
                <Users className="w-4.5 h-4.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('study-studio')}
            className="group relative rounded-3xl p-4 pt-5 text-left border border-violet-200/90 dark:border-violet-500/25 bg-gradient-to-br from-[#efe7ff] to-[#f7f3ff] dark:from-violet-950/50 dark:to-zinc-900/90 hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between min-h-[142px]"
          >
            <span className="pf-washi-tape bg-violet-400/75" />
            <div>
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/80 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300">
                {dueFlashcardsCount > 0 ? `${dueFlashcardsCount} THẺ ĐẾN HẠN` : 'AI NOTEBOOK'}
              </span>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-white mt-1.5">
                Phòng Ôn Thi AI
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5 leading-snug">
                Thả slide PDF → tóm tắt, tạo đề thi thử &amp; Flashcard SM-2
              </p>
            </div>
            <div className="flex items-center justify-between pt-3">
              <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300 inline-flex items-center gap-1">
                Ôn ngay <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </span>
              <span className="pf-icon-badge w-9 h-9 rounded-2xl bg-white/85 dark:bg-violet-500/20 text-violet-600 dark:text-violet-300 flex items-center justify-center shadow-2xs">
                <FileUp className="w-4.5 h-4.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('tree-studio')}
            className="group relative rounded-3xl p-4 pt-5 text-left border border-orange-200/90 dark:border-orange-500/25 bg-gradient-to-br from-[#ffecdf] to-[#fff5ee] dark:from-orange-950/45 dark:to-zinc-900/90 hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between min-h-[142px]"
          >
            <span className="pf-washi-tape bg-orange-400/75" />
            <div>
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/80 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300">
                5 KIỂU CÂY
              </span>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-white mt-1.5">
                Trồng cây của tôi
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5 leading-snug">
                Tùy chỉnh cây, đổi nền trời sao &amp; hiệu ứng tuyết rơi
              </p>
            </div>
            <div className="flex items-center justify-between pt-3">
              <span className="text-[11px] font-bold text-orange-700 dark:text-orange-300 inline-flex items-center gap-1">
                Tùy chỉnh <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </span>
              <span className="pf-icon-badge w-9 h-9 rounded-2xl bg-white/85 dark:bg-orange-500/20 text-orange-600 dark:text-orange-300 flex items-center justify-center shadow-2xs">
                <Trees className="w-4.5 h-4.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('timeline')}
            className="group relative rounded-3xl p-4 pt-5 text-left border border-emerald-200/90 dark:border-emerald-500/25 bg-gradient-to-br from-[#dff6ea] to-[#effbf4] dark:from-emerald-950/45 dark:to-zinc-900/90 hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between min-h-[142px]"
          >
            <span className="pf-washi-tape bg-emerald-400/75" />
            <div>
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/80 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                {todayBlocks.length} KHUNG GIỜ
              </span>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-white mt-1.5">
                Timeline hôm nay
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5 leading-snug">
                Xếp lịch AI 0.5s cân bằng Học · Làm · Đi chơi · Nghỉ ngơi
              </p>
            </div>
            <div className="flex items-center justify-between pt-3">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                Mở lịch <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </span>
              <span className="pf-icon-badge w-9 h-9 rounded-2xl bg-white/85 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shadow-2xs">
                <CalendarClock className="w-4.5 h-4.5" />
              </span>
            </div>
          </button>
        </div>

        {/* Row 2: 3 Wider Pastel Washi-Tape Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-0.5">
          <button
            type="button"
            onClick={() => onNavigateTab('roadmaps')}
            className="group relative rounded-3xl p-4 pt-5 text-left border border-rose-200/90 dark:border-rose-500/25 bg-gradient-to-br from-[#ffe8ef] to-[#fff4f7] dark:from-rose-950/45 dark:to-zinc-900/90 hover:-translate-y-0.5 hover:shadow-md transition-all flex items-center justify-between gap-3"
          >
            <span className="pf-washi-tape bg-rose-400/75" />
            <div className="min-w-0">
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/80 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
                {roadmaps.length} LỘ TRÌNH · {overallPercent}%
              </span>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-white mt-1">
                Lộ trình &amp; Dự án
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5">
                Chia nhỏ từng chặng học tập &amp; KPI dễ theo dõi
              </p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-white/85 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0 shadow-2xs">
              <MapIcon className="w-5 h-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('import')}
            className="group relative rounded-3xl p-4 pt-5 text-left border border-amber-200/90 dark:border-amber-500/25 bg-gradient-to-br from-[#fdf4dc] to-[#fffaf0] dark:from-amber-950/45 dark:to-zinc-900/90 hover:-translate-y-0.5 hover:shadow-md transition-all flex items-center justify-between gap-3"
          >
            <span className="pf-washi-tape bg-amber-400/75" />
            <div className="min-w-0">
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/80 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
                QUÉT ẢNH AI
              </span>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-white mt-1">
                Quét TKB &amp; Ca làm
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5">
                Thả ảnh TKB tự động tách lịch, né ca làm thêm
              </p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-white/85 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0 shadow-2xs">
              <Camera className="w-5 h-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab(nearestExam ? 'study-studio' : 'ai-coach')}
            className="group relative rounded-3xl p-4 pt-5 text-left border border-indigo-200/90 dark:border-indigo-500/25 bg-gradient-to-br from-[#e7ecff] to-[#f4f6ff] dark:from-indigo-950/45 dark:to-zinc-900/90 hover:-translate-y-0.5 hover:shadow-md transition-all flex items-center justify-between gap-3"
          >
            <span className="pf-washi-tape bg-indigo-400/75" />
            <div className="min-w-0">
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/80 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                {nearestExam ? `CÒN ${nearestExam.daysLeft} NGÀY THI` : 'TRỢ LÝ GEMINI AI'}
              </span>
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-white mt-1 line-clamp-2 leading-snug">
                {nearestExam ? nearestExam.title : 'AI Cố vấn & Kỳ thi'}
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-0.5 truncate">
                {nearestExam
                  ? `Mục tiêu ngày ${nearestExam.examDate} · Ôn nước rút`
                  : 'Hỏi chiến lược ôn thi & cân bằng lịch trình'}
              </p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-white/85 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0 shadow-2xs">
              <Sparkles className="w-5 h-5" />
            </span>
          </button>
        </div>
      </section>

      {/* BENTO ROW 1: Live Now Aurora Command Card (7 cols) + Apple-Watch 4-Pillar Concentric Rings (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7">
          {onOpenSanctuary && onOpenVoiceReplanner && (
            <LiveNowBanner
              blocks={timelineBlocks}
              onOpenSanctuary={onOpenSanctuary}
              onOpenVoiceReplanner={onOpenVoiceReplanner}
              completedToday={completedToday}
              totalToday={todayBlocks.length}
              totalTodayMinutes={totalTodayMinutes}
              roadmapPercent={overallPercent}
              dueFlashcardsCount={dueFlashcardsCount}
              onOpenSrsReview={onOpenSrsReview}
            />
          )}
        </div>
        <div className="lg:col-span-5">
          <PillarRingsCard
            balanceScore={breakdown.balanceScore}
            minutes={breakdown.minutes}
            focusLabel={FOCUS_STYLE_META[profile.focusStyle].label}
          />
        </div>
      </div>

      {/* BENTO ROW 2: 24h Biological Energy Wave SVG + Burnout Pill (7 cols) + Illustrated 2D Floating Island Garden (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7">
          <EnergyWaveChart
            chronotype={effectiveHabits.chronotype}
            blocks={timelineBlocks}
            burnout={burnout}
            onSelectBlockFocus={onOpenSanctuary}
            onRebalanceWeek={onRebalanceWeek}
          />
        </div>
        <div className="lg:col-span-5">
          <LivingGardenScene
            userId={account.id}
            fullUnlock={fullUnlockGarden}
            onOpenSanctuary={() => onOpenSanctuary?.()}
          />
        </div>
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
                {completedToday}/{todayBlocks.length} khung giờ hoàn thành · Bấm ▶ để vào Phòng Focus ngay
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
                return (
                  <div
                    key={block.id}
                    className="group px-5 py-3 flex items-center gap-3.5 hover:bg-zinc-50/75 dark:hover:bg-zinc-800/35 transition-colors"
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
                        className="opacity-95 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus:opacity-100 min-h-[36px] min-w-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-all inline-flex items-center justify-center gap-1 shrink-0"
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
              className="p-3.5 rounded-2xl border border-violet-200/80 dark:border-violet-500/25 bg-gradient-to-br from-violet-50/80 to-white dark:from-violet-950/30 dark:to-zinc-900/80 hover:border-violet-300 dark:hover:border-violet-500/50 text-left transition-all shadow-2xs"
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
              className="p-3.5 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/25 bg-gradient-to-br from-indigo-50/80 to-white dark:from-indigo-950/30 dark:to-zinc-900/80 hover:border-indigo-300 dark:hover:border-indigo-500/50 text-left transition-all shadow-2xs"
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
                          className={`h-full rounded-full ${accent.bar} transition-all duration-300`}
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
    </div>
  );
};
