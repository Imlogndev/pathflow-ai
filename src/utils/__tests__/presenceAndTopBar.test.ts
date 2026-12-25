import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  countOnlineFriends,
  getPresenceStatusMeta,
  loadUserPresenceStatus,
  presenceStatusStorageKey,
  saveUserPresenceStatus,
  subscribePresenceStatusChanges,
  UserPresenceStatus,
} from '../presenceStatus';
import type { FriendConnection, OnlinePresencePeer } from '../../services/friendsService';
import type { UserAccount } from '../../types';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  vi.stubGlobal('localStorage', mockStorage);
}

describe('Batch 1: Presence Status & Friends Counting', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('counts ONLY online friends (filters out strangers, invisible peers, and returns 0 in Guest Mode)', () => {
    const friends: FriendConnection[] = [
      { username: 'minhanh', displayName: 'Minh Anh', avatarColor: 'indigo', addedAt: '2026-12-01' },
      { username: 'hoangnam', displayName: 'Hoàng Nam', avatarColor: 'emerald', addedAt: '2026-12-01' },
      { username: 'offlinefriend', displayName: 'Offline', avatarColor: 'amber', addedAt: '2026-12-01' },
    ];

    const onlinePeers: OnlinePresencePeer[] = [
      {
        userId: 'u1',
        username: 'minhanh',
        displayName: 'Minh Anh',
        avatarColor: 'indigo',
        status: 'online',
        presenceStatus: 'online',
        lastSeenAt: '2026-12-25T10:00:00Z',
      },
      {
        userId: 'u2',
        username: 'hoangnam',
        displayName: 'Hoàng Nam',
        avatarColor: 'emerald',
        status: 'online',
        presenceStatus: 'busy',
        lastSeenAt: '2026-12-25T10:00:00Z',
      },
      {
        userId: 'u_stranger_1',
        username: 'stranger_a',
        displayName: 'Người lạ A',
        avatarColor: 'rose',
        status: 'online',
        presenceStatus: 'online',
        lastSeenAt: '2026-12-25T10:00:00Z',
      },
      {
        userId: 'u_stranger_2',
        username: 'stranger_b',
        displayName: 'Người lạ B',
        avatarColor: 'sky',
        status: 'studying',
        presenceStatus: 'away',
        roomCode: 'POD-GLIMMER01',
        lastSeenAt: '2026-12-25T10:00:00Z',
      },
    ];

    // Normal logged-in user: only 2 friends counted (strangers excluded!)
    expect(countOnlineFriends(friends, onlinePeers, false)).toBe(2);

    // If one friend is marked invisible, exclude them
    const withInvisible: OnlinePresencePeer[] = [
      onlinePeers[0],
      { ...onlinePeers[1], presenceStatus: 'invisible' },
      onlinePeers[2],
    ];
    expect(countOnlineFriends(friends, withInvisible, false)).toBe(1);

    // Guest Mode: ALWAYS 0 even if peers exist
    expect(countOnlineFriends(friends, onlinePeers, true)).toBe(0);
  });

  it('persists presence status across reloads, defaults to online, and includes device-only note for invisible', () => {
    const uid = 'qa_presence_user';
    expect(loadUserPresenceStatus(uid)).toBe('online');

    const statuses: UserPresenceStatus[] = ['busy', 'away', 'invisible', 'online'];
    for (const s of statuses) {
      saveUserPresenceStatus(uid, s);
      expect(loadUserPresenceStatus(uid)).toBe(s);
    }

    // Invalid value falls back to online
    localStorage.setItem(presenceStatusStorageKey(uid), 'invalid_val');
    expect(loadUserPresenceStatus(uid)).toBe('online');

    // Mandatory device-only note for invisible
    expect(getPresenceStatusMeta('invisible').description).toBe('Chỉ áp dụng trên thiết bị này');
  });

  it('syncs presence status across tabs via storage event listener', () => {
    const uid = 'qa_multitab_user';
    const listeners: Record<string, ((ev: unknown) => void)[]> = {};
    vi.stubGlobal('window', {
      addEventListener: (type: string, fn: (ev: unknown) => void) => {
        listeners[type] = listeners[type] || [];
        listeners[type].push(fn);
      },
      removeEventListener: (type: string, fn: (ev: unknown) => void) => {
        listeners[type] = (listeners[type] || []).filter((f) => f !== fn);
      },
    });

    const received: UserPresenceStatus[] = [];
    const unsub = subscribePresenceStatusChanges(uid, (next) => received.push(next));

    // Simulate another tab updating localStorage to 'invisible'
    for (const fn of listeners['storage'] || []) {
      fn({ key: presenceStatusStorageKey(uid), newValue: 'invisible' });
    }
    expect(received).toEqual(['invisible']);

    // Unrelated key ignored
    for (const fn of listeners['storage'] || []) {
      fn({ key: 'some_other_key', newValue: 'busy' });
    }
    expect(received).toEqual(['invisible']);

    unsub();
    expect((listeners['storage'] || []).length).toBe(0);
    vi.unstubAllGlobals();
  });

  it('calls channel.untrack() immediately when switching to invisible and tracks again when returning online/busy', async () => {
    vi.resetModules();
    const trackMock = vi.fn().mockResolvedValue('ok');
    const untrackMock = vi.fn().mockResolvedValue('ok');
    const removeChannelMock = vi.fn();

    const fakeChannel = {
      on: vi.fn().mockReturnThis(),
      presenceState: vi.fn().mockReturnValue({}),
      track: trackMock,
      untrack: untrackMock,
      subscribe: vi.fn((cb: (status: string) => void) => {
        cb('SUBSCRIBED');
        return fakeChannel;
      }),
    };

    vi.doMock('../../services/supabaseClient', () => ({
      supabase: {
        channel: vi.fn().mockReturnValue(fakeChannel),
        removeChannel: removeChannelMock,
      },
    }));

    const { subscribeGlobalPresence } = await import('../../services/friendsService');

    const account: UserAccount = {
      id: 'qa_untrack_uid',
      username: 'qa_untrack',
      displayName: 'QA Untrack',
      roleTitle: 'Sinh viên',
      avatarColor: 'indigo',
      passwordHash: '',
      role: 'user',
      createdAt: '2026-12-25T00:00:00Z',
    };

    const handle = subscribeGlobalPresence(account, null, () => {}, 'online');
    await Promise.resolve();
    expect(trackMock).toHaveBeenCalledTimes(1);
    expect(trackMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ presenceStatus: 'online' })
    );

    // Switch to invisible -> MUST call untrack() immediately!
    await handle.updatePresence('invisible', null);
    expect(untrackMock).toHaveBeenCalledTimes(1);

    // Switch back to busy -> tracks with presenceStatus: 'busy'
    await handle.updatePresence('busy', null);
    expect(trackMock).toHaveBeenCalledTimes(2);
    expect(trackMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ presenceStatus: 'busy' })
    );

    handle.unsubscribe();
    expect(removeChannelMock).toHaveBeenCalledTimes(1);
    vi.doUnmock('../../services/supabaseClient');
  });

  it('picks the newest lastSeenAt presence entry when a peer has multiple tabs/entries', async () => {
    vi.resetModules();
    let syncCallback: (() => void) | null = null;
    const fakeChannel = {
      on: vi.fn((_type: string, filter: { event?: string }, cb: () => void) => {
        if (filter?.event === 'sync') syncCallback = cb;
        return fakeChannel;
      }),
      presenceState: vi.fn().mockReturnValue({
        peer_uid_1: [
          {
            userId: 'peer_uid_1',
            username: 'minhanh',
            displayName: 'Minh Anh',
            avatarColor: 'indigo',
            presenceStatus: 'online',
            lastSeenAt: '2026-12-25T10:00:00.000Z',
          },
          {
            userId: 'peer_uid_1',
            username: 'minhanh',
            displayName: 'Minh Anh',
            avatarColor: 'indigo',
            presenceStatus: 'busy',
            lastSeenAt: '2026-12-25T10:05:00.000Z',
          },
        ],
      }),
      track: vi.fn().mockResolvedValue('ok'),
      untrack: vi.fn().mockResolvedValue('ok'),
      subscribe: vi.fn((cb: (status: string) => void) => {
        cb('SUBSCRIBED');
        return fakeChannel;
      }),
    };

    vi.doMock('../../services/supabaseClient', () => ({
      supabase: {
        channel: vi.fn().mockReturnValue(fakeChannel),
        removeChannel: vi.fn(),
      },
    }));

    const { subscribeGlobalPresence } = await import('../../services/friendsService');
    const peersSnapshots: OnlinePresencePeer[][] = [];
    const account: UserAccount = {
      id: 'me_uid',
      username: 'me',
      displayName: 'Me',
      roleTitle: 'Sinh viên',
      avatarColor: 'emerald',
      passwordHash: '',
      role: 'user',
      createdAt: '2026-12-25T00:00:00Z',
    };

    const handle = subscribeGlobalPresence(account, null, (peers) => peersSnapshots.push(peers));
    expect(syncCallback).not.toBeNull();
    syncCallback!();

    expect(peersSnapshots.length).toBe(1);
    expect(peersSnapshots[0][0].presenceStatus).toBe('busy');

    handle.unsubscribe();
    vi.doUnmock('../../services/supabaseClient');
  });
});
