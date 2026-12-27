import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Flame,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Users,
  Zap,
} from 'lucide-react';
import type { CompanionPetSettings, TimelineBlock } from '../types';
import type { PetGrowthInfo } from '../data/petQuotes';
import { formatDurationVi, formatMinutesToTime } from '../utils/date';
import { IslandPetAvatar } from './IslandPetAvatar';
import {
  claimFocusSessionOnce,
  clearActiveFocusSession,
  createFocusSessionId,
  getActiveFocusSessionStorageKey,
  restoreActiveFocusSession,
  saveActiveFocusSession,
} from '../utils/focusSessionPersistence';
import { playFocusCompleteChime } from '../utils/sound';
import { launchCelebrationConfetti } from '../utils/confetti';

interface OverviewPlaygroundModeProps {
  userId: string;
  petSettings: CompanionPetSettings;
  petGrowth: PetGrowthInfo;
  petBouncing: boolean;
  activePetQuoteText: string;
  canCycleQuote: boolean;
  onCyclePetQuote: () => void;
  onOpenPetModal: () => void;
  streakDays: number;
  todayBlocks: TimelineBlock[];
  focusNow: {
    title: string;
    subtitle: string;
    durationMinutes: number;
    block?: TimelineBlock;
  };
  overdueTodayCount: number;
  onCompleteFocusSession?: (minutes: number, taskTitle: string) => void;
  onOpenStudyRooms: () => void;
  onToggleBlockComplete: (blockId: string) => void;
  onOpenSmartReplan?: () => void;
}

interface InlineTimerState {
  sessionId: string;
  taskTitle: string;
  totalMinutes: number;
  running: boolean;
  startedAtMs: number | null;
  accumulatedSec: number;
  elapsedSeconds: number;
}

