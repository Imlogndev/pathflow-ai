import type { FocusRoomNote, UserAccount } from '../types';
import { getCloudAccessToken, supabase } from './supabaseClient';
import {
  getStudyRoomVibe,
  type StudyRoomThemeId,
} from '../utils/studyRooms247';
import { clampPodDuration, generateFocusPodCode } from '../utils/focusPod';

export const MAX_ACTIVE_USER_ROOMS = 5;

export interface FocusRoomRecord {
  code: string;
  name: string;
  tagline: string;
  vibeId: StudyRoomThemeId;
  focusMinutes: number;
  breakMinutes: number;
  visibility: 'public' | 'private';
  isOfficial: boolean;
  isActive: boolean;
  sortOrder: number;
  createdBy?: string | null;
  creatorName: string;
  createdAt: string;
}

export const OFFICIAL_FOCUS_ROOMS_DEFAULT: FocusRoomRecord[] = [
  {
    code: 'POD-GLIMMER01',
    name: 'Cà phê mưa',
    tagline: 'Quán nhỏ bên cửa sổ mưa rơi · Ấm áp, dễ vào guồng',
    vibeId: 'rain-cafe',
    focusMinutes: 50,
    breakMinutes: 10,
    visibility: 'public',
    isOfficial: true,
    isActive: true,
    sortOrder: 1,
    creatorName: 'PathFlow',
    createdAt: '2026-12-26T00:00:00.000Z',
  },
  {
    code: 'POD-NIGHTLIB',
    name: 'Thư viện cổ điển',
    tagline: 'Đèn bàn xanh cổ điển · Tĩnh lặng để học sâu & ôn thi',
    vibeId: 'night-library',
    focusMinutes: 50,
    breakMinutes: 10,
    visibility: 'public',
    isOfficial: true,
    isActive: true,
    sortOrder: 2,
    creatorName: 'PathFlow',
    createdAt: '2026-12-26T00:00:00.000Z',
  },
  {
    code: 'POD-MIDNIGHT05',
    name: 'Midnight Cram GenZ',
    tagline: 'Cày đêm năng lượng tím neon · Chạy deadline cực cháy',
    vibeId: 'midnight-genz',
    focusMinutes: 45,
    breakMinutes: 10,
    visibility: 'public',
    isOfficial: true,
    isActive: true,
    sortOrder: 3,
    creatorName: 'PathFlow',
    createdAt: '2026-12-26T00:00:00.000Z',
  },
  {
    code: 'POD-OCEAN03',
    name: 'Sáng bên biển',
    tagline: 'Bình minh dịu mắt & sóng vỗ nhịp 10s · Phiên ngắn gọn',
    vibeId: 'ocean-morning',
    focusMinutes: 25,
    breakMinutes: 5,
    visibility: 'public',
    isOfficial: true,
    isActive: true,
    sortOrder: 4,
    creatorName: 'PathFlow',
    createdAt: '2026-12-26T00:00:00.000Z',
  },
  {
    code: 'POD-SNOW04',
    name: 'Phòng tuyết',
    tagline: 'Nhà gỗ rừng thông tuyết rơi · Lò sưởi ấm áp',
    vibeId: 'snow-cabin',
    focusMinutes: 50,
    breakMinutes: 10,
    visibility: 'public',
    isOfficial: true,
    isActive: true,
    sortOrder: 5,
    creatorName: 'PathFlow',
    createdAt: '2026-12-26T00:00:00.000Z',
  },
  {
    code: 'POD-ZEN04',
    name: 'Thanh Nguyệt',
    tagline: 'Trúc mực thủy mặc cổ điển · Thiền định & ôn tập sâu',
    vibeId: 'zen-moon',
    focusMinutes: 90,
    breakMinutes: 20,
    visibility: 'public',
    isOfficial: true,
    isActive: true,
    sortOrder: 6,
    creatorName: 'PathFlow',
    createdAt: '2026-12-26T00:00:00.000Z',
  },
];

const LOCAL_ROOMS_KEY = 'pathflow_custom_focus_rooms_v1';
const ROOM_NOTES_PREFIX = 'pathflow_focus_room_notes_v1_';

interface DbFocusRoomRow {
  code: string;
  name: string;
  tagline?: string | null;
  vibe_id?: string | null;
  focus_minutes?: number | null;
  break_minutes?: number | null;
  visibility?: string | null;
  is_official?: boolean | null;
  is_active?: boolean | null;
  sort_order?: number | null;
  created_by?: string | null;
  creator_name?: string | null;
  created_at?: string | null;
}

