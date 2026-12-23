import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, Trees, Volume2, VolumeX } from 'lucide-react';
import {
  countGardenTreeTiers,
  FocusGardenTree,
  getEffectiveGardenUnlocks,
  IslandPetId,
  loadFocusGarden,
  resolveGardenSkyMode,
  TREE_SPECIES_META,
} from '../utils/focusGarden';
import { FreeformTreeSvg } from './FreeformTreeSvg';
import type { DuoIslandDecorId } from '../utils/duoIsland';
import {
  isGardenSfxMuted,
  playLeafRustleSound,
  setGardenSfxMuted,
} from '../utils/sound';
import { triggerLightHaptic } from '../utils/nativeBridge';

export type GardenDisplayTree = FocusGardenTree & {
  plantedByName?: string;
};

interface LivingGardenSceneProps {
  userId: string;
  fullUnlock?: boolean;
  onOpenSanctuary: () => void;
  overrideTrees?: GardenDisplayTree[];
  hasMist?: boolean;
  decorations?: DuoIslandDecorId[];
  headerBadge?: string;
  headerTitle?: string;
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

const PET_SLOTS: Record<IslandPetId, { x: number; y: number }> = {
  'lofi-cat': { x: 150, y: 145 },
  'matcha-fox': { x: 228, y: 145 },
  'night-owl': { x: 96, y: 114 },
};

const IslandPetSvg: React.FC<{ petId: IslandPetId }> = ({ petId }) => {
  const pos = PET_SLOTS[petId];
  return (
    <g transform={`translate(${pos.x}, ${pos.y})`}>
      <ellipse cx="0" cy="4" rx="9" ry="3" fill="rgba(15,23,42,0.22)" />
      {petId === 'lofi-cat' && (
        <g style={{ animation: 'garden-float 3.8s ease-in-out infinite' }}>
          <ellipse cx="0" cy="-3" rx="8" ry="6" fill="#fb923c" />
          <polygon points="-6,-7 -5,-13 -1,-8" fill="#f97316" />
          <polygon points="6,-7 5,-13 1,-8" fill="#f97316" />
          <circle cx="-2.5" cy="-4" r="1.1" fill="#1e1b18" />
          <circle cx="2.5" cy="-4" r="1.1" fill="#1e1b18" />
          <path d="M 7 -2 Q 12 -6 10 -10" stroke="#f97316" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )}
      {petId === 'matcha-fox' && (
        <g style={{ animation: 'garden-float 4.2s ease-in-out 400ms infinite' }}>
          <ellipse cx="0" cy="-3" rx="8.5" ry="5.5" fill="#ea8a48" />
          <polygon points="-6,-6 -7,-13 -1,-8" fill="#ea580c" />
          <polygon points="6,-6 7,-13 1,-8" fill="#ea580c" />
          <ellipse cx="0" cy="-1" rx="4.5" ry="2.8" fill="#fff7ed" />
          <circle cx="-2.5" cy="-4" r="1.1" fill="#1e1b18" />
          <circle cx="2.5" cy="-4" r="1.1" fill="#1e1b18" />
          <ellipse cx="0" cy="-10" rx="3" ry="1.6" fill="#22c55e" />
        </g>
      )}
      {petId === 'night-owl' && (
        <g style={{ animation: 'garden-float 3.5s ease-in-out 700ms infinite' }}>
          <ellipse cx="0" cy="-5" rx="7" ry="8" fill="#6366f1" />
          <circle cx="-2.6" cy="-7" r="2.4" fill="#fef9c3" />
          <circle cx="2.6" cy="-7" r="2.4" fill="#fef9c3" />
          <circle cx="-2.6" cy="-7" r="1" fill="#1e1b4b" />
          <circle cx="2.6" cy="-7" r="1" fill="#1e1b4b" />
          <polygon points="0,-5 -1.8,-3 1.8,-3" fill="#facc15" />
        </g>
      )}
    </g>
  );
};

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
        <ellipse cx="0" cy="4" rx="14" ry="4" fill="rgba(15, 23, 42, 0.22)" />

