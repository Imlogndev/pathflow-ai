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
