import React, { useMemo, useState } from 'react';
import { Activity, Sparkles } from 'lucide-react';
import { Chronotype, TimelineBlock } from '../types';
import { BurnoutRadarReport } from '../utils/burnoutRadar';
import { formatMinutesToTime, getTodayKey } from '../utils/date';

interface EnergyWaveChartProps {
  chronotype: Chronotype;
  blocks: TimelineBlock[];
  burnout: BurnoutRadarReport;
  onSelectBlockFocus?: (title: string, minutes: number) => void;
  onRebalanceWeek?: () => void;
}

const START_H = 6;
const END_H = 23;
const SPAN_H = END_H - START_H;

/**
 * Returns cognitive alertness level (0.18 .. 0.96) at a given hour (6..23)
 * modeled after circadian chronotype curves.
 */
export function getEnergyLevelAtHour(hour: number, chronotype: Chronotype): number {
  const gaussian = (x: number, mu: number, sigma: number, amp: number) =>
    amp * Math.exp(-Math.pow(x - mu, 2) / (2 * sigma * sigma));

  if (chronotype === 'early-bird') {
    return Math.min(
      0.96,
      Math.max(
        0.18,
        0.24 +
          gaussian(hour, 9.2, 2.2, 0.72) +
          gaussian(hour, 15.2, 2.0, 0.42) -
          gaussian(hour, 13.0, 1.0, 0.16)
      )
    );
  }
  if (chronotype === 'night-owl') {
    return Math.min(
      0.96,
      Math.max(
        0.18,
        0.22 +
          gaussian(hour, 11.2, 1.8, 0.34) +
          gaussian(hour, 16.5, 2.2, 0.48) +
          gaussian(hour, 21.0, 2.0, 0.72)
      )
    );
  }
  // day-balanced
  return Math.min(
    0.96,
    Math.max(
      0.18,
      0.24 +
        gaussian(hour, 10.2, 2.0, 0.7) +
        gaussian(hour, 15.8, 2.2, 0.56) -
        gaussian(hour, 13.3, 0.95, 0.18)
    )
  );
}

const CATEGORY_DOT_COLORS: Record<string, string> = {
  'deep-focus': '#6366f1',
  study: '#818cf8',
  review: '#a855f7',
  work: '#10b981',
  school: '#0ea5e9',
  social: '#f43f5e',
  personal: '#f59e0b',
  break: '#38bdf8',
  event: '#ec4899',
};

const CHRONO_LABEL: Record<Chronotype, string> = {
  'early-bird': '🌅 Nhịp Chim sớm (Đỉnh 08:00–11:00)',
  'day-balanced': '☀️ Nhịp Cân bằng (Đỉnh 09:30 & 15:30)',
  'night-owl': '🦉 Nhịp Cú đêm (Đỉnh 19:30–22:30)',
};

