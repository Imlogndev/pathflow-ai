import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Trees,
  Snowflake,
  Palette,
  Sun,
  Check,
  Play,
  SlidersHorizontal,
  Plus,
  Trash2,
  Crown,
  Copy,
  Lock,
} from 'lucide-react';
import {
  CustomParticleMode,
  CustomTreeBaseId,
  CustomTreeColors,
  CustomTreeConfig,
  CustomTreePaletteId,
  CustomTreeSkyId,
  CustomTreeStyleId,
  CustomTreeTopperId,
  deleteSavedCustomTree,
  duplicateSavedCustomTree,
  loadCustomTreeConfig,
  loadSavedCustomTrees,
  resolveTreeColors,
  saveCustomTreeConfig,
  saveTreeToCollection,
  TREE_BASE_LIST,
  TREE_PALETTE_META,
  TREE_SKY_META,
  TREE_STYLE_LIST,
  TREE_TOPPER_LIST,
} from '../utils/treeCustomizer';
import { FreeformTreeDesign } from '../utils/freeformTree';
import {
  FocusGardenTree,
  loadFocusGarden,
  TREE_SPECIES_META,
  TreeSpeciesId,
} from '../utils/focusGarden';
import { LivingGardenScene } from './LivingGardenScene';
import { FreeformTreeSvg } from './FreeformTreeSvg';
import { prefersReducedMotion, shouldAnimateAmbientEffects } from '../utils/motionEffects';
import { FreeformTreeCreator } from './FreeformTreeCreator';
import { DuoIslandPanel } from './DuoIslandPanel';

