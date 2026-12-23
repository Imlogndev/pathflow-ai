import { UserRewardsState } from '../types';
import { ensureRewardsState } from './rewards';
import { createId } from './date';

export type FreeformTrunkStyle = 'classic' | 'bonsai' | 'twin' | 'crystal';
export type FreeformCanopyStyle = 'pine' | 'cloud' | 'sakura' | 'crystal';
export type FreeformStickerKind =
  | 'lantern'
  | 'blossom'
  | 'star'
  | 'bow'
  | 'mushroom'
  | 'butterfly'
  | 'snow'
  | 'heart';

export interface FreeformTreeSticker {
  id: string;
  kind: FreeformStickerKind;
  x: number; // SVG viewBox 0..220
  y: number; // SVG viewBox 0..250
  scale: number; // 0.7..1.5
}

export interface FreeformTreeDesign {
  trunkStyle: FreeformTrunkStyle;
  canopyStyle: FreeformCanopyStyle;
  layers: 2 | 3 | 4 | 5;
  canopyWidth: number; // 65..135 (%)
  trunkHeight: number; // 70..130 (%)
  trunkColor: string;
  canopyPrimary: string;
  canopySecondary: string;
  glowColor: string;
  stickers: FreeformTreeSticker[];
}

export const FREEFORM_CREATOR_UNLOCK_ID = 'freeform_tree_creator';
export const FREEFORM_CREATOR_COST = 200;
export const MAX_FREEFORM_STICKERS = 24;

export const FREEFORM_TRUNK_OPTIONS: { id: FreeformTrunkStyle; label: string; emoji: string }[] = [
  { id: 'classic', label: 'Thẳng cổ điển', emoji: '🪵' },
  { id: 'bonsai', label: 'Uốn Bonsai', emoji: '🌿' },
  { id: 'twin', label: 'Thân đôi', emoji: '🌳' },
  { id: 'crystal', label: 'Thân pha lê', emoji: '💎' },
];

export const FREEFORM_CANOPY_OPTIONS: { id: FreeformCanopyStyle; label: string; emoji: string }[] = [
  { id: 'pine', label: 'Tầng thông', emoji: '🌲' },
  { id: 'cloud', label: 'Tán mây', emoji: '☁️' },
  { id: 'sakura', label: 'Hoa anh đào', emoji: '🌸' },
  { id: 'crystal', label: 'Tinh thể', emoji: '✨' },
];

export const FREEFORM_STICKER_OPTIONS: {
  kind: FreeformStickerKind;
  emoji: string;
  label: string;
}[] = [
  { kind: 'lantern', emoji: '🏮', label: 'Đèn lồng' },
  { kind: 'blossom', emoji: '🌸', label: 'Hoa nở' },
  { kind: 'star', emoji: '⭐', label: 'Ngôi sao' },
  { kind: 'bow', emoji: '🎀', label: 'Nơ xinh' },
  { kind: 'mushroom', emoji: '🍄', label: 'Nấm nhỏ' },
  { kind: 'butterfly', emoji: '🦋', label: 'Bướm sáng' },
  { kind: 'snow', emoji: '❄️', label: 'Bông tuyết' },
  { kind: 'heart', emoji: '💖', label: 'Trái tim' },
];