export const EnergyWaveChart: React.FC<EnergyWaveChartProps> = ({
  chronotype,
  blocks,
  burnout,
  onSelectBlockFocus,
  onRebalanceWeek,
}) => {
  const today = getTodayKey();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const todayBlocks = useMemo(
    () =>
      blocks
        .filter((b) => b.date === today)
        .sort((a, b) => a.startMinute - b.startMinute),
    [blocks, today]
  );

  const W = 560;
  const H = 172;
  const padX = 18;
  const padTop = 18;
  const padBottom = 28;
  const chartW = W - padX * 2;
  const chartH = H - padTop - padBottom;

  const toX = (hour: number) =>
    padX + ((Math.max(START_H, Math.min(END_H, hour)) - START_H) / SPAN_H) * chartW;
  const toY = (energy: number) => padTop + (1 - energy) * chartH;

  const { linePath, areaPath } = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let h = START_H; h <= END_H; h += 0.5) {
      pts.push({ x: toX(h), y: toY(getEnergyLevelAtHour(h, chronotype)) });
    }
    const line = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const baseY = padTop + chartH;
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY} L ${pts[0].x.toFixed(
      1
    )} ${baseY} Z`;
    return { linePath: line, areaPath: area };
  }, [chronotype]);

  const now = new Date();
  const nowHour = now.getHours() + now.getMinutes() / 60;
  const showNowBeam = nowHour >= START_H && nowHour <= END_H;
  const nowX = toX(nowHour);

  const hoveredBlock = todayBlocks.find((b) => b.id === hoveredId) ?? todayBlocks[0] ?? null;

  return (
    <div className="h-full rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 p-5 shadow-xs flex flex-col justify-between gap-3.5">
      {/* Unified Header with Integrated Burnout Pill */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {CHRONO_LABEL[chronotype]}
          </p>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Đường Sóng Năng Lượng &amp; Lịch Hôm Nay
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              burnout.level === 'overload'
                ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : burnout.level === 'watch'
                ? 'border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <Activity className="w-3 h-3" />
            Rủi ro quá tải {burnout.riskScore}%
          </span>
          {burnout.level !== 'healthy' && onRebalanceWeek && (
            <button
              type="button"
              onClick={onRebalanceWeek}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90"
            >
              Cân bằng lại
            </button>
          )}
        </div>
      </div>

      {/* Smooth SVG Circadian Spline Wave + Scheduled Task Nodes */}
      <div className="relative rounded-xl bg-zinc-50/80 dark:bg-zinc-950/70 border border-zinc-200/60 dark:border-zinc-800/80 p-2 overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
          <defs>
            <linearGradient id="pfEnergyFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#8b5cf6" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="pfEnergyStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="45%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal guide lines */}
          {[0.25, 0.55, 0.85].map((lv) => (
            <line
              key={lv}
              x1={padX}
              x2={W - padX}
              y1={toY(lv)}
              y2={toY(lv)}
              stroke="currentColor"
              strokeOpacity="0.06"
              strokeDasharray="4 4"
            />
          ))}

          {/* Area & Wave Stroke */}
          <path d={areaPath} fill="url(#pfEnergyFill)" />
          <path
            d={linePath}
            fill="none"
            stroke="url(#pfEnergyStroke)"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Live Current-Time Vertical Beam */}
          {showNowBeam && (
            <g>
              <line
                x1={nowX}
                x2={nowX}
                y1={padTop}
                y2={padTop + chartH}
                stroke="#10b981"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={nowX}
                cy={toY(getEnergyLevelAtHour(nowHour, chronotype))}
                r="4.5"
                fill="#10b981"
              />
            </g>
          )}

          {/* Scheduled Blocks plotted directly on the Energy Wave */}
          {todayBlocks.map((blk) => {
            const midHour = (blk.startMinute + blk.durationMinutes / 2) / 60;
            if (midHour < START_H || midHour > END_H) return null;
            const cx = toX(midHour);
            const cy = toY(getEnergyLevelAtHour(midHour, chronotype));
            const color = CATEGORY_DOT_COLORS[blk.category] ?? '#6366f1';
            const isHovered = hoveredBlock?.id === blk.id;
            return (
              <g
                key={blk.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(blk.id)}
                onClick={() => onSelectBlockFocus?.(blk.title, blk.durationMinutes)}
              >
                {isHovered && (
                  <circle cx={cx} cy={cy} r="11" fill={color} fillOpacity="0.22" />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? '6.5' : '5'}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </g>
            );
          })}

          {/* Hour Axis Labels */}
          {[6, 9, 12, 15, 18, 21, 23].map((h) => (
            <text
              key={h}
              x={toX(h)}
              y={H - 8}
              textAnchor="middle"
              fontSize="10"
              fill="currentColor"
              opacity="0.45"
              fontFamily="Inter, system-ui, sans-serif"
            >
              {String(h).padStart(2, '0')}h
            </text>
          ))}
        </svg>
      </div>

      {/* Interactive Node Detail Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {hoveredBlock ? (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    CATEGORY_DOT_COLORS[hoveredBlock.category] ?? '#6366f1',
                }}
              />
              <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                {formatMinutesToTime(hoveredBlock.startMinute)}–
                {formatMinutesToTime(
                  hoveredBlock.startMinute + hoveredBlock.durationMinutes
                )}
              </span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {hoveredBlock.title}
              </span>
            </div>
            {onSelectBlockFocus && (
              <button
                type="button"
                onClick={() =>
                  onSelectBlockFocus(hoveredBlock.title, hoveredBlock.durationMinutes)
                }
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                Focus phiên này →
              </button>
            )}
          </>
        ) : (
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {burnout.suggestion}
          </span>
        )}
      </div>
    </div>
  );
};
