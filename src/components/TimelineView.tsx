import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  BookOpen,
  CalendarPlus,
  GripVertical,
  Copy,
  Trash2,
  Sparkles,
  Heart,
  CalendarRange,
  Brain,
  ArrowRight,
  CalendarCheck,
  Share2,
  Play,
  Users,
  LayoutGrid,
  List,
  AlertTriangle,
  Wand2,
  Mic,
  Trees,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Zap,
  RotateCcw,
} from 'lucide-react';
import {
  BlockCategory,
  LessonItem,
  Roadmap,
  TimelineBlock,
  UserLifestyleProfile,
} from '../types';
import {
  addDays,
  formatDurationVi,
  formatFullDateVi,
  formatMinutesToTime,
  formatShortDateVi,
  formatWeekdayShort,
  getDayBlockStats,
  getTodayKey,
  getWeekDates,
  parseDateKey,
} from '../utils/date';
import { getTermPhaseForDate } from '../utils/scheduler';
import { getDueFlashcards } from '../utils/srs';
import { getStudyProtocolMeta } from '../data/scienceMethods';
import { ACCENT_STYLES, CATEGORY_STYLES } from '../utils/styles';
import { buildSmartReplanProposal } from '../utils/smartReplan';
import { SmartReplanPreviewModal } from './SmartReplanPreviewModal';

const START_HOUR = 6; // Clean 06:00 start (eliminates dead 05:00 blank gap)
const END_HOUR = 23; // Renders through 24:00
const TOTAL_HOURS = END_HOUR - START_HOUR + 1;
const HOUR_HEIGHT = 68; // Generous breathing room per hour
const MINUTE_HEIGHT = HOUR_HEIGHT / 60;
const MIN_START_MINUTE = START_HOUR * 60;
const MAX_END_MINUTE = (END_HOUR + 1) * 60;

type PillarFilterId = 'all' | 'study' | 'work' | 'life' | 'rest';

const PILLAR_FILTERS: {
  id: PillarFilterId;
  label: string;
  dot: string;
  categories: BlockCategory[];
}[] = [
  { id: 'all', label: 'Tất cả', dot: 'bg-zinc-400', categories: [] },
  {
    id: 'study',
    label: 'Học tập',
    dot: 'bg-indigo-500',
    categories: ['school', 'study', 'deep-focus', 'review'],
  },
  {
    id: 'work',
    label: 'Công việc',
    dot: 'bg-emerald-500',
    categories: ['work', 'event'],
  },
  {
    id: 'life',
    label: 'Đi chơi & Đời sống',
    dot: 'bg-pink-500',
    categories: ['social', 'personal'],
  },
  {
    id: 'rest',
    label: 'Nghỉ ngơi',
    dot: 'bg-sky-500',
    categories: ['break'],
  },
];

function matchesPillarFilter(cat: BlockCategory, filter: PillarFilterId): boolean {
  if (filter === 'all') return true;
  const meta = PILLAR_FILTERS.find((f) => f.id === filter);
  return meta ? meta.categories.includes(cat) : true;
}

interface PositionedBlock {
  block: TimelineBlock;
  col: number;
  totalCols: number;
}

function computeOverlapLayout(blocks: TimelineBlock[]): PositionedBlock[] {
  const sorted = [...blocks].sort(
    (a, b) => a.startMinute - b.startMinute || b.durationMinutes - a.durationMinutes
  );

  const clusters: TimelineBlock[][] = [];
  let currentCluster: TimelineBlock[] = [];
  let clusterEnd = -1;

  for (const b of sorted) {
    const end = b.startMinute + b.durationMinutes;
    if (currentCluster.length === 0 || b.startMinute < clusterEnd) {
      currentCluster.push(b);
      clusterEnd = Math.max(clusterEnd, end);
    } else {
      clusters.push(currentCluster);
      currentCluster = [b];
      clusterEnd = end;
    }
  }
  if (currentCluster.length > 0) clusters.push(currentCluster);

  const result: PositionedBlock[] = [];
  for (const cluster of clusters) {
    const colEndTimes: number[] = [];
    const assigned: { block: TimelineBlock; col: number }[] = [];

    for (const b of cluster) {
      let col = colEndTimes.findIndex((endTime) => endTime <= b.startMinute);
      if (col === -1) {
        col = colEndTimes.length;
        colEndTimes.push(b.startMinute + b.durationMinutes);
      } else {
        colEndTimes[col] = b.startMinute + b.durationMinutes;
      }
      assigned.push({ block: b, col });
    }

    const totalCols = Math.max(1, colEndTimes.length);
    for (const item of assigned) {
      result.push({ block: item.block, col: item.col, totalCols });
    }
  }
  return result;
}

