import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, Trees } from 'lucide-react';
import { FocusGardenTree, loadFocusGarden } from '../utils/focusGarden';

interface LivingGardenSceneProps {
  userId: string;
  onOpenSanctuary: () => void;
}

// Scenic curated coordinates on the floating island meadow
const ISLAND_SLOTS: { x: number; y: number; scale: number }[] = [
  { x: 112, y: 122, scale: 1.0 },
  { x: 182, y: 112, scale: 1.12 },
  { x: 256, y: 120, scale: 0.98 },
  { x: 146, y: 138, scale: 0.92 },
  { x: 222, y: 136, scale: 0.94 },
  { x: 84, y: 132, scale: 0.85 },
  { x: 288, y: 132, scale: 0.86 },
  { x: 196, y: 146, scale: 0.82 },
];

const VectorTree: React.FC<{
  species: FocusGardenTree['species'];
  x: number;
  y: number;
  scale: number;
  delayMs: number;
}> = ({ species, x, y, scale, delayMs }) => {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <g
        style={{
          transformOrigin: '0px 0px',
          animation: `garden-sway 4.8s ease-in-out ${delayMs}ms infinite`,
        }}
      >
        {/* Soft ground shadow */}
        <ellipse cx="0" cy="4" rx="14" ry="4" fill="rgba(15, 23, 42, 0.22)" />

      {species === 'sakura' && (
        <>
          <path
            d="M -2 3 Q -1 -12 -3 -24 L 3 -24 Q 2 -12 3 3 Z"
            fill="#78350f"
          />
          <circle cx="0" cy="-32" r="15" fill="#f472b6" />
          <circle cx="-11" cy="-26" r="10" fill="#f9a8d4" />
          <circle cx="11" cy="-25" r="10" fill="#ec4899" />
          <circle cx="2" cy="-39" r="9" fill="#fbcfe8" />
        </>
      )}

      {species === 'pine' && (
        <>
          <rect x="-2.5" y="-10" width="5" height="13" rx="1.5" fill="#78350f" />
          <polygon points="0,-46 -15,-22 15,-22" fill="#059669" />
          <polygon points="0,-36 -17,-13 17,-13" fill="#10b981" />
          <polygon points="0,-26 -19,-6 19,-6" fill="#34d399" />
        </>
      )}

      {species === 'lotus' && (
        <>
          <ellipse cx="0" cy="0" rx="14" ry="5" fill="#0d9488" />
          <path d="M 0 -20 C -9 -10 -8 0 0 0 C 8 0 9 -10 0 -20 Z" fill="#c084fc" />
          <path d="M -11 -11 C -12 -3 -5 1 0 0 C -3 -6 -6 -9 -11 -11 Z" fill="#a855f7" />
          <path d="M 11 -11 C 12 -3 5 1 0 0 C 3 -6 6 -9 11 -11 Z" fill="#e879f9" />
          <circle cx="0" cy="-9" r="3" fill="#fde047" />
        </>
      )}

      {species === 'lantern' && (
        <>
          <line x1="0" y1="3" x2="0" y2="-28" stroke="#92400e" strokeWidth="2.5" />
          <line x1="0" y1="-28" x2="10" y2="-28" stroke="#92400e" strokeWidth="2" />
          <circle cx="10" cy="-20" r="12" fill="rgba(251, 191, 36, 0.28)" />
          <rect x="5" y="-26" width="10" height="13" rx="4" fill="#fbbf24" />
          <rect x="7" y="-24" width="6" height="9" rx="2.5" fill="#fef08a" />
        </>
      )}
      </g>
    </g>
  );
};

