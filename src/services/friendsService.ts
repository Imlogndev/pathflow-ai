import { AccentColor, UserAccount } from '../types';
import { isValidPresenceStatus, UserPresenceStatus } from '../utils/presenceStatus';
import { isValidAvatarDataUrl } from '../utils/avatarUpload';
import { supabase } from './supabaseClient';

export interface FriendConnection {
  username: string;
  displayName: string;
  avatarColor: AccentColor;
  avatarUrl?: string;
  addedAt: string;
  /** Present for accepted Cloud 2-way friendships (used to unfriend both sides) */
  requestId?: string;
  peerUserId?: string;
}

export interface FriendRequestRecord {
  requestId: string;
  peerUserId: string;
  peerUsername: string;
  peerDisplayName: string;
  peerAvatarColor: AccentColor;
  peerAvatarUrl?: string;
  direction: 'incoming' | 'outgoing';
  status: 'pending' | 'accepted';
  createdAt: string;
  updatedAt: string;
}

export interface FriendGraphSnapshot {
  accepted: FriendConnection[];
  incomingPending: FriendRequestRecord[];
  outgoingPending: FriendRequestRecord[];
}

export interface OnlinePresencePeer {
  userId: string;
  username: string;
  displayName: string;
  avatarColor: AccentColor;
  avatarUrl?: string;
  status: 'online' | 'studying';
  presenceStatus?: UserPresenceStatus;
  roomCode?: string;
  roomName?: string;
  lastSeenAt: string;
}

const FRIENDS_STORAGE_PREFIX = 'pathflow_friends_v1_';
const PENDING_FRIEND_KEY = 'pathflow_pending_friend_username';

export function normalizeFriendUsername(raw: string): string {
  const trimmed = raw.trim();
  const urlMatch = trimmed.match(/friend=([a-zA-Z0-9._-]{2,32})/i);
  const candidate = (urlMatch ? urlMatch[1] : trimmed)
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
  return candidate.slice(0, 32);
}

export function buildFriendInviteUrl(username: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://pathflower.vercel.app';
  return `${origin}/?friend=${encodeURIComponent(normalizeFriendUsername(username))}`;
}

export function extractFriendInviteFromWindow(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('friend');
  const clean = raw ? normalizeFriendUsername(raw) : '';
  if (clean.length >= 2) {
    try {
      sessionStorage.setItem(PENDING_FRIEND_KEY, clean);
    } catch {
      // ignore
    }
    return clean;
  }
  try {
    const saved = sessionStorage.getItem(PENDING_FRIEND_KEY);
    return saved && saved.length >= 2 ? saved : null;
  } catch {
    return null;
  }
}

export function clearPendingFriendInvite(): void {
  try {
    sessionStorage.removeItem(PENDING_FRIEND_KEY);
  } catch {
    // ignore
  }
}