        {/* Tier 1: Basic (15-25m) */}
        {species === 'sprout' && (
          <>
            <path d="M 0 3 Q 0 -8 0 -16" stroke="#15803d" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <ellipse cx="-7" cy="-15" rx="7" ry="3.8" transform="rotate(-25 -7 -15)" fill="#4ade80" />
            <ellipse cx="7" cy="-15" rx="7" ry="3.8" transform="rotate(25 7 -15)" fill="#86efac" />
          </>
        )}

        {species === 'clover' && (
          <>
            <path d="M 0 3 L 0 -13" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="-5" cy="-16" r="5" fill="#22c55e" />
            <circle cx="5" cy="-16" r="5" fill="#4ade80" />
            <circle cx="0" cy="-21" r="5" fill="#16a34a" />
            <circle cx="0" cy="-12" r="4.5" fill="#86efac" />
          </>
        )}

        {species === 'mushroom' && (
          <>
            <rect x="-3.5" y="-11" width="7" height="14" rx="3" fill="#fef3c7" />
            <path d="M -13 -10 Q 0 -27 13 -10 Z" fill="#f43f5e" />
            <circle cx="-5" cy="-15" r="2" fill="#fff" />
            <circle cx="4" cy="-17" r="2.2" fill="#fff" />
            <circle cx="7" cy="-12" r="1.5" fill="#fff" />
          </>
        )}

        {/* Tier 2: Medium (45-60m) */}
        {species === 'sunflower' && (
          <>
            <path d="M 0 3 L 0 -24" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="-7" cy="-11" rx="6" ry="3" transform="rotate(-20 -7 -11)" fill="#22c55e" />
            <circle cx="0" cy="-28" r="11" fill="#facc15" />
            <circle cx="0" cy="-28" r="5.5" fill="#78350f" />
          </>
        )}

        {species === 'cactus' && (
          <>
            <rect x="-5" y="-26" width="10" height="29" rx="5" fill="#10b981" />
            <path d="M -5 -14 Q -13 -14 -13 -21" stroke="#059669" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M 5 -10 Q 13 -10 13 -18" stroke="#34d399" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <circle cx="0" cy="-28" r="4" fill="#fb7185" />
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

        {/* Tier 3: Rare / Deep Work (90m+) */}
        {species === 'sakura' && (
          <>
            <path d="M -2 3 Q -1 -12 -3 -24 L 3 -24 Q 2 -12 3 3 Z" fill="#78350f" />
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
            <circle cx="0" cy="-47" r="3" fill="#fde047" />
          </>
        )}

        {species === 'lantern' && (
          <>
            <line x1="0" y1="3" x2="0" y2="-30" stroke="#92400e" strokeWidth="2.8" />
            <line x1="0" y1="-30" x2="11" y2="-30" stroke="#92400e" strokeWidth="2.2" />
            <circle cx="11" cy="-21" r="13" fill="rgba(251, 191, 36, 0.3)" />
            <rect x="6" y="-27" width="10" height="13" rx="4" fill="#fbbf24" />
            <rect x="8" y="-25" width="6" height="9" rx="2.5" fill="#fef08a" />
          </>
        )}
      </g>
    </g>
  );
};

export const LivingGardenScene: React.FC<LivingGardenSceneProps> = ({
  userId,
  fullUnlock = false,
  onOpenSanctuary,
  overrideTrees,
  hasMist = false,
  decorations = [],
  headerBadge,
  headerTitle,
}) => {
  const [gardenVersion, setGardenVersion] = useState(0);
  const [selectedTree, setSelectedTree] = useState<GardenDisplayTree | null>(null);
  const [tappedTreeId, setTappedTreeId] = useState<string | null>(null);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => isGardenSfxMuted());
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const onUpdated = () => setGardenVersion((v) => v + 1);
    window.addEventListener('pathflow:garden-updated', onUpdated);
    return () => window.removeEventListener('pathflow:garden-updated', onUpdated);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncDark = () => setIsDarkTheme(document.documentElement.classList.contains('dark'));
    syncDark();
    const obs = new MutationObserver(syncDark);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const trees: GardenDisplayTree[] = useMemo(
    () => (overrideTrees ? overrideTrees : loadFocusGarden(userId)),
    [overrideTrees, userId, gardenVersion]
  );

