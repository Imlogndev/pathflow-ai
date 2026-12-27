import React from 'react';
import { formatDurationVi } from '../utils/date';
import { LifePillar } from '../types';

interface PillarRingsCardProps {
  balanceScore: number;
  minutes: Record<LifePillar, number>;
  focusLabel: string;
}

const RINGS: {
  key: LifePillar;
  label: string;
  color: string;
  track: string;
  targetMin: number;
  radius: number;
}[] = [
  {
    key: 'study',
    label: 'Học tập & Phát triển',
    color: '#6366f1',
    track: 'rgba(99, 102, 241, 0.14)',
    targetMin: 600, // 10h/wk goal baseline
    radius: 74,
  },
  {
    key: 'income',
    label: 'Công việc & Thu nhập',
    color: '#10b981',
    track: 'rgba(16, 185, 129, 0.14)',
    targetMin: 900, // 15h/wk
    radius: 58,
  },
  {
    key: 'life',
    label: 'Đời sống & Đi chơi',
    color: '#f43f5e',
    track: 'rgba(244, 63, 94, 0.14)',
    targetMin: 360, // 6h/wk
    radius: 42,
  },
  {
    key: 'rest',
    label: 'Nghỉ ngơi Phục hồi',
    color: '#0ea5e9',
    track: 'rgba(14, 165, 233, 0.14)',
    targetMin: 300, // 5h/wk
    radius: 26,
  },
];

export const PillarRingsCard: React.FC<PillarRingsCardProps> = ({
  balanceScore,
  minutes,
  focusLabel,
}) => {
  return (
    <div className="h-full rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 p-5 shadow-xs flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            4 Trụ cột Tuần này
          </p>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Vòng Cân Bằng Năng Lượng
          </h2>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
          {focusLabel}
        </span>
      </div>

      <div className="flex-1 flex items-center gap-4">
        {/* Apple Watch Style Concentric Activity Rings SVG */}
        <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            className="w-full h-full -rotate-90 drop-shadow-xs"
            aria-label={`Điểm cân bằng 4 trụ cột ${balanceScore} trên 100`}
          >
            {RINGS.map((ring) => {
              const val = minutes[ring.key] ?? 0;
              const pct = Math.max(0.08, Math.min(1, val / ring.targetMin));
              const circ = 2 * Math.PI * ring.radius;
              const offset = circ * (1 - pct);
              return (
                <g key={ring.key}>
                  <circle
                    cx="90"
                    cy="90"
                    r={ring.radius}
                    fill="none"
                    stroke={ring.track}
                    strokeWidth="10"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r={ring.radius}
                    fill="none"
                    stroke={ring.color}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={offset}
                    className="transition-[stroke-dashoffset,stroke] duration-700"
                  />
                </g>
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xl font-bold tabular-nums text-zinc-900 dark:text-white leading-none">
              {balanceScore}
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-wider text-zinc-400 mt-0.5">
              /100
            </span>
          </div>
        </div>

        {/* Crisp Ring Legend */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {RINGS.map((ring) => {
            const val = minutes[ring.key] ?? 0;
            const pct = Math.min(100, Math.round((val / ring.targetMin) * 100));
            return (
              <div key={ring.key} className="space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 min-w-0 text-zinc-700 dark:text-zinc-300 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ring.color }}
                    />
                    <span className="leading-tight">{ring.label}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100 shrink-0">
                    {formatDurationVi(val)}
                  </span>
                </div>
                <div className="h-1 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width: `${Math.max(5, pct)}%`,
                      backgroundColor: ring.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
