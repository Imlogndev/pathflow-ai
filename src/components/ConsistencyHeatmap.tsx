import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Trees, Sparkles } from 'lucide-react';
import { TimelineBlock } from '../types';
import { buildConsistencyHeatmap } from '../utils/heatmap';
import { loadFocusGarden, TREE_SPECIES_META } from '../utils/focusGarden';
import { formatShortDateVi, getTodayKey } from '../utils/date';

interface ConsistencyHeatmapProps {
  userId: string;
  blocks: TimelineBlock[];
  onOpenSanctuary: () => void;
}

const CELL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-zinc-100 dark:bg-zinc-800/80',
  1: 'bg-indigo-200 dark:bg-indigo-900/70',
  2: 'bg-indigo-400 dark:bg-indigo-700',
  3: 'bg-indigo-500 dark:bg-indigo-500',
  4: 'bg-emerald-500 dark:bg-emerald-400 shadow-xs shadow-emerald-500/40',
};

export const ConsistencyHeatmap: React.FC<ConsistencyHeatmapProps> = ({
  userId,
  blocks,
  onOpenSanctuary,
}) => {
  const today = getTodayKey();
  const heatmap = useMemo(
    () => buildConsistencyHeatmap(blocks, today, 84),
    [blocks, today]
  );
  const [gardenVersion, setGardenVersion] = useState(0);
  useEffect(() => {
    const onUpdated = () => setGardenVersion((v) => v + 1);
    window.addEventListener('pathflow:garden-updated', onUpdated);
    return () => window.removeEventListener('pathflow:garden-updated', onUpdated);
  }, []);

  const gardenTrees = useMemo(
    () => loadFocusGarden(userId),
    [userId, blocks.length, gardenVersion]
  );

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 12-Week Glowing Consistency Heatmap */}
      <div className="lg:col-span-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              Bản đồ Nhiệt Nỗ Lực (12 tuần gần nhất)
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              <strong>{heatmap.activeDaysCount} ngày</strong> có nhịp học/làm ·{' '}
              <strong>{heatmap.totalFocusedHours} giờ</strong> tích lũy bền bỉ
            </p>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-zinc-400">
            <span>Ít</span>
            {([0, 1, 2, 3, 4] as const).map((lv) => (
              <span
                key={lv}
                className={`w-2.5 h-2.5 rounded-[3px] ${CELL_COLORS[lv]}`}
              />
            ))}
            <span>Đỉnh</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1 min-w-[300px]">
            {heatmap.cells.map((cell) => (
              <div
                key={cell.date}
                title={`${formatShortDateVi(cell.date)}: ${cell.completedBlocks} khung hoàn thành (${cell.totalMinutes} phút)`}
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] transition-transform hover:scale-125 ${CELL_COLORS[cell.intensity]} ${
                  cell.date === today ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-zinc-900' : ''
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Living Focus Garden Shelf (Forest-style Collectible Rewards) */}
      <div className="lg:col-span-5 rounded-2xl border border-emerald-200/70 dark:border-emerald-500/30 bg-gradient-to-br from-emerald-50/60 via-white to-indigo-50/50 dark:from-emerald-950/20 dark:via-zinc-900 dark:to-indigo-950/20 p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Trees className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Vườn Năng Lượng ({gardenTrees.length} cây)
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              Focus Sanctuary
            </span>
          </div>
          <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
            Mỗi phiên tập trung hoàn thành trong Phòng Focus Đắm Chìm sẽ nở thêm 1 cây hoặc đèn lồng năng lượng vĩnh viễn.
          </p>
        </div>

        {gardenTrees.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 py-1 max-h-20 overflow-y-auto">
            {gardenTrees.slice(0, 18).map((tree) => {
              const meta = TREE_SPECIES_META[tree.species] ?? TREE_SPECIES_META.sakura;
              return (
                <span
                  key={tree.id}
                  title={`${tree.title} (${tree.minutes}p)`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/90 dark:bg-zinc-900/90 border border-emerald-200/60 dark:border-emerald-500/20 text-xs shadow-2xs"
                >
                  <span>{meta.emoji}</span>
                  <span className="text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
                    {tree.minutes}p
                  </span>
                </span>
              );
            })}
          </div>
        ) : (
          <div className="py-3 px-3 rounded-xl border border-dashed border-emerald-300/70 dark:border-emerald-500/30 text-center text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
            🌱 Vườn đang chờ hạt giống đầu tiên — bật nhạc Mưa rơi &amp; hoàn thành 1 phiên Focus nhé!
          </div>
        )}

        <button
          type="button"
          onClick={onOpenSanctuary}
          className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-indigo-600" />
          Vào Phòng Focus Đắm Chìm + Nhạc nền
        </button>
      </div>
    </section>
  );
};