export const DEFAULT_FREEFORM_DESIGN: FreeformTreeDesign = {
  trunkStyle: 'bonsai',
  canopyStyle: 'sakura',
  layers: 3,
  canopyWidth: 105,
  trunkHeight: 100,
  trunkColor: '#7c5238',
  canopyPrimary: '#f472b6',
  canopySecondary: '#be185d',
  glowColor: '#fde68a',
  stickers: [
    { id: 'stk_init_1', kind: 'lantern', x: 82, y: 124, scale: 1 },
    { id: 'stk_init_2', kind: 'star', x: 140, y: 98, scale: 0.95 },
  ],
};

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function sanitizeFreeformDesign(
  raw?: Partial<FreeformTreeDesign> | null
): FreeformTreeDesign {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_FREEFORM_DESIGN,
      stickers: DEFAULT_FREEFORM_DESIGN.stickers.map((s) => ({ ...s })),
    };
  }
  const validTrunks: FreeformTrunkStyle[] = ['classic', 'bonsai', 'twin', 'crystal'];
  const validCanopies: FreeformCanopyStyle[] = ['pine', 'cloud', 'sakura', 'crystal'];
  const validStickers: FreeformStickerKind[] = FREEFORM_STICKER_OPTIONS.map((s) => s.kind);

  const layersNum = clamp(Math.round(Number(raw.layers ?? 3)), 2, 5) as 2 | 3 | 4 | 5;
  const stickers: FreeformTreeSticker[] = Array.isArray(raw.stickers)
    ? raw.stickers
        .filter(
          (s): s is FreeformTreeSticker =>
            Boolean(s) &&
            typeof s.id === 'string' &&
            validStickers.includes(s.kind as FreeformStickerKind)
        )
        .slice(0, MAX_FREEFORM_STICKERS)
        .map((s) => ({
          id: s.id,
          kind: s.kind,
          x: Math.round(clamp(Number(s.x), 20, 200)),
          y: Math.round(clamp(Number(s.y), 20, 220)),
          scale: Number(clamp(Number(s.scale ?? 1), 0.7, 1.5).toFixed(2)),
        }))
    : DEFAULT_FREEFORM_DESIGN.stickers.map((s) => ({ ...s }));

  return {
    trunkStyle: validTrunks.includes(raw.trunkStyle as FreeformTrunkStyle)
      ? (raw.trunkStyle as FreeformTrunkStyle)
      : DEFAULT_FREEFORM_DESIGN.trunkStyle,
    canopyStyle: validCanopies.includes(raw.canopyStyle as FreeformCanopyStyle)
      ? (raw.canopyStyle as FreeformCanopyStyle)
      : DEFAULT_FREEFORM_DESIGN.canopyStyle,
    layers: layersNum,
    canopyWidth: Math.round(clamp(Number(raw.canopyWidth ?? 100), 65, 135)),
    trunkHeight: Math.round(clamp(Number(raw.trunkHeight ?? 100), 70, 130)),
    trunkColor:
      typeof raw.trunkColor === 'string' && raw.trunkColor.startsWith('#')
        ? raw.trunkColor
        : DEFAULT_FREEFORM_DESIGN.trunkColor,
    canopyPrimary:
      typeof raw.canopyPrimary === 'string' && raw.canopyPrimary.startsWith('#')
        ? raw.canopyPrimary
        : DEFAULT_FREEFORM_DESIGN.canopyPrimary,
    canopySecondary:
      typeof raw.canopySecondary === 'string' && raw.canopySecondary.startsWith('#')
        ? raw.canopySecondary
        : DEFAULT_FREEFORM_DESIGN.canopySecondary,
    glowColor:
      typeof raw.glowColor === 'string' && raw.glowColor.startsWith('#')
        ? raw.glowColor
        : DEFAULT_FREEFORM_DESIGN.glowColor,
    stickers,
  };
}

export function isFreeformCreatorUnlocked(
  rewards: UserRewardsState | undefined,
  isPro: boolean,
  fullUnlock: boolean
): boolean {
  if (fullUnlock || isPro) return true;
  if (rewards?.unlockedAllGarden) return true;
  return Boolean(rewards?.unlockedItems?.includes(FREEFORM_CREATOR_UNLOCK_ID));
}

export function unlockFreeformCreatorWithPoints(
  rawRewards: UserRewardsState | undefined,
  costPoints = FREEFORM_CREATOR_COST
): { ok: boolean; nextState: UserRewardsState; error?: string } {
  const cur = ensureRewardsState(rawRewards);
  const existing = Array.isArray(cur.unlockedItems) ? cur.unlockedItems : [];
  if (existing.includes(FREEFORM_CREATOR_UNLOCK_ID)) {
    return { ok: true, nextState: cur };
  }
  if (cur.points < costPoints) {
    return {
      ok: false,
      nextState: cur,
      error: `Bạn cần thêm ${costPoints - cur.points} điểm thưởng để mở khóa Xưởng Sáng Tạo Cây Độc Bản.`,
    };
  }
  const nextState: UserRewardsState = {
    ...cur,
    points: Math.max(0, cur.points - costPoints),
    unlockedItems: [...existing, FREEFORM_CREATOR_UNLOCK_ID],
    history: [
      {
        id: createId('rwh'),
        type: 'redeem' as const,
        points: -costPoints,
        title: 'Mở khóa Xưởng Sáng Tạo Cây Độc Bản (Free-Form)',
        createdAt: new Date().toISOString(),
      },
      ...cur.history,
    ].slice(0, 60),
  };
  return { ok: true, nextState };
}