export function loadFriendsList(userId: string): FriendConnection[] {
  try {
    const raw = localStorage.getItem(`${FRIENDS_STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FriendConnection[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFriendsList(userId: string, friends: FriendConnection[]): void {
  try {
    localStorage.setItem(`${FRIENDS_STORAGE_PREFIX}${userId}`, JSON.stringify(friends.slice(0, 100)));
  } catch {
    // ignore
  }
}

export function addFriendConnection(
  userId: string,
  myUsername: string,
  input: string,
  displayNameOverride?: string,
  avatarColor: AccentColor = 'indigo',
  avatarUrl?: string
): { ok: true; friends: FriendConnection[]; added: FriendConnection } | { ok: false; error: string } {
  const clean = normalizeFriendUsername(input);
  if (clean.length < 2) {
    return { ok: false, error: 'Tên tài khoản hoặc link kết bạn chưa hợp lệ.' };
  }
  if (clean === normalizeFriendUsername(myUsername)) {
    return { ok: false, error: 'Bạn không thể tự kết bạn với chính mình.' };
  }
  const existing = loadFriendsList(userId);
  const already = existing.find((f) => f.username === clean);
  if (already) {
    return { ok: false, error: `@${clean} đã có trong danh sách bạn bè của bạn.` };
  }

  const added: FriendConnection = {
    username: clean,
    displayName: displayNameOverride?.trim() || clean,
    avatarColor,
    avatarUrl: isValidAvatarDataUrl(avatarUrl) ? avatarUrl : undefined,
    addedAt: new Date().toISOString(),
  };
  const next = [added, ...existing];
  saveFriendsList(userId, next);
  return { ok: true, friends: next, added };
}

export function removeFriendConnection(userId: string, username: string): FriendConnection[] {
  const clean = normalizeFriendUsername(username);
  const next = loadFriendsList(userId).filter((f) => f.username !== clean);
  saveFriendsList(userId, next);
  return next;
}

function normalizeFriendColor(raw: unknown): AccentColor {
  const allowed: AccentColor[] = ['indigo', 'emerald', 'sky', 'violet', 'amber', 'rose'];
  return allowed.includes(raw as AccentColor) ? (raw as AccentColor) : 'indigo';
}

/**
 * Pure helper: ONLY `status === 'accepted'` rows count as real mutual friends.
 * Pending rows are split cleanly into incoming (to accept/decline) and outgoing (waiting).
 */
export function partitionFriendConnections(
  rows: FriendRequestRecord[]
): FriendGraphSnapshot {
  const accepted: FriendConnection[] = [];
  const incomingPending: FriendRequestRecord[] = [];
  const outgoingPending: FriendRequestRecord[] = [];

  for (const row of rows) {
    if (row.status === 'accepted') {
      accepted.push({
        requestId: row.requestId,
        peerUserId: row.peerUserId,
        username: normalizeFriendUsername(row.peerUsername),
        displayName: row.peerDisplayName || row.peerUsername,
        avatarColor: normalizeFriendColor(row.peerAvatarColor),
        avatarUrl: isValidAvatarDataUrl(row.peerAvatarUrl) ? row.peerAvatarUrl : undefined,
        addedAt: row.updatedAt || row.createdAt,
      });
    } else if (row.status === 'pending') {
      if (row.direction === 'incoming') incomingPending.push(row);
      else outgoingPending.push(row);
    }
  }

  return { accepted, incomingPending, outgoingPending };
}

export async function fetchCloudFriendGraph(): Promise<FriendGraphSnapshot | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('list_my_friend_connections');
  if (error || !Array.isArray(data)) {
    return null;
  }

  const normalized: FriendRequestRecord[] = (data as Record<string, unknown>[]).map((r) => ({
    requestId: String(r.request_id ?? ''),
    peerUserId: String(r.peer_user_id ?? ''),
    peerUsername: normalizeFriendUsername(String(r.peer_username ?? '')),
    peerDisplayName: String(r.peer_display_name ?? r.peer_username ?? 'Thành viên'),
    peerAvatarColor: normalizeFriendColor(r.peer_avatar_color),
    peerAvatarUrl: isValidAvatarDataUrl(r.peer_avatar_url as string | undefined)
      ? String(r.peer_avatar_url)
      : undefined,
    direction: r.direction === 'incoming' ? 'incoming' : 'outgoing',
    status: r.status === 'accepted' ? 'accepted' : 'pending',
    createdAt: String(r.created_at ?? new Date().toISOString()),
    updatedAt: String(r.updated_at ?? r.created_at ?? new Date().toISOString()),
  }));

  return partitionFriendConnections(normalized);
}

export async function sendCloudFriendRequest(
  myUserId: string,
  myUsername: string,
  input: string
): Promise<
  | { ok: true; peerUsername: string; peerDisplayName: string }
  | { ok: false; error: string }
> {
  const clean = normalizeFriendUsername(input);
  if (clean.length < 2) {
    return { ok: false, error: 'Tên @username hoặc link kết bạn chưa hợp lệ.' };
  }
  if (clean === normalizeFriendUsername(myUsername)) {
    return { ok: false, error: 'Bạn không thể tự gửi lời mời kết bạn cho chính mình.' };
  }
  if (!supabase) {
    return { ok: false, error: 'Cần đăng nhập tài khoản Cloud để gửi lời mời kết bạn.' };
  }

  const { data: foundRows, error: lookupErr } = await supabase.rpc('find_user_by_username', {
    p_username: clean,
  });

  if (lookupErr) {
    return { ok: false, error: 'Không tìm được người dùng lúc này. Vui lòng thử lại sau.' };
  }

  const target = Array.isArray(foundRows)
    ? (foundRows[0] as {
        user_id?: string;
        username?: string;
        display_name?: string;
      } | undefined)
    : undefined;

  if (!target?.user_id) {
    return { ok: false, error: `Không tìm thấy tài khoản @${clean} trên PathFlow.` };
  }
  if (target.user_id === myUserId) {
    return { ok: false, error: 'Bạn không thể tự gửi lời mời kết bạn cho chính mình.' };
  }

  const { error: insertErr } = await supabase.from('friend_requests').insert({
    requester_id: myUserId,
    addressee_id: target.user_id,
    status: 'pending',
  });

  if (insertErr) {
    if (insertErr.code === '23505') {
      return {
        ok: false,
        error: `Đã có lời mời đang chờ hoặc đã là bạn bè với @${target.username || clean}.`,
      };
    }
    return { ok: false, error: 'Không thể gửi lời mời kết bạn lúc này.' };
  }

  return {
    ok: true,
    peerUsername: normalizeFriendUsername(target.username || clean),
    peerDisplayName: target.display_name || target.username || clean,
  };
}

export async function acceptCloudFriendRequest(
  requestId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !requestId) {
    return { ok: false, error: 'Không tìm thấy lời mời kết bạn.' };
  }
  const { data, error } = await supabase
    .from('friend_requests')
    .update({ status: 'accepted' })
    .eq('id', requestId)
    .eq('status', 'pending')
    .select('id');

  if (error || !Array.isArray(data) || data.length === 0) {
    return { ok: false, error: 'Không thể chấp nhận lời mời (có thể đã bị hủy hoặc không hợp lệ).' };
  }
  return { ok: true };
}

/**
 * Per user requirement: declining deletes the pending row so either side
 * can re-send a friend request later without hitting the unique pair index.
 */
export async function declineCloudFriendRequest(
  requestId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !requestId) {
    return { ok: false, error: 'Không tìm thấy lời mời kết bạn.' };
  }
  const { error } = await supabase.from('friend_requests').delete().eq('id', requestId);
  if (error) {
    return { ok: false, error: 'Không thể từ chối lời mời lúc này.' };
  }
  return { ok: true };
}

export async function cancelOrUnfriendCloud(
  requestId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !requestId) {
    return { ok: false, error: 'Không tìm thấy kết nối bạn bè.' };
  }
  const { error } = await supabase.from('friend_requests').delete().eq('id', requestId);
  if (error) {
    return { ok: false, error: 'Không thể hủy kết nối lúc này.' };
  }
  return { ok: true };
}

export interface GlobalPresenceHandle {
  updatePresence: (
    nextStatus: UserPresenceStatus,
    nextStudyContext: { roomCode?: string; roomName?: string } | null
  ) => Promise<void>;
  unsubscribe: () => void;
}

export function subscribeGlobalPresence(
  account: UserAccount,
  initialStudyContext: { roomCode?: string; roomName?: string } | null,
  onPeersUpdated: (peers: OnlinePresencePeer[]) => void,
  initialPresenceStatus: UserPresenceStatus = 'online'
): GlobalPresenceHandle {
  if (!supabase) {
    onPeersUpdated([]);
    return {
      updatePresence: async () => {},
      unsubscribe: () => {},
    };
  }

  let cancelled = false;
  let subscribed = false;
  let currentStatus: UserPresenceStatus = initialPresenceStatus;
  let currentContext = initialStudyContext;

  const channel = supabase.channel('pathflow-global-presence', {
    config: {
      presence: { key: account.id },
    },
  });

  const syncSelfPresence = async () => {
    if (cancelled || !subscribed) return;
    try {
      if (currentStatus === 'invisible') {
        await channel.untrack();
        return;
      }
      await channel.track({
        userId: account.id,
        username: normalizeFriendUsername(account.username),
        displayName: account.displayName,
        avatarColor: account.avatarColor,
        avatarUrl: isValidAvatarDataUrl(account.avatarUrl) ? account.avatarUrl : undefined,
        presenceStatus: currentStatus,
        roomCode: currentContext?.roomCode || null,
        roomName: currentContext?.roomName || null,
        lastSeenAt: new Date().toISOString(),
      });
    } catch {
      // ignore realtime transient errors
    }
  };

  const extractPeers = () => {
    if (cancelled) return;
    const state = channel.presenceState();
    const list: OnlinePresencePeer[] = [];
    for (const entries of Object.values(state)) {
      if (!Array.isArray(entries) || entries.length === 0) continue;
      // Sort newest lastSeenAt first so a newer status (e.g. busy/away) always wins over an older background tab
      const sortedEntries = [...(entries as Record<string, unknown>[])].sort((a, b) =>
        String(b?.lastSeenAt || '').localeCompare(String(a?.lastSeenAt || ''))
      );
      // Prefer any tab actively studying in a Focus Room over idle Overview tab
      const entry =
        sortedEntries.find((e) => Boolean(e?.roomCode)) ?? sortedEntries[0];
      if (!entry || typeof entry.username !== 'string') continue;
      if (entry.userId === account.id) continue;
      const peerPresence: UserPresenceStatus = isValidPresenceStatus(entry.presenceStatus)
        ? entry.presenceStatus
        : 'online';
      if (peerPresence === 'invisible') continue;
      list.push({
        userId: String(entry.userId || entry.username),
        username: normalizeFriendUsername(String(entry.username)),
        displayName: String(entry.displayName || entry.username),
        avatarColor: (entry.avatarColor as AccentColor) || 'indigo',
        avatarUrl: isValidAvatarDataUrl(entry.avatarUrl) ? entry.avatarUrl : undefined,
        status: entry.roomCode ? 'studying' : 'online',
        presenceStatus: peerPresence,
        roomCode: typeof entry.roomCode === 'string' ? entry.roomCode : undefined,
        roomName: typeof entry.roomName === 'string' ? entry.roomName : undefined,
        lastSeenAt: String(entry.lastSeenAt || new Date().toISOString()),
      });
    }
    onPeersUpdated(list);
  };

  channel.on('presence', { event: 'sync' }, extractPeers);
  channel.on('presence', { event: 'join' }, extractPeers);
  channel.on('presence', { event: 'leave' }, extractPeers);

  channel.subscribe(async (status) => {
    if (cancelled) return;
    if (status === 'SUBSCRIBED') {
      subscribed = true;
      await syncSelfPresence();
    }
  });

  return {
    updatePresence: async (nextStatus, nextStudyContext) => {
      currentStatus = nextStatus;
      currentContext = nextStudyContext;
      await syncSelfPresence();
    },
    unsubscribe: () => {
      cancelled = true;
      try {
        supabase?.removeChannel(channel);
      } catch {
        // ignore
      }
    },
  };
}
