import type { FriendConnection, OnlinePresencePeer } from '../services/friendsService';

export type UserPresenceStatus = 'online' | 'busy' | 'away' | 'invisible';

export interface PresenceStatusMeta {
  id: UserPresenceStatus;
  label: string;
  dotClass: string;
  textClass: string;
  description?: string;
}

export const PRESENCE_STATUS_OPTIONS: PresenceStatusMeta[] = [
  {
    id: 'online',
    label: 'Trực tuyến',
    dotClass: 'bg-emerald-500',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'busy',
    label: 'Bận',
    dotClass: 'bg-rose-500',
    textClass: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'away',
    label: 'Vắng',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'invisible',
    label: 'Ẩn',
    dotClass: 'bg-zinc-400 dark:bg-zinc-500',
    textClass: 'text-zinc-500 dark:text-zinc-400',
    description: 'Chỉ áp dụng trên thiết bị này',
  },
];

export const PRESENCE_STATUS_PREFIX = 'pathflow_presence_status_v1_';
const PRESENCE_BC_NAME = 'pathflow_presence_status_bc_v1';

export function getPresenceStatusMeta(status: UserPresenceStatus): PresenceStatusMeta {
  return (
    PRESENCE_STATUS_OPTIONS.find((opt) => opt.id === status) ?? PRESENCE_STATUS_OPTIONS[0]
  );
}

export function isValidPresenceStatus(raw: unknown): raw is UserPresenceStatus {
  return raw === 'online' || raw === 'busy' || raw === 'away' || raw === 'invisible';
}

export function presenceStatusStorageKey(userId: string): string {
  return `${PRESENCE_STATUS_PREFIX}${userId}`;
}

export function loadUserPresenceStatus(userId: string | null | undefined): UserPresenceStatus {
  if (!userId || typeof localStorage === 'undefined') return 'online';
  try {
    const raw = localStorage.getItem(presenceStatusStorageKey(userId));
    return isValidPresenceStatus(raw) ? raw : 'online';
  } catch {
    return 'online';
  }
}

export function saveUserPresenceStatus(userId: string, status: UserPresenceStatus): void {
  if (!userId) return;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(presenceStatusStorageKey(userId), status);
    }
  } catch {
    // ignore storage quota errors
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(PRESENCE_BC_NAME);
      bc.postMessage({ userId, status });
      bc.close();
    }
  } catch {
    // ignore BroadcastChannel errors in restricted contexts
  }
}

/**
 * Listens for presence status changes made in other open tabs (both `storage` event and `BroadcastChannel`).
 */
export function subscribePresenceStatusChanges(
  userId: string,
  onChange: (nextStatus: UserPresenceStatus) => void
): () => void {
  if (!userId || typeof window === 'undefined') return () => {};
  const key = presenceStatusStorageKey(userId);

  const handleStorage = (e: StorageEvent) => {
    if (e.key === key && isValidPresenceStatus(e.newValue)) {
      onChange(e.newValue);
    }
  };
  window.addEventListener('storage', handleStorage);

  let bc: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(PRESENCE_BC_NAME);
      bc.onmessage = (ev: MessageEvent) => {
        const msg = ev.data as { userId?: string; status?: unknown } | null;
        if (msg && msg.userId === userId && isValidPresenceStatus(msg.status)) {
          onChange(msg.status);
        }
      };
    }
  } catch {
    bc = null;
  }

  return () => {
    window.removeEventListener('storage', handleStorage);
    try {
      bc?.close();
    } catch {
      // ignore
    }
  };
}

/**
 * Counts ONLY real online users who are in the user's `friends` list (never strangers).
 * Always returns 0 in Guest Mode (Guest never joins public presence).
 */
export function countOnlineFriends(
  friends: FriendConnection[],
  onlinePeers: OnlinePresencePeer[],
  isGuest: boolean
): number {
  if (isGuest || friends.length === 0 || onlinePeers.length === 0) return 0;
  const onlineUsernames = new Set<string>();
  for (const peer of onlinePeers) {
    if (peer.presenceStatus === 'invisible') continue;
    const uname = peer.username?.trim().toLowerCase();
    if (uname) onlineUsernames.add(uname);
  }
  const matchedFriends = new Set<string>();
  for (const fr of friends) {
    const uname = fr.username?.trim().toLowerCase();
    if (uname && onlineUsernames.has(uname)) {
      matchedFriends.add(uname);
    }
  }
  return matchedFriends.size;
}