export const LivingGardenScene: React.FC<LivingGardenSceneProps> = ({
  userId,
  onOpenSanctuary,
}) => {
  const [gardenVersion, setGardenVersion] = useState(0);

  useEffect(() => {
    const onUpdated = () => setGardenVersion((v) => v + 1);
    window.addEventListener('pathflow:garden-updated', onUpdated);
    return () => window.removeEventListener('pathflow:garden-updated', onUpdated);
  }, []);

  const trees = useMemo(
    () => loadFocusGarden(userId),
    [userId, gardenVersion]
  );

  const hour = new Date().getHours();
  const isNight = hour >= 19 || hour < 6;
  const isSunset = hour >= 16 && hour < 19;

  const skyTop = isNight ? '#0f172a' : isSunset ? '#312e81' : '#38bdf8';
  const skyBottom = isNight ? '#1e1b4b' : isSunset ? '#f472b6' : '#e0f2fe';
  const totalMinutes = trees.reduce((s, t) => s + t.minutes, 0);

  return (
    <div className="h-full rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3 overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <Trees className="w-3.5 h-3.5" />
            Đảo Năng Lượng · Focus Sanctuary
          </p>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
            {trees.length > 0
              ? `${trees.length} cây đã nở (${totalMinutes} phút tập trung)`
              : 'Hòn đảo đang chờ mầm xanh đầu tiên'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenSanctuary}
          className="px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs inline-flex items-center gap-1 shrink-0 transition-colors"
        >
          <Sparkles className="w-3 h-3 text-amber-300" />
          Trồng cây
        </button>
      </div>

      {/* Illustrated 2D Floating Island SVG Landscape */}
      <div className="relative rounded-xl overflow-hidden border border-zinc-200/70 dark:border-zinc-800">
        <svg
          viewBox="0 0 360 190"
          className="w-full h-auto block"
          role="img"
          aria-label="Cảnh quan Đảo Vườn Năng Lượng PathFlow"
        >
          <defs>
            <linearGradient id="pfIslandSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="100%" stopColor={skyBottom} />
            </linearGradient>
            <linearGradient id="pfMeadow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <linearGradient id="pfRock" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>

          {/* Dynamic Sky */}
          <rect width="360" height="190" fill="url(#pfIslandSky)" />

          {/* Sun / Moon + Stars */}
          {isNight ? (
            <>
              <circle cx="302" cy="36" r="14" fill="#fef08a" opacity="0.92" />
              <circle cx="308" cy="33" r="12" fill={skyTop} />
              {[
                [42, 24],
                [88, 38],
                [150, 20],
                [214, 34],
                [264, 18],
                [332, 62],
              ].map(([sx, sy], i) => (
                <circle
                  key={i}
                  cx={sx}
                  cy={sy}
                  r={i % 2 === 0 ? '1.6' : '1.1'}
                  fill="#ffffff"
                  opacity="0.75"
                />
              ))}
            </>
          ) : (
            <>
              <circle cx="298" cy="38" r="18" fill="#fef08a" opacity="0.9" />
              <circle cx="298" cy="38" r="28" fill="#fef08a" opacity="0.2" />
              {/* Soft drifting clouds */}
              <g opacity="0.75" fill="#ffffff">
                <ellipse cx="78" cy="36" rx="24" ry="9" />
                <ellipse cx="94" cy="32" rx="16" ry="8" />
                <ellipse cx="222" cy="48" rx="20" ry="7" />
              </g>
            </>
          )}

          {/* Floating Island Under-rock */}
          <path
            d="M 54 134 Q 180 154 306 134 L 266 172 Q 180 188 94 172 Z"
            fill="url(#pfRock)"
          />
          <path
            d="M 96 156 L 136 176 L 176 164 L 216 178 L 260 156"
            fill="none"
            stroke="rgba(15,23,42,0.25)"
            strokeWidth="2"
          />

          {/* Lush Meadow Top */}
          <ellipse cx="180" cy="130" rx="130" ry="26" fill="url(#pfMeadow)" />
          <ellipse cx="180" cy="126" rx="112" ry="18" fill="#6ee7b7" opacity="0.35" />

          {/* Sparkling Mini Pond */}
          <ellipse cx="180" cy="136" rx="24" ry="7" fill="#38bdf8" opacity="0.75" />

          {/* Planted Vector Trees (or charming starter sprout + lantern if empty) */}
          {trees.length === 0 ? (
            <>
              <VectorTree species="lantern" x={128} y={128} scale={0.95} delayMs={0} />
              <g transform="translate(180, 126)">
                <ellipse cx="0" cy="3" rx="10" ry="3" fill="rgba(15,23,42,0.2)" />
                <path d="M 0 2 Q 0 -10 0 -14" stroke="#15803d" strokeWidth="2.5" fill="none" />
                <ellipse cx="-6" cy="-14" rx="6" ry="3.5" transform="rotate(-25 -6 -14)" fill="#4ade80" />
                <ellipse cx="6" cy="-14" rx="6" ry="3.5" transform="rotate(25 6 -14)" fill="#86efac" />
              </g>
            </>
          ) : (
            trees.slice(0, ISLAND_SLOTS.length).map((tree, idx) => {
              const slot = ISLAND_SLOTS[idx];
              return (
                <VectorTree
                  key={tree.id}
                  species={tree.species}
                  x={slot.x}
                  y={slot.y}
                  scale={slot.scale}
                  delayMs={idx * 400}
                />
              );
            })
          )}

          {/* Subtle glowing fireflies */}
          {[
            [102, 86],
            [240, 82],
            [176, 70],
          ].map(([fx, fy], i) => (
            <circle
              key={i}
              cx={fx}
              cy={fy}
              r="2.2"
              fill="#fde047"
              opacity="0.85"
              style={{
                animation: `garden-float 3.2s ease-in-out ${i * 600}ms infinite`,
              }}
            />
          ))}
        </svg>
      </div>

      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
        Mỗi phiên tập trung hoàn thành kèm nhạc mưa rơi / Brown Noise sẽ trồng thêm 1 cây vector mới lên hòn đảo của bạn.
      </p>
    </div>
  );
};
