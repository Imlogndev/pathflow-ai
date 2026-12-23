import { APP_CONFIG } from '../config/appConfig';
import { addDays, getTodayKey } from './date';
import { FocusGardenTree, TreeSpeciesId } from './focusGarden';
import { CustomTreeConfig } from './treeCustomizer';
import { supabase } from '../services/supabaseClient';

export type DuoIslandDecorId = 'wooden-bridge' | 'twin-lanterns' | 'tea-bench';

export interface DuoIslandMember {
  id: string;
  name: string;
  joinedAt: string;
}

export interface DuoIslandTree extends FocusGardenTree {
  plantedById: string;
  plantedByName: string;
}

export interface DuoIslandState {
  id: string;
  code: string;
  name: string;
  ownerId: string;
  maxMembers: number;
  members: DuoIslandMember[];
  trees: DuoIslandTree[];
  decorations: DuoIslandDecorId[];
  streakDays: number;
  lastPlantedDate?: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export const DUO_ISLAND_DECOR_CATALOG: {
  id: DuoIslandDecorId;
  emoji: string;
  label: string;
}[] = [
  { id: 'wooden-bridge', emoji: '🌉', label: 'Cầu gỗ kỷ niệm' },
  { id: 'twin-lanterns', emoji: '🏮', label: 'Đèn lồng đôi' },
  { id: 'tea-bench', emoji: '🍵', label: 'Bàn trà chill' },
];

const DUO_ISLANDS_KEY = 'pathflow_duo_islands_v1';
const PENDING_ISLAND_KEY = 'pathflow_pending_island_code';

export function getDuoIslandLimits(
  isPro: boolean,
  fullUnlock: boolean
): { maxIslands: number; maxMembers: number; canUseDecorations: boolean } {
  if (isPro || fullUnlock) {
    return { maxIslands: 3, maxMembers: 5, canUseDecorations: true };
  }
  return { maxIslands: 1, maxMembers: 2, canUseDecorations: false };
}

export function generateIslandCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ISLAND-${suffix}`;
}

export function extractIslandInviteCode(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const urlMatch = trimmed.match(/island=(ISLAND-[A-Z0-9]{4,10})/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  const codeMatch = trimmed.match(/^(ISLAND-[A-Z0-9]{4,10})$/i);
  if (codeMatch) return codeMatch[1].toUpperCase();
  return null;
}

export function extractIslandInviteFromWindow(): string | null {
  if (typeof window === 'undefined') return null;
  const fromUrl = extractIslandInviteCode(window.location.search);
  if (fromUrl) {
    try {
      sessionStorage.setItem(PENDING_ISLAND_KEY, fromUrl);
    } catch {
      // ignore
    }
    return fromUrl;
  }
  try {
    return extractIslandInviteCode(sessionStorage.getItem(PENDING_ISLAND_KEY));
  } catch {
    return null;
  }
}

export function clearPendingIslandInvite(): void {
  try {
    sessionStorage.removeItem(PENDING_ISLAND_KEY);
  } catch {
    // ignore
  }
}

export function buildDuoIslandInviteUrl(code: string): string {
  return `${APP_CONFIG.appUrl}/?island=${encodeURIComponent(code.toUpperCase())}`;
}

function loadAllLocalIslands(): DuoIslandState[] {
  try {
    const raw = localStorage.getItem(DUO_ISLANDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DuoIslandState[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAllLocalIslands(list: DuoIslandState[]): void {
  try {
    localStorage.setItem(DUO_ISLANDS_KEY, JSON.stringify(list.slice(0, 12)));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pathflow:duo-island-updated'));
    }
  } catch {
    // ignore
  }
}

export function loadUserDuoIslandsLocal(userId: string): DuoIslandState[] {
  return loadAllLocalIslands().filter((isl) =>
    isl.members.some((m) => m.id === userId)
  );
}

export function evaluateIslandMistState(
  island: DuoIslandState,
  todayKey = getTodayKey()
): { hasMist: boolean; label: string } {
  if (island.lastPlantedDate === todayKey) {
    return {
      hasMist: false,
      label: `Trời quang · Chuỗi chung ${island.streakDays} ngày 🔥`,
    };
  }
  return {
    hasMist: true,
    label: 'Sương mù dịu nhẹ — chỉ cần 1 người học hôm nay để xua sương & giữ chuỗi!',
  };
}

export function createDuoIslandLocal(params: {
  ownerId: string;
  ownerName: string;
  name: string;
  isPro: boolean;
  fullUnlock: boolean;
}): { ok: boolean; island?: DuoIslandState; error?: string } {
  const limits = getDuoIslandLimits(params.isPro, params.fullUnlock);
  const all = loadAllLocalIslands();
  const mine = all.filter((i) => i.members.some((m) => m.id === params.ownerId));
  if (mine.length >= limits.maxIslands) {
    return {
      ok: false,
      error: params.isPro || params.fullUnlock
        ? `Bạn đã đạt tối đa ${limits.maxIslands} Đảo Nhóm.`
        : 'Gói Free hỗ trợ tối đa 1 Đảo Đôi (2 người). Nâng cấp Pro để tạo tới 3 Đảo Nhóm (5 người/đảo)!',
    };
  }
  const now = new Date().toISOString();
  const island: DuoIslandState = {
    id: `isl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    code: generateIslandCode(),
    name: params.name.trim() || 'Đảo Đôi Học Tập',
    ownerId: params.ownerId,
    maxMembers: limits.maxMembers,
    members: [{ id: params.ownerId, name: params.ownerName, joinedAt: now }],
    trees: [],
    decorations: [],
    streakDays: 0,
    createdAt: now,
    updatedAt: now,
  };
  saveAllLocalIslands([island, ...all]);
  return { ok: true, island };
}