interface TreeCustomizerStudioProps {
  userId: string;
  displayName?: string;
  isPro?: boolean;
  fullUnlock?: boolean;
  scrollToGardenToken?: number;
  initialGardenTab?: 'personal' | 'duo';
  freeformUnlocked?: boolean;
  availablePoints?: number;
  onUnlockFreeform?: () => void;
  onOpenUpgrade?: () => void;
  onLaunchFocusWithTree: (treeName: string, speciesId: TreeSpeciesId) => void;
  onReturnToFocusRoom?: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const GUIDE_STEPS = [
  {
    title: 'Tự tay thiết kế cây đồng hành của bạn',
    desc: 'Chọn 1 trong 5 dáng cây nghệ thuật, tự phối màu tán lá/tuyết/quả châu, gắn đỉnh cây (Sao, Trăng, Nơ, Vương miện) và chọn chậu cây theo đúng gu của bạn.',
  },
  {
    title: 'Đổi bầu trời & hiệu ứng không khí cực chill',
    desc: 'Phối không gian Đêm Sao, Cực Quang, Cafe Ấm hoặc Đêm Matcha cùng Tuyết rơi, Đom đóm hay Hoa anh đào lững lờ.',
  },
  {
    title: 'Lưu nhiều mẫu cây tự tạo vào bộ sưu tập',
    desc: 'Đặt tên cho từng tác phẩm và lưu vào Bộ sưu tập cây tự tạo để đổi vibe mỗi ngày.',
  },
  {
    title: 'Mang cây vào Phòng Focus & Đảo Năng Lượng',
    desc: 'Cây bạn tự thiết kế sẽ xuất hiện trực tiếp trong Phòng Focus Đắm Chìm và góc Focus Room của bạn!',
  },
] as const;

const TreeTopperSvg: React.FC<{ topperId: CustomTreeTopperId; color: string; y?: number }> = ({
  topperId,
  color,
  y = 26,
}) => {
  if (topperId === 'moon') {
    return (
      <g transform={`translate(110 ${y})`}>
        <circle cx="0" cy="0" r="13" fill={color} />
        <circle cx="5" cy="-3" r="11" fill="#131c2e" />
      </g>
    );
  }
  if (topperId === 'bow') {
    return (
      <g transform={`translate(110 ${y + 6})`}>
        <ellipse cx="-11" cy="0" rx="10" ry="6" transform="rotate(-18 -11 0)" fill="#f43f5e" />
        <ellipse cx="11" cy="0" rx="10" ry="6" transform="rotate(18 11 0)" fill="#f43f5e" />
        <circle cx="0" cy="0" r="5" fill="#fb7185" />
        <path d="M-3 4 L-9 16 M3 4 L9 16" stroke="#f43f5e" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    );
  }
  if (topperId === 'crown') {
    return (
      <g transform={`translate(110 ${y + 6})`}>
        <path
          d="M-14 6 L-12 -8 L-5 0 L0 -12 L5 0 L12 -8 L14 6 Z"
          fill={color}
          stroke="#fff"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="-12" r="2.2" fill="#fff" />
      </g>
    );
  }
  if (topperId === 'halo') {
    return (
      <g transform={`translate(110 ${y + 2})`}>
        <ellipse cx="0" cy="0" rx="18" ry="5.5" stroke={color} strokeWidth="3" fill="none" />
        <ellipse cx="0" cy="0" rx="12" ry="3" stroke="#fff" strokeWidth="1" fill="none" opacity="0.7" />
      </g>
    );
  }
  // Default star
  return (
    <g transform={`translate(110 ${y + 4})`}>
      <polygon
        points="0,-16 4,-4 17,-4 7,4 11,16 0,8 -11,16 -7,4 -17,-4 -4,-4"
        fill={color}
      />
    </g>
  );
};

const TreeBaseSvg: React.FC<{ baseId: CustomTreeBaseId; accent: string }> = ({ baseId, accent }) => {
  if (baseId === 'ceramic') {
    return (
      <g>
        <ellipse cx="110" cy="242" rx="48" ry="9" fill="rgba(0,0,0,0.4)" />
        <path d="M84 210 L136 210 L128 242 L92 242 Z" fill="#c26a4a" />
        <rect x="80" y="204" width="60" height="9" rx="4" fill="#d97c5a" />
        <line x1="90" y1="224" x2="130" y2="224" stroke="#f5d0b5" strokeWidth="2" opacity="0.65" />
      </g>
    );
  }
  if (baseId === 'island') {
    return (
      <g>
        <path d="M62 224 Q110 236 158 224 L138 250 Q110 258 82 250 Z" fill="#475569" />
        <ellipse cx="110" cy="222" rx="50" ry="11" fill="#10b981" />
        <ellipse cx="110" cy="220" rx="40" ry="7" fill="#34d399" opacity="0.55" />
      </g>
    );
  }
  if (baseId === 'snow-base') {
    return (
      <g>
        <ellipse cx="110" cy="240" rx="64" ry="12" fill="rgba(186,230,253,0.22)" />
        <ellipse cx="110" cy="234" rx="56" ry="11" fill="#e2f2fc" />
        <ellipse cx="110" cy="232" rx="42" ry="7" fill="#ffffff" />
        <circle cx="80" cy="232" r="3" fill={accent} opacity="0.8" />
        <circle cx="142" cy="234" r="2.5" fill={accent} opacity="0.8" />
      </g>
    );
  }
  // Default: wood trunk + shadow
  return (
    <g>
      <ellipse cx="110" cy="240" rx="58" ry="10" fill="rgba(0,0,0,0.4)" />
      <rect x="97" y="206" width="26" height="32" rx="6" fill="#7c562c" />
      <rect x="97" y="214" width="26" height="4" fill="#63421f" opacity="0.6" />
      <rect x="97" y="224" width="26" height="4" fill="#63421f" opacity="0.6" />
    </g>
  );
};

export const TreeArtworkSvg: React.FC<{
  styleId: CustomTreeStyleId;
  paletteId: CustomTreePaletteId;
  glowIntensity: number;
  customColors?: CustomTreeColors;
  useCustomColors?: boolean;
  topperId?: CustomTreeTopperId;
  baseId?: CustomTreeBaseId;
  mode?: 'preset' | 'freeform';
  freeform?: FreeformTreeDesign;
  growthPercent?: number;
  className?: string;
}> = ({
  styleId,
  paletteId,
  glowIntensity,
  customColors,
  useCustomColors = false,
  topperId = 'star',
  baseId = 'wood',
  mode,
  freeform,
  growthPercent = 100,
  className = 'w-64 h-72',
}) => {
  const uid = useId().replace(/:/g, '');
  if (mode === 'freeform' && freeform) {
    return (
      <FreeformTreeSvg
        design={freeform}
        topperId={topperId}
        baseId={baseId}
        glowIntensity={glowIntensity}
        growthPercent={growthPercent}
        className={className}
      />
    );
  }
  const pal = resolveTreeColors({ paletteId, useCustomColors, customColors });
  const glowOpacity = Math.max(0.12, Math.min(0.85, glowIntensity / 100));

  if (styleId === 'neon-spiral') {
    const spiralFilterId = `glow-${uid}-sp`;
    return (
      <svg viewBox="0 0 220 260" className={className} fill="none" aria-hidden="true">
        <defs>
          <filter id={spiralFilterId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <TreeBaseSvg baseId={baseId} accent={pal.accent} />
        <path
          d="M110 48 C132 62, 82 78, 134 94 C158 104, 62 118, 152 136 C178 148, 44 164, 168 182 C182 192, 46 206, 174 214"
          stroke={pal.frost}
          strokeWidth="5.5"
          strokeLinecap="round"
          filter={`url(#${spiralFilterId})`}
          opacity={0.95}
        />
        <path
          d="M110 48 C132 62, 82 78, 134 94 C158 104, 62 118, 152 136 C178 148, 44 164, 168 182 C182 192, 46 206, 174 214"
          stroke={pal.accent}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity={glowOpacity}
        />
        <circle cx="92" cy="96" r="4.5" fill={pal.ornamentA} />
        <circle cx="136" cy="126" r="5" fill={pal.ornamentB} />
        <circle cx="76" cy="158" r="5" fill={pal.ornamentB} />
        <circle cx="148" cy="176" r="4.5" fill={pal.ornamentA} />
        <circle cx="104" cy="196" r="5.5" fill={pal.frost} />
        <g filter={`url(#${spiralFilterId})`}>
          <TreeTopperSvg topperId={topperId} color={pal.accent} y={28} />
        </g>
      </svg>
    );
  }

  if (styleId === 'sakura-moon') {
    return (
      <svg viewBox="0 0 220 260" className={className} fill="none" aria-hidden="true">
        <TreeBaseSvg baseId={baseId} accent={pal.accent} />
        <circle cx="110" cy="108" r="68" fill={pal.accent} opacity={glowOpacity * 0.22} />
        <path
          d="M112 222 C106 190, 118 164, 108 134 C102 118, 86 106, 68 96 M109 156 C126 140, 142 128, 158 118"
          stroke="#5c3d38"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <circle cx="74" cy="112" r="34" fill={pal.secondary} />
        <circle cx="148" cy="118" r="32" fill={pal.secondary} />
        <circle cx="112" cy="84" r="42" fill={pal.primary} />
        <circle cx="80" cy="102" r="28" fill={pal.primary} />
        <circle cx="144" cy="108" r="26" fill={pal.primary} />
        <circle cx="110" cy="76" r="28" fill={pal.frost} opacity="0.65" />
        <circle cx="92" cy="78" r="4" fill="#fff" opacity="0.9" />
        <circle cx="132" cy="96" r="4.5" fill={pal.accent} />
        <circle cx="66" cy="116" r="4" fill={pal.frost} />
        <circle cx="152" cy="122" r="4" fill={pal.ornamentA} />
        <TreeTopperSvg topperId={topperId} color={pal.accent} y={32} />
      </svg>
    );
  }

  if (styleId === 'zen-bamboo') {
    return (
      <svg viewBox="0 0 220 260" className={className} fill="none" aria-hidden="true">
        <TreeBaseSvg baseId={baseId} accent={pal.accent} />
        <circle cx="138" cy="76" r="32" fill={pal.accent} opacity={glowOpacity * 0.35} />
        {[
          { x: 82, top: 68, w: 10 },
          { x: 108, top: 44, w: 12 },
          { x: 132, top: 82, w: 9 },
        ].map((b, idx) => (
          <g key={idx}>
            <rect
              x={b.x}
              y={b.top}
              width={b.w}
              height={224 - b.top}
              rx="4"
              fill={idx === 1 ? pal.primary : pal.secondary}
            />
            {[0, 1, 2, 3].map((seg) => (
              <rect
                key={seg}
                x={b.x - 1}
                y={b.top + 30 + seg * 36}
                width={b.w + 2}
                height="3"
                rx="1.5"
                fill={pal.frost}
                opacity="0.65"
              />
            ))}
          </g>
        ))}
        <ellipse cx="72" cy="84" rx="22" ry="6" transform="rotate(-24 72 84)" fill={pal.primary} />
        <ellipse cx="148" cy="108" rx="24" ry="6" transform="rotate(20 148 108)" fill={pal.primary} />
        <ellipse cx="94" cy="56" rx="20" ry="5.5" transform="rotate(-18 94 56)" fill={pal.frost} opacity="0.7" />
        <ellipse cx="132" cy="64" rx="22" ry="5.5" transform="rotate(15 132 64)" fill={pal.primary} />
        <circle cx="62" cy="144" r="9" fill={pal.accent} opacity={glowOpacity} />
        <circle cx="62" cy="144" r="4" fill="#fff" />
        <TreeTopperSvg topperId={topperId} color={pal.accent} y={26} />
      </svg>
    );
  }

  if (styleId === 'crystal-aurora') {
    return (
      <svg viewBox="0 0 220 260" className={className} fill="none" aria-hidden="true">
        <TreeBaseSvg baseId={baseId} accent={pal.accent} />
        <polygon points="110,36 146,104 110,118 74,104" fill={pal.frost} opacity="0.88" />
        <polygon points="110,36 146,104 110,118" fill={pal.primary} opacity="0.7" />
        <polygon points="110,84 162,158 110,174 58,158" fill={pal.primary} />
        <polygon points="110,84 162,158 110,174" fill={pal.secondary} />
        <polygon points="110,132 176,208 110,224 44,208" fill={pal.secondary} />
        <polygon points="110,132 176,208 110,224" fill={pal.primary} opacity="0.85" />
        <TreeTopperSvg topperId={topperId} color={pal.accent} y={24} />
        <circle cx="110" cy="118" r="32" fill={pal.accent} opacity={glowOpacity * 0.2} />
      </svg>
    );
  }

  // Default: 'frosted-pine'
  const pineFilterId = `pine-glow-${uid}`;
  return (
    <svg viewBox="0 0 220 260" className={className} fill="none" aria-hidden="true">
      <defs>
        <filter id={pineFilterId} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle cx="110" cy="132" r="78" fill={pal.accent} opacity={glowOpacity * 0.16} />
      <TreeBaseSvg baseId={baseId} accent={pal.accent} />

      <path
        d="M110 132 L176 200 C179 209, 166 216, 154 211 C146 218, 132 218, 124 211 C116 218, 104 218, 96 211 C88 218, 74 218, 66 211 C54 216, 41 209, 44 200 Z"
        fill={pal.primary}
      />
      <path
        d="M110 100 L164 162 C167 170, 155 177, 144 172 C136 178, 124 178, 117 172 C110 178, 98 178, 91 172 C80 177, 68 170, 71 162 Z"
        fill={pal.frost}
      />
      <path
        d="M110 72 L152 126 C154 134, 144 140, 134 135 C127 141, 117 141, 110 135 C103 141, 93 141, 86 135 C76 140, 66 134, 68 126 Z"
        fill={pal.secondary}
      />
      <path
        d="M110 44 L138 88 C140 94, 132 99, 124 95 C118 100, 102 100, 96 95 C88 99, 80 94, 82 88 Z"
        fill={pal.frost}
      />

      <g filter={`url(#${pineFilterId})`}>
        <TreeTopperSvg topperId={topperId} color={pal.accent} y={28} />
      </g>

      <circle cx="96" cy="78" r="4" fill={pal.ornamentA} />
      <circle cx="122" cy="86" r="4" fill={pal.ornamentB} />
      <circle cx="96" cy="116" r="5" fill={pal.ornamentB} />
      <circle cx="126" cy="122" r="4.5" fill={pal.frost} />
      <circle cx="84" cy="156" r="5" fill={pal.ornamentA} />
      <circle cx="116" cy="152" r="4.5" fill={pal.ornamentB} />
      <circle cx="140" cy="160" r="4.5" fill={pal.primary} />
      <circle cx="72" cy="194" r="5" fill={pal.frost} />
      <circle cx="102" cy="198" r="5.5" fill={pal.ornamentA} />
      <circle cx="136" cy="190" r="5" fill={pal.ornamentB} />
      <circle cx="154" cy="200" r="4.5" fill={pal.ornamentA} />
    </svg>
  );
};

export const TreeCustomizerStudio: React.FC<TreeCustomizerStudioProps> = ({
  userId,
  displayName = 'Bạn',
  isPro = false,
  fullUnlock = false,
  scrollToGardenToken = 0,
  initialGardenTab = 'personal',
  freeformUnlocked = false,
  availablePoints = 0,
  onUnlockFreeform,
  onOpenUpgrade,
  onLaunchFocusWithTree,
  onReturnToFocusRoom,
  onNotify,
}) => {
  const [config, setConfig] = useState<CustomTreeConfig>(() => loadCustomTreeConfig(userId));
  const [studioMode, setStudioMode] = useState<'preset' | 'freeform'>(() =>
    config.mode === 'freeform' && (freeformUnlocked || fullUnlock) ? 'freeform' : 'preset'
  );
  const canUseFreeform = Boolean(freeformUnlocked || fullUnlock);
  const [savedCollection, setSavedCollection] = useState<CustomTreeConfig[]>(() =>
    loadSavedCustomTrees(userId)
  );
  const [guideStep, setGuideStep] = useState(0);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [dockTab, setDockTab] = useState<'style' | 'custom'>('style');
  const [savedPulse, setSavedPulse] = useState(false);
  const [gardenTick, setGardenTick] = useState(0);
  const [highlightGarden, setHighlightGarden] = useState(false);
  const [gardenTab, setGardenTab] = useState<'personal' | 'duo'>(initialGardenTab);

  useEffect(() => {
    setGardenTab(initialGardenTab);
  }, [initialGardenTab]);

  useEffect(() => {
    const refresh = () => setGardenTick((v) => v + 1);
    window.addEventListener('pathflow:garden-updated', refresh);
    return () => window.removeEventListener('pathflow:garden-updated', refresh);
  }, []);

  // Auto-scroll directly to the Planted Garden Island when triggered from Focus Sanctuary ("Xem cây trên Đảo Cây")
  useEffect(() => {
    if (!scrollToGardenToken) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById('pf-planted-garden');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setHighlightGarden(true);
        window.setTimeout(() => setHighlightGarden(false), 1800);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [scrollToGardenToken]);

  const plantedTrees: FocusGardenTree[] = useMemo(
    () => loadFocusGarden(userId),
    [userId, savedPulse, gardenTick]
  );
  const gardenCount = plantedTrees.length;

  const currentIdx = TREE_STYLE_LIST.findIndex((t) => t.id === config.styleId);
  const safeIdx = currentIdx >= 0 ? currentIdx : 0;
  const prevStyle = TREE_STYLE_LIST[(safeIdx - 1 + TREE_STYLE_LIST.length) % TREE_STYLE_LIST.length];
  const activeStyle = TREE_STYLE_LIST[safeIdx];
  const nextStyle = TREE_STYLE_LIST[(safeIdx + 1) % TREE_STYLE_LIST.length];

  const resolvedColors = resolveTreeColors(config);

  const updateConfig = (patch: Partial<CustomTreeConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      saveCustomTreeConfig(userId, next);
      return next;
    });
  };

  const updateCustomColorField = (field: keyof CustomTreeColors, value: string) => {
    const base = resolveTreeColors(config);
    updateConfig({
      useCustomColors: true,
      customColors: {
        ...base,
        [field]: value,
      },
    });
  };

  const handleCycleStyle = (dir: -1 | 1) => {
    const idx = (safeIdx + dir + TREE_STYLE_LIST.length) % TREE_STYLE_LIST.length;
    const chosen = TREE_STYLE_LIST[idx];
    updateConfig({ styleId: chosen.id, treeName: chosen.name });
  };

  const [docVisibility, setDocVisibility] = useState<string>(() =>
    typeof document !== 'undefined' ? document.visibilityState : 'visible'
  );
  useEffect(() => {
    const onVis = () => setDocVisibility(document.visibilityState);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const particles = useMemo(() => {
    if (
      !shouldAnimateAmbientEffects({
        mode: config.particleMode,
        visibilityState: docVisibility,
        reducedMotion: prefersReducedMotion(),
      })
    ) {
      return [];
    }
    const count = Math.round((config.particleDensity / 100) * 18);
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${(i * 29 + 7) % 96}%`,
      top: `${(i * 19 + 5) % 92}%`,
      size: 3 + (i % 4) * 1.5,
      delay: `${(i % 7) * 0.45}s`,
      duration: `${3.2 + (i % 5) * 0.9}s`,
    }));
  }, [config.particleMode, config.particleDensity, docVisibility]);

  const skyMeta = TREE_SKY_META[config.skyId];

  const workshopControls = (
    <>
      {/* Dock Sub-Tabs: Không khí vs Tự Custom */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5 border border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => setDockTab('style')}
          className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
            dockTab === 'style'
              ? 'bg-amber-300 text-slate-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          Không khí
        </button>
        <button
          type="button"
          onClick={() => setDockTab('custom')}
          className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
            dockTab === 'custom'
              ? 'bg-amber-300 text-slate-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          Tự Custom 🎨
        </button>
      </div>

      {dockTab === 'style' ? (
        <>
          {/* Sky Mood */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Sun className="w-3 h-3 text-amber-300" />
              Bầu trời
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(TREE_SKY_META) as CustomTreeSkyId[]).map((skyId) => {
                const active = config.skyId === skyId;
                return (
                  <button
                    key={skyId}
                    type="button"
                    onClick={() => updateConfig({ skyId })}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color] ${
                      active
                        ? 'border-amber-300 bg-amber-300/20 text-white'
                        : 'border-white/15 bg-white/8 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                      style={{ backgroundColor: TREE_SKY_META[skyId].swatch }}
                    />
                    <span className="truncate">{TREE_SKY_META[skyId].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Tree Color Palettes */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Palette className="w-3 h-3 text-emerald-300" />
              Bảng màu có sẵn
            </p>
            <div className="flex items-center justify-between gap-1.5">
              {(Object.keys(TREE_PALETTE_META) as CustomTreePaletteId[]).map((pid) => {
                const active = !config.useCustomColors && config.paletteId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => updateConfig({ paletteId: pid, useCustomColors: false })}
                    title={TREE_PALETTE_META[pid].label}
                    className={`w-8 h-8 rounded-full border-2 transition-transform ${
                      active ? 'border-amber-300 scale-110' : 'border-white/25 hover:scale-105'
                    }`}
                    style={{ backgroundColor: TREE_PALETTE_META[pid].primary }}
                  />
                );
              })}
            </div>
          </div>

          {/* Particle Effects */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Snowflake className="w-3 h-3 text-sky-300" />
              Hiệu ứng không khí
            </p>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  { id: 'none', label: 'Tắt hạt' },
                  { id: 'snow', label: '❄️ Tuyết' },
                  { id: 'rain', label: '🌧️ Mưa' },
                  { id: 'fireflies', label: '✨ Đom đóm' },
                  { id: 'petals', label: '🌸 Hoa rơi' },
                ] as { id: CustomParticleMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateConfig({ particleMode: m.id })}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                    config.particleMode === m.id
                      ? 'border-amber-300 bg-amber-300/20 text-amber-100'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="select-none space-y-2 pt-1 border-t border-white/10">
            <div>
              <div className="flex justify-between text-[10px] text-slate-300 mb-1">
                <span>Mật độ hạt</span>
                <span className="tabular-nums">{config.particleDensity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={config.particleDensity}
                onChange={(e) => updateConfig({ particleDensity: Number(e.target.value) })}
                style={
                  {
                    '--pf-slider-pct': `${config.particleDensity}%`,
                    '--pf-slider-fill': '#fcd34d',
                  } as React.CSSProperties
                }
                className="pf-glass-slider w-full"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-slate-300 mb-1">
                <span>Ánh sáng sao</span>
                <span className="tabular-nums">{config.glowIntensity}%</span>
              </div>
              <input
                type="range"
                min={15}
                max={100}
                value={config.glowIntensity}
                onChange={(e) => updateConfig({ glowIntensity: Number(e.target.value) })}
                style={
                  {
                    '--pf-slider-pct': `${Math.round(((config.glowIntensity - 15) / 85) * 100)}%`,
                    '--pf-slider-fill': '#fcd34d',
                  } as React.CSSProperties
                }
                className="pf-glass-slider w-full"
              />
            </div>
          </div>
        </>
      ) : (
        /* FULL CUSTOM WORKSHOP TAB */
        <div className="space-y-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Đặt tên cho cây
            </label>
            <input
              type="text"
              value={config.treeName}
              onChange={(e) => updateConfig({ treeName: e.target.value })}
              placeholder="VD: Cây Đậu Đại Học..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-300"
            />
          </div>

          {/* Custom Color Pickers */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Palette className="w-3 h-3 text-pink-300" />
              Tự phối màu tự do
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'Tán chính', field: 'primary' as const, val: resolvedColors.primary },
                { label: 'Tán phụ', field: 'secondary' as const, val: resolvedColors.secondary },
                { label: 'Lớp tuyết', field: 'frost' as const, val: resolvedColors.frost },
                { label: 'Đỉnh & Sao', field: 'accent' as const, val: resolvedColors.accent },
                { label: 'Quả châu 1', field: 'ornamentA' as const, val: resolvedColors.ornamentA },
                { label: 'Quả châu 2', field: 'ornamentB' as const, val: resolvedColors.ornamentB },
              ].map((cp) => (
                <label
                  key={cp.field}
                  className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 cursor-pointer"
                >
                  <span className="text-[10px] text-slate-200 truncate">{cp.label}</span>
                  <input
                    type="color"
                    value={cp.val}
                    onChange={(e) => updateCustomColorField(cp.field, e.target.value)}
                    className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Topper Selector */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Crown className="w-3 h-3 text-amber-300" />
              Phụ kiện đỉnh cây
            </p>
            <div className="grid grid-cols-5 gap-1">
              {TREE_TOPPER_LIST.map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  title={tp.label}
                  aria-label={tp.label}
                  onClick={() => updateConfig({ topperId: tp.id })}
                  className={`h-9 rounded-lg border text-sm flex items-center justify-center transition-[transform,opacity,background-color,border-color] ${
                    (config.topperId ?? 'star') === tp.id
                      ? 'border-amber-300 bg-amber-300/20 scale-105'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {tp.emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Pot / Base Selector */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Chậu / Đế cây
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {TREE_BASE_LIST.map((bs) => (
                <button
                  key={bs.id}
                  type="button"
                  onClick={() => updateConfig({ baseId: bs.id })}
                  className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-[transform,opacity,background-color,border-color] ${
                    (config.baseId ?? 'wood') === bs.id
                      ? 'border-amber-300 bg-amber-300/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>{bs.emoji}</span>
                  <span className="truncate">{bs.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );

  const handleSaveTree = () => {
    saveCustomTreeConfig(userId, config);
    const updatedCol = saveTreeToCollection(userId, {
      ...config,
      id: `ctree_${Date.now()}`,
      treeName: config.treeName.trim() || activeStyle.name,
    });
    setSavedCollection(updatedCol);
    setSavedPulse(true);
    onNotify(`Đã lưu cây "${config.treeName.trim() || activeStyle.name}" vào bộ sưu tập của bạn!`);
    setTimeout(() => setSavedPulse(false), 1800);
  };

  const handlePlantPreviewStarter = () => {
    saveCustomTreeConfig(userId, config);
    const mappedSpecies: TreeSpeciesId =
      config.styleId === 'sakura-moon'
        ? 'sakura'
        : config.styleId === 'zen-bamboo'
        ? 'lotus'
        : config.styleId === 'crystal-aurora' || config.styleId === 'neon-spiral'
        ? 'lantern'
        : 'pine';
    setSavedPulse(true);
    setTimeout(() => setSavedPulse(false), 1800);
    onNotify(`Đã mở Phòng Focus cùng cây "${config.treeName || activeStyle.name}"!`);
    onLaunchFocusWithTree(config.treeName || activeStyle.name, mappedSpecies);
  };

  return (
    <div className="pf-view-enter max-w-6xl mx-auto space-y-5">
      <section className="rounded-3xl border border-zinc-800 bg-[#0d1322] text-white shadow-[0_24px_80px_-28px_rgba(2,6,23,0.75)] overflow-hidden">
        {/* Top Bar (Stacks cleanly on mobile so title always has full width) */}
        <div className="px-4 sm:px-6 min-h-14 py-3 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-300/25 flex items-center justify-center shrink-0">
              <Trees className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-amber-100 leading-snug">
                Trồng cây của tôi · Xưởng Tự Custom Cây
              </h1>
              <p className="text-[11px] text-slate-400 leading-snug">
                Đã trồng {gardenCount} cây · {savedCollection.length} mẫu tự thiết kế
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('pf-planted-garden')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-200 transition-colors"
            >
              <Trees className="w-3.5 h-3.5 text-emerald-300" />
              <span>Đảo cây ({gardenCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setDockExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
              <span>{dockExpanded ? 'Ẩn xưởng' : 'Tùy chỉnh'}</span>
            </button>
            <button
              type="button"
              onClick={handleSaveTree}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors"
            >
              {savedPulse ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{savedPulse ? 'Đã lưu!' : 'Lưu mẫu cây'}</span>
            </button>
          </div>
        </div>

        {/* Studio Mode Switcher: 5 Preset Trees vs Free-Form Custom Creator */}
        <div className="px-4 sm:px-6 pt-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-2xl bg-white/[0.06] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setStudioMode('preset');
                updateConfig({ mode: 'preset' });
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-[transform,opacity,background-color,border-color] inline-flex items-center gap-1.5 ${
                studioMode === 'preset'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>🌲 5 Dáng cây mẫu</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStudioMode('freeform');
                if (canUseFreeform) {
                  updateConfig({ mode: 'freeform' });
                }
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-[transform,opacity,background-color,border-color] inline-flex items-center gap-1.5 ${
                studioMode === 'freeform'
                  ? 'bg-gradient-to-r from-amber-300 to-rose-300 text-slate-950 shadow-xs'
                  : 'text-amber-200 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tự tạo cây mới</span>
              {!canUseFreeform && <Lock className="w-3 h-3 opacity-80" />}
            </button>
          </div>
          <span className="text-[11px] text-slate-400">
            {canUseFreeform
              ? '✨ Đã mở khóa Xưởng Sáng Tạo Cây Độc Bản'
              : `🔒 Mở khóa tự thiết kế bằng 200đ (Hiện có: ${availablePoints}đ)`}
          </span>
        </div>

        {/* Interactive Stage + Floating Right Customizer Workshop */}
        <div className="p-4 sm:p-6">
          {studioMode === 'freeform' ? (
            <FreeformTreeCreator
              config={config}
              unlocked={canUseFreeform}
              availablePoints={availablePoints}
              dockExpanded={dockExpanded}
              onUpdateConfig={updateConfig}
              onUnlockWithPoints={() => {
                if (onUnlockFreeform) onUnlockFreeform();
              }}
              onOpenUpgrade={onOpenUpgrade}
              onLaunchFocus={handlePlantPreviewStarter}
            />
          ) : (
          <>
          <div
            className="select-none relative rounded-2xl border border-white/10 overflow-hidden min-h-[420px] sm:min-h-[460px] flex items-center justify-center"
            style={{ background: skyMeta.gradient }}
          >
            {/* Twinkling Starfield (capped at 12 nodes for 60fps mobile GPU) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              {Array.from({ length: 12 }, (_, idx) => (
                <span
                  key={idx}
                  className="absolute rounded-full bg-amber-100 animate-pulse"
                  style={{
                    left: `${(idx * 37 + 11) % 94}%`,
                    top: `${(idx * 23 + 8) % 80}%`,
                    width: idx % 4 === 0 ? '3px' : '2px',
                    height: idx % 4 === 0 ? '3px' : '2px',
                    opacity: 0.25 + (idx % 4) * 0.18,
                    animationDelay: `${(idx % 6) * 0.4}s`,
                  }}
                />
              ))}
            </div>

            {/* Ambient Particles */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {particles.map((pt) => (
                <span
                  key={pt.id}
                  className="absolute rounded-full animate-bounce"
                  style={{
                    left: pt.left,
                    top: pt.top,
                    width: `${pt.size}px`,
                    height: `${pt.size}px`,
                    backgroundColor:
                      config.particleMode === 'fireflies'
                        ? '#fde047'
                        : config.particleMode === 'petals'
                        ? '#f9a8d4'
                        : '#ffffff',
                    boxShadow:
                      config.particleMode === 'fireflies'
                        ? '0 0 10px rgba(253,224,71,0.9)'
                        : 'none',
                    opacity: config.particleMode === 'snow' ? 0.65 : 0.85,
                    animationDelay: pt.delay,
                    animationDuration: pt.duration,
                  }}
                />
              ))}
            </div>

            {/* Top Floating Launch Pill */}
            <div className="absolute top-4 left-1/2 lg:left-[38%] -translate-x-1/2 z-20">
              <button
                type="button"
                onClick={handlePlantPreviewStarter}
                className="px-4 py-1.5 rounded-full text-xs font-bold bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/30 inline-flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color]"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Học Focus với cây này →</span>
              </button>
            </div>

            {/* 3-Tree Carousel Showcase (shifted slightly left on lg so it never collides with right workshop!) */}
            <div className="relative z-10 w-full max-w-3xl lg:mr-64 px-4 sm:px-8 pt-12 pb-6 flex items-center justify-center gap-2 sm:gap-5">
              <button
                type="button"
                onClick={() => handleCycleStyle(-1)}
                className="hidden sm:flex flex-col items-center opacity-35 hover:opacity-65 scale-75 transition-[transform,opacity,background-color,border-color] shrink-0"
                title={prevStyle.name}
              >
                <TreeArtworkSvg
                  styleId={prevStyle.id}
                  paletteId={config.paletteId}
                  useCustomColors={config.useCustomColors}
                  customColors={config.customColors}
                  topperId={config.topperId}
                  baseId={config.baseId}
                  glowIntensity={40}
                  className="w-32 h-40"
                />
              </button>

              <button
                type="button"
                onClick={() => handleCycleStyle(-1)}
                aria-label="Kiểu cây trước"
                className="w-9 h-9 rounded-full bg-white/95 hover:bg-white text-rose-500 shadow-lg flex items-center justify-center shrink-0 transition-transform hover:scale-105"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center">
                <div className="transition-transform duration-500 hover:scale-[1.03]">
                  <TreeArtworkSvg
                    styleId={activeStyle.id}
                    paletteId={config.paletteId}
                    useCustomColors={config.useCustomColors}
                    customColors={config.customColors}
                    topperId={config.topperId}
                    baseId={config.baseId}
                    glowIntensity={config.glowIntensity}
                    className="w-52 h-60 sm:w-64 sm:h-72 drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
                  />
                </div>
                <span className="mt-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-black/45 border border-white/15 text-amber-100 backdrop-blur-sm">
                  {config.treeName || activeStyle.name} · {safeIdx + 1}/{TREE_STYLE_LIST.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleCycleStyle(1)}
                aria-label="Kiểu cây tiếp theo"
                className="w-9 h-9 rounded-full bg-white/95 hover:bg-white text-rose-500 shadow-lg flex items-center justify-center shrink-0 transition-transform hover:scale-105"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => handleCycleStyle(1)}
                className="hidden sm:flex flex-col items-center opacity-35 hover:opacity-65 scale-75 transition-[transform,opacity,background-color,border-color] shrink-0"
                title={nextStyle.name}
              >
                <TreeArtworkSvg
                  styleId={nextStyle.id}
                  paletteId={config.paletteId}
                  useCustomColors={config.useCustomColors}
                  customColors={config.customColors}
                  topperId={config.topperId}
                  baseId={config.baseId}
                  glowIntensity={40}
                  className="w-32 h-40"
                />
              </button>
            </div>

            {/* Right Floating Dark Glass Customizer Workshop (Desktop) */}
            {dockExpanded && (
              <aside className="hidden lg:flex flex-col gap-3 absolute right-4 top-4 bottom-4 z-20 w-64 p-3.5 rounded-2xl bg-[#0d1424]/95 border border-white/15 backdrop-blur-md shadow-2xl text-white overflow-y-auto">
                {workshopControls}
              </aside>
            )}
          </div>

          {/* Mobile/Tablet Full Customizer Workshop (Exact parity with Desktop) */}
          {dockExpanded && (
            <div className="lg:hidden mt-4 p-4 rounded-2xl bg-[#0d1424]/95 border border-white/15 text-white flex flex-col gap-3">
              {workshopControls}
            </div>
          )}
          </>
          )}

          {/* Saved Custom Trees Collection Strip */}
          {savedCollection.length > 0 && (
            <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200/90 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Bộ sưu tập cây tự thiết kế của bạn ({savedCollection.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {savedCollection.map((saved) => (
                  <div
                    key={saved.id}
                    className="inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1.5 rounded-xl bg-white/[0.06] border border-white/10 hover:border-amber-300/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setConfig(saved);
                        if (saved.mode === 'freeform' && canUseFreeform) {
                          setStudioMode('freeform');
                        } else {
                          setStudioMode('preset');
                        }
                        saveCustomTreeConfig(userId, saved);
                        onNotify(`Đã nạp mẫu cây "${saved.treeName}"!`);
                      }}
                      className="flex items-center gap-2 text-left"
                    >
                      <TreeArtworkSvg
                        styleId={saved.styleId}
                        paletteId={saved.paletteId}
                        useCustomColors={saved.useCustomColors}
                        customColors={saved.customColors}
                        topperId={saved.topperId}
                        baseId={saved.baseId}
                        mode={saved.mode}
                        freeform={saved.freeform}
                        glowIntensity={60}
                        className="w-7 h-8 shrink-0"
                      />
                      <span className="text-xs font-semibold text-white max-w-[130px] truncate">
                        {saved.treeName}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!saved.id) return;
                        setSavedCollection(duplicateSavedCustomTree(userId, saved.id));
                        onNotify(`Đã nhân bản cây "${saved.treeName}"!`);
                      }}
                      className="p-1 text-slate-400 hover:text-amber-300"
                      aria-label="Nhân bản mẫu cây"
                      title="Nhân bản mẫu cây"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!saved.id) return;
                        setSavedCollection(deleteSavedCustomTree(userId, saved.id));
                      }}
                      className="p-1 text-slate-400 hover:text-rose-400"
                      aria-label="Xóa mẫu cây"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Editorial Guide & Action Bar */}
        <div className="px-5 sm:px-7 pb-6 pt-1 space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              {GUIDE_STEPS[guideStep].title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
              {GUIDE_STEPS[guideStep].desc}
            </p>
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">
                Bước {guideStep + 1} / {GUIDE_STEPS.length}
              </span>
              <div className="flex items-center gap-1.5">
                {GUIDE_STEPS.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setGuideStep(i)}
                    aria-label={`Bước ${i + 1}`}
                    className={`h-1.5 rounded-full transition-[width,background-color] ${
                      i === guideStep ? 'w-7 bg-[#ecd299]' : 'w-3 bg-white/20 hover:bg-white/35'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSaveTree}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold transition-colors"
              >
                Lưu vào Bộ sưu tập
              </button>
              {onReturnToFocusRoom && (
                <button
                  type="button"
                  onClick={() => {
                    saveCustomTreeConfig(userId, config);
                    onNotify(`Đã mang cây "${config.treeName || activeStyle.name}" vào Focus Room!`);
                    onReturnToFocusRoom();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-violet-600/90 hover:bg-violet-500 text-white text-xs font-bold transition-colors"
                >
                  Mang vào Focus Room
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (guideStep < GUIDE_STEPS.length - 1) {
                    setGuideStep((s) => s + 1);
                  } else {
                    handlePlantPreviewStarter();
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-[#ecd299] hover:bg-[#f3dfa9] text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <span>{guideStep < GUIDE_STEPS.length - 1 ? 'Tiếp' : 'Học Focus cá nhân ngay'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Planted Focus Trees Garden & Co-op Duo Island Switcher */}
      <section
        id="pf-planted-garden"
        className={`scroll-mt-6 rounded-3xl border bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-4 transition-[transform,opacity,background-color,border-color] duration-500 ${
          highlightGarden
            ? 'border-emerald-400 ring-2 ring-emerald-400/40 shadow-lg shadow-emerald-500/15'
            : 'border-zinc-200 dark:border-zinc-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-zinc-100 dark:border-zinc-800">
          <div className="inline-flex p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setGardenTab('personal')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-[transform,opacity,background-color,border-color] ${
                gardenTab === 'personal'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              🏝️ Đảo Cá Nhân ({plantedTrees.length})
            </button>
            <button
              type="button"
              onClick={() => setGardenTab('duo')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-[transform,opacity,background-color,border-color] ${
                gardenTab === 'duo'
                  ? 'bg-rose-500 text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              💞 Đảo Chung (Co-op)
            </button>
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Mẹo: Chạm vào bất kỳ cây nào trên đảo để xem thông tin &amp; rung lá 🍃
          </span>
        </div>

        {gardenTab === 'duo' ? (
          <DuoIslandPanel
            userId={userId}
            displayName={displayName}
            isPro={isPro}
            fullUnlock={fullUnlock}
            onOpenSanctuary={handlePlantPreviewStarter}
            onOpenUpgrade={onOpenUpgrade}
            onNotify={onNotify}
          />
        ) : (
        <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Trees className="w-5 h-5 text-emerald-500" />
              <span>Khu vườn Đảo Cây đã trồng ({plantedTrees.length} cây)</span>
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Mỗi phiên học tập trung hoàn thành (Phòng Focus Đắm Chìm hoặc Focus Room) sẽ tự động trồng 1 cây thật lên Đảo Năng Lượng và lưu nhật ký bên dưới.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePlantPreviewStarter}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Trồng thêm cây mới</span>
          </button>
        </div>

        <LivingGardenScene
          userId={userId}
          fullUnlock={fullUnlock}
          onOpenSanctuary={handlePlantPreviewStarter}
        />

        {plantedTrees.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Nhật ký cây đã trồng gần đây ({plantedTrees.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {plantedTrees.slice(0, 18).map((tree) => {
                const sp = TREE_SPECIES_META[tree.species] ?? TREE_SPECIES_META.sprout;
                return (
                  <div
                    key={tree.id}
                    className="flex items-center gap-3 p-3 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60"
                  >
                    <span className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-xl shrink-0">
                      {sp.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {tree.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {sp.label} · {tree.minutes} phút · {new Date(tree.plantedAt).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </>
        )}
      </section>
    </div>
  );
};
