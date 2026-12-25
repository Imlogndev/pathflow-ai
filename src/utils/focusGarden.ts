import type { CustomTreeConfig } from './treeCustomizer';

export type TreeSpeciesId =
  | 'sprout'
  | 'clover'
  | 'mushroom'
  | 'sunflower'
  | 'cactus'
  | 'lotus'
  | 'sakura'
  | 'pine'
  | 'lantern';

export type TreeRarityTier = 'basic' | 'medium' | 'rare';

export type IslandPetId = 'lofi-cat' | 'matcha-fox' | 'night-owl';

export interface FocusGardenTree {
  id: string;
  title: string;
  minutes: number;
  species: TreeSpeciesId;
  plantedAt: string;
  sourceBlockId?: string;
  customTree?: CustomTreeConfig;
}

export interface TreeSpeciesSpec {
  id: TreeSpeciesId;
  emoji: string;
  label: string;
  color: string;
  tier: TreeRarityTier;
  tierLabel: string;
  minMinutes: number;
  unlockCost: number; // 0 = starter free
  description: string;
}

export interface IslandPetSpec {
  id: IslandPetId;
  emoji: string;
  label: string;
  unlockCost: number;
  description: string;
}

export interface GardenUnlockState {
  unlockedSpecies: TreeSpeciesId[];
  unlockedPets: IslandPetId[];
}

const GARDEN_PREFIX = 'pathflow_focus_garden_v1_';
const UNLOCK_PREFIX = 'pathflow_garden_unlocks_v1_';

export const TREE_SPECIES_CATALOG: TreeSpeciesSpec[] = [
  // Cấp 1 — Cơ bản (15 – 25 phút)
  {
    id: 'sprout',
    emoji: '🌱',
    label: 'Mầm Xanh',
    color: '#4ade80',
    tier: 'basic',
    tierLabel: 'Cơ bản · 15p+',
    minMinutes: 15,
    unlockCost: 0,
    description: 'Mầm non dễ trồng — tạo đà nhanh cho phiên 15–25 phút.',
  },
  {
    id: 'clover',
    emoji: '🍀',
    label: 'Cỏ Bốn Lá',
    color: '#22c55e',
    tier: 'basic',
    tierLabel: 'Cơ bản · 15p+',
    minMinutes: 15,
    unlockCost: 0,
    description: 'Mang lại may mắn nhẹ nhàng cho các chặng ôn tập ngắn.',
  },
  {
    id: 'mushroom',
    emoji: '🍄',
    label: 'Nấm Rừng Nhỏ',
    color: '#fb7185',
    tier: 'basic',
    tierLabel: 'Cơ bản · 20p+',
    minMinutes: 20,
    unlockCost: 0,
    description: 'Cây nấm đỏ đáng yêu mọc nhanh dưới tán lá.',
  },
  // Cấp 2 — Trung bình (45 – 60 phút)
  {
    id: 'sunflower',
    emoji: '🌻',
    label: 'Hướng Dương',
    color: '#facc15',
    tier: 'medium',
    tierLabel: 'Trung bình · 45p+',
    minMinutes: 45,
    unlockCost: 0,
    description: 'Bông hoa rực rỡ dành cho phiên tập trung 45–60 phút.',
  },
  {
    id: 'cactus',
    emoji: '🌵',
    label: 'Xương Rồng Hoa',
    color: '#10b981',
    tier: 'medium',
    tierLabel: 'Trung bình · 45p+',
    minMinutes: 45,
    unlockCost: 80,
    description: 'Bền bỉ vượt qua cơn buồn ngủ giữa buổi — mở khóa bằng 80đ.',
  },
  {
    id: 'lotus',
    emoji: '🪷',
    label: 'Sen Tĩnh Tâm',
    color: '#a78bfa',
    tier: 'medium',
    tierLabel: 'Trung bình · 50p+',
    minMinutes: 50,
    unlockCost: 120,
    description: 'Đóa sen tím thanh tịnh trên mặt hồ — mở khóa bằng 120đ.',
  },
  // Cấp 3 — Hiếm / Deep Work (90 – 180 phút)
  {
    id: 'sakura',
    emoji: '🌸',
    label: 'Anh Đào Cổ Thụ',
    color: '#f472b6',
    tier: 'rare',
    tierLabel: 'Hiếm · 90p+',
    minMinutes: 90,
    unlockCost: 200,
    description: 'Cây cổ thụ hoa anh đào nở rộ — chỉ trồng được ở phiên Deep Work ≥ 90p.',
  },
  {
    id: 'pine',
    emoji: '🎄',
    label: 'Thông Tuyết Mùa Đông',
    color: '#34d399',
    tier: 'rare',
    tierLabel: 'Hiếm · 90p+',
    minMinutes: 90,
    unlockCost: 250,
    description: 'Cây thông phủ tuyết gắn sao vàng lấp lánh — phiên Ultradian ≥ 90p.',
  },
  {
    id: 'lantern',
    emoji: '🏮',
    label: 'Cây Đèn Lồng Phát Sáng',
    color: '#fbbf24',
    tier: 'rare',
    tierLabel: 'Huyền thoại · 90p+',
    minMinutes: 90,
    unlockCost: 350,
    description: 'Cây cổ thụ treo đèn lồng phát sáng huyền ảo trên Đảo Năng Lượng.',
  },
];

