import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  ArrowRight,
  CalendarPlus,
  BookOpen,
  Target,
  TrendingUp,
  Sparkles,
  Scale,
  Brain,
  X,
  Activity,
  Command,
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
import { analyzeWeeklyBurnoutRisk } from '../utils/burnoutRadar';
import { getDueFlashcards } from '../utils/srs';
import { getRoadmapStats } from '../utils/storage';
import {
  ACCENT_STYLES,
  CATEGORY_STYLES,
  FOCUS_STYLE_META,
  PILLAR_META,
} from '../utils/styles';
import { LiveNowBanner } from './LiveNowBanner';
import { ConsistencyHeatmap } from './ConsistencyHeatmap';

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
  onOpenVoiceReplanner?: () => void;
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
  onOpenVoiceReplanner,
}) => {
  const today = getTodayKey();
  const weekDates = useMemo(() => getWeekDates(today), [today]);
  const dueFlashcardsCount = useMemo(
    () => getDueFlashcards(roadmaps, today).length,
    [roadmaps, today]
  );

  const burnout = useMemo(
    () => analyzeWeeklyBurnoutRisk(timelineBlocks, roadmaps, profile, today),
    [timelineBlocks, roadmaps, profile, today]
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
        done: roadmaps.length > 0 && roadmaps.some((r) => r.milestones.some((m) => m.lessons.length > 0)),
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
  const showOnboarding = !onboardingDismissed && completedOnboarding < onboardingSteps.length;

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
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {formatFullDateVi(today)} · {FOCUS_STYLE_META[profile.focusStyle].label}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
            Xin chào, {account.displayName}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {account.roleTitle} — cân bằng Học tập, Kiếm tiền, Sinh hoạt và Nghỉ ngơi theo nhịp riêng của bạn.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="px-3 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5"
              title="Mở bảng lệnh & thêm việc nhanh bằng tiếng Việt tự nhiên (Ctrl+K)"
            >
              <Command className="w-3.5 h-3.5 text-indigo-500" />
              <span>Lệnh nhanh</span>
              <kbd className="hidden sm:inline px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-mono text-zinc-400">
                Ctrl+K
              </kbd>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSrsReview}
            className="px-3.5 py-2 rounded-lg text-xs font-medium border border-violet-200 dark:border-violet-500/30 bg-violet-50/70 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 transition-colors flex items-center gap-1.5"
          >
            <Brain className="w-3.5 h-3.5" />
            <span>
              Ôn tập SM-2{dueFlashcardsCount > 0 ? ` (${dueFlashcardsCount})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('ai-coach')}
            className="px-3.5 py-2 rounded-lg text-xs font-medium border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-500/25 transition-colors flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hỏi AI Cố vấn</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('timeline')}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors flex items-center gap-1.5"
          >
            <span>Mở Timeline</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Now / Up Next Hero Countdown + 1-Tap Focus Sanctuary & Voice Re-Planner */}
      {onOpenSanctuary && onOpenVoiceReplanner && (
        <LiveNowBanner
          blocks={timelineBlocks}
          onOpenSanctuary={onOpenSanctuary}
          onOpenVoiceReplanner={onOpenVoiceReplanner}
        />
      )}

      {/* Cognitive Burnout Radar (AI Weekly Health Monitor) */}
      <section
        className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          burnout.level === 'overload'
            ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-950/20'
            : burnout.level === 'watch'
            ? 'border-amber-200 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20'
            : 'border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/15'
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Activity
              className={`w-4 h-4 shrink-0 ${
                burnout.level === 'overload'
                  ? 'text-rose-600 dark:text-rose-400'
                  : burnout.level === 'watch'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
            <span>Radar Quá tải Nhận thức: {burnout.headline}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/80 dark:bg-zinc-900/80 border border-black/5">
              Rủi ro {burnout.riskScore}%
            </span>
          </div>
          <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
            {burnout.reasons.length > 0 ? burnout.reasons.join(' · ') : burnout.suggestion}
          </p>
        </div>
        {burnout.level !== 'healthy' && onRebalanceWeek && (
          <button
            type="button"
            onClick={onRebalanceWeek}
            className="shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 transition-opacity"
          >
            Tự cân bằng lại tuần
          </button>
        )}
      </section>

      {/* 90-Day Consistency Heatmap & Living Focus Garden */}
      {onOpenSanctuary && (
        <ConsistencyHeatmap
          userId={account.id}
          blocks={timelineBlocks}
          onOpenSanctuary={() => onOpenSanctuary()}
        />
      )}

      {/* 3-Step First-Run Onboarding Checklist (Auto-hides once completed or dismissed) */}
      {showOnboarding && (
        <section className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Khởi động nhanh PathFlow ({completedOnboarding}/{onboardingSteps.length} bước)
              </p>
              <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                Hoàn thành 3 bước ngắn để hệ thống tối ưu lịch học &amp; làm việc đúng theo thói quen riêng của bạn.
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
                className={`p-3 rounded-lg border flex items-center justify-between gap-2 text-xs ${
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
                    className="shrink-0 px-2 py-1 rounded-md text-[11px] font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    {step.cta}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-xs font-medium">Điểm cân bằng tuần</span>
            <Scale className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {breakdown.balanceScore}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">/100 điểm</span>
          </div>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            {breakdown.shiftsScheduled}/{profile.targetShiftsPerWeek} ca làm mục tiêu tuần này
          </p>
        </div>

        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-xs font-medium">Tiến độ lộ trình học</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {overallPercent}%
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {allLessonStats.completed}/{allLessonStats.total} bài
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-xs font-medium">Việc trên lịch hôm nay</span>
            <Target className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {completedToday}/{todayBlocks.length}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">hoàn thành</span>
          </div>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            {todayBlocks.length === 0
              ? 'Chưa có khung giờ nào'
              : `Còn ${todayBlocks.length - completedToday} đầu việc hôm nay`}
          </p>
        </div>

        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
            <span className="text-xs font-medium">Thời lượng hoạt động hôm nay</span>
            <Clock className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {formatDurationVi(totalTodayMinutes)}
            </span>
          </div>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            Không tính thời gian nghỉ phục hồi
          </p>
        </div>
      </div>

      {/* 4-Pillar Balance Strip */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Phân bổ 4 trụ cột tuần này
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Học tập · Kiếm tiền · Sinh hoạt cuộc sống · Nghỉ ngơi phục hồi
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Tuỳ chỉnh lịch cố định &amp; ca làm
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {(['study', 'income', 'life', 'rest'] as const).map((pillar) => {
            const meta = PILLAR_META[pillar];
            const mins = breakdown.minutes[pillar];
            const pct =
              breakdown.totalMinutes === 0
                ? 0
                : Math.round((mins / breakdown.totalMinutes) * 100);
            return (
              <div
                key={pillar}
                className="p-3 rounded-lg border border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
                    <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <span className="text-[11px] font-semibold tabular-nums text-zinc-500">
                    {pct}%
                  </span>
                </div>
                <p className="text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                  {formatDurationVi(mins)}
                </p>
                <div className="h-1.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${meta.colorBar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Timeline preview */}
        <section className="lg:col-span-7 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Lịch trình hôm nay
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Đánh dấu nhanh các khung giờ đã hoàn thành
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('timeline')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <span>Xem Timeline</span>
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
                  className="mt-3 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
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
                    className="px-5 py-3 flex items-start gap-3.5 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/35 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleBlockComplete(block.id)}
                      className="mt-0.5 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shrink-0"
                      aria-label="Đánh dấu hoàn thành"
                    >
                      {block.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>

                    <div className="w-24 shrink-0 text-xs tabular-nums text-zinc-500 dark:text-zinc-400 pt-0.5">
                      {formatMinutesToTime(block.startMinute)} –{' '}
                      {formatMinutesToTime(block.startMinute + block.durationMinutes)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium leading-snug ${
                          block.completed
                            ? 'line-through text-zinc-400 dark:text-zinc-500'
                            : 'text-zinc-800 dark:text-zinc-100'
                        }`}
                      >
                        {block.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium ${cat.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`} />
                          {cat.label}
                        </span>
                        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                          {formatDurationVi(block.durationMinutes)}
                        </span>
                        {block.linkedRoadmapId && (
                          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                            <BookOpen className="w-3 h-3" />
                            Từ lộ trình
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active Roadmaps */}
        <section className="lg:col-span-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden flex flex-col">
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
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <span>Tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 space-y-3.5 flex-1">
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
                    className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/60 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenRoadmap(rm.id)}
                        className="text-left group"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${accent.dot}`} />
                          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            {rm.title}
                          </h3>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {rm.category} · {stats.completedLessons}/{stats.totalLessons} bài · Còn{' '}
                          {formatDurationVi(stats.remainingMinutes)}
                        </p>
                      </button>
                      <span className="text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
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
                      <div className="pt-1 flex items-center justify-between gap-2 border-t border-zinc-200/60 dark:border-zinc-800">
                        <div className="min-w-0">
                          <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                            Bài học tiếp theo
                          </p>
                          <p className="text-xs font-medium text-zinc-700 dark:text-zinc-200 truncate">
                            {next.lesson.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onQuickScheduleLesson(rm, next.milestone.id, next.lesson)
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
        </section>
      </div>
    </div>
  );
};