function mapRowToRoom(row: DbFocusRoomRow): FocusRoomRecord {
  const vibe = getStudyRoomVibe(row.vibe_id);
  return {
    code: String(row.code || '').toUpperCase(),
    name: String(row.name || 'Phòng học chung').trim(),
    tagline: String(row.tagline || '').trim(),
    vibeId: vibe.id,
    focusMinutes: clampPodDuration(Number(row.focus_minutes) || 50),
    breakMinutes: Math.max(1, Math.min(60, Math.round(Number(row.break_minutes) || 10))),
    visibility: row.visibility === 'private' ? 'private' : 'public',
    isOfficial: Boolean(row.is_official),
    isActive: row.is_active !== false,
    sortOrder: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : 100,
    createdBy: row.created_by ?? null,
    creatorName: String(row.creator_name || 'Thành viên').trim(),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function loadLocalCustomRooms(): FocusRoomRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FocusRoomRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalCustomRooms(rooms: FocusRoomRecord[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_ROOMS_KEY, JSON.stringify(rooms.slice(0, 40)));
  } catch {
    // ignore
  }
}

export function mergeRoomLists(
  remoteRooms: FocusRoomRecord[] | null,
  localRooms: FocusRoomRecord[]
): FocusRoomRecord[] {
  const byCode = new Map<string, FocusRoomRecord>();
  const source = remoteRooms && remoteRooms.length > 0 ? remoteRooms : OFFICIAL_FOCUS_ROOMS_DEFAULT;
  for (const r of source) {
    byCode.set(r.code.toUpperCase(), r);
  }
  for (const lr of localRooms) {
    if (!byCode.has(lr.code.toUpperCase())) {
      byCode.set(lr.code.toUpperCase(), lr);
    }
  }
  return Array.from(byCode.values()).sort((a, b) => {
    if (a.isOfficial !== b.isOfficial) return a.isOfficial ? -1 : 1;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function fetchLobbyFocusRooms(options?: {
  includeInactiveForAdmin?: boolean;
}): Promise<FocusRoomRecord[]> {
  const localRooms = loadLocalCustomRooms();
  if (!supabase) {
    return mergeRoomLists(null, localRooms).filter(
      (r) => options?.includeInactiveForAdmin || r.isActive
    );
  }

  try {
    let query = supabase
      .from('focus_rooms')
      .select(
        'code, name, tagline, vibe_id, focus_minutes, break_minutes, visibility, is_official, is_active, sort_order, created_by, creator_name, created_at'
      )
      .order('is_official', { ascending: false })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(80);

    if (!options?.includeInactiveForAdmin) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error || !Array.isArray(data)) {
      return mergeRoomLists(null, localRooms).filter(
        (r) => options?.includeInactiveForAdmin || r.isActive
      );
    }

    const mapped = (data as DbFocusRoomRow[]).map(mapRowToRoom);
    return mergeRoomLists(mapped, localRooms).filter(
      (r) => options?.includeInactiveForAdmin || r.isActive
    );
  } catch {
    return mergeRoomLists(null, localRooms).filter(
      (r) => options?.includeInactiveForAdmin || r.isActive
    );
  }
}

export async function fetchFocusRoomByCode(codeRaw: string): Promise<FocusRoomRecord | null> {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return null;

  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_focus_room_by_code', { p_code: code });
      if (!error && Array.isArray(data) && data[0]) {
        return mapRowToRoom(data[0] as DbFocusRoomRow);
      }
    } catch {
      // fall through to local/default
    }
  }

  const allLocal = mergeRoomLists(null, loadLocalCustomRooms());
  return allLocal.find((r) => r.code.toUpperCase() === code && r.isActive) ?? null;
}

export interface CreateRoomInput {
  name: string;
  tagline?: string;
  vibeId: StudyRoomThemeId;
  focusMinutes: number;
  breakMinutes: number;
  visibility: 'public' | 'private';
  isOfficial?: boolean;
  sortOrder?: number;
  codeOverride?: string;
}

export function validateCreateRoomInput(
  input: CreateRoomInput,
  existingUserActiveCount: number,
  isAdmin: boolean
): { ok: true } | { ok: false; error: string } {
  const cleanName = input.name.trim();
  if (cleanName.length < 2 || cleanName.length > 60) {
    return { ok: false, error: 'Tên phòng cần từ 2 đến 60 ký tự.' };
  }
  if (!isAdmin && !input.isOfficial && existingUserActiveCount >= MAX_ACTIVE_USER_ROOMS) {
    return {
      ok: false,
      error: `Mỗi tài khoản chỉ được mở tối đa ${MAX_ACTIVE_USER_ROOMS} phòng đang hoạt động. Hãy đóng bớt phòng cũ trước khi tạo phòng mới.`,
    };
  }
  return { ok: true };
}

export async function createFocusRoom(params: {
  account: UserAccount;
  input: CreateRoomInput;
  existingRooms: FocusRoomRecord[];
  isGuest: boolean;
}): Promise<{ ok: true; room: FocusRoomRecord } | { ok: false; error: string }> {
  const { account, input, existingRooms, isGuest } = params;
  const isAdmin = account.role === 'admin';
  const myActiveCount = existingRooms.filter(
    (r) => !r.isOfficial && r.isActive && r.createdBy === account.id
  ).length;

  const check = validateCreateRoomInput(input, myActiveCount, isAdmin);
  if (!check.ok) return check;

  const vibe = getStudyRoomVibe(input.vibeId);
  const code = (input.codeOverride?.trim().toUpperCase() || generateFocusPodCode(input.name)).slice(
    0,
    20
  );
  const cleanRoom: FocusRoomRecord = {
    code,
    name: input.name.trim().slice(0, 60),
    tagline: (input.tagline || `${vibe.label} · Học cùng ${account.displayName}`).trim().slice(0, 140),
    vibeId: vibe.id,
    focusMinutes: clampPodDuration(input.focusMinutes),
    breakMinutes: Math.max(1, Math.min(60, Math.round(input.breakMinutes || 10))),
    visibility: input.visibility === 'private' ? 'private' : 'public',
    isOfficial: Boolean(isAdmin && input.isOfficial),
    isActive: true,
    sortOrder: input.sortOrder ?? (input.isOfficial ? 10 : 100),
    createdBy: isGuest ? null : account.id,
    creatorName: account.displayName.trim() || 'Thành viên',
    createdAt: new Date().toISOString(),
  };

  if (supabase && !isGuest) {
    try {
      const { data, error } = await supabase
        .from('focus_rooms')
        .upsert(
          {
            code: cleanRoom.code,
            name: cleanRoom.name,
            tagline: cleanRoom.tagline,
            vibe_id: cleanRoom.vibeId,
            focus_minutes: cleanRoom.focusMinutes,
            break_minutes: cleanRoom.breakMinutes,
            visibility: cleanRoom.visibility,
            is_official: cleanRoom.isOfficial,
            is_active: cleanRoom.isActive,
            sort_order: cleanRoom.sortOrder,
            created_by: account.id,
            creator_name: cleanRoom.creatorName,
          },
          { onConflict: 'code' }
        )
        .select('*')
        .single();

      if (error) {
        if (error.message.includes('MAX_ACTIVE_ROOMS_REACHED')) {
          return {
            ok: false,
            error: `Mỗi tài khoản chỉ được mở tối đa ${MAX_ACTIVE_USER_ROOMS} phòng học cùng lúc.`,
          };
        }
        return { ok: false, error: `Không thể tạo phòng trên Cloud: ${error.message}` };
      }

      if (data) {
        return { ok: true, room: mapRowToRoom(data as DbFocusRoomRow) };
      }
    } catch {
      return { ok: false, error: 'Mất kết nối khi tạo phòng. Vui lòng thử lại.' };
    }
  }

  // Guest / offline local creation (stored cleanly on device)
  const nextLocal = [cleanRoom, ...loadLocalCustomRooms().filter((r) => r.code !== cleanRoom.code)];
  saveLocalCustomRooms(nextLocal);
  return { ok: true, room: cleanRoom };
}

export async function updateFocusRoom(
  code: string,
  patch: Partial<
    Pick<
      FocusRoomRecord,
      'name' | 'tagline' | 'vibeId' | 'focusMinutes' | 'breakMinutes' | 'visibility' | 'isActive' | 'sortOrder'
    >
  >
): Promise<{ ok: true } | { ok: false; error: string }> {
  const upper = code.trim().toUpperCase();
  if (supabase) {
    try {
      const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.name !== undefined) dbPatch.name = patch.name.trim().slice(0, 60);
      if (patch.tagline !== undefined) dbPatch.tagline = patch.tagline.trim().slice(0, 140);
      if (patch.vibeId !== undefined) dbPatch.vibe_id = patch.vibeId;
      if (patch.focusMinutes !== undefined) dbPatch.focus_minutes = clampPodDuration(patch.focusMinutes);
      if (patch.breakMinutes !== undefined)
        dbPatch.break_minutes = Math.max(1, Math.min(60, Math.round(patch.breakMinutes)));
      if (patch.visibility !== undefined) dbPatch.visibility = patch.visibility;
      if (patch.isActive !== undefined) dbPatch.is_active = patch.isActive;
      if (patch.sortOrder !== undefined) dbPatch.sort_order = patch.sortOrder;

      const { error } = await supabase.from('focus_rooms').update(dbPatch).eq('code', upper);
      if (error) return { ok: false, error: error.message };
    } catch {
      return { ok: false, error: 'Lỗi kết nối khi cập nhật phòng.' };
    }
  }

  const local = loadLocalCustomRooms();
  if (local.some((r) => r.code === upper)) {
    saveLocalCustomRooms(local.map((r) => (r.code === upper ? { ...r, ...patch } : r)));
  }
  return { ok: true };
}