export const ISLAND_PETS_CATALOG: IslandPetSpec[] = [
  {
    id: 'lofi-cat',
    emoji: '🐱',
    label: 'Mèo Cam Lo-Fi',
    unlockCost: 0,
    description: 'Chú mèo cam lim dim đồng hành miễn phí cùng bạn trên màn Hôm nay và Đảo Cây.',
  },
  {
    id: 'matcha-fox',
    emoji: '🦊',
    label: 'Cáo Matcha',
    unlockCost: 260,
    description: 'Bé cáo lá trà đi dạo bên hồ nước trên Đảo Năng Lượng.',
  },
  {
    id: 'night-owl',
    emoji: '🦉',
    label: 'Cú Đêm Học Bài',
    unlockCost: 320,
    description: 'Chú cú đeo tai nghe đồng hành cùng những phiên cày đêm.',
  },
];

export const DEFAULT_FREE_PETS: IslandPetId[] = ['lofi-cat'];

export const DEFAULT_FREE_SPECIES: TreeSpeciesId[] = [
  'sprout',
  'clover',
  'mushroom',
  'sunflower',
];

export const TREE_SPECIES_META: Record<
  TreeSpeciesId,
  { emoji: string; label: string; color: string; minMinutes: number; tier: TreeRarityTier }
> = TREE_SPECIES_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = {
      emoji: item.emoji,
      label: item.label,
      color: item.color,
      minMinutes: item.minMinutes,
      tier: item.tier,
    };
    return acc;
  },
  {} as Record<
    TreeSpeciesId,
    { emoji: string; label: string; color: string; minMinutes: number; tier: TreeRarityTier }
  >
);

export function getTreeSpeciesSpec(id: TreeSpeciesId): TreeSpeciesSpec {
  return TREE_SPECIES_CATALOG.find((s) => s.id === id) ?? TREE_SPECIES_CATALOG[0];
}

export function loadGardenUnlocks(userId: string): GardenUnlockState {
  try {
    const raw = localStorage.getItem(`${UNLOCK_PREFIX}${userId}`);
    if (!raw) {
      return {
        unlockedSpecies: [...DEFAULT_FREE_SPECIES],
        unlockedPets: [...DEFAULT_FREE_PETS],
      };
    }
    const parsed = JSON.parse(raw) as Partial<GardenUnlockState>;
    const mergedSpecies = Array.from(
      new Set([...DEFAULT_FREE_SPECIES, ...(parsed.unlockedSpecies ?? [])])
    ) as TreeSpeciesId[];
    const mergedPets = Array.from(
      new Set([...DEFAULT_FREE_PETS, ...(Array.isArray(parsed.unlockedPets) ? parsed.unlockedPets : [])])
    ) as IslandPetId[];
    return { unlockedSpecies: mergedSpecies, unlockedPets: mergedPets };
  } catch {
    return {
      unlockedSpecies: [...DEFAULT_FREE_SPECIES],
      unlockedPets: [...DEFAULT_FREE_PETS],
    };
  }
}

export function getEffectiveGardenUnlocks(
  userId: string,
  fullUnlock = false
): GardenUnlockState {
  if (fullUnlock) {
    return {
      unlockedSpecies: TREE_SPECIES_CATALOG.map((s) => s.id),
      unlockedPets: ISLAND_PETS_CATALOG.map((p) => p.id),
    };
  }
  return loadGardenUnlocks(userId);
}

export function saveGardenUnlocks(userId: string, state: GardenUnlockState): void {
  try {
    localStorage.setItem(`${UNLOCK_PREFIX}${userId}`, JSON.stringify(state));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pathflow:garden-updated'));
    }
  } catch {
    // ignore
  }
}