export function addFreeformSticker(
  design: FreeformTreeDesign,
  kind: FreeformStickerKind,
  x: number,
  y: number,
  scale = 1
): FreeformTreeDesign {
  const nextSticker: FreeformTreeSticker = {
    id: `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    x: Math.round(clamp(x, 20, 200)),
    y: Math.round(clamp(y, 20, 220)),
    scale: Number(clamp(scale, 0.7, 1.5).toFixed(2)),
  };
  return {
    ...design,
    stickers: [...design.stickers, nextSticker].slice(-MAX_FREEFORM_STICKERS),
  };
}

export function undoFreeformSticker(design: FreeformTreeDesign): FreeformTreeDesign {
  if (design.stickers.length === 0) return design;
  return {
    ...design,
    stickers: design.stickers.slice(0, -1),
  };
}

export function clearFreeformStickers(design: FreeformTreeDesign): FreeformTreeDesign {
  return { ...design, stickers: [] };
}

const RANDOM_PRESET_PALETTES = [
  { trunk: '#6b4226', primary: '#f472b6', secondary: '#be185d', glow: '#fde68a' },
  { trunk: '#4c3a6e', primary: '#818cf8', secondary: '#4338ca', glow: '#38bdf8' },
  { trunk: '#5c4033', primary: '#34d399', secondary: '#047857', glow: '#fef08a' },
  { trunk: '#7c5338', primary: '#fb923c', secondary: '#c2410c', glow: '#fde047' },
  { trunk: '#38bdf8', primary: '#a78bfa', secondary: '#6d28d9', glow: '#f472b6' },
];

export interface TreeGrowthVisuals {
  stage: 1 | 2 | 3 | 4 | 5;
  label: string;
  trunkScale: number;
  canopyScale: number;
  showCanopy: boolean;
  showGlow: boolean;
  showStickers: boolean;
}

export function resolveTreeGrowthVisuals(growthPercent = 100): TreeGrowthVisuals {
  const pct = clamp(Number(growthPercent), 0, 100);
  if (pct >= 100) {
    return {
      stage: 5,
      label: 'Nở rộ hoàn mỹ ✨',
      trunkScale: 1,
      canopyScale: 1,
      showCanopy: true,
      showGlow: true,
      showStickers: true,
    };
  }
  if (pct >= 75) {
    return {
      stage: 4,
      label: 'Tỏa sáng viền Glow 🌟',
      trunkScale: 0.95,
      canopyScale: 0.92,
      showCanopy: true,
      showGlow: true,
      showStickers: false,
    };
  }
  if (pct >= 45) {
    return {
      stage: 3,
      label: 'Bung tán lá xanh 🌿',
      trunkScale: 0.85,
      canopyScale: 0.78,
      showCanopy: true,
      showGlow: false,
      showStickers: false,
    };
  }
  if (pct >= 20) {
    return {
      stage: 2,
      label: 'Vươn thân vững vàng 🌱',
      trunkScale: 0.72,
      canopyScale: 0.35,
      showCanopy: false,
      showGlow: false,
      showStickers: false,
    };
  }
  return {
    stage: 1,
    label: 'Hạt giống nảy mầm 🌰',
    trunkScale: 0.42,
    canopyScale: 0.15,
    showCanopy: false,
    showGlow: false,
    showStickers: false,
  };
}

export function createRandomFreeformDesign(): FreeformTreeDesign {
  const trunks: FreeformTrunkStyle[] = ['classic', 'bonsai', 'twin', 'crystal'];
  const canopies: FreeformCanopyStyle[] = ['pine', 'cloud', 'sakura', 'crystal'];
  const stickerKinds: FreeformStickerKind[] = ['lantern', 'blossom', 'star', 'butterfly', 'heart', 'snow'];
  const pal = RANDOM_PRESET_PALETTES[Math.floor(Math.random() * RANDOM_PRESET_PALETTES.length)];
  const layers = (2 + Math.floor(Math.random() * 4)) as 2 | 3 | 4 | 5;
  const pickSticker = () => stickerKinds[Math.floor(Math.random() * stickerKinds.length)];

  return {
    trunkStyle: trunks[Math.floor(Math.random() * trunks.length)],
    canopyStyle: canopies[Math.floor(Math.random() * canopies.length)],
    layers,
    canopyWidth: 85 + Math.floor(Math.random() * 40),
    trunkHeight: 85 + Math.floor(Math.random() * 35),
    trunkColor: pal.trunk,
    canopyPrimary: pal.primary,
    canopySecondary: pal.secondary,
    glowColor: pal.glow,
    stickers: [
      { id: createId('stk'), kind: pickSticker(), x: 82 + Math.floor(Math.random() * 14), y: 95 + Math.floor(Math.random() * 20), scale: 1 },
      { id: createId('stk'), kind: pickSticker(), x: 126 + Math.floor(Math.random() * 18), y: 112 + Math.floor(Math.random() * 22), scale: 1.05 },
      { id: createId('stk'), kind: pickSticker(), x: 102 + Math.floor(Math.random() * 16), y: 145 + Math.floor(Math.random() * 15), scale: 0.9 },
    ],
  };
}
