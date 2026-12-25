import { FreeformTreeDesign } from './freeformTree';

export type CustomTreeStyleId =
  | 'frosted-pine'
  | 'neon-spiral'
  | 'sakura-moon'
  | 'zen-bamboo'
  | 'crystal-aurora';

export type CustomTreeSkyId = 'starry-night' | 'aurora-violet' | 'cozy-cafe' | 'matcha-mist';

export type CustomTreePaletteId = 'forest' | 'sakura' | 'champagne' | 'neon-violet' | 'frost';

export type CustomParticleMode = 'snow' | 'rain' | 'fireflies' | 'petals' | 'none';

export type CustomTreeTopperId = 'star' | 'moon' | 'bow' | 'crown' | 'halo';

export type CustomTreeBaseId = 'wood' | 'ceramic' | 'island' | 'snow-base';

export interface CustomTreeColors {
  primary: string;
  secondary: string;
  frost: string;
  accent: string;
  ornamentA: string;
  ornamentB: string;
}

export interface CustomTreeConfig {
  id?: string;
  mode?: 'preset' | 'freeform';
  freeform?: FreeformTreeDesign;
  styleId: CustomTreeStyleId;
  skyId: CustomTreeSkyId;
  paletteId: CustomTreePaletteId;
  useCustomColors?: boolean;
  customColors?: CustomTreeColors;
  topperId?: CustomTreeTopperId;
  baseId?: CustomTreeBaseId;
  particleMode: CustomParticleMode;
  particleDensity: number; // 0..100
  glowIntensity: number; // 0..100
  treeName: string;
}

export const DEFAULT_CUSTOM_TREE_CONFIG: CustomTreeConfig = {
  styleId: 'frosted-pine',
  skyId: 'starry-night',
  paletteId: 'forest',
  useCustomColors: false,
  topperId: 'star',
  baseId: 'wood',
  particleMode: 'none',
  particleDensity: 50,
  glowIntensity: 75,
  treeName: 'Thông Tuyết Bình Yên',
};

export const TREE_STYLE_LIST: {
  id: CustomTreeStyleId;
  name: string;
  tagline: string;
}[] = [
  {
    id: 'frosted-pine',
    name: 'Thông Tuyết Cổ Điển',
    tagline: 'Tán thông phủ tuyết mềm, ngôi sao vàng ấm & quả châu lấp lánh',
  },
  {
    id: 'neon-spiral',
    name: 'Cây Ánh Sáng Neon',
    tagline: 'Dải sáng xoắn ốc tối giản cực GenZ — lung linh trong màn đêm',
  },
  {
    id: 'sakura-moon',
    name: 'Anh Đào Ánh Trăng',
    tagline: 'Tán hoa anh đào nở rộ dưới ánh trăng, nhẹ nhàng chữa lành',
  },
  {
    id: 'zen-bamboo',
    name: 'Trúc Thiền Đêm Trăng',
    tagline: 'Rừng trúc xanh tĩnh tại, phù hợp những phiên Deep Work kéo dài',
  },
  {
    id: 'crystal-aurora',
    name: 'Pha Lê Cực Quang',
    tagline: 'Khối pha lê đa diện phản chiếu ánh sáng Bắc Cực Quang huyền ảo',
  },
];

export const TREE_TOPPER_LIST: { id: CustomTreeTopperId; emoji: string; label: string }[] = [
  { id: 'star', emoji: '⭐', label: 'Sao vàng' },
  { id: 'moon', emoji: '🌙', label: 'Trăng khuyết' },
  { id: 'bow', emoji: '🎀', label: 'Nơ xinh' },
  { id: 'crown', emoji: '👑', label: 'Vương miện' },
  { id: 'halo', emoji: '✨', label: 'Hào quang' },
];

export const TREE_BASE_LIST: { id: CustomTreeBaseId; emoji: string; label: string }[] = [
  { id: 'wood', emoji: '🪵', label: 'Gốc gỗ' },
  { id: 'ceramic', emoji: '🪴', label: 'Chậu gốm' },
  { id: 'island', emoji: '🏝️', label: 'Đảo cỏ' },
  { id: 'snow-base', emoji: '❄️', label: 'Đế tuyết' },
];

export const TREE_SKY_META: Record<
  CustomTreeSkyId,
  { label: string; gradient: string; swatch: string }