export function unlockGardenSpecies(userId: string, speciesId: TreeSpeciesId): GardenUnlockState {
  const cur = loadGardenUnlocks(userId);
  if (cur.unlockedSpecies.includes(speciesId)) return cur;
  const next: GardenUnlockState = {
    ...cur,
    unlockedSpecies: [...cur.unlockedSpecies, speciesId],
  };
  saveGardenUnlocks(userId, next);
  return next;
}

export function unlockIslandPet(userId: string, petId: IslandPetId): GardenUnlockState {
  const cur = loadGardenUnlocks(userId);
  if (cur.unlockedPets.includes(petId)) return cur;
  const next: GardenUnlockState = {
    ...cur,
    unlockedPets: [...cur.unlockedPets, petId],
  };
  saveGardenUnlocks(userId, next);
  return next;
}

export function evaluateSpeciesAvailability(
  speciesId: TreeSpeciesId,
  durationMinutes: number,
  unlocks: GardenUnlockState
): {
  canPlant: boolean;
  lockedByPoints: boolean;
  lockedByDuration: boolean;
  requiredMinutes: number;
  unlockCost: number;
} {
  const spec = getTreeSpeciesSpec(speciesId);
  const lockedByPoints = spec.unlockCost > 0 && !unlocks.unlockedSpecies.includes(speciesId);
  const lockedByDuration = durationMinutes < spec.minMinutes;
  return {
    canPlant: !lockedByPoints && !lockedByDuration,
    lockedByPoints,
    lockedByDuration,
    requiredMinutes: spec.minMinutes,
    unlockCost: spec.unlockCost,
  };
}

export function pickBestAvailableSpecies(
  durationMinutes: number,
  unlocks: GardenUnlockState
): TreeSpeciesId {
  // Prefer highest tier available for the chosen duration
  const eligible = TREE_SPECIES_CATALOG.filter((s) => {
    const ev = evaluateSpeciesAvailability(s.id, durationMinutes, unlocks);
    return ev.canPlant;
  });
  return eligible.length > 0 ? eligible[eligible.length - 1].id : 'sprout';
}

export function countGardenTreeTiers(trees: FocusGardenTree[]): {
  basic: number;
  medium: number;
  rare: number;
} {
  let basic = 0;
  let medium = 0;
  let rare = 0;
  for (const t of trees) {
    const speciesTier = TREE_SPECIES_META[t.species]?.tier ?? 'basic';
    const mins = Number(t.minutes) || 0;
    if (speciesTier === 'rare' && mins >= 90) {
      rare++;
    } else if ((speciesTier === 'medium' || speciesTier === 'rare') && mins >= 45) {
      medium++;
    } else {
      basic++;
    }
  }
  return { basic, medium, rare };
}

export function resolveGardenSkyMode(
  hour: number,
  isDarkTheme: boolean
): 'day' | 'sunset' | 'night' {
  if (isDarkTheme) return 'night';
  if (hour >= 19 || hour < 6) return 'night';
  if (hour >= 16 && hour < 19) return 'sunset';
  return 'day';
}

export function getGrowthStage(progressPercent: number): {
  stage: 1 | 2 | 3 | 4 | 5;
  label: string;
} {
  if (progressPercent >= 100) return { stage: 5, label: 'Nở rộ hoàn mỹ ✨' };
  if (progressPercent >= 75) return { stage: 4, label: 'Đang trổ hoa' };
  if (progressPercent >= 45) return { stage: 3, label: 'Cây xanh vững vàng' };
  if (progressPercent >= 15) return { stage: 2, label: 'Chồi non vươn lên' };
  return { stage: 1, label: 'Hạt giống tập trung' };
}

export function loadFocusGarden(userId: string): FocusGardenTree[] {
  try {
    const raw = localStorage.getItem(`${GARDEN_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as FocusGardenTree[]) : [];
  } catch {
    return [];
  }
}

export function plantGardenTree(
  userId: string,
  tree: Omit<FocusGardenTree, 'id' | 'plantedAt'>
): FocusGardenTree[] {
  const existing = loadFocusGarden(userId);
  const next: FocusGardenTree = {
    ...tree,
    id: `tree_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    plantedAt: new Date().toISOString(),
  };
  const list = [next, ...existing].slice(0, 48);
  try {
    localStorage.setItem(`${GARDEN_PREFIX}${userId}`, JSON.stringify(list));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pathflow:garden-updated'));
    }
  } catch {
    // ignore storage quota
  }
  return list;
}