interface TimelineViewProps {
  selectedDate: string;
  onChangeDate: (date: string) => void;
  profile: UserLifestyleProfile;
  blocks: TimelineBlock[];
  roadmaps: Roadmap[];
  onCreateBlockAt: (date: string, startMinute: number) => void;
  onEditBlock: (block: TimelineBlock) => void;
  onUpdateBlock: (block: TimelineBlock) => void;
  onToggleBlockComplete: (blockId: string) => void;
  onDuplicateBlockTomorrow: (block: TimelineBlock) => void;
  onQuickShiftBlockTomorrow?: (block: TimelineBlock) => void;
  onDeleteBlock: (blockId: string) => void;
  onScheduleLessonToDate: (
    roadmap: Roadmap,
    milestoneId: string,
    lesson: LessonItem,
    date: string
  ) => void;
  onAutoGenerateWeek: (forceMonthlyEvent: boolean) => void;
  onOpenTermPlanner: () => void;
  onExportCalendarIcs: () => void;
  onOpenWeeklyWrapped: () => void;
  onOpenFreeSlotMatcher: () => void;
  onOpenFocusPod?: () => void;
  onOpenSanctuary?: (taskTitle?: string, minutes?: number) => void;
  onApplySmartReplan?: (nextBlocks: TimelineBlock[], movedCount: number) => void;
  canUndoSmartReplan?: boolean;
  onUndoSmartReplan?: () => void;
  onOpenVoiceReplanner?: () => void;
  onOpenSrsReview: () => void;
  onOpenStudyLesson: (roadmapId: string, milestoneId: string, lessonId: string) => void;
  hasMonthlyEvents: boolean;
  onOpenHangoutModal: () => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  selectedDate,
  onChangeDate,
  profile,
  blocks,
  roadmaps,
  onCreateBlockAt,
  onEditBlock,
  onUpdateBlock,
  onToggleBlockComplete,
  onDuplicateBlockTomorrow,
  onQuickShiftBlockTomorrow,
  onDeleteBlock,
  onScheduleLessonToDate,
  onAutoGenerateWeek,
  onOpenTermPlanner,
  onExportCalendarIcs,
  onOpenWeeklyWrapped,
  onOpenFreeSlotMatcher,
  onOpenFocusPod,
  onOpenSanctuary,
  onApplySmartReplan,
  canUndoSmartReplan = false,
  onUndoSmartReplan,
  onOpenVoiceReplanner,
  onOpenSrsReview,
  onOpenStudyLesson,
  hasMonthlyEvents,
  onOpenHangoutModal,
}) => {
  const today = getTodayKey();
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [pillarFilter, setPillarFilter] = useState<PillarFilterId>('all');
  const [showBacklog, setShowBacklog] = useState(true);
  const [openMenu, setOpenMenu] = useState<'ai' | 'tools' | null>(null);
  const [replanPreviewOpen, setReplanPreviewOpen] = useState(false);
  const [showDragHint, setShowDragHint] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pathflow_timeline_hint_seen_v1') !== '1';
    } catch {
      return false;
    }
  });
  const dismissDragHint = () => {
    setShowDragHint(false);
    try {
      localStorage.setItem('pathflow_timeline_hint_seen_v1', '1');
    } catch {
      // ignore
    }
  };
  const [draggingWeekBlockId, setDraggingWeekBlockId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  const canvasScrollRef = useRef<HTMLDivElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const dueFlashcardsCount = useMemo(
    () => getDueFlashcards(roadmaps, today).length,
    [roadmaps, today]
  );
  const phaseInfo = useMemo(
    () => getTermPhaseForDate(selectedDate, profile),
    [selectedDate, profile]
  );
  const protocolMeta = useMemo(
    () => getStudyProtocolMeta(profile.studyMethod),
    [profile.studyMethod]
  );

  const [nowMinutes, setNowMinutes] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  const replanProposal = useMemo(
    () => buildSmartReplanProposal(blocks, profile, today, nowMinutes),
    [blocks, profile, today, nowMinutes]
  );

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    if (!openMenu) return;
    const handleClick = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', handleClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openMenu]);

  // Cron / Notion Calendar keyboard shortcuts: ←/→ change day, T = Today, N = New block
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onChangeDate(addDays(selectedDate, -1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onChangeDate(addDays(selectedDate, 1));
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        onChangeDate(today);
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onCreateBlockAt(selectedDate, 9 * 60);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedDate, today, onChangeDate, onCreateBlockAt]);

  // Drag / Resize live state
  const [dragPreview, setDragPreview] = useState<{
    blockId: string;
    startMinute: number;
    durationMinutes: number;
    mode: 'move' | 'resize';
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const allDayBlocks = useMemo(
    () => blocks.filter((b) => b.date === selectedDate),
    [blocks, selectedDate]
  );

  const dayBlocks = useMemo(() => {
    return allDayBlocks
      .filter((b) => matchesPillarFilter(b.category, pillarFilter))
      .map((b) =>
        dragPreview && dragPreview.blockId === b.id
          ? {
              ...b,
              startMinute: dragPreview.startMinute,
              durationMinutes: dragPreview.durationMinutes,
            }
          : b
      );
  }, [allDayBlocks, pillarFilter, dragPreview]);

  const positionedBlocks = useMemo(() => computeOverlapLayout(dayBlocks), [dayBlocks]);

  // Smart auto-scroll to first block of the day (or 07:30) so user never stares at empty early morning hours
  useEffect(() => {
    if (viewMode !== 'day' || !canvasScrollRef.current) return;
    const earliest = allDayBlocks.reduce<number>(
      (min, b) => Math.min(min, b.startMinute),
      8 * 60
    );
    const targetMin = Math.max(MIN_START_MINUTE, Math.min(earliest, 9 * 60) - 45);
    const scrollPx = Math.max(0, (targetMin - MIN_START_MINUTE) * MINUTE_HEIGHT);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    canvasScrollRef.current.scrollTo({ top: scrollPx, behavior: reduced ? 'auto' : 'smooth' });
  }, [selectedDate, viewMode]);

  // Detect conflicts between flexible and fixed blocks
  const fixedConflictsToday = useMemo(() => {
    const fixed = allDayBlocks.filter(
      (b) => b.category === 'school' || b.category === 'work' || b.category === 'event'
    );
    const flex = allDayBlocks.filter(
      (b) => b.category !== 'school' && b.category !== 'work' && b.category !== 'event'
    );
    const conflicting: { flexBlock: TimelineBlock; fixedBlock: TimelineBlock }[] = [];
    for (const fl of flex) {
      const flEnd = fl.startMinute + fl.durationMinutes;
      const hit = fixed.find(
        (fx) => fl.startMinute < fx.startMinute + fx.durationMinutes && fx.startMinute < flEnd
      );
      if (hit) conflicting.push({ flexBlock: fl, fixedBlock: hit });
    }
    return conflicting;
  }, [allDayBlocks]);

  const handleAutoResolveConflict = (flexBlock: TimelineBlock) => {
    const sameDayOthers = allDayBlocks
      .filter((b) => b.id !== flexBlock.id)
      .sort((a, b) => a.startMinute - b.startMinute);

    for (let cand = 7 * 60; cand <= 22 * 60 - flexBlock.durationMinutes; cand += 15) {
      const candEnd = cand + flexBlock.durationMinutes;
      const busy = sameDayOthers.some(
        (o) => cand < o.startMinute + o.durationMinutes + 10 && o.startMinute < candEnd + 10
      );
      if (!busy) {
        onUpdateBlock({ ...flexBlock, startMinute: cand });
        return;
      }
    }
    onUpdateBlock({
      ...flexBlock,
      date: addDays(flexBlock.date, 1),
      startMinute: 14 * 60 + 15,
    });
  };

  const dayStats = useMemo(
    () => getDayBlockStats(blocks, selectedDate),
    [blocks, selectedDate]
  );
  const completedCount = dayStats.completedCount;
  const focusMinutes = dayStats.activeMinutes;

  const pendingLessons = useMemo(() => {
    const list: { roadmap: Roadmap; milestoneId: string; milestoneTitle: string; lesson: LessonItem }[] = [];
    for (const rm of roadmaps) {
      for (const ms of rm.milestones) {
        for (const ls of ms.lessons) {
          if (!ls.completed) {
            list.push({
              roadmap: rm,
              milestoneId: ms.id,
              milestoneTitle: ms.title,
              lesson: ls,
            });
          }
        }
      }
    }
    return list;
  }, [roadmaps]);

  // Pointer drag (move or bottom-edge resize) — touch scrolls vertically without hijacking; handles pointercancel cleanly
  const startPointerInteraction = (
    e: React.PointerEvent,
    block: TimelineBlock,
    mode: 'move' | 'resize'
  ) => {
    if (e.button !== 0) return;
    if (e.pointerType === 'touch' && mode === 'move') return;
    e.stopPropagation();

    const startY = e.clientY;
    const initialStart = block.startMinute;
    const initialDuration = block.durationMinutes;
    let moved = false;
    let latestStart = initialStart;
    let latestDuration = initialDuration;
    let emittedStart = -1;
    let emittedDuration = -1;

    const handlePointerMove = (ev: PointerEvent) => {
      const deltaY = ev.clientY - startY;
      if (Math.abs(deltaY) > 4) moved = true;
      const deltaMinutes = Math.round(deltaY / MINUTE_HEIGHT / 15) * 15;

      if (mode === 'move') {
        latestStart = Math.max(
          MIN_START_MINUTE,
          Math.min(MAX_END_MINUTE - initialDuration, initialStart + deltaMinutes)
        );
      } else {
        latestDuration = Math.max(
          15,
          Math.min(MAX_END_MINUTE - initialStart, initialDuration + deltaMinutes)
        );
      }

      if (moved && (latestStart !== emittedStart || latestDuration !== emittedDuration)) {
        emittedStart = latestStart;
        emittedDuration = latestDuration;
        setDragPreview({
          blockId: block.id,
          startMinute: latestStart,
          durationMinutes: latestDuration,
          mode,
        });
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };

    const handlePointerCancel = () => {
      cleanup();
      setDragPreview(null);
    };

    const handlePointerUp = () => {
      cleanup();
      if (moved) {
        suppressNextClickRef.current = true;
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 80);
        if (latestStart !== initialStart || latestDuration !== initialDuration) {
          onUpdateBlock({
            ...block,
            startMinute: latestStart,
            durationMinutes: latestDuration,
          });
        }
      }
      setDragPreview(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
  };

  const hours = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);
  const showNowLine =
    selectedDate === today && nowMinutes >= MIN_START_MINUTE && nowMinutes <= MAX_END_MINUTE;

  return (
    <div className="max-w-6xl mx-auto space-y-2.5 sm:space-y-4">
      {/* CLEAN TOP TOOLBAR — Ultra-compact on Mobile 390x844 so hourly grid starts in top half */}
      <header
        ref={menuContainerRef}
        className="flex flex-wrap items-center justify-between gap-2 sm:gap-3"
      >
        <div className="min-w-0 flex items-center justify-between gap-2 lg:block">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
            <h1 className="text-base sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
              {formatFullDateVi(selectedDate)}
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 tabular-nums whitespace-nowrap">
              {completedCount}/{dayStats.totalCount} việc · {formatDurationVi(focusMinutes)}
            </span>
          </div>
          <div className="hidden sm:flex flex-wrap items-center gap-2 mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Brain className="w-3 h-3 text-indigo-500" />
              {phaseInfo.shortLabel} · {protocolMeta.shortLabel}
            </span>
            {profile.termConfig?.termStartDate &&
              selectedDate !== profile.termConfig.termStartDate && (
                <button
                  type="button"
                  onClick={() => onChangeDate(profile.termConfig!.termStartDate!)}
                  className="inline-flex items-center gap-0.5 font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <span>
                    Khai giảng ({formatShortDateVi(profile.termConfig.termStartDate)})
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            {selectedDate === today && dueFlashcardsCount > 0 && (
              <button
                type="button"
                onClick={onOpenSrsReview}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-semibold hover:bg-violet-200/70 transition-colors"
              >
                <span>Ôn {dueFlashcardsCount} thẻ SM-2</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Controls: wraps cleanly when desktop width is tight; Mobile keeps [← Hôm nay →] + [⋯] */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
          {/* 1. Compact Date Stepper */}
          <div className="inline-flex items-center rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => onChangeDate(addDays(selectedDate, -1))}
              className="p-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Ngày trước (Phím ←)"
              title="Ngày trước (Phím ←)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(today)}
              className="px-2.5 py-1 min-h-[44px] sm:min-h-0 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="Về hôm nay (Phím T)"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(addDays(selectedDate, 1))}
              className="p-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Ngày sau (Phím →)"
              title="Ngày sau (Phím →)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden sm:inline-flex items-center rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-[transform,opacity,background-color,border-color] ${
                viewMode === 'day'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Ngày</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-[transform,opacity,background-color,border-color] ${
                viewMode === 'week'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>7 ngày</span>
            </button>
          </div>

          {/* Smart Replan Today Button — outline style (desktop inline; mobile also accessible inside ⋯) */}
          {replanProposal.changes.length > 0 && onApplySmartReplan && (
            <button
              type="button"
              onClick={() => setReplanPreviewOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold pf-btn-outline bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Xếp lại hôm nay ({replanProposal.changes.length})</span>
            </button>
          )}

          {canUndoSmartReplan && onUndoSmartReplan && replanProposal.changes.length === 0 && (
            <button
              type="button"
              onClick={onUndoSmartReplan}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold pf-btn-outline bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 whitespace-nowrap"
              title="Hoàn tác lần xếp lại hôm nay vừa rồi"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hoàn tác</span>
            </button>
          )}

          {/* 2. Smart AI Schedule Dropdown (desktop inline; mobile folded into ⋯) */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'ai' ? null : 'ai'))}
              aria-expanded={openMenu === 'ai'}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold pf-btn-outline bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Xếp lịch</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>

            {openMenu === 'ai' && (
              <div className="pf-modal-enter absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl p-1.5 z-40 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onAutoGenerateWeek(false);
                  }}
                  className="w-full p-2.5 rounded-xl text-left hover:bg-indigo-50/70 dark:hover:bg-indigo-500/15 flex items-start gap-2.5 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      AI Tự xếp cân bằng cả tuần
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Đặt môn khó vào giờ đỉnh năng lượng &amp; né ca làm
                    </p>
                  </div>
                </button>

                {onOpenVoiceReplanner && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenVoiceReplanner();
                    }}
                    className="w-full p-2.5 rounded-xl text-left hover:bg-amber-50/70 dark:hover:bg-amber-500/15 flex items-start gap-2.5 transition-colors"
                  >
                    <Mic className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        AI Đổi lịch bằng Giọng nói
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Nói 1 câu để dời việc &amp; xem trước Trước/Sau
                      </p>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenHangoutModal();
                  }}
                  className="w-full p-2.5 rounded-xl text-left hover:bg-pink-50/70 dark:hover:bg-pink-500/15 flex items-start gap-2.5 transition-colors"
                >
                  <Heart className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Có kèo đi chơi đột xuất
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Chèn buổi đi chơi &amp; tự dời các việc linh hoạt bị trùng
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenTermPlanner();
                  }}
                  className="w-full p-2.5 rounded-xl text-left hover:bg-violet-50/70 dark:hover:bg-violet-500/15 flex items-start gap-2.5 transition-colors"
                >
                  <CalendarRange className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Xếp lịch trọn kỳ (3 giai đoạn)
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Chạy đà · Chính khóa · Nước rút ôn thi
                    </p>
                  </div>
                </button>

                {hasMonthlyEvents && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onAutoGenerateWeek(true);
                    }}
                    className="w-full p-2.5 rounded-xl text-left hover:bg-rose-50/70 dark:hover:bg-rose-500/15 flex items-start gap-2.5 transition-colors"
                  >
                    <CalendarCheck className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        Mô phỏng tuần có sự kiện tháng
                      </p>
                    </div>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 3. Clean Utilities Popover (Focus Sanctuary, Group Pod, Free Slot, .ics, Wrapped) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'tools' ? null : 'tools'))}
              aria-expanded={openMenu === 'tools'}
              aria-haspopup="menu"
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 rounded-xl text-xs font-medium border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 shadow-2xs transition-colors"
              title="Phòng Focus, Tìm giờ rảnh, Đồng bộ lịch .ics & Weekly Wrapped"
              aria-label="Mở tiện ích lịch"
            >
              <MoreHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Tiện ích</span>
            </button>

            {openMenu === 'tools' && (
              <div className="pf-modal-enter absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl p-1.5 z-40 space-y-0.5">
                {/* Mobile-folded secondary controls inside ⋯ */}
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setViewMode((m) => (m === 'day' ? 'week' : 'day'));
                  }}
                  className="sm:hidden w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 transition-colors"
                >
                  <LayoutGrid className="w-4 h-4 text-indigo-500" />
                  <span>{viewMode === 'day' ? 'Xem lịch 7 ngày' : 'Xem theo ngày'}</span>
                </button>
                {replanProposal.changes.length > 0 && onApplySmartReplan && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      setReplanPreviewOpen(true);
                    }}
                    className="sm:hidden w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/15 flex items-center gap-2.5 transition-colors"
                  >
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Xếp lại hôm nay ({replanProposal.changes.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onAutoGenerateWeek(false);
                  }}
                  className="sm:hidden w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-indigo-50/80 dark:hover:bg-indigo-500/15 flex items-center gap-2.5 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  <span>AI Tự xếp lịch tuần</span>
                </button>
                {onOpenSanctuary && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenSanctuary();
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-emerald-50/80 dark:hover:bg-emerald-500/15 flex items-center gap-2.5 transition-colors"
                  >
                    <Trees className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Phòng Focus Đắm Chìm</span>
                  </button>
                )}
                {onOpenFocusPod && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenFocusPod();
                    }}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-violet-50/80 dark:hover:bg-violet-500/15 flex items-center gap-2.5 transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                    <span>Phòng Focus Nhóm</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenFreeSlotMatcher();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-sky-50/80 dark:hover:bg-sky-500/15 flex items-center gap-2.5 transition-colors"
                >
                  <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>Tìm giờ rảnh chung (Ẩn danh)</span>
                </button>
                <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onExportCalendarIcs();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 transition-colors"
                >
                  <CalendarCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Đồng bộ Google/Apple (.ics)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenWeeklyWrapped();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 transition-colors"
                >
                  <Share2 className="w-4 h-4 text-indigo-500" />
                  <span>Xuất ảnh Weekly Wrapped</span>
                </button>
              </div>
            )}
          </div>

          {/* 4. Single Solid Primary Action (Desktop inline; Mobile uses Floating "+" FAB) */}
          <button
            type="button"
            onClick={() => onCreateBlockAt(selectedDate, 9 * 60)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold pf-btn-primary shadow-xs"
            title="Thêm khung giờ mới (Phím N)"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm việc</span>
          </button>
        </div>
      </header>

      {/* Conflict Auto-Resolve Alert (Only shown when an actual overlap exists!) */}
      {fixedConflictsToday.length > 0 && (
        <div className="rounded-xl border border-amber-300/80 dark:border-amber-500/40 bg-amber-50/75 dark:bg-amber-950/25 px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Trùng lịch: <strong>{fixedConflictsToday[0].flexBlock.title}</strong> đang chồng lên{' '}
              <strong>{fixedConflictsToday[0].fixedBlock.title}</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleAutoResolveConflict(fixedConflictsToday[0].flexBlock)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold pf-btn-outline bg-white dark:bg-zinc-900 text-amber-800 dark:text-amber-200"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Tự dời sang khung trống</span>
          </button>
        </div>
      )}

      {/* TIIMO / APPLE CALENDAR 7-DAY RIBBON WITH COLOR DOTS */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChangeDate(addDays(selectedDate, -7))}
          className="hidden sm:flex p-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          title="Tuần trước"
          aria-label="Tuần trước"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 grid grid-cols-7 gap-1.5">
          {weekDates.map((dk) => {
            const isSelected = dk === selectedDate;
            const isToday = dk === today;
            const dayNum = parseDateKey(dk).getDate();
            const dkBlocks = blocks.filter((b) => b.date === dk);

            return (
              <button
                key={dk}
                type="button"
                onClick={() => onChangeDate(dk)}
                className={`py-2 px-1 sm:px-2 rounded-2xl border text-center transition-[transform,opacity,background-color,border-color] active:scale-[0.98] ${
                  isSelected
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm'
                    : isToday
                    ? 'border-indigo-300 dark:border-indigo-500/50 bg-indigo-50/50 dark:bg-indigo-500/10 text-zinc-900 dark:text-zinc-100'
                    : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <p
                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                    isSelected
                      ? 'text-zinc-300 dark:text-zinc-600'
                      : isToday
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {formatWeekdayShort(dk)}
                </p>
                <p className="text-sm sm:text-base font-bold tabular-nums mt-0.5">
                  {dayNum}
                </p>
                {/* Visual mini dots for tasks on that day */}
                <div className="mt-1 flex items-center justify-center gap-0.5 h-1.5">
                  {dkBlocks.slice(0, 4).map((b) => {
                    const dotColor = CATEGORY_STYLES[b.category]?.dot || 'bg-indigo-500';
                    return (
                      <span
                        key={b.id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-indigo-300 dark:bg-indigo-600' : dotColor
                        }`}
                      />
                    );
                  })}
                  {dkBlocks.length > 4 && (
                    <span className="text-[8px] leading-none opacity-70">+</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onChangeDate(addDays(selectedDate, 7))}
          className="hidden sm:flex p-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          title="Tuần sau"
          aria-label="Tuần sau"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* CLEAN 5-PILL 4-PILLAR FILTER BAR — single horizontal scrollable row, hidden scrollbar on mobile */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pb-0.5 min-w-0 pf-no-scrollbar">
          {PILLAR_FILTERS.map((pf) => {
            const active = pillarFilter === pf.id;
            const count =
              pf.id === 'all'
                ? allDayBlocks.length
                : allDayBlocks.filter((b) => matchesPillarFilter(b.category, pf.id)).length;
            return (
              <button
                key={pf.id}
                type="button"
                onClick={() => setPillarFilter(pf.id)}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-[transform,opacity,background-color,border-color] ${
                  active
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-2xs'
                    : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {pf.id !== 'all' && <span className={`w-2 h-2 rounded-full ${pf.dot}`} />}
                <span>{pf.label}</span>
                <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        {viewMode === 'day' && (
          <button
            type="button"
            onClick={() => setShowBacklog((v) => !v)}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            title={showBacklog ? 'Thu gọn danh sách bài chờ xếp để xem lịch toàn màn hình' : 'Mở danh sách bài học chờ xếp lịch'}
          >
            {showBacklog ? (
              <PanelRightClose className="w-3.5 h-3.5" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5" />
            )}
            <span>Bài chờ xếp ({pendingLessons.length})</span>
          </button>
        )}
      </div>

      {/* MAIN CALENDAR AREA: 7-Day Drag-and-Drop Board OR Calm Hourly Day Canvas */}
      {viewMode === 'week' ? (
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 shadow-xs overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              Tuần {formatShortDateVi(weekDates[0])} → {formatShortDateVi(weekDates[6])} · Kéo thả thẻ sang cột ngày khác để đổi ngày nhanh
            </span>
          </div>
          {/* Mobile 7-Day Readable Vertical List by Day (< md) */}
          <div className="md:hidden divide-y divide-zinc-100 dark:divide-zinc-800 pb-16" data-testid="mobile-week-list">
            {weekDates.map((dk) => {
              const isToday = dk === today;
              const colBlocks = blocks
                .filter((b) => b.date === dk)
                .filter((b) => matchesPillarFilter(b.category, pillarFilter))
                .sort((a, b) => a.startMinute - b.startMinute);

              return (
                <div key={dk} className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeDate(dk);
                        setViewMode('day');
                      }}
                      className="flex items-center gap-2 text-left"
                    >
                      <span
                        className={`text-xs font-bold ${
                          isToday
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {formatWeekdayShort(dk)} · {parseDateKey(dk).getDate()}/{parseDateKey(dk).getMonth() + 1}
                      </span>
                      {isToday && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                          Hôm nay
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateBlockAt(dk, 9 * 60)}
                      className="px-2 py-1 rounded-lg text-[11px] font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                    >
                      + Thêm
                    </button>
                  </div>

                  {colBlocks.length === 0 ? (
                    <p className="text-[11px] text-zinc-400 dark:text-zinc-500 pl-0.5">
                      Trống lịch
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {colBlocks.map((b) => {
                        const cat = CATEGORY_STYLES[b.category] || CATEGORY_STYLES.work;
                        return (
                          <div
                            key={b.id}
                            onClick={() => onEditBlock(b)}
                            className={`relative rounded-xl border p-3 transition-[transform,opacity,background-color,border-color] ${cat.cardBg} ${cat.cardBorder} ${
                              b.completed ? 'opacity-55' : ''
                            }`}
                          >
                            <div
                              className={`absolute left-0 top-2 bottom-2 w-1 rounded-full ${cat.accentBar}`}
                            />
                            <div className="pl-2.5 flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1 space-y-1">
                                <p
                                  className={`text-xs font-semibold leading-snug ${
                                    b.completed
                                      ? 'line-through text-zinc-500'
                                      : 'text-zinc-900 dark:text-zinc-100'
                                  }`}
                                >
                                  {b.title}
                                </p>
                                <p className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                                  {formatMinutesToTime(b.startMinute)}–
                                  {formatMinutesToTime(b.startMinute + b.durationMinutes)}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onQuickShiftBlockTomorrow) {
                                      onQuickShiftBlockTomorrow(b);
                                    } else {
                                      onUpdateBlock({ ...b, date: addDays(b.date, 1) });
                                    }
                                  }}
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-xs font-bold text-indigo-600 dark:text-indigo-300 bg-white/80 dark:bg-zinc-900/70 border border-indigo-200/70 dark:border-indigo-500/30"
                                  title="Dời sang ngày mai"
                                  aria-label="Dời sang ngày mai"
                                >
                                  →
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleBlockComplete(b.id);
                                  }}
                                  aria-label={b.completed ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}
                                  className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-emerald-500 transition-transform active:scale-95 ${
                                    b.completed ? 'pf-task-pop' : ''
                                  }`}
                                >
                                  {b.completed ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                  ) : (
                                    <Circle className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop 7-Column Drag-and-Drop Board (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <div className="grid grid-cols-7 min-w-[840px] divide-x divide-zinc-100 dark:divide-zinc-800">
              {weekDates.map((dk) => {
                const isToday = dk === today;
                const isSel = dk === selectedDate;
                const isDragOver = dragOverDate === dk;
                const colBlocks = blocks
                  .filter((b) => b.date === dk)
                  .filter((b) => matchesPillarFilter(b.category, pillarFilter))
                  .sort((a, b) => a.startMinute - b.startMinute);

                return (
                  <div
                    key={dk}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverDate !== dk) setDragOverDate(dk);
                    }}
                    onDragLeave={() => {
                      if (dragOverDate === dk) setDragOverDate(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverDate(null);
                      const movedId =
                        e.dataTransfer.getData('text/plain') || draggingWeekBlockId;
                      setDraggingWeekBlockId(null);
                      if (!movedId) return;
                      const blk = blocks.find((item) => item.id === movedId);
                      if (blk && blk.date !== dk) {
                        onUpdateBlock({ ...blk, date: dk });
                      }
                    }}
                    className={`flex flex-col min-h-[480px] transition-colors ${
                      isDragOver ? 'bg-indigo-50/60 dark:bg-indigo-500/15' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChangeDate(dk);
                        setViewMode('day');
                      }}
                      className={`p-2.5 text-center border-b border-zinc-100 dark:border-zinc-800 transition-colors ${
                        isSel
                          ? 'bg-indigo-50/70 dark:bg-indigo-500/15'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <p
                        className={`text-[11px] font-semibold ${
                          isToday
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {formatWeekdayShort(dk)}
                      </p>
                      <p className="text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {parseDateKey(dk).getDate()}/{parseDateKey(dk).getMonth() + 1}
                      </p>
                    </button>

                    <div className="p-2 space-y-2 flex-1">
                      {colBlocks.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => onCreateBlockAt(dk, 9 * 60)}
                          className="w-full py-6 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors"
                        >
                          + Thêm
                        </button>
                      ) : (
                        colBlocks.map((b) => {
                          const cat = CATEGORY_STYLES[b.category] || CATEGORY_STYLES.work;
                          return (
                            <div
                              key={b.id}
                              draggable
                              onDragStart={(e) => {
                                setDraggingWeekBlockId(b.id);
                                e.dataTransfer.setData('text/plain', b.id);
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onDragEnd={() => {
                                setDraggingWeekBlockId(null);
                                setDragOverDate(null);
                              }}
                              onClick={() => onEditBlock(b)}
                              className={`relative rounded-xl border p-2.5 cursor-grab active:cursor-grabbing transition-[transform,opacity,background-color,border-color] hover:shadow-sm ${cat.cardBg} ${cat.cardBorder} ${
                                b.completed ? 'opacity-55' : ''
                              }`}
                            >
                              <div
                                className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full ${cat.accentBar}`}
                              />
                              <div className="pl-2 space-y-1">
                                <div className="flex items-start justify-between gap-1">
                                  <p
                                    className={`text-[11px] font-semibold leading-snug line-clamp-2 ${
                                      b.completed
                                        ? 'line-through text-zinc-500'
                                        : 'text-zinc-900 dark:text-zinc-100'
                                    }`}
                                  >
                                    {b.title}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (onQuickShiftBlockTomorrow) {
                                        onQuickShiftBlockTomorrow(b);
                                      } else {
                                        onUpdateBlock({ ...b, date: addDays(b.date, 1) });
                                      }
                                    }}
                                    className="shrink-0 min-w-[44px] min-h-[44px] sm:min-w-[26px] sm:min-h-[26px] -my-2 sm:my-0 flex items-center justify-center rounded-lg text-xs sm:text-[10px] font-bold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                                    title="Dời sang ngày mai (chạm nhanh trên Mobile)"
                                    aria-label="Dời sang ngày mai"
                                  >
                                    →
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleBlockComplete(b.id);
                                    }}
                                    className="shrink-0 text-zinc-400 hover:text-emerald-500"
                                  >
                                    {b.completed ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                    ) : (
                                      <Circle className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                                <p className="text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
                                  {formatMinutesToTime(b.startMinute)}–
                                  {formatMinutesToTime(b.startMinute + b.durationMinutes)}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Calm Hourly Canvas */}
          <div
            className={`${
              showBacklog ? 'lg:col-span-8' : 'lg:col-span-12'
            } rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 shadow-xs overflow-hidden transition-[transform,opacity,background-color,border-color]`}
          >
            {showDragHint && (
              <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>
                  Bấm ô trống để thêm · Kéo thẻ để dời giờ · Kéo mép dưới để đổi thời lượng
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline font-mono text-[10px] text-zinc-400">
                    ← / → đổi ngày · T hôm nay · N thêm việc
                  </span>
                  <button
                    type="button"
                    onClick={dismissDragHint}
                    aria-label="Ẩn hướng dẫn kéo thả"
                    className="px-1.5 py-0.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            <div
              ref={canvasScrollRef}
              className="overflow-y-auto max-h-[68vh] relative select-none"
            >
              <div
                className="relative"
                style={{ height: `${TOTAL_HOURS * HOUR_HEIGHT}px` }}
              >
                {/* Hour Gridlines */}
                {hours.map((hour, idx) => (
                  <div
                    key={hour}
                    onClick={() => onCreateBlockAt(selectedDate, hour * 60)}
                    className="absolute inset-x-0 flex group cursor-pointer hover:bg-indigo-50/35 dark:hover:bg-indigo-500/5 transition-colors"
                    style={{
                      top: `${idx * HOUR_HEIGHT}px`,
                      height: `${HOUR_HEIGHT}px`,
                    }}
                  >
                    <div className="w-16 shrink-0 pr-3 text-right text-[11px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500 border-r border-zinc-100 dark:border-zinc-800/80 relative">
                      <span className={idx === 0 ? 'inline-block pt-1' : 'inline-block -translate-y-1/2'}>
                        {String(hour).padStart(2, '0')}:00
                      </span>
                    </div>
                    <div className="flex-1 border-t border-zinc-100/90 dark:border-zinc-800/70 relative">
                      <div className="absolute inset-x-0 top-1/2 border-t border-dotted border-zinc-100 dark:border-zinc-800/40 pointer-events-none" />
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute right-3 top-1.5 text-[11px] font-medium text-indigo-500 dark:text-indigo-400 pointer-events-none">
                        + Thêm lúc {String(hour).padStart(2, '0')}:00
                      </span>
                    </div>
                  </div>
                ))}

                {/* Glowing Live Current-Time Needle + Time Pill */}
                {showNowLine && (
                  <div
                    className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                    style={{
                      top: `${(nowMinutes - MIN_START_MINUTE) * MINUTE_HEIGHT}px`,
                    }}
                  >
                    <span className="w-16 pr-2 flex justify-end">
                      <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-bold tabular-nums shadow-xs">
                        {formatMinutesToTime(nowMinutes)}
                      </span>
                    </span>
                    <span className="w-2 h-2 rounded-full bg-rose-500 -ml-1 shadow-xs" />
                    <div className="flex-1 h-[2px] bg-gradient-to-r from-rose-500 via-rose-500/70 to-transparent" />
                  </div>
                )}

                {/* Elevated Time Blocks — Crisp Notion Calendar / Tiimo card craft */}
                <div className="absolute top-0 bottom-0 left-16 right-2.5 pointer-events-none">
                  {positionedBlocks.map(({ block, col, totalCols }) => {
                    const clampedStart = Math.max(MIN_START_MINUTE, block.startMinute);
                    const topPx = (clampedStart - MIN_START_MINUTE) * MINUTE_HEIGHT;
                    const heightPx = Math.max(34, block.durationMinutes * MINUTE_HEIGHT - 4);
                    const widthPercent = 100 / totalCols;
                    const leftPercent = col * widthPercent;
                    const cat = CATEGORY_STYLES[block.category] || CATEGORY_STYLES.work;
                    const isDraggingThis = dragPreview?.blockId === block.id;
                    const isCompact = block.durationMinutes <= 35;
                    const isMedium = block.durationMinutes > 35 && block.durationMinutes < 65;
                    const isTall = block.durationMinutes >= 65;

                    return (
                      <div
                        key={block.id}
                        style={{
                          top: `${topPx + 2}px`,
                          height: `${heightPx}px`,
                          left: `calc(${leftPercent}% + 4px)`,
                          width: `calc(${widthPercent}% - 8px)`,
                        }}
                        onPointerDown={(e) => startPointerInteraction(e, block, 'move')}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (suppressNextClickRef.current) return;
                          onEditBlock(block);
                        }}
                        className={`group pointer-events-auto touch-none absolute rounded-xl border overflow-hidden cursor-grab active:cursor-grabbing transition-[box-shadow,transform,opacity] ${
                          cat.cardBg
                        } ${cat.cardBorder} ${
                          isDraggingThis
                            ? 'z-30 shadow-xl ring-2 ring-indigo-500/40 scale-[1.01]'
                            : 'z-10 hover:shadow-md'
                        } ${block.completed ? 'opacity-55' : ''}`}
                      >
                        {/* Flush full-height left accent stripe (zero awkward inner gap) */}
                        <div
                          className={`absolute left-0 top-0 bottom-0 w-1 ${cat.accentBar}`}
                        />

                        <div
                          className={`pl-3.5 pr-2.5 h-full flex flex-col ${
                            isTall
                              ? 'py-2.5 justify-between'
                              : isMedium
                              ? 'py-1.5 justify-center'
                              : 'py-1 justify-center'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              <button
                                type="button"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleBlockComplete(block.id);
                                }}
                                className={`${
                                  isCompact ? 'mt-0' : 'mt-0.5'
                                } text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 shrink-0 transition-transform active:scale-95 ${
                                  block.completed ? 'pf-task-pop' : ''
                                }`}
                                aria-label="Hoàn thành khung giờ"
                              >
                                {block.completed ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <Circle className="w-4 h-4" />
                                )}
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <p
                                    className={`text-xs sm:text-[13px] font-semibold leading-tight min-w-0 flex-1 ${
                                      isTall && totalCols === 1 ? 'line-clamp-2' : 'truncate'
                                    } ${
                                      block.completed
                                        ? 'line-through text-zinc-500 dark:text-zinc-400'
                                        : 'text-zinc-900 dark:text-zinc-100'
                                    }`}
                                  >
                                    {block.title}
                                  </p>
                                  {isCompact && (
                                    <span className="shrink-0 whitespace-nowrap text-[10px] sm:text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                                      {formatMinutesToTime(block.startMinute)} ·{' '}
                                      {formatDurationVi(block.durationMinutes)}
                                    </span>
                                  )}
                                </div>

                                {!isCompact && (
                                  <p className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1 leading-tight whitespace-nowrap overflow-hidden text-ellipsis">
                                    <span className="whitespace-nowrap">
                                      {formatMinutesToTime(block.startMinute)}–
                                      {formatMinutesToTime(
                                        block.startMinute + block.durationMinutes
                                      )}
                                    </span>
                                    <span className="shrink-0">·</span>
                                    <span className="whitespace-nowrap">
                                      {formatDurationVi(block.durationMinutes)}
                                    </span>
                                    {block.linkedRoadmapId && (
                                      <BookOpen className="w-3 h-3 text-indigo-500 shrink-0" />
                                    )}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Quiet Hover Actions — overlay on desktop hover so they never squeeze card text */}
                            <div
                              onPointerDown={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 shrink-0 [@media(hover:hover)]:absolute [@media(hover:hover)]:right-1.5 [@media(hover:hover)]:top-1/2 [@media(hover:hover)]:-translate-y-1/2 [@media(hover:hover)]:bg-white/95 [@media(hover:hover)]:dark:bg-zinc-900/95 [@media(hover:hover)]:shadow-sm [@media(hover:hover)]:rounded-lg [@media(hover:hover)]:px-1 [@media(hover:hover)]:py-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                            >
                              {!block.completed && onOpenSanctuary && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenSanctuary(block.title, block.durationMinutes);
                                  }}
                                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-[10px] font-semibold hover:bg-indigo-700 shadow-2xs"
                                  title="Vào Phòng Focus Đắm Chìm cho khung giờ này"
                                >
                                  <Play className="w-2.5 h-2.5" />
                                  <span>Focus</span>
                                </button>
                              )}
                              {block.linkedRoadmapId &&
                                block.linkedMilestoneId &&
                                block.linkedLessonId && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenStudyLesson(
                                        block.linkedRoadmapId!,
                                        block.linkedMilestoneId!,
                                        block.linkedLessonId!
                                      );
                                    }}
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-white/90 dark:bg-zinc-900 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold hover:bg-indigo-50"
                                    title="Mở tài liệu & Flashcard của bài học này"
                                  >
                                    <BookOpen className="w-2.5 h-2.5" />
                                    <span>Bài</span>
                                  </button>
                                )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDuplicateBlockTomorrow(block);
                                }}
                                className="p-1.5 rounded-md hover:bg-white/80 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                                title="Nhân bản sang ngày mai"
                                aria-label={`Nhân bản ${block.title} sang ngày mai`}
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteBlock(block.id);
                                }}
                                className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-500/20 text-zinc-500 hover:text-rose-600"
                                title="Xoá khung giờ"
                                aria-label={`Xoá khung giờ ${block.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              <GripVertical className="w-3 h-3 text-zinc-400 hidden sm:block" />
                            </div>
                          </div>

                          {/* Balanced Footer Metadata for Tall Blocks (>= 65m) so cards never look hollow */}
                          {isTall && (
                            <div className="pl-6 flex flex-wrap items-center gap-1.5 pt-1">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/80 dark:bg-zinc-950/60 border border-black/5 dark:border-white/10 ${cat.badge}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`} />
                                {cat.label}
                              </span>
                              {block.scienceTag && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/75 dark:bg-zinc-950/50 border border-black/5 dark:border-white/10 text-zinc-600 dark:text-zinc-300 truncate max-w-[200px]">
                                  {block.scienceTag}
                                </span>
                              )}
                              {block.description && (
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate max-w-[280px]">
                                  {block.description}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Bottom Resize Handle (touch-none for silky mobile drag) */}
                        <div
                          onPointerDown={(e) => startPointerInteraction(e, block, 'resize')}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute inset-x-0 bottom-0 h-3 touch-none cursor-ns-resize flex items-center justify-center hover:bg-zinc-900/10 dark:hover:bg-white/10"
                          title="Kéo để thay đổi thời lượng"
                        >
                          <span className="w-8 h-0.5 rounded-full bg-zinc-400/50 opacity-0 group-hover:opacity-100" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Collapsible Right Backlog Sidebar */}
          {showBacklog && (
            <aside className="lg:col-span-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Bài học chờ xếp lịch
                  </h2>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Bấm <strong>Xếp</strong> để gắn nhanh vào khe trống ngày này
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 tabular-nums">
                  {pendingLessons.length}
                </span>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-[64vh] overflow-y-auto">
                {pendingLessons.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
                    Tuyệt vời! Tất cả bài học trong lộ trình đều đã hoàn thành.
                  </div>
                ) : (
                  pendingLessons.map(({ roadmap, milestoneId, lesson }) => {
                    const rmAccent = ACCENT_STYLES[roadmap.color] || ACCENT_STYLES.indigo;
                    const alreadyToday = allDayBlocks.some(
                      (b) => b.linkedLessonId === lesson.id
                    );

                    return (
                      <div
                        key={lesson.id}
                        className="p-3.5 hover:bg-zinc-50/75 dark:hover:bg-zinc-800/35 transition-colors flex items-start justify-between gap-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${rmAccent.dot}`}
                            />
                            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {roadmap.title}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-zinc-800 dark:text-zinc-100 mt-1 leading-snug line-clamp-2">
                            {lesson.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                            <span className="inline-flex items-center gap-1 whitespace-nowrap">
                              <Clock className="w-3 h-3 shrink-0" />
                              {formatDurationVi(lesson.estimatedMinutes)}
                            </span>
                            {alreadyToday && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold whitespace-nowrap">
                                Đã xếp
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenStudyLesson(roadmap.id, milestoneId, lesson.id)
                            }
                            className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                            title="Mở phòng Học ngay cho bài này"
                          >
                            <Play className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onScheduleLessonToDate(
                                roadmap,
                                milestoneId,
                                lesson,
                                selectedDate
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-indigo-400 hover:text-indigo-600 transition-colors"
                            title="Đưa vào khung giờ ngày đang chọn"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            <span>Xếp</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Mobile Floating "+" Primary Action Button (above 4-item bottom nav) */}
      <button
        type="button"
        onClick={() => onCreateBlockAt(selectedDate, 9 * 60)}
        aria-label="Thêm việc mới"
        title="Thêm việc mới"
        className="sm:hidden fixed right-4 bottom-20 z-30 w-12 h-12 rounded-full pf-btn-primary shadow-lg flex items-center justify-center"
      >
        <Plus className="w-5 h-5" />
      </button>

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
    </div>
  );
};