export const OverviewPlaygroundMode: React.FC<OverviewPlaygroundModeProps> = ({
  userId,
  petSettings,
  petGrowth,
  petBouncing,
  activePetQuoteText,
  canCycleQuote,
  onCyclePetQuote,
  onOpenPetModal,
  streakDays,
  todayBlocks,
  focusNow,
  overdueTodayCount,
  onCompleteFocusSession,
  onOpenStudyRooms,
  onToggleBlockComplete,
  onOpenSmartReplan,
}) => {
  const [listExpanded, setListExpanded] = useState(false);
  const [inlineTimer, setInlineTimer] = useState<InlineTimerState | null>(() => {
    const restored = restoreActiveFocusSession(userId);
    if (!restored) return null;
    return {
      sessionId: restored.sessionId,
      taskTitle: restored.taskTitle,
      totalMinutes: restored.totalMinutes,
      running: restored.running,
      startedAtMs: restored.startedAtMs,
      accumulatedSec: restored.accumulatedSec,
      elapsedSeconds: restored.elapsedSeconds,
    };
  });
  const [completionBanner, setCompletionBanner] = useState<string | null>(null);
  const timerRef = useRef<InlineTimerState | null>(inlineTimer);
  timerRef.current = inlineTimer;

  // Cross-tab persistence sync (F5 / second tab stays aligned)
  useEffect(() => {
    const storageKey = getActiveFocusSessionStorageKey(userId);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== storageKey) return;
      const restored = restoreActiveFocusSession(userId);
      if (!restored) {
        setInlineTimer(null);
      } else {
        setInlineTimer({
          sessionId: restored.sessionId,
          taskTitle: restored.taskTitle,
          totalMinutes: restored.totalMinutes,
          running: restored.running,
          startedAtMs: restored.startedAtMs,
          accumulatedSec: restored.accumulatedSec,
          elapsedSeconds: restored.elapsedSeconds,
        });
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userId]);

  const finishInlineSession = (state: InlineTimerState, isManualComplete: boolean) => {
    const totalSeconds = Math.max(60, Math.round(state.totalMinutes * 60));
    const liveDelta =
      state.running && state.startedAtMs
        ? Math.max(0, Math.floor((Date.now() - state.startedAtMs) / 1000))
        : 0;
    const elapsed = Math.min(totalSeconds, state.accumulatedSec + liveDelta);
    const rawMins = Math.round(elapsed / 60);
    // Manual early finish credits actual minutes focused (min 1m if >=30s or fallback to 1m), capped at totalMinutes
    const creditedMins = isManualComplete
      ? Math.max(1, Math.min(state.totalMinutes, rawMins || 1))
      : state.totalMinutes;

    clearActiveFocusSession(userId);
    setInlineTimer(null);

    if (!claimFocusSessionOnce(userId, state.sessionId)) {
      return;
    }

    playFocusCompleteChime();
    launchCelebrationConfetti();
    onCompleteFocusSession?.(creditedMins, state.taskTitle);
    setCompletionBanner(`Tuyệt vời! Đã ghi nhận ${creditedMins} phút tập trung cho "${state.taskTitle}".`);
    window.setTimeout(() => setCompletionBanner(null), 5000);
  };

  // Wall-clock tick (immune to background tab throttling & F5 drift)
  useEffect(() => {
    if (!inlineTimer || !inlineTimer.running) return;
    const tick = () => {
      const cur = timerRef.current;
      if (!cur || !cur.running || !cur.startedAtMs) return;
      const totalSeconds = Math.max(60, Math.round(cur.totalMinutes * 60));
      const delta = Math.max(0, Math.floor((Date.now() - cur.startedAtMs) / 1000));
      const nextElapsed = Math.min(totalSeconds, cur.accumulatedSec + delta);
      if (nextElapsed >= totalSeconds) {
        finishInlineSession({ ...cur, elapsedSeconds: totalSeconds }, false);
        return;
      }
      setInlineTimer((prev) =>
        prev && prev.sessionId === cur.sessionId
          ? { ...prev, elapsedSeconds: nextElapsed }
          : prev
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inlineTimer?.running, inlineTimer?.sessionId]);

  const handleStartInlineFocus = () => {
    const safeMinutes = Math.max(5, Math.min(180, Math.round(focusNow.durationMinutes || 25)));
    const now = Date.now();
    const nextState: InlineTimerState = {
      sessionId: createFocusSessionId(),
      taskTitle: focusNow.title,
      totalMinutes: safeMinutes,
      running: true,
      startedAtMs: now,
      accumulatedSec: 0,
      elapsedSeconds: 0,
    };
    saveActiveFocusSession(userId, {
      sessionId: nextState.sessionId,
      taskTitle: nextState.taskTitle,
      totalMinutes: nextState.totalMinutes,
      species: 'sprout',
      useCustomTreeArtwork: false,
      running: true,
      startedAtMs: now,
      accumulatedSec: 0,
      savedAtMs: now,
    });
    setCompletionBanner(null);
    setInlineTimer(nextState);
  };

  const handleTogglePauseResume = () => {
    if (!inlineTimer) return;
    const now = Date.now();
    const totalSeconds = Math.max(60, Math.round(inlineTimer.totalMinutes * 60));
    if (inlineTimer.running) {
      const liveDelta = inlineTimer.startedAtMs
        ? Math.max(0, Math.floor((now - inlineTimer.startedAtMs) / 1000))
        : 0;
      const nextAcc = Math.min(totalSeconds, inlineTimer.accumulatedSec + liveDelta);
      const paused: InlineTimerState = {
        ...inlineTimer,
        running: false,
        startedAtMs: null,
        accumulatedSec: nextAcc,
        elapsedSeconds: nextAcc,
      };
      saveActiveFocusSession(userId, {
        sessionId: paused.sessionId,
        taskTitle: paused.taskTitle,
        totalMinutes: paused.totalMinutes,
        species: 'sprout',
        useCustomTreeArtwork: false,
        running: false,
        startedAtMs: null,
        accumulatedSec: nextAcc,
        savedAtMs: now,
      });
      setInlineTimer(paused);
    } else {
      const resumed: InlineTimerState = {
        ...inlineTimer,
        running: true,
        startedAtMs: now,
      };
      saveActiveFocusSession(userId, {
        sessionId: resumed.sessionId,
        taskTitle: resumed.taskTitle,
        totalMinutes: resumed.totalMinutes,
        species: 'sprout',
        useCustomTreeArtwork: false,
        running: true,
        startedAtMs: now,
        accumulatedSec: resumed.accumulatedSec,
        savedAtMs: now,
      });
      setInlineTimer(resumed);
    }
  };

  const handleCancelInlineTimer = () => {
    clearActiveFocusSession(userId);
    setInlineTimer(null);
  };

  const remainingBlocks = todayBlocks.filter((b) => !b.completed);
  const completedCount = todayBlocks.length - remainingBlocks.length;

  const totalTimerSec = inlineTimer ? Math.max(60, Math.round(inlineTimer.totalMinutes * 60)) : 0;
  const remainingTimerSec = inlineTimer
    ? Math.max(0, totalTimerSec - inlineTimer.elapsedSeconds)
    : 0;
  const timerMM = String(Math.floor(remainingTimerSec / 60)).padStart(2, '0');
  const timerSS = String(remainingTimerSec % 60).padStart(2, '0');
  const timerProgressPct =
    inlineTimer && totalTimerSec > 0
      ? Math.min(100, Math.round((inlineTimer.elapsedSeconds / totalTimerSec) * 100))
      : 0;

  return (
    <div data-testid="overview-playground-mode" className="space-y-4">
      {/* Main Violet Hero Stage — 1 clear big action button + Inline Countdown Timer */}
      <section className="relative overflow-hidden rounded-3xl border border-violet-200/90 dark:border-violet-500/30 bg-gradient-to-b from-violet-50 via-purple-50/70 to-white dark:from-[#1b1233] dark:via-[#150f29] dark:to-zinc-950 p-5 sm:p-8 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-violet-400/20 dark:bg-violet-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 w-56 h-56 rounded-full bg-fuchsia-400/15 dark:bg-fuchsia-500/15 blur-3xl"
        />

        <div className="relative max-w-xl mx-auto flex flex-col items-center text-center space-y-4">
          {completionBanner && (
            <div className="w-full px-4 py-2.5 rounded-2xl border border-emerald-300/80 dark:border-emerald-500/40 bg-emerald-50/95 dark:bg-emerald-950/50 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              {completionBanner}
            </div>
          )}

          {/* Interactive Pet Quote Bubble */}
          {petSettings.showBubble && (
            <button
              type="button"
              data-testid="playground-pet-bubble"
              onClick={onCyclePetQuote}
              aria-disabled={!canCycleQuote}
              className={`group inline-flex items-center gap-2 max-w-md px-4 py-2 rounded-2xl border border-violet-200/90 dark:border-violet-500/35 bg-white/95 dark:bg-zinc-900/90 shadow-xs text-xs sm:text-sm text-zinc-800 dark:text-zinc-100 transition-colors ${
                canCycleQuote ? 'cursor-pointer hover:border-violet-400' : 'cursor-default'
              }`}
            >
              <span className="leading-snug line-clamp-2">
                <strong className="text-violet-700 dark:text-violet-300 mr-1">
                  {petSettings.customName}:
                </strong>
                {activePetQuoteText}
              </span>
              {canCycleQuote && (
                <RefreshCw className="w-3.5 h-3.5 shrink-0 text-violet-400 group-hover:text-violet-600 dark:group-hover:text-violet-300" />
              )}
            </button>
          )}

          {/* Large Hero Companion Pet */}
          <button
            type="button"
            data-testid="playground-pet-hero"
            onClick={onOpenPetModal}
            aria-label={`Tùy chỉnh ${petSettings.customName}`}
            className={`w-24 h-24 sm:w-32 sm:h-32 p-2.5 rounded-3xl border-2 border-violet-200/90 dark:border-violet-400/40 bg-white/90 dark:bg-violet-950/60 shadow-lg shadow-violet-500/10 flex items-center justify-center transition-transform active:scale-95 ${
              petBouncing ? 'pf-pet-bounce' : ''
            }`}
          >
            <IslandPetAvatar
              petId={petSettings.petId}
              stage={petGrowth.stage}
              size={108}
              className="w-full h-full"
            />
          </button>

          {/* Compact Pet Level & Streak Pill */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold">
            <span className="px-2.5 py-1 rounded-full bg-violet-100/90 dark:bg-violet-500/20 text-violet-800 dark:text-violet-200 border border-violet-200/80 dark:border-violet-400/30">
              {petSettings.customName} · Cấp {petGrowth.stage} ({petGrowth.label})
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100/90 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-200/80 dark:border-amber-400/30">
              <Flame className="w-3 h-3 text-amber-500" />
              {streakDays} ngày
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white/80 dark:bg-zinc-900/80 text-zinc-600 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-700 tabular-nums">
              {completedCount}/{todayBlocks.length} việc
            </span>
          </div>

          {/* Single Focused Task Spotlight */}
          <div className="space-y-1 pt-1">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-violet-600 dark:text-violet-300">
              {inlineTimer
                ? inlineTimer.running
                  ? 'Đang tập trung ngay tại đây'
                  : 'Đang tạm dừng phiên học'
                : 'Việc quan trọng nhất ngay lúc này'}
            </p>
            <h2 className="text-lg sm:text-2xl font-extrabold text-zinc-900 dark:text-white leading-snug line-clamp-2">
              {inlineTimer ? inlineTimer.taskTitle : focusNow.title}
            </h2>
            {!inlineTimer && (
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                {focusNow.subtitle}
              </p>
            )}
          </div>

          {/* INLINE COUNTDOWN TIMER OR THE ONE BIG PRIMARY BUTTON */}
          {inlineTimer ? (
            <div
              data-testid="playground-inline-timer"
              className="w-full max-w-md rounded-2xl border border-violet-300/80 dark:border-violet-400/40 bg-white/95 dark:bg-zinc-900/90 p-4 sm:p-5 shadow-md space-y-3.5"
            >
              <div className="space-y-1">
                <p
                  data-testid="playground-inline-clock"
                  className="text-4xl sm:text-5xl font-light font-mono tabular-nums tracking-tight text-violet-700 dark:text-violet-200"
                >
                  {timerMM}:{timerSS}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Bền bỉ qua F5 · Tiến độ {timerProgressPct}% ({inlineTimer.totalMinutes} phút)
                </p>
              </div>

              <div className="h-2 rounded-full bg-violet-100 dark:bg-violet-950 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-[width] duration-500"
                  style={{ width: `${timerProgressPct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  data-testid="playground-timer-pause-btn"
                  onClick={handleTogglePauseResume}
                  className="min-h-[46px] flex-1 min-w-[120px] px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  {inlineTimer.running ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>Tạm dừng</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Tiếp tục</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="playground-timer-complete-btn"
                  onClick={() => finishInlineSession(inlineTimer, true)}
                  className="min-h-[46px] flex-1 min-w-[120px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Hoàn thành</span>
                </button>

                <button
                  type="button"
                  data-testid="playground-timer-reset-btn"
                  onClick={handleCancelInlineTimer}
                  title="Hủy phiên đếm giờ"
                  aria-label="Hủy phiên đếm giờ"
                  className="min-h-[46px] min-w-[46px] px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 inline-flex items-center justify-center transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-testid="playground-primary-start-btn"
              onClick={handleStartInlineFocus}
              className="w-full sm:w-auto sm:min-w-[300px] min-h-[52px] px-7 py-3.5 rounded-2xl bg-violet-600 hover:bg-violet-700 active:scale-[0.99] text-white text-sm sm:text-base font-bold shadow-lg shadow-violet-600/25 inline-flex items-center justify-center gap-2.5 transition-[transform,opacity,background-color,border-color]"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Bắt đầu học ngay ({focusNow.durationMinutes} phút)</span>
            </button>
          )}

          {/* Compact Secondary Row (Mark Done + Overdue Chip + Toggle Remaining List) */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {focusNow.block && !focusNow.block.completed && (
              <button
                type="button"
                onClick={() => onToggleBlockComplete(focusNow.block!.id)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-violet-200 dark:border-violet-500/30 bg-white/85 dark:bg-zinc-900/80 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 text-xs font-semibold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Đánh dấu xong</span>
              </button>
            )}

            {overdueTodayCount > 0 && onOpenSmartReplan && (
              <button
                type="button"
                data-testid="playground-replan-chip"
                onClick={onOpenSmartReplan}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-300/90 dark:border-amber-500/40 bg-amber-50/90 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-xs font-bold text-amber-800 dark:text-amber-200 inline-flex items-center gap-1.5 transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>Xếp lại {overdueTodayCount} việc bị trễ</span>
              </button>
            )}

            {todayBlocks.length > 0 && (
              <button
                type="button"
                data-testid="playground-toggle-list-btn"
                onClick={() => setListExpanded((v) => !v)}
                aria-expanded={listExpanded}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-zinc-200/80 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/70 text-xs font-medium text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1 transition-colors"
              >
                <span>
                  {remainingBlocks.length > 0
                    ? `Xem ${remainingBlocks.length} việc còn lại`
                    : `Xem tất cả ${todayBlocks.length} việc`}
                </span>
                {listExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {/* Subtle link to 24/7 Study Rooms if user wants to co-study */}
          <button
            type="button"
            data-testid="playground-open-rooms-link"
            onClick={onOpenStudyRooms}
            className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:text-violet-800 dark:hover:text-violet-200 inline-flex items-center gap-1.5 pt-0.5 transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Vào Phòng học 24/7</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Collapsible Today List (keeps Playground clean unless expanded) */}
      {listExpanded && todayBlocks.length > 0 && (
        <section className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
          {todayBlocks.map((b) => (
            <div
              key={b.id}
              className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
            >
              <button
                type="button"
                onClick={() => onToggleBlockComplete(b.id)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-emerald-500 shrink-0"
                aria-label={`Đánh dấu hoàn thành ${b.title}`}
              >
                {b.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Circle className="w-4 h-4" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-xs sm:text-sm font-medium truncate ${
                    b.completed
                      ? 'line-through text-zinc-400'
                      : 'text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {b.title}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {formatMinutesToTime(b.startMinute)}–
                  {formatMinutesToTime(b.startMinute + b.durationMinutes)} ·{' '}
                  {formatDurationVi(b.durationMinutes)}
                </p>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