> = {
  'starry-night': {
    label: 'Đêm Sao',
    gradient: 'radial-gradient(ellipse at 50% 25%, #24344d 0%, #131c2e 58%, #0a0f1c 100%)',
    swatch: '#1e2c44',
  },
  'aurora-violet': {
    label: 'Cực Quang',
    gradient:
      'radial-gradient(ellipse at 25% 15%, rgba(124,58,237,0.45) 0%, transparent 55%), radial-gradient(ellipse at 80% 25%, rgba(16,185,129,0.28) 0%, transparent 55%), linear-gradient(180deg, #10142a 0%, #090c18 100%)',
    swatch: '#4c1d95',
  },
  'cozy-cafe': {
    label: 'Cafe Ấm',
    gradient: 'radial-gradient(ellipse at 50% 30%, #3b261d 0%, #1d1412 60%, #100b0a 100%)',
    swatch: '#5c3a28',
  },
  'matcha-mist': {
    label: 'Đêm Matcha',
    gradient: 'radial-gradient(ellipse at 50% 25%, #1d3a2f 0%, #10231c 60%, #091410 100%)',
    swatch: '#1e4d3a',
  },
};

export const TREE_PALETTE_META: Record<
  CustomTreePaletteId,
  { label: string } & CustomTreeColors
> = {
  forest: {
    label: 'Xanh Thông',
    primary: '#4f7053',
    secondary: '#3b5740',
    frost: '#f1efe8',
    accent: '#f5c451',
    ornamentA: '#e05a5a',
    ornamentB: '#f5c451',
  },
  sakura: {
    label: 'Anh Đào',
    primary: '#e07a9c',
    secondary: '#b85378',
    frost: '#fde8ef',
    accent: '#fcd34d',
    ornamentA: '#fff1f5',
    ornamentB: '#fb7185',
  },
  champagne: {
    label: 'Vàng Kem',
    primary: '#c7a467',
    secondary: '#967642',
    frost: '#fbf6ea',
    accent: '#fde68a',
    ornamentA: '#ffffff',
    ornamentB: '#f59e0b',
  },
  'neon-violet': {
    label: 'Tím Neon',
    primary: '#7c65e6',
    secondary: '#523eb5',
    frost: '#e9e4ff',
    accent: '#38bdf8',
    ornamentA: '#f472b6',
    ornamentB: '#34d399',
  },
  frost: {
    label: 'Tuyết Bạc',
    primary: '#8fb4c9',
    secondary: '#5c8199',
    frost: '#f4f9fc',
    accent: '#bae6fd',
    ornamentA: '#fde68a',
    ornamentB: '#f472b6',
  },
};

export function resolveTreeColors(config: Pick<CustomTreeConfig, 'paletteId' | 'useCustomColors' | 'customColors'>): CustomTreeColors {
  const base = TREE_PALETTE_META[config.paletteId] ?? TREE_PALETTE_META.forest;
  if (config.useCustomColors && config.customColors) {
    return { ...base, ...config.customColors };
  }
  return base;
}

const STORAGE_PREFIX = 'pathflow_custom_tree_v1_';
const SAVED_COLLECTION_PREFIX = 'pathflow_saved_custom_trees_v1_';

export function loadCustomTreeConfig(userId: string): CustomTreeConfig {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return DEFAULT_CUSTOM_TREE_CONFIG;
    return { ...DEFAULT_CUSTOM_TREE_CONFIG, ...(JSON.parse(raw) as Partial<CustomTreeConfig>) };
  } catch {
    return DEFAULT_CUSTOM_TREE_CONFIG;
  }
}

export function saveCustomTreeConfig(userId: string, config: CustomTreeConfig): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function loadSavedCustomTrees(userId: string): CustomTreeConfig[] {
  try {
    const raw = localStorage.getItem(`${SAVED_COLLECTION_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomTreeConfig[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTreeToCollection(userId: string, config: CustomTreeConfig): CustomTreeConfig[] {
  const existing = loadSavedCustomTrees(userId);
  const entry: CustomTreeConfig = {
    ...config,
    id: config.id || `ctree_${Date.now()}`,
    treeName: config.treeName.trim() || 'Cây tự tạo của tôi',
  };
  const next = [entry, ...existing.filter((t) => t.id !== entry.id)].slice(0, 12);
  try {
    localStorage.setItem(`${SAVED_COLLECTION_PREFIX}${userId}`, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteSavedCustomTree(userId: string, treeId: string): CustomTreeConfig[] {
  const next = loadSavedCustomTrees(userId).filter((t) => t.id !== treeId);
  try {
    localStorage.setItem(`${SAVED_COLLECTION_PREFIX}${userId}`, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function duplicateSavedCustomTree(userId: string, treeId: string): CustomTreeConfig[] {
  const existing = loadSavedCustomTrees(userId);
  const src = existing.find((t) => t.id === treeId);
  if (!src) return existing;
  const copy: CustomTreeConfig = {
    ...src,
    id: `ctree_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    treeName: `${src.treeName} (Bản sao)`,
    freeform: src.freeform
      ? { ...src.freeform, stickers: src.freeform.stickers.map((s) => ({ ...s })) }
      : undefined,
  };
  const next = [copy, ...existing].slice(0, 12);
  try {
    localStorage.setItem(`${SAVED_COLLECTION_PREFIX}${userId}`, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
