import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Sparkles,
  CalendarPlus,
  CalendarClock,
  Map,
  Brain,
  Users,
  Heart,
  FolderUp,
  Sun,
  Moon,
  ArrowRight,
  Command,
} from 'lucide-react';
import { NavTab, Roadmap, TimelineBlock } from '../types';
import { formatMinutesToTime, formatShortDateVi } from '../utils/date';
import { parseNaturalQuickTask } from '../utils/quickCommand';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  roadmaps: Roadmap[];
  theme: 'light' | 'dark';
  onQuickCreateBlock: (block: TimelineBlock) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenRoadmap: (roadmapId: string) => void;
  onTriggerAutoWeek: () => void;
  onOpenHangout: () => void;
  onOpenFocusPod: () => void;
  onOpenSrsReview: () => void;
  onOpenBatchCourse: () => void;
  onToggleTheme: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  selectedDate,
  roadmaps,
  theme,
  onQuickCreateBlock,
  onNavigateTab,
  onOpenRoadmap,
  onTriggerAutoWeek,
  onOpenHangout,
  onOpenFocusPod,
  onOpenSrsReview,
  onOpenBatchCourse,
  onToggleTheme,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const parsedTask = useMemo(
    () => parseNaturalQuickTask(query, selectedDate),
    [query, selectedDate]
  );

  const quickActions = useMemo(
    () => [
      {
        id: 'auto-week',
        label: 'Tự xếp lịch khoa học tuần này (Ultradian & 70%)',
        keywords: 'xep lich tuan tu dong schedule',
        icon: Sparkles,
        run: () => onTriggerAutoWeek(),
      },
      {
        id: 'srs',
        label: 'Mở hàng đợi ôn thẻ Flashcard SM-2 đến hạn',
        keywords: 'flashcard sm2 on tap recall',
        icon: Brain,
        run: () => onOpenSrsReview(),
      },
      {
        id: 'pod',
        label: 'Mở Phòng Focus Nhóm & Giữ Streak (3–5 người)',
        keywords: 'focus pod nhom hoc chung streak pomodoro',
        icon: Users,
        run: () => onOpenFocusPod(),
      },
      {
        id: 'hangout',
        label: 'Có kèo đi chơi đột xuất (Tự dời việc linh hoạt)',
        keywords: 'di choi hangout cafe hen ho',
        icon: Heart,
        run: () => onOpenHangout(),
      },
      {
        id: 'batch-pdf',
        label: 'Đẩy thư mục nhiều PDF/Slide → Lộ trình + Đề thi',
        keywords: 'pdf slide thu muc batch lo trinh',
        icon: FolderUp,
        run: () => onOpenBatchCourse(),
      },
      {
        id: 'go-timeline',
        label: 'Đi tới Timeline 7 ngày',
        keywords: 'timeline lich ngay tuan',
        icon: CalendarClock,
        run: () => onNavigateTab('timeline'),
      },
      {
        id: 'go-roadmaps',
        label: 'Đi tới Lộ trình học & dự án',
        keywords: 'lo trinh roadmap bai hoc',
        icon: Map,
        run: () => onNavigateTab('roadmaps'),
      },
      {
        id: 'theme',
        label: theme === 'dark' ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối',
        keywords: 'dark light theme sang toi',
        icon: theme === 'dark' ? Sun : Moon,
        run: () => onToggleTheme(),
      },
    ],
    [
      theme,
      onTriggerAutoWeek,
      onOpenSrsReview,
      onOpenFocusPod,
      onOpenHangout,
      onOpenBatchCourse,
      onNavigateTab,
      onToggleTheme,
    ]
  );

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return quickActions;
    return quickActions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.keywords.toLowerCase().includes(q)
    );
  }, [query, quickActions]);

  const matchingRoadmaps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roadmaps.slice(0, 3);
    return roadmaps
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [query, roadmaps]);

  if (!open) return null;

  const handleEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
      return;
    }
    if (e.key === 'Enter' && parsedTask) {
      e.preventDefault();
      onQuickCreateBlock(parsedTask);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bảng lệnh nhanh"
      data-testid="command-palette-modal"
      className="pf-backdrop-fade fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="pf-modal-enter pf-modal-panel w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search / Natural Input */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
          <Search className="w-4 h-4 text-indigo-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleEnter}
            placeholder='Gõ nhanh VD: "học giải thuật 19h30 90p" hoặc tìm chức năng...'
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-mono text-zinc-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-2 space-y-2">
          {/* Live Natural-Language Quick Capture Preview */}
          {parsedTask && (
            <button
              type="button"
              onClick={() => {
                onQuickCreateBlock(parsedTask);
                onClose();
              }}
              className="w-full p-3 rounded-xl border border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/70 dark:bg-indigo-500/15 text-left flex items-center justify-between gap-3 hover:bg-indigo-100/70 dark:hover:bg-indigo-500/20 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CalendarPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-100 truncate">
                    Thêm vào Timeline: {parsedTask.title}
                  </p>
                  <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300">
                    {formatShortDateVi(parsedTask.date)} ·{' '}
                    {formatMinutesToTime(parsedTask.startMinute)}–
                    {formatMinutesToTime(
                      parsedTask.startMinute + parsedTask.durationMinutes
                    )}{' '}
                    ({parsedTask.durationMinutes} phút)
                  </p>
                </div>
              </div>
              <span className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-semibold shrink-0">
                Enter ↵
              </span>
            </button>
          )}

          {/* Quick Actions */}
          {filteredActions.length > 0 && (
            <div className="space-y-0.5">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Thao tác nhanh
              </p>
              {filteredActions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      act.run();
                      onClose();
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="truncate">{act.label}</span>
                    </span>
                    <ArrowRight className="w-3 h-3 text-zinc-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Roadmaps Jump */}
          {matchingRoadmaps.length > 0 && (
            <div className="space-y-0.5 pt-1 border-t border-zinc-100 dark:border-zinc-800">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Mở nhanh lộ trình của bạn
              </p>
              {matchingRoadmaps.map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => {
                    onOpenRoadmap(rm.id);
                    onClose();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Map className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="truncate font-medium">{rm.title}</span>
                  </span>
                  <span className="text-[10px] text-zinc-400 shrink-0">{rm.category}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex items-center justify-between text-[10px] text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <Command className="w-3 h-3" />
            Mẹo: Gõ <code>ngày mai 19h30 học tiếng anh 60p</code> để tạo khung giờ trong 2 giây
          </span>
          <span>Ctrl+K</span>
        </div>
      </div>
    </div>
  );
};
