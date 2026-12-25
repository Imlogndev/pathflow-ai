import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Clock, Play } from 'lucide-react';
import type { TimelineBlock } from '../types';
import { formatDurationVi, formatMinutesToTime } from '../utils/date';
import {
  computeDayClockArcs,
  describeClockArcPath,
  minuteToClockAngleDeg,
  polarToCartesian,
} from '../utils/overviewModes';

interface OverviewDayClockModeProps {
  todayBlocks: TimelineBlock[];
  onStartFocusBlock: (block: TimelineBlock) => void;
  onToggleBlockComplete: (blockId: string) => void;
}

const CX = 150;
const CY = 150;

const HOUR_MARKERS = [
  { hour: 0, label: '00h' },
  { hour: 3, label: '03h' },
  { hour: 6, label: '06h' },
  { hour: 9, label: '09h' },
  { hour: 12, label: '12h' },
  { hour: 15, label: '15h' },
  { hour: 18, label: '18h' },
  { hour: 21, label: '21h' },
];

function getNowMinuteOfDay(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

export const OverviewDayClockMode: React.FC<OverviewDayClockModeProps> = ({
  todayBlocks,
  onStartFocusBlock,
  onToggleBlockComplete,
}) => {
  const [nowMinute, setNowMinute] = useState<number>(() => getNowMinuteOfDay());
  const arcs = useMemo(() => computeDayClockArcs(todayBlocks), [todayBlocks]);

  // Default selected block: live block -> next upcoming uncompleted -> first block
  const defaultSelectedId = useMemo(() => {
    const live = arcs.find(
      (a) => !a.block.completed && nowMinute >= a.startMinute && nowMinute < a.endMinute
    );
    if (live) return live.block.id;
    const upcoming = arcs.find((a) => !a.block.completed && a.startMinute >= nowMinute);
    if (upcoming) return upcoming.block.id;
    const firstPending = arcs.find((a) => !a.block.completed);
    return firstPending?.block.id ?? arcs[0]?.block.id ?? null;
  }, [arcs, nowMinute]);

  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(defaultSelectedId);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);

  // Sync selection if current selected block disappeared
  useEffect(() => {
    if (!selectedBlockId || !arcs.some((a) => a.block.id === selectedBlockId)) {
      setSelectedBlockId(defaultSelectedId);
    }
  }, [arcs, selectedBlockId, defaultSelectedId]);

  // Update live clock hand every 60s; automatically pauses when tab is hidden
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (timer) return;
      setNowMinute(getNowMinuteOfDay());
      timer = setInterval(() => {
        if (document.visibilityState !== 'hidden') {
          setNowMinute(getNowMinuteOfDay());
        }
      }, 60_000);
    };
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') stop();
      else start();
    };
    start();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const activeId = hoveredBlockId ?? selectedBlockId;
  const selectedArc = arcs.find((a) => a.block.id === selectedBlockId) ?? arcs[0] ?? null;

  const nowAngle = minuteToClockAngleDeg(nowMinute);
  const nowTip = polarToCartesian(CX, CY, 126, nowAngle);
  const nowTail = polarToCartesian(CX, CY, 18, (nowAngle + 180) % 360);

  return (
    <div
      data-testid="overview-day-clock-mode"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
    >
      {/* Left: Pure SVG 24-Hour Day Clock */}
      <section className="lg:col-span-5 rounded-3xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-zinc-900/85 p-4 sm:p-5 flex flex-col items-center space-y-3 shadow-xs">
        <div className="w-full flex items-center justify-between text-xs">
          <span className="font-bold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-indigo-500" />
            Đồng hồ 24 giờ hôm nay
          </span>
          <span className="font-mono text-[11px] font-semibold text-rose-600 dark:text-rose-400">
            Bây giờ {formatMinutesToTime(nowMinute)}
          </span>
        </div>

        <svg
          viewBox="0 0 300 300"
          role="img"
          aria-label="Biểu đồ đồng hồ tròn 24 giờ các khung việc hôm nay"
          data-testid="day-clock-svg"
          className="w-full max-w-[290px] sm:max-w-[310px] h-auto select-none"
        >
          {/* Base concentric track guides (outer, mid, inner for overlapping lanes) */}
          <circle
            cx={CX}
            cy={CY}
            r={116}
            fill="none"
            className="stroke-zinc-200/90 dark:stroke-zinc-800"
            strokeWidth={12}
          />
          <circle
            cx={CX}
            cy={CY}
            r={98}
            fill="none"
            className="stroke-zinc-100 dark:stroke-zinc-800/60"
            strokeWidth={8}
            strokeDasharray="3 5"
          />
          <circle
            cx={CX}
            cy={CY}
            r={80}
            fill="none"
            className="stroke-zinc-100/80 dark:stroke-zinc-800/40"
            strokeWidth={6}
            strokeDasharray="2 6"
          />

          {/* 24 subtle hour tick marks */}
          {Array.from({ length: 24 }, (_, h) => {
            const ang = (h / 24) * 360;
            const p1 = polarToCartesian(CX, CY, 126, ang);
            const p2 = polarToCartesian(CX, CY, h % 6 === 0 ? 133 : 130, ang);
            return (
              <line
                key={h}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                className={
                  h % 6 === 0
                    ? 'stroke-zinc-400 dark:stroke-zinc-500'
                    : 'stroke-zinc-300 dark:stroke-zinc-700'
                }
                strokeWidth={h % 6 === 0 ? 1.8 : 1}
              />
            );
          })}

          {/* Hour labels (00h, 03h, 06h, 09h, 12h, 15h, 18h, 21h) */}
          {HOUR_MARKERS.map((m) => {
            const pos = polarToCartesian(CX, CY, 142, (m.hour / 24) * 360);
            return (
              <text
                key={m.hour}
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-zinc-500 dark:fill-zinc-400 text-[9px] font-bold"
              >
                {m.label}
              </text>
            );
          })}

          {/* Scheduled Task Arcs (concentric lanes prevent overlap hiding; generous hit target for 15–20m blocks) */}
          {arcs.map((arc) => {
            const isHighlighted = activeId === arc.block.id;
            const pathD = describeClockArcPath(
              CX,
              CY,
              arc.radius,
              arc.startAngleDeg,
              arc.endAngleDeg
            );
            return (
              <g
                key={arc.block.id}
                data-testid={`day-clock-arc-${arc.block.id}`}
                data-lane={arc.lane}
                className="cursor-pointer"
                onClick={() => setSelectedBlockId(arc.block.id)}
                onMouseEnter={() => setHoveredBlockId(arc.block.id)}
                onMouseLeave={() => setHoveredBlockId(null)}
              >
                {/* Wide invisible hit target so 15–20p arcs are easy to tap on mobile */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={24}
                  strokeLinecap="round"
                />
                {/* Visible arc */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={arc.strokeColor}
                  strokeWidth={isHighlighted ? 14 : 10}
                  strokeLinecap="round"
                  opacity={activeId && !isHighlighted ? 0.45 : arc.block.completed ? 0.72 : 0.96}
                />
              </g>
            );
          })}

          {/* Live Current-Time Hand */}
          <line
            data-testid="day-clock-now-hand"
            x1={nowTail.x}
            y1={nowTail.y}
            x2={nowTip.x}
            y2={nowTip.y}
            stroke="#f43f5e"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <circle cx={CX} cy={CY} r={5} fill="#f43f5e" />
          <circle cx={CX} cy={CY} r={2} fill="#ffffff" />

          {/* Center readout */}
          <text
            x={CX}
            y={CY + 24}
            textAnchor="middle"
            className="fill-zinc-800 dark:fill-zinc-100 text-[12px] font-extrabold"
          >
            {todayBlocks.filter((b) => b.completed).length}/{todayBlocks.length} việc
          </text>
          <text
            x={CX}
            y={CY + 38}
            textAnchor="middle"
            className="fill-zinc-400 dark:fill-zinc-500 text-[9px] font-medium"
          >
            Chạm cung giờ để xem
          </text>
        </svg>

        {/* Compact Color Legend */}
        <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Học tập
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Công việc
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500" /> Đời sống
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Đã xong
          </span>
        </div>
      </section>

      {/* Right / Bottom: Selected Slot Quick Card + Bidirectional Highlighted List */}
      <div className="lg:col-span-7 space-y-3">
        {selectedArc ? (
          <section
            data-testid="day-clock-selected-card"
            className="rounded-2xl border border-indigo-200/90 dark:border-indigo-500/35 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-3 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: selectedArc.strokeColor }}
                  />
                  {formatMinutesToTime(selectedArc.startMinute)}–
                  {formatMinutesToTime(selectedArc.endMinute)} ·{' '}
                  {formatDurationVi(selectedArc.block.durationMinutes)}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-50 leading-snug">
                  {selectedArc.block.title}
                </h3>
              </div>
              {selectedArc.block.completed && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                  Đã xong
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onStartFocusBlock(selectedArc.block)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Bắt đầu Focus</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleBlockComplete(selectedArc.block.id)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                {selectedArc.block.completed ? (
                  <>
                    <Circle className="w-4 h-4 text-zinc-400" />
                    <span>Đánh dấu chưa xong</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Đánh dấu hoàn thành</span>
                  </>
                )}
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Hôm nay chưa có khung việc nào — chuyển sang Lịch hoặc bấm + để thêm khung giờ đầu tiên nhé.
          </section>
        )}

        {/* Bidirectional Highlighted Slot List */}
        {arcs.length > 0 && (
          <section className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                Các khung giờ hôm nay ({arcs.length})
              </span>
              <span className="text-[11px] text-zinc-400">Bấm để định vị trên đồng hồ</span>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-[340px] overflow-y-auto">
              {arcs.map((arc) => {
                const isSelected = selectedBlockId === arc.block.id;
                const isHovered = hoveredBlockId === arc.block.id;
                return (
                  <button
                    key={arc.block.id}
                    type="button"
                    data-testid={`day-clock-list-item-${arc.block.id}`}
                    onClick={() => setSelectedBlockId(arc.block.id)}
                    onMouseEnter={() => setHoveredBlockId(arc.block.id)}
                    onMouseLeave={() => setHoveredBlockId(null)}
                    className={`w-full px-4 py-2.5 min-h-[44px] flex items-center justify-between gap-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/90 dark:bg-indigo-500/15'
                        : isHovered
                        ? 'bg-zinc-50 dark:bg-zinc-800/60'
                        : 'hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: arc.strokeColor }}
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-xs sm:text-sm font-medium truncate ${
                            arc.block.completed
                              ? 'line-through text-zinc-400'
                              : 'text-zinc-900 dark:text-zinc-100'
                          }`}
                        >
                          {arc.block.title}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {formatMinutesToTime(arc.startMinute)}–
                          {formatMinutesToTime(arc.endMinute)} ·{' '}
                          {formatDurationVi(arc.block.durationMinutes)}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white shrink-0">
                        Đang chọn
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
