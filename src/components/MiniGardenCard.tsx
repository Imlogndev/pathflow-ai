import React from 'react';
import { ArrowRight, Sparkles, Trees } from 'lucide-react';
import { CompanionPetSettings } from '../types';
import {
  FocusGardenTree,
  resolveGardenSkyMode,
  TREE_SPECIES_META,
} from '../utils/focusGarden';
import {
  MAX_DAILY_PET_FEEDS,
  PET_FEED_POINT_COST,
  getFedTodayCount,
  getPetGrowthStage,
  hasAvailableFreeMeal,
} from '../data/petQuotes';
import { IslandPetShapes } from './IslandPetAvatar';

interface MiniGardenCardProps {
  petSettings: CompanionPetSettings;
  trees: FocusGardenTree[];
  availablePoints: number;
  todayKey: string;
  onFeedPet: () => void;
  onOpenFullGarden: () => void;
  onOpenPetModal: () => void;
  feedNotice?: string | null;
}

const MINI_TREE_SLOTS = [
  { x: 56, y: 66, scale: 0.78 },
  { x: 96, y: 60, scale: 0.86 },
  { x: 142, y: 64, scale: 0.82 },
  { x: 222, y: 62, scale: 0.84 },
  { x: 262, y: 67, scale: 0.76 },
  { x: 186, y: 72, scale: 0.72 },
];

export const MiniGardenCard: React.FC<MiniGardenCardProps> = ({
  petSettings,
  trees,
  availablePoints,
  todayKey,
  onFeedPet,
  onOpenFullGarden,
  onOpenPetModal,
  feedNotice,
}) => {
  const growth = getPetGrowthStage(petSettings.feedCount ?? 0);
  const fedToday = getFedTodayCount(petSettings, todayKey);
  const freeMealReady = hasAvailableFreeMeal(petSettings, todayKey);
  const reachedDailyLimit = fedToday >= MAX_DAILY_PET_FEEDS;
  const skyMode = resolveGardenSkyMode(new Date().getHours(), false);
  const recentTrees = trees.slice(0, MINI_TREE_SLOTS.length);

  const skyGradient =
    skyMode === 'night'
      ? 'from-indigo-950 via-slate-900 to-emerald-950'
      : skyMode === 'sunset'
      ? 'from-amber-200 via-orange-200 to-indigo-300 dark:from-amber-950 dark:via-rose-950 dark:to-indigo-950'
      : 'from-sky-100 via-emerald-50 to-teal-100 dark:from-slate-900 dark:via-emerald-950/70 dark:to-slate-900';

  return (
    <section
      data-testid="overview-mini-garden"
      className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-3.5 sm:p-4 shadow-xs flex flex-col justify-between gap-2.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Trees className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
            Đảo Cây · {petSettings.customName}
          </span>
          <span
            data-testid="pet-growth-stage-badge"
            className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 whitespace-nowrap"
          >
            Cấp {growth.stage} · {growth.label}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenFullGarden}
          className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
        >
          <span>Mở Đảo</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Compact SVG Island Scene */}
      <div
        onClick={onOpenFullGarden}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenFullGarden();
          }
        }}
        aria-label="Mở Đảo Năng Lượng"
        className={`relative h-[108px] sm:h-[116px] rounded-xl overflow-hidden bg-gradient-to-b ${skyGradient} border border-zinc-200/60 dark:border-zinc-800 cursor-pointer`}
      >
        <svg viewBox="0 0 320 105" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          {/* Floating island earth & grass */}
          <ellipse cx="160" cy="84" rx="134" ry="20" fill="#78350f" opacity="0.55" />
          <ellipse cx="160" cy="76" rx="136" ry="22" fill="#34d399" />
          <ellipse cx="160" cy="74" rx="124" ry="17" fill="#4ade80" opacity="0.7" />

          {/* Planted trees (up to 6 recent) */}
          {recentTrees.map((tree, idx) => {
            const slot = MINI_TREE_SLOTS[idx];
            const meta = TREE_SPECIES_META[tree.species] ?? TREE_SPECIES_META.sprout;
            return (
              <g key={tree.id} transform={`translate(${slot.x}, ${slot.y}) scale(${slot.scale})`}>
                <ellipse cx="0" cy="4" rx="10" ry="3" fill="rgba(15,23,42,0.18)" />
                <rect x="-2.2" y="-12" width="4.4" height="15" rx="2" fill="#92400e" />
                <circle cx="0" cy="-16" r="10" fill={meta.color} />
                <circle cx="-5" cy="-12" r="6.5" fill={meta.color} opacity="0.9" />
                <circle cx="5" cy="-12" r="6.5" fill={meta.color} opacity="0.9" />
              </g>
            );
          })}

          {/* Shared companion pet at its exact growth stage */}
          <g
            transform="translate(178, 72)"
            onClick={(e) => {
              e.stopPropagation();
              onOpenPetModal();
            }}
            style={{ cursor: 'pointer' }}
          >
            <IslandPetShapes petId={petSettings.petId} stage={growth.stage} animate />
          </g>
        </svg>

        <span
          data-testid="mini-garden-tree-count"
          className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/85 dark:bg-zinc-900/85 text-zinc-700 dark:text-zinc-200 backdrop-blur-xs"
        >
          🌱 {trees.length} cây
        </span>
        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/85 dark:bg-zinc-900/85 text-amber-700 dark:text-amber-300 backdrop-blur-xs tabular-nums">
          ✨ {availablePoints}đ
        </span>
      </div>

      {/* Growth progress + Feed action */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-400 tabular-nums">
            <span>
              {growth.nextThreshold
                ? `Lớn thêm: ${growth.feedCount}/${growth.nextThreshold} lần ăn`
                : `Đã trưởng thành (${growth.feedCount} lần ăn)`}
            </span>
            <span>Hôm nay {fedToday}/{MAX_DAILY_PET_FEEDS}</span>
          </div>
          <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-[width] duration-300"
              style={{ width: `${growth.progressPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          data-testid="pet-feed-btn"
          disabled={reachedDailyLimit}
          onClick={onFeedPet}
          className={`shrink-0 px-3 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            reachedDailyLimit
              ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
              : freeMealReady
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
              : 'pf-btn-outline bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:border-amber-400'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>
            {reachedDailyLimit
              ? `Đã no (${MAX_DAILY_PET_FEEDS}/${MAX_DAILY_PET_FEEDS})`
              : freeMealReady
              ? 'Cho ăn miễn phí'
              : `Cho ăn (${PET_FEED_POINT_COST}đ)`}
          </span>
        </button>
      </div>

      {feedNotice && (
        <p
          data-testid="pet-feed-notice"
          className="text-[11px] font-medium text-amber-700 dark:text-amber-300 leading-snug"
        >
          {feedNotice}
        </p>
      )}
    </section>
  );
};
