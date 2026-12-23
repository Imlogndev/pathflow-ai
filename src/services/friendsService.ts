import { AccentColor, UserAccount } from '../types';
import { supabase } from './supabaseClient';

export interface FriendConnection {
  username: string;
  displayName: string;
  avatarColor: AccentColor;
  addedAt: string;
}

export interface OnlinePresencePeer {
  userId: string;
  username: string;
  displayName: string;
  avatarColor: AccentColor;
  status: 'online' | 'studying';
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
  avatarColor: AccentColor = 'indigo'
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

export function countLiveUsersByRoom(
  peers: OnlinePresencePeer[],
  selfRoomCode?: string | null
): Record<string, number> {
  const counts: Record<string, number> = {};
  const seenUsersByRoom = new Map<string, Set<string>>();

  for (const peer of peers) {
    const code = peer.roomCode?.trim().toUpperCase();
    if (!code) continue;
    let bucket = seenUsersByRoom.get(code);
    if (!bucket) {
      bucket = new Set<string>();
      seenUsersByRoom.set(code, bucket);
    }
    bucket.add(peer.userId || peer.username);
  }

  for (const [code, users] of seenUsersByRoom.entries()) {
    counts[code] = users.size;
  }

  const normalizedSelf = selfRoomCode?.trim().toUpperCase();
  if (normalizedSelf) {
    counts[normalizedSelf] = (counts[normalizedSelf] ?? 0) + 1;
  }

  return counts;
}

export function subscribeGlobalPresence(
  account: UserAccount,
  studyContext: { roomCode?: string; roomName?: string } | null,
  onPeersUpdated: (peers: OnlinePresencePeer[]) => void
): () => void {
  if (!supabase) {
    onPeersUpdated([]);
    return () => {};
  }

  let cancelled = false;
  const channel = supabase.channel('pathflow-global-presence', {
    config: {
      presence: { key: account.id },
    },
  });

  const extractPeers = () => {
    if (cancelled) return;
    const state = channel.presenceState();
    const list: OnlinePresencePeer[] = [];
    for (const entries of Object.values(state)) {
      if (!Array.isArray(entries) || entries.length === 0) continue;
      // Prefer any tab actively studying in a Focus Room over idle Overview tab
      const entry =
        (entries.find((e) => Boolean((e as Record<string, unknown>)?.roomCode)) as
          | Record<string, unknown>
          | undefined) ?? (entries[0] as Record<string, unknown>);
      if (!entry || typeof entry.username !== 'string') continue;
      if (entry.userId === account.id) continue;
      list.push({
        userId: String(entry.userId || entry.username),
        username: normalizeFriendUsername(String(entry.username)),
        displayName: String(entry.displayName || entry.username),
        avatarColor: (entry.avatarColor as AccentColor) || 'indigo',
        status: entry.roomCode ? 'studying' : 'online',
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
      try {
        await channel.track({
          userId: account.id,
          username: normalizeFriendUsername(account.username),
          displayName: account.displayName,
          avatarColor: account.avatarColor,
          roomCode: studyContext?.roomCode || null,
          roomName: studyContext?.roomName || null,
          lastSeenAt: new Date().toISOString(),
        });
      } catch {
        // ignore
      }
    }
  });

  return () => {
    cancelled = true;
    try {
      supabase?.removeChannel(channel);
    } catch {
      // ignore
    }
  };
}
