import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  CalendarPlus,
  BookOpen,
  Sparkles,
  Brain,
  X,
  Command,
  Play,
  FileUp,
  Camera,
  Flame,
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
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Editorial Header — Ultra-clean, Linear/Apple style (2 primary actions) */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {formatFullDateVi(today)} · {FOCUS_STYLE_META[profile.focusStyle].label}
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mt-0.5">
            Xin chào, {account.displayName}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            {account.roleTitle} — cân bằng Học tập, Công việc, Sinh hoạt &amp; Phục hồi theo nhịp sinh học.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 shadow-2xs transition-colors inline-flex items-center gap-1.5"
              title="Mở bảng lệnh & thêm việc nhanh bằng tiếng Việt tự nhiên (Ctrl+K)"
            >
              <Command className="w-3.5 h-3.5 text-indigo-500" />
              <span>Lệnh nhanh</span>
              <kbd className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-[10px] font-mono text-zinc-400">
                Ctrl+K
              </kbd>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('timeline')}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 shadow-xs transition-opacity inline-flex items-center gap-1.5"
          >
            <span>Mở Timeline</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* V7 Quick Magic Dropzone Strip — 1-Tap Slide/PDF Study Studio, TKB Scan & Exam Countdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('study-studio')}
          className="group p-3.5 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-r from-indigo-50/80 via-white to-white dark:from-indigo-950/35 dark:via-zinc-900/90 dark:to-zinc-900/90 hover:border-indigo-400 dark:hover:border-indigo-500/60 text-left flex items-center gap-3 shadow-2xs transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            <FileUp className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
              Thả Slide PDF → Phòng Ôn Thi AI
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              Tóm tắt · Hỏi đáp tài liệu · Đề thi thử &amp; SM-2
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-indigo-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('import')}
          className="group p-3.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 hover:border-emerald-300 dark:hover:border-emerald-500/40 text-left flex items-center gap-3 shadow-2xs transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Camera className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
              Quét Ảnh TKB &amp; Ca Làm Thêm
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              Tự tách giờ học, né ca làm &amp; giữ giờ đi chơi
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-emerald-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('study-studio')}
          className={`group p-3.5 rounded-2xl border text-left flex items-center gap-3 shadow-2xs transition-all ${
            nearestExam
              ? 'border-amber-200/90 dark:border-amber-500/30 bg-gradient-to-r from-amber-50/80 via-white to-white dark:from-amber-950/30 dark:via-zinc-900/90 dark:to-zinc-900/90 hover:border-amber-400'
              : 'border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 hover:border-amber-300'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Flame className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
              {nearestExam
                ? `Còn ${nearestExam.daysLeft} ngày tới kỳ thi`
                : 'Đếm ngược Kỳ Thi & Ôn Nước Rút'}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              {nearestExam
                ? `${nearestExam.title} (${nearestExam.examDate})`
                : 'Đặt ngày thi để AI tự rải lịch ôn lên tuần'}
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-500 shrink-0" />
        </button>
      </div>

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
                      className="text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shrink-0"
                      aria-label="Đánh dấu hoàn thành"
                    >
                      {block.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>

                    <div className="w-24 shrink-0 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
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
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium ${cat.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`} />
                          {cat.label}
                        </span>
                        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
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
                        className="opacity-80 sm:opacity-0 sm:group-hover:opacity-100 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-all inline-flex items-center gap-1 shrink-0"
                        title="Vào Phòng Focus Đắm Chìm cho khung giờ này"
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
