import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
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
  getTodayKey,
  getWeekDates,
  parseDateKey,
} from '../utils/date';
import { getTermPhaseForDate } from '../utils/scheduler';
import { getDueFlashcards } from '../utils/srs';
import { getStudyProtocolMeta } from '../data/scienceMethods';
import { ACCENT_STYLES, CATEGORY_STYLES } from '../utils/styles';

const START_HOUR = 5; // 05:00
const END_HOUR = 23; // 23:00 (renders up to 24:00)
const TOTAL_HOURS = END_HOUR - START_HOUR + 1;
const HOUR_HEIGHT = 64; // px per hour
const MINUTE_HEIGHT = HOUR_HEIGHT / 60;
const MIN_START_MINUTE = START_HOUR * 60;
const MAX_END_MINUTE = (END_HOUR + 1) * 60;

interface PositionedBlock {
  block: TimelineBlock;
  col: number;
  totalCols: number;
}

function computeOverlapLayout(blocks: TimelineBlock[]): PositionedBlock[] {
  const sorted = [...blocks].sort(
    (a, b) => a.startMinute - b.startMinute || b.durationMinutes - a.durationMinutes
  );

  // Cluster overlapping blocks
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
  onDeleteBlock,
  onScheduleLessonToDate,
  onAutoGenerateWeek,
  onOpenTermPlanner,
  onExportCalendarIcs,
  onOpenWeeklyWrapped,
  onOpenFreeSlotMatcher,
  onOpenFocusPod,
  onOpenSanctuary,
  onOpenVoiceReplanner,
  onOpenSrsReview,
  onOpenStudyLesson,
  hasMonthlyEvents,
  onOpenHangoutModal,
}) => {
  const today = getTodayKey();
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [draggingWeekBlockId, setDraggingWeekBlockId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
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
  const [categoryFilter, setCategoryFilter] = useState<BlockCategory | 'all'>('all');
  const [nowMinutes, setNowMinutes] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  // Live current-time update every minute
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Drag / Resize live state
  const [dragPreview, setDragPreview] = useState<{
    blockId: string;
    startMinute: number;
    durationMinutes: number;
    mode: 'move' | 'resize';
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const dayBlocks = useMemo(() => {
    return blocks
      .filter((b) => b.date === selectedDate)
      .filter((b) => (categoryFilter === 'all' ? true : b.category === categoryFilter))
      .map((b) =>
        dragPreview && dragPreview.blockId === b.id
          ? {
              ...b,
              startMinute: dragPreview.startMinute,
              durationMinutes: dragPreview.durationMinutes,
            }
          : b
      );
  }, [blocks, selectedDate, categoryFilter, dragPreview]);

  const positionedBlocks = useMemo(() => computeOverlapLayout(dayBlocks), [dayBlocks]);

  const allDayBlocks = useMemo(
    () => blocks.filter((b) => b.date === selectedDate),
    [blocks, selectedDate]
  );

  // Detect conflicts where a flexible block overlaps a fixed (school/work/event) block on selectedDate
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
    // If today is completely full, move cleanly to tomorrow at 14:15
    onUpdateBlock({
      ...flexBlock,
      date: addDays(flexBlock.date, 1),
      startMinute: 14 * 60 + 15,
    });
  };
  const completedCount = allDayBlocks.filter((b) => b.completed).length;
  const focusMinutes = allDayBlocks
    .filter((b) => b.category !== 'break')
    .reduce((sum, b) => sum + b.durationMinutes, 0);

  // Uncompleted lessons from roadmaps for quick scheduling panel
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

  // Start pointer drag (move or resize)
  const startPointerInteraction = (
    e: React.PointerEvent,
    block: TimelineBlock,
    mode: 'move' | 'resize'
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    const startY = e.clientY;
    const initialStart = block.startMinute;
    const initialDuration = block.durationMinutes;
    let moved = false;
    let latestStart = initialStart;
    let latestDuration = initialDuration;

    const handlePointerMove = (ev: PointerEvent) => {
      const deltaY = ev.clientY - startY;
      if (Math.abs(deltaY) > 4) moved = true;
      const deltaMinutes = Math.round(deltaY / MINUTE_HEIGHT / 15) * 15;

      if (mode === 'move') {
        const nextStart = Math.max(
          MIN_START_MINUTE,
          Math.min(MAX_END_MINUTE - initialDuration, initialStart + deltaMinutes)
        );
        latestStart = nextStart;
      } else {
        const nextDuration = Math.max(
          15,
          Math.min(MAX_END_MINUTE - initialStart, initialDuration + deltaMinutes)
        );
        latestDuration = nextDuration;
      }

      if (moved) {
        setDragPreview({
          blockId: block.id,
          startMinute: latestStart,
          durationMinutes: latestDuration,
          mode,
        });
      }
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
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
  };

  const hours = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);
  const showNowLine =
    selectedDate === today && nowMinutes >= MIN_START_MINUTE && nowMinutes <= MAX_END_MINUTE;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {selectedDate === today ? 'Hôm nay' : 'Lịch ngày'} ·{' '}
            {completedCount}/{allDayBlocks.length} hoàn thành · {formatDurationVi(focusMinutes)}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
            {formatFullDateVi(selectedDate)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => onChangeDate(addDays(selectedDate, -7))}
              className="px-2 py-1 rounded-md text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title="Lùi 1 tuần"
            >
              -1T
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(addDays(selectedDate, -1))}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Ngày trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(today)}
              className="px-2.5 py-1 rounded-md text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(addDays(selectedDate, 1))}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Ngày sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(addDays(selectedDate, 7))}
              className="px-2 py-1 rounded-md text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title="Tiến 1 tuần"
            >
              +1T
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTermPlanner}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-violet-200 dark:border-violet-500/30 bg-violet-50/80 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100/80 dark:hover:bg-violet-500/25 transition-colors"
            title="Cài đặt ngày khai giảng, ngày kết thúc kỳ & phương pháp khoa học để xếp lịch từ hôm nay tới hết kỳ"
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Xếp cả kỳ</span>
          </button>

          <button
            type="button"
            onClick={() => onAutoGenerateWeek(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-500/25 transition-colors"
            title="AI tự xếp lịch cân bằng cả tuần đang xem theo hồ sơ của bạn"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Xếp tuần</span>
          </button>

          <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'day'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Ngày</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'week'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>7 ngày</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenFreeSlotMatcher}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-sky-200 dark:border-sky-500/30 bg-sky-50/80 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 hover:bg-sky-100/80 transition-colors"
            title="Ghép lịch ẩn danh với bạn bè/nhóm để tìm giờ rảnh chung"
          >
            <Users className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Giờ rảnh chung</span>
          </button>

          {onOpenFocusPod && (
            <button
              type="button"
              onClick={onOpenFocusPod}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-violet-200 dark:border-violet-500/30 bg-violet-50/80 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100/80 transition-colors"
              title="Mở phòng học & Deep Work nhóm 3–5 người cùng giữ Streak"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Phòng Focus Nhóm</span>
            </button>
          )}

          {onOpenSanctuary && (
            <button
              type="button"
              onClick={() => onOpenSanctuary()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 transition-colors"
              title="Phòng Focus Đắm Chìm kèm Bộ trộn nhạc Mưa rơi / Brown Noise & Trồng cây"
            >
              <Trees className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sanctuary</span>
            </button>
          )}

          {onOpenVoiceReplanner && (
            <button
              type="button"
              onClick={onOpenVoiceReplanner}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 transition-colors"
              title="Nói hoặc gõ 1 câu để AI tái cấu trúc cả ngày (có xem trước Trước/Sau)"
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Giọng nói</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenHangoutModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-pink-200 dark:border-pink-500/30 bg-pink-50/80 dark:bg-pink-500/15 text-pink-700 dark:text-pink-300 hover:bg-pink-100/80 dark:hover:bg-pink-500/25 transition-colors"
            title="Bạn bè, người yêu hoặc gia đình rủ đi chơi? Thêm nhanh và tự dời việc bị trùng!"
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Có kèo đi chơi</span>
          </button>

          <button
            type="button"
            onClick={onExportCalendarIcs}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            title="Xuất file .ics để đổ lịch trực tiếp sang Google Calendar / Apple Calendar kèm nhắc trước 15 phút"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Đồng bộ Lịch (.ics)</span>
          </button>

          <button
            type="button"
            onClick={onOpenWeeklyWrapped}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            title="Tạo thẻ ảnh Weekly Wrapped tổng kết tuần để lưu hoặc đăng Story"
          >
            <Share2 className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">Wrapped</span>
          </button>

          {hasMonthlyEvents && (
            <button
              type="button"
              onClick={() => onAutoGenerateWeek(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-100/70 dark:hover:bg-rose-500/25 transition-colors"
              title="Mô phỏng tuần có sự kiện định kỳ theo tháng"
            >
              <span>Tuần sự kiện tháng</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onCreateBlockAt(selectedDate, 9 * 60)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm khung giờ</span>
          </button>
        </div>
      </div>

      {/* Term Phase & Science Protocol Banner */}
      <div
        className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${
          phaseInfo.phase === 'pre-term'
            ? 'border-amber-200/80 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200'
            : phaseInfo.phase === 'exam-sprint'
            ? 'border-rose-200/80 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-950/20 text-rose-900 dark:text-rose-200'
            : 'border-indigo-200/70 dark:border-indigo-500/25 bg-indigo-50/40 dark:bg-indigo-950/15 text-indigo-900 dark:text-indigo-200'
        }`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <Brain className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold">{phaseInfo.label}</span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-white/80 dark:bg-zinc-900/70 border border-black/5 dark:border-white/10">
                {protocolMeta.shortLabel}
              </span>
              {profile.enableSpacedRepetition !== false && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-emerald-100/80 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  Spaced Repetition +24h
                </span>
              )}
            </div>
            <p className="text-[11px] opacity-85 mt-0.5 leading-snug">{phaseInfo.detail}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {profile.termConfig?.termStartDate &&
            selectedDate !== profile.termConfig.termStartDate && (
              <button
                type="button"
                onClick={() => onChangeDate(profile.termConfig!.termStartDate!)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-white/90 dark:bg-zinc-900 border border-black/10 dark:border-white/10 hover:bg-white dark:hover:bg-zinc-800 transition-colors"
              >
                <span>Tuần khai giảng ({formatShortDateVi(profile.termConfig.termStartDate)})</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          {!profile.termConfig?.termStartDate && (
            <button
              type="button"
              onClick={onOpenTermPlanner}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
            >
              <span>Đặt ngày bắt đầu kỳ</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* SM-2 Daily Flashcard Queue Banner (when viewing today & cards are due) */}
      {selectedDate === today && dueFlashcardsCount > 0 && (
        <div className="rounded-xl border border-violet-200/80 dark:border-violet-500/30 bg-violet-50/60 dark:bg-violet-950/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-violet-900 dark:text-violet-200 flex items-center gap-2">
            <Brain className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
            <span>
              Hôm nay bạn có <strong>{dueFlashcardsCount} thẻ Flashcard SM-2</strong> đến hạn ôn tập củng cố trí nhớ dài hạn.
            </span>
          </span>
          <button
            type="button"
            onClick={onOpenSrsReview}
            className="px-3 py-1 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 transition-colors"
          >
            Ôn ngay (+điểm thưởng)
          </button>
        </div>
      )}

      {/* Conflict Warning + 1-Click Auto-Resolve */}
      {fixedConflictsToday.length > 0 && (
        <div className="rounded-xl border border-amber-300/80 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Phát hiện <strong>{fixedConflictsToday.length} khung giờ bị trùng</strong> với lịch cố định (
              <strong>{fixedConflictsToday[0].flexBlock.title}</strong> trùng với{' '}
              <strong>{fixedConflictsToday[0].fixedBlock.title}</strong>).
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleAutoResolveConflict(fixedConflictsToday[0].flexBlock)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Tự dời sang khung trống</span>
          </button>
        </div>
      )}

      {/* 7-day week selector */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {weekDates.map((dk) => {
          const isSelected = dk === selectedDate;
          const isToday = dk === today;
          const dayNum = parseDateKey(dk).getDate();
          const count = blocks.filter((b) => b.date === dk).length;

          return (
            <button
              key={dk}
              type="button"
              onClick={() => onChangeDate(dk)}
              className={`py-2 px-1 sm:px-2.5 rounded-xl border text-center transition-all ${
                isSelected
                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-xs'
                  : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <p
                className={`text-[11px] font-medium ${
                  isSelected
                    ? 'text-zinc-300 dark:text-zinc-600'
                    : isToday
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {formatWeekdayShort(dk)}
              </p>
              <p className="text-sm font-semibold tabular-nums mt-0.5">{dayNum}</p>
              <div className="mt-1 flex items-center justify-center gap-1 h-2">
                {count > 0 && (
                  <span
                    className={`text-[10px] tabular-nums leading-none ${
                      isSelected
                        ? 'text-zinc-300 dark:text-zinc-600'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {count} việc
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
            categoryFilter === 'all'
              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          Tất cả ({allDayBlocks.length})
        </button>
        {(Object.keys(CATEGORY_STYLES) as BlockCategory[]).map((cat) => {
          const st = CATEGORY_STYLES[cat];
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                active
                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${st.dot}`} />
              <span>{st.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main view: 7-Day Week Grid OR Hourly Day Canvas + Pending Backlog */}
      {viewMode === 'week' ? (
        <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              Toàn cảnh tuần {formatShortDateVi(weekDates[0])} → {formatShortDateVi(weekDates[6])} · <strong>Kéo thả thẻ sang cột ngày khác</strong> để đổi ngày nhanh, hoặc bấm <strong>Học</strong> để vào phòng Học ngay
            </span>
          </div>
          <div className="overflow-x-auto">
            <div className="grid grid-cols-7 min-w-[840px] divide-x divide-zinc-100 dark:divide-zinc-800">
              {weekDates.map((dk) => {
                const isToday = dk === today;
                const isSel = dk === selectedDate;
                const isDragOver = dragOverDate === dk;
                const colBlocks = blocks
                  .filter((b) => b.date === dk)
                  .filter((b) => (categoryFilter === 'all' ? true : b.category === categoryFilter))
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
                          ? 'bg-indigo-50/80 dark:bg-indigo-500/15'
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

                    <div className="p-1.5 space-y-1.5 flex-1">
                      {colBlocks.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => onCreateBlockAt(dk, 9 * 60)}
                          className="w-full py-6 rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors"
                        >
                          + Trống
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
                              className={`relative rounded-lg border p-2 cursor-grab active:cursor-grabbing transition-shadow hover:shadow-sm ${cat.cardBg} ${cat.cardBorder} ${
                                b.completed ? 'opacity-60' : ''
                              }`}
                            >
                              <div
                                className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-lg ${cat.accentBar}`}
                              />
                              <div className="pl-1.5 space-y-0.5">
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
                                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                  {b.scienceTag && (
                                    <span className="px-1 py-0.2 rounded bg-white/80 dark:bg-zinc-900/80 text-[9px] font-medium text-violet-700 dark:text-violet-300">
                                      {b.scienceTag}
                                    </span>
                                  )}
                                  {b.linkedRoadmapId && b.linkedMilestoneId && b.linkedLessonId && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenStudyLesson(
                                          b.linkedRoadmapId!,
                                          b.linkedMilestoneId!,
                                          b.linkedLessonId!
                                        );
                                      }}
                                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px] font-semibold hover:bg-indigo-700"
                                    >
                                      <Play className="w-2.5 h-2.5" /> Học
                                    </button>
                                  )}
                                </div>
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hourly Canvas */}
        <div className="lg:col-span-8 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Nhấp vào khung giờ trống để thêm mới · Kéo thẻ để dời giờ · Kéo mép dưới để đổi thời lượng</span>
          </div>

          <div className="overflow-y-auto max-h-[70vh] relative select-none">
            <div
              className="relative"
              style={{ height: `${TOTAL_HOURS * HOUR_HEIGHT}px` }}
            >
              {/* Background hour rows */}
              {hours.map((hour, idx) => (
                <div
                  key={hour}
                  onClick={() => onCreateBlockAt(selectedDate, hour * 60)}
                  className="absolute inset-x-0 flex group cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-indigo-500/5 transition-colors"
                  style={{
                    top: `${idx * HOUR_HEIGHT}px`,
                    height: `${HOUR_HEIGHT}px`,
                  }}
                >
                  <div className="w-16 shrink-0 pr-3 pt-1 text-right text-[11px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500 border-r border-zinc-100 dark:border-zinc-800/80">
                    {String(hour).padStart(2, '0')}:00
                  </div>
                  <div className="flex-1 border-t border-zinc-100 dark:border-zinc-800/80 relative">
                    <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-zinc-100/80 dark:border-zinc-800/40 pointer-events-none" />
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute right-3 top-1.5 text-[11px] text-indigo-500 dark:text-indigo-400 pointer-events-none">
                      + Thêm lúc {String(hour).padStart(2, '0')}:00
                    </span>
                  </div>
                </div>
              ))}

              {/* Current time line */}
              {showNowLine && (
                <div
                  className="absolute left-14 right-0 z-20 pointer-events-none flex items-center"
                  style={{ top: `${(nowMinutes - MIN_START_MINUTE) * MINUTE_HEIGHT}px` }}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 -ml-1 shadow-xs" />
                  <div className="flex-1 h-[1.5px] bg-rose-500" />
                </div>
              )}

              {/* Scheduled Time Blocks */}
              <div className="absolute top-0 bottom-0 left-16 right-2 pointer-events-none">
                {positionedBlocks.map(({ block, col, totalCols }) => {
                  const clampedStart = Math.max(MIN_START_MINUTE, block.startMinute);
                  const topPx = (clampedStart - MIN_START_MINUTE) * MINUTE_HEIGHT;
                  const heightPx = Math.max(28, block.durationMinutes * MINUTE_HEIGHT - 3);
                  const widthPercent = 100 / totalCols;
                  const leftPercent = col * widthPercent;
                  const cat = CATEGORY_STYLES[block.category] || CATEGORY_STYLES.work;
                  const isDraggingThis = dragPreview?.blockId === block.id;
                  const isCompact = block.durationMinutes <= 35;

                  return (
                    <div
                      key={block.id}
                      style={{
                        top: `${topPx + 1}px`,
                        height: `${heightPx}px`,
                        left: `calc(${leftPercent}% + 3px)`,
                        width: `calc(${widthPercent}% - 6px)`,
                      }}
                      onPointerDown={(e) => startPointerInteraction(e, block, 'move')}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (suppressNextClickRef.current) return;
                        onEditBlock(block);
                      }}
                      className={`group pointer-events-auto absolute rounded-lg border overflow-hidden cursor-grab active:cursor-grabbing transition-shadow ${
                        cat.cardBg
                      } ${cat.cardBorder} ${
                        isDraggingThis
                          ? 'z-30 shadow-lg ring-2 ring-indigo-500/40 opacity-95'
                          : 'z-10 hover:shadow-md'
                      } ${block.completed ? 'opacity-65' : ''}`}
                    >
                      {/* Left color indicator bar */}
                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${cat.accentBar}`} />

                      <div className="pl-2.5 pr-2 py-1.5 h-full flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-1.5 min-w-0">
                          <div className="flex items-start gap-1.5 min-w-0 flex-1">
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleBlockComplete(block.id);
                              }}
                              className="mt-0.5 text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0"
                              aria-label="Hoàn thành khung giờ"
                            >
                              {block.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Circle className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p
                                  className={`text-xs font-semibold truncate ${
                                    block.completed
                                      ? 'line-through text-zinc-500 dark:text-zinc-400'
                                      : 'text-zinc-900 dark:text-zinc-100'
                                  }`}
                                >
                                  {block.title}
                                </p>
                              </div>
                              {!isCompact && (
                                <p className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1.5">
                                  <span>
                                    {formatMinutesToTime(block.startMinute)} –{' '}
                                    {formatMinutesToTime(
                                      block.startMinute + block.durationMinutes
                                    )}
                                  </span>
                                  <span>·</span>
                                  <span>{formatDurationVi(block.durationMinutes)}</span>
                                  {block.linkedRoadmapId && (
                                    <span className="inline-flex items-center gap-0.5 text-indigo-600 dark:text-indigo-400">
                                      <BookOpen className="w-3 h-3" />
                                    </span>
                                  )}
                                  {block.scienceTag && (
                                    <span className="hidden sm:inline-flex items-center px-1.5 py-0.2 rounded bg-white/75 dark:bg-zinc-900/75 border border-black/5 dark:border-white/10 text-[10px] font-medium text-violet-700 dark:text-violet-300 truncate max-w-[130px]">
                                      {block.scienceTag}
                                    </span>
                                  )}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Hover actions */}
                          <div
                            onPointerDown={(e) => e.stopPropagation()}
                            className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
                          >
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
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-semibold hover:bg-indigo-700"
                                  title="Mở ngay phòng Học ngay (Tài liệu, Flashcard & Bài tập của bài này)"
                                >
                                  <Play className="w-2.5 h-2.5" />
                                  <span>Học</span>
                                </button>
                              )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateBlockTomorrow(block);
                              }}
                              className="p-1 rounded hover:bg-white/70 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                              title="Nhân bản sang ngày mai"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteBlock(block.id);
                              }}
                              className="p-1 rounded hover:bg-white/70 dark:hover:bg-zinc-800 text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400"
                              title="Xoá khung giờ"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                            <GripVertical className="w-3 h-3 text-zinc-400" />
                          </div>
                        </div>
                      </div>

                      {/* Bottom resize handle */}
                      <div
                        onPointerDown={(e) => startPointerInteraction(e, block, 'resize')}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize flex items-center justify-center hover:bg-zinc-900/10 dark:hover:bg-white/10"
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

        {/* Right sidebar: Pending Roadmap Lessons to schedule */}
        <aside className="lg:col-span-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
          <div className="px-4 py-3.5 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Bài học chờ xếp lịch
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Chọn nhanh bài học từ Lộ trình để gắn vào khung giờ ngày đang xem.
            </p>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-[64vh] overflow-y-auto">
            {pendingLessons.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
                Tuyệt vời! Tất cả bài học trong các lộ trình đều đã hoàn thành.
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
                    className="p-3.5 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/35 transition-colors flex items-start justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${rmAccent.dot}`} />
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {roadmap.title}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-zinc-800 dark:text-zinc-100 mt-1 leading-snug">
                        {lesson.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Clock className="w-3 h-3 shrink-0" />
                          {formatDurationVi(lesson.estimatedMinutes)}
                        </span>
                        {alreadyToday && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium whitespace-nowrap">
                            Đã xếp lịch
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
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                        title="Mở phòng Học ngay cho bài học này"
                      >
                        <Play className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onScheduleLessonToDate(roadmap, milestoneId, lesson, selectedDate)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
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
      </div>
      )}
    </div>
  );
};
