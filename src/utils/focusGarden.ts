export interface FocusGardenTree {
  id: string;
  title: string;
  minutes: number;
  species: 'sakura' | 'pine' | 'lotus' | 'lantern';
  plantedAt: string;
}

const GARDEN_PREFIX = 'pathflow_focus_garden_v1_';

export const TREE_SPECIES_META: Record<
  FocusGardenTree['species'],
  { emoji: string; label: string; color: string }
> = {
  sakura: { emoji: '🌸', label: 'Hoa Anh Đào', color: '#f472b6' },
  pine: { emoji: '🌲', label: 'Thông Rừng Sâu', color: '#34d399' },
  lotus: { emoji: '🪷', label: 'Sen Tĩnh Tâm', color: '#a78bfa' },
  lantern: { emoji: '🏮', label: 'Đèn Lồng Năng Lượng', color: '#fbbf24' },
};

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