export async function deleteFocusRoom(code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const upper = code.trim().toUpperCase();
  if (supabase) {
    try {
      const { error } = await supabase.from('focus_rooms').delete().eq('code', upper);
      if (error) return { ok: false, error: error.message };
    } catch {
      return { ok: false, error: 'Không thể xóa phòng lúc này.' };
    }
  }
  saveLocalCustomRooms(loadLocalCustomRooms().filter((r) => r.code !== upper));
  return { ok: true };
}

// =========================================================================
// FOCUS ROOM CLOUD NOTES (Persisted locally & synced via AppData.syncedExtras.roomNotes)
// =========================================================================
export function loadRoomNotes(userId: string): FocusRoomNote[] {
  if (!userId || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${ROOM_NOTES_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FocusRoomNote[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllRoomNotes(userId: string, notes: FocusRoomNote[]): void {
  if (!userId || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${ROOM_NOTES_PREFIX}${userId}`, JSON.stringify(notes.slice(0, 80)));
  } catch {
    // ignore
  }
}

export function upsertRoomNote(
  userId: string,
  note: Omit<FocusRoomNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): { note: FocusRoomNote; allNotes: FocusRoomNote[] } {
  const now = new Date().toISOString();
  const existing = loadRoomNotes(userId);
  const found = note.id ? existing.find((n) => n.id === note.id) : null;
  const saved: FocusRoomNote = {
    id: found?.id ?? note.id ?? `rnote_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    roomCode: note.roomCode,
    roomName: note.roomName,
    title: note.title.trim().slice(0, 100) || `Ghi chú · ${note.roomName}`,
    content: note.content.slice(0, 8000),
    roadmapId: note.roadmapId,
    lessonTitle: note.lessonTitle,
    createdAt: found?.createdAt ?? now,
    updatedAt: now,
  };
  const next = [saved, ...existing.filter((n) => n.id !== saved.id)].slice(0, 80);
  saveAllRoomNotes(userId, next);
  return { note: saved, allNotes: next };
}

export function removeRoomNote(userId: string, noteId: string): FocusRoomNote[] {
  const next = loadRoomNotes(userId).filter((n) => n.id !== noteId);
  saveAllRoomNotes(userId, next);
  return next;
}

// =========================================================================
// LIVEKIT ON-DEMAND TOKEN CLIENT
// =========================================================================
export type LiveKitTokenResult =
  | { ok: true; url: string; token: string; roomCode: string; canPublish: boolean }
  | { ok: false; configured: boolean; status: number; error: string };

export async function requestLiveKitToken(params: {
  roomCode: string;
  publish: boolean;
  displayName?: string;
}): Promise<LiveKitTokenResult> {
  const accessToken = await getCloudAccessToken();
  if (!accessToken) {
    return {
      ok: false,
      configured: true,
      status: 401,
      error: 'Hãy đăng nhập tài khoản miễn phí để bật hoặc xem Camera/Mic trong phòng học.',
    };
  }

  try {
    const resp = await fetch('/api/livekit-token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        roomCode: params.roomCode,
        publish: params.publish,
        displayName: params.displayName,
      }),
    });

    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      configured?: boolean;
      url?: string;
      token?: string;
      roomCode?: string;
      canPublish?: boolean;
      error?: string;
    };

    if (!resp.ok || !json.ok || !json.url || !json.token) {
      return {
        ok: false,
        configured: json.configured !== false,
        status: resp.status,
        error:
          json.error ||
          'Không thể kết nối máy chủ LiveKit lúc này. Vui lòng thử lại sau.',
      };
    }

    return {
      ok: true,
      url: json.url,
      token: json.token,
      roomCode: json.roomCode || params.roomCode,
      canPublish: Boolean(json.canPublish),
    };
  } catch {
    return {
      ok: false,
      configured: true,
      status: 0,
      error: 'Mất kết nối mạng khi yêu cầu phiên LiveKit.',
    };
  }
}