  const handleTapTree = (tree: GardenDisplayTree) => {
    setSelectedTree(tree);
    setTappedTreeId(tree.id);
    playLeafRustleSound();
    triggerLightHaptic(12);
    window.setTimeout(() => {
      setTappedTreeId((cur) => (cur === tree.id ? null : cur));
    }, 700);
  };
  const unlocks = useMemo(
    () => getEffectiveGardenUnlocks(userId, fullUnlock),
    [userId, fullUnlock, gardenVersion]
  );

  const tierCounts = useMemo(() => countGardenTreeTiers(trees), [trees]);

  const skyMode = resolveGardenSkyMode(new Date().getHours(), isDarkTheme);
  const isNight = skyMode === 'night';
  const isSunset = skyMode === 'sunset';

  const skyTop = isNight ? '#0f172a' : isSunset ? '#312e81' : '#38bdf8';
  const skyBottom = isNight ? '#1e1b4b' : isSunset ? '#f472b6' : '#e0f2fe';
  const totalMinutes = trees.reduce((s, t) => s + t.minutes, 0);

  return (
    <div className="h-full rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3 overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <Trees className="w-3.5 h-3.5" />
            {headerBadge || 'Đảo Năng Lượng · Focus Sanctuary'}
          </p>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
            {headerTitle
              ? headerTitle
              : trees.length > 0
              ? `${trees.length} cây đã nở (${totalMinutes} phút tập trung)`
              : 'Hòn đảo đang chờ mầm xanh đầu tiên'}
          </h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const next = !sfxMuted;
              setSfxMuted(next);
              setGardenSfxMuted(next);
            }}
            title={sfxMuted ? 'Bật tiếng lá & chuông gió' : 'Tắt tiếng lá & chuông gió'}
            aria-label={sfxMuted ? 'Bật âm thanh đảo cây' : 'Tắt âm thanh đảo cây'}
            className="p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {sfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-500" />}
          </button>
          <button
            type="button"
            onClick={onOpenSanctuary}
            className="px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <Sparkles className="w-3 h-3 text-amber-300" />
            Trồng cây
          </button>
        </div>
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

          <rect width="360" height="190" fill="url(#pfIslandSky)" />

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

          {/* Optional Pro Duo Island Decorations */}
          {decorations.includes('wooden-bridge') && (
            <g transform="translate(180, 134)">
              <path d="M-24 2 Q0 -7 24 2" stroke="#b45309" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              <path d="M-22 -2 Q0 -11 22 -2" stroke="#f59e0b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            </g>
          )}
          {decorations.includes('twin-lanterns') && (
            <g>
              <circle cx="142" cy="126" r="4.2" fill="#f97316" />
              <circle cx="142" cy="126" r="8" fill="#fde047" opacity="0.25" />
              <circle cx="218" cy="126" r="4.2" fill="#f97316" />
              <circle cx="218" cy="126" r="8" fill="#fde047" opacity="0.25" />
            </g>
          )}
          {decorations.includes('tea-bench') && (
            <g transform="translate(262, 137)">
              <rect x="-10" y="-4" width="20" height="4" rx="1.5" fill="#92400e" />
              <line x1="-7" y1="0" x2="-7" y2="5" stroke="#78350f" strokeWidth="2" />
              <line x1="7" y1="0" x2="7" y2="5" stroke="#78350f" strokeWidth="2" />
              <circle cx="0" cy="-6" r="2.2" fill="#34d399" />
            </g>
          )}

          {/* Planted Vector & Free-Form Trees (Interactive Tap!) */}
          {trees.length === 0 ? (
            <>
              <VectorTree species="sprout" x={180} y={126} scale={1.1} delayMs={0} />
              <VectorTree species="clover" x={128} y={130} scale={0.95} delayMs={300} />
            </>
          ) : (
            trees.slice(0, ISLAND_SLOTS.length).map((tree, idx) => {
              const slot = ISLAND_SLOTS[idx];
              const isTapped = tappedTreeId === tree.id;
              return (
                <g
                  key={tree.id}
                  onClick={() => handleTapTree(tree)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`Xem thông tin cây ${tree.title}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleTapTree(tree);
                    }
                  }}
                >
                  {tree.customTree?.mode === 'freeform' && tree.customTree.freeform ? (
                    <g
                      style={{
                        transformOrigin: `${slot.x}px ${slot.y}px`,
                        transform: isTapped ? 'scale(1.16)' : 'scale(1)',
                        transition: 'transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                        animation: `garden-sway 4.8s ease-in-out ${idx * 400}ms infinite`,
                      }}
                    >
                      <svg
                        x={slot.x - (44 * slot.scale) / 2}
                        y={slot.y - 50 * slot.scale + 6}
                        width={44 * slot.scale}
                        height={50 * slot.scale}
                        viewBox="0 0 220 250"
                      >
                        <FreeformTreeSvg
                          design={tree.customTree.freeform}
                          topperId={tree.customTree.topperId}
                          baseId={tree.customTree.baseId}
                          glowIntensity={tree.customTree.glowIntensity}
                          className="w-full h-full"
                        />
                      </svg>
                    </g>
                  ) : (
                    <g
                      style={{
                        transformOrigin: `${slot.x}px ${slot.y}px`,
                        transform: isTapped ? 'scale(1.16)' : 'scale(1)',
                        transition: 'transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                      }}
                    >
                      <VectorTree
                        species={tree.species}
                        x={slot.x}
                        y={slot.y}
                        scale={slot.scale}
                        delayMs={idx * 400}
                      />
                    </g>
                  )}

                  {/* Falling petals burst when tapped */}
                  {isTapped && (
                    <g className="pointer-events-none">
                      <circle cx={slot.x - 10} cy={slot.y - 24} r="2.6" fill="#f9a8d4" opacity="0.95" />
                      <circle cx={slot.x + 12} cy={slot.y - 28} r="2.2" fill="#fde047" opacity="0.95" />
                      <circle cx={slot.x + 4} cy={slot.y - 16} r="2" fill="#6ee7b7" opacity="0.9" />
                    </g>
                  )}
                </g>
              );
            })
          )}

          {/* Gentle No-Guilt Mist Overlay on Duo Island when nobody studied today */}
          {hasMist && (
            <g className="pointer-events-none" opacity="0.58">
              <ellipse cx="110" cy="128" rx="76" ry="18" fill="#e2e8f0" />
              <ellipse cx="240" cy="134" rx="82" ry="19" fill="#cbd5e1" />
              <ellipse cx="176" cy="118" rx="68" ry="15" fill="#f8fafc" opacity="0.65" />
            </g>
          )}

          {/* Unlocked Island Pets strolling on the meadow */}
          {unlocks.unlockedPets.map((petId) => (
            <IslandPetSvg key={petId} petId={petId} />
          ))}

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

        {/* Interactive Tree Tap Tooltip Pill */}
        {selectedTree && (
          <div className="px-3 py-2 bg-zinc-950/90 text-white text-[11px] flex items-center justify-between gap-2 border-t border-white/10">
            <div className="min-w-0 truncate">
              <span className="font-bold text-emerald-300">
                {TREE_SPECIES_META[selectedTree.species]?.emoji ?? '🌳'}{' '}
                {selectedTree.customTree?.treeName || selectedTree.title}
              </span>
              <span className="text-zinc-300">
                {' '}· {selectedTree.minutes}p
                {selectedTree.plantedByName ? ` · bởi ${selectedTree.plantedByName}` : ''}
                {' '}· {new Date(selectedTree.plantedAt).toLocaleDateString('vi-VN')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedTree(null)}
              className="text-[10px] text-zinc-400 hover:text-white shrink-0"
            >
              Đóng
            </button>
          </div>
        )}
      </div>

      {/* Tier Rarity & Unlocks Micro-Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
            🌱 Cơ bản: {tierCounts.basic}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold">
            🌻 Trung bình: {tierCounts.medium}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-pink-50 dark:bg-pink-500/15 text-pink-700 dark:text-pink-300 font-semibold">
            🌸 Hiếm (90p+): {tierCounts.rare}
          </span>
        </div>
        <span className="text-[10px] font-medium">
          Mở khóa: {unlocks.unlockedSpecies.length}/9 giống · {unlocks.unlockedPets.length}/3 thú cưng
        </span>
      </div>
    </div>
  );
};