export function joinDuoIslandLocal(
  rawCode: string,
  member: { id: string; name: string }
): { ok: boolean; island?: DuoIslandState; error?: string } {
  const code = extractIslandInviteCode(rawCode);
  if (!code) {
    return { ok: false, error: 'Mã Đảo Chung chưa đúng định dạng (VD: ISLAND-AB12CD).' };
  }
  const all = loadAllLocalIslands();
  const idx = all.findIndex((i) => i.code.toUpperCase() === code);
  if (idx < 0) {
    return { ok: false, error: `Không tìm thấy Đảo Chung với mã ${code}.` };
  }
  const target = all[idx];
  if (target.members.some((m) => m.id === member.id)) {
    return { ok: true, island: target };
  }
  if (target.members.length >= target.maxMembers) {
    return {
      ok: false,
      error: `Đảo "${target.name}" đã đủ tối đa ${target.maxMembers} thành viên.`,
    };
  }
  const updated: DuoIslandState = {
    ...target,
    members: [...target.members, { id: member.id, name: member.name, joinedAt: new Date().toISOString() }],
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveAllLocalIslands(all);
  return { ok: true, island: updated };
}

export function plantTreeOnDuoIsland(
  island: DuoIslandState,
  treeInput: {
    title: string;
    minutes: number;
    species: TreeSpeciesId;
    customTree?: CustomTreeConfig;
    plantedById: string;
    plantedByName: string;
  },
  todayKey = getTodayKey()
): DuoIslandState {
  const yesterdayKey = addDays(todayKey, -1);
  let nextStreak = island.streakDays;
  if (island.lastPlantedDate === todayKey) {
    nextStreak = Math.max(1, island.streakDays);
  } else if (island.lastPlantedDate === yesterdayKey) {
    nextStreak = island.streakDays + 1;
  } else {
    // Gentle streak: resume cleanly from 1 if gap > 1 day (never kills trees!)
    nextStreak = Math.max(1, island.streakDays === 0 ? 1 : island.streakDays + 1);
  }

  const newTree: DuoIslandTree = {
    id: `dtree_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: treeInput.title,
    minutes: treeInput.minutes,
    species: treeInput.species,
    customTree: treeInput.customTree,
    plantedById: treeInput.plantedById,
    plantedByName: treeInput.plantedByName,
    plantedAt: new Date().toISOString(),
  };

  return {
    ...island,
    trees: [newTree, ...island.trees].slice(0, 36),
    streakDays: nextStreak,
    lastPlantedDate: todayKey,
    updatedAt: new Date().toISOString(),
  };
}

export function toggleDuoIslandDecorLocal(
  islandId: string,
  decorId: DuoIslandDecorId
): DuoIslandState | null {
  const all = loadAllLocalIslands();
  const idx = all.findIndex((i) => i.id === islandId);
  if (idx < 0) return null;
  const cur = all[idx];
  const has = cur.decorations.includes(decorId);
  const updated: DuoIslandState = {
    ...cur,
    decorations: has
      ? cur.decorations.filter((d) => d !== decorId)
      : [...cur.decorations, decorId],
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  saveAllLocalIslands(all);
  return updated;
}

export function plantOnAllUserDuoIslands(params: {
  userId: string;
  userName: string;
  title: string;
  minutes: number;
  species: TreeSpeciesId;
  customTree?: CustomTreeConfig;
}): number {
  const all = loadAllLocalIslands();
  let count = 0;
  const nextAll = all.map((isl) => {
    if (!isl.members.some((m) => m.id === params.userId)) return isl;
    count++;
    const updated = plantTreeOnDuoIsland(isl, {
      title: params.title,
      minutes: params.minutes,
      species: params.species,
      customTree: params.customTree,
      plantedById: params.userId,
      plantedByName: params.userName,
    });
    void syncDuoIslandToCloud(updated);
    return updated;
  });
  if (count > 0) {
    saveAllLocalIslands(nextAll);
  }
  return count;
}

// =========================================================================
// Optional Supabase Cloud Sync (strict RLS — gracefully degrades offline/Guest)
// =========================================================================
export async function syncDuoIslandToCloud(island: DuoIslandState): Promise<void> {
  if (!supabase) return;
  try {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return;
    await supabase.from('duo_islands').upsert(
      {
        code: island.code,
        name: island.name,
        owner_id: island.ownerId,
        max_members: island.maxMembers,
        member_ids: island.members.map((m) => m.id),
        payload: island,
      },
      { onConflict: 'code' }
    );
  } catch {
    // non-fatal
  }
}

export async function fetchUserDuoIslandsFromCloud(userId: string): Promise<DuoIslandState[]> {
  const local = loadUserDuoIslandsLocal(userId);
  if (!supabase) return local;
  try {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) return local;
    const { data, error } = await supabase
      .from('duo_islands')
      .select('payload')
      .contains('member_ids', [userId])
      .order('updated_at', { ascending: false })
      .limit(5);
    if (error || !Array.isArray(data) || data.length === 0) return local;
    const cloudList = data
      .map((r) => r.payload as DuoIslandState)
      .filter((p) => p && typeof p.code === 'string');
    if (cloudList.length > 0) {
      const mergedMap = new Map<string, DuoIslandState>();
      for (const item of [...local, ...cloudList]) {
        const prev = mergedMap.get(item.code);
        if (!prev || item.updatedAt >= prev.updatedAt) {
          mergedMap.set(item.code, item);
        }
      }
      const merged = Array.from(mergedMap.values());
      saveAllLocalIslands(merged);
      return merged.filter((i) => i.members.some((m) => m.id === userId));
    }
    return local;
  } catch {
    return local;
  }
}

export async function joinDuoIslandCloud(
  rawCode: string,
  member: { id: string; name: string }
): Promise<{ ok: boolean; island?: DuoIslandState; error?: string }> {
  const code = extractIslandInviteCode(rawCode);
  if (!code) {
    return { ok: false, error: 'Mã Đảo Chung chưa hợp lệ (VD: ISLAND-AB12CD).' };
  }
  if (supabase) {
    try {
      const { data: authData } = await supabase.auth.getUser();
      if (authData.user) {
        const { data, error } = await supabase.rpc('join_duo_island', {
          p_code: code,
          p_member_name: member.name,
        });
        if (!error && data && typeof data === 'object' && 'code' in data) {
          const joined = data as DuoIslandState;
          const all = loadAllLocalIslands().filter((i) => i.code !== joined.code);
          saveAllLocalIslands([joined, ...all]);
          return { ok: true, island: joined };
        }
      }
    } catch {
      // fallback to local
    }
  }
  return joinDuoIslandLocal(code, member);
}
