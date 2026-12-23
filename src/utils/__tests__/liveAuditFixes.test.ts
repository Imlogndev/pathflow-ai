import { describe, expect, it } from 'vitest';
import {
  countGardenTreeTiers,
  resolveGardenSkyMode,
  FocusGardenTree,
} from '../focusGarden';
import { sanitizeAppUrl } from '../../config/appConfig';
import { shouldSubscribePresence, shouldUseCloudSync } from '../accounts';
import { GUEST_ACCOUNT_ID } from '../guestMode';
import {
  countRealUsersInRoom,
  reconcilePodMembers,
  FocusPodState,
  FocusPodMember,
} from '../focusPod';
import { UserAccount } from '../../types';

const guestAccount: UserAccount = {
  id: GUEST_ACCOUNT_ID,
  username: 'khach_trai_nghiem',
  displayName: 'Khách trải nghiệm',
  roleTitle: 'Người dùng mới',
  avatarColor: 'indigo',
  role: 'user',
  passwordHash: '',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const cloudAccount: UserAccount = {
  ...guestAccount,
  id: 'usr_real_123',
  username: 'minh_anh',
  displayName: 'Minh Anh',
};

describe('Live browser audit fixes — TDD regression suite', () => {
  it('Guest Mode must never report Cloud sync or subscribe to global presence', () => {
    expect(shouldUseCloudSync(true, guestAccount)).toBe(false);
    expect(shouldUseCloudSync(true, null)).toBe(false);
    expect(shouldUseCloudSync(false, cloudAccount)).toBe(false);
    expect(shouldUseCloudSync(true, cloudAccount)).toBe(true);

    expect(shouldSubscribePresence(guestAccount)).toBe(false);
    expect(shouldSubscribePresence(null)).toBe(false);
    expect(shouldSubscribePresence(cloudAccount)).toBe(true);
  });

  it('countGardenTreeTiers respects actual session duration so 25m trees are not miscounted as 90p+ rare', () => {
    const trees: FocusGardenTree[] = [
      { id: '1', title: 'Quick', minutes: 25, species: 'pine', plantedAt: '2026-12-22T00:00:00Z' },
      { id: '2', title: 'Med', minutes: 50, species: 'lotus', plantedAt: '2026-12-22T00:00:00Z' },
      { id: '3', title: 'Deep', minutes: 90, species: 'sakura', plantedAt: '2026-12-22T00:00:00Z' },
      { id: '4', title: 'DeepSprout', minutes: 90, species: 'sprout', plantedAt: '2026-12-22T00:00:00Z' },
    ];
    const counts = countGardenTreeTiers(trees);
    expect(counts).toEqual({ basic: 2, medium: 1, rare: 1 });
  });

  it('resolveGardenSkyMode forces starry night sky whenever a dark theme is active', () => {
    expect(resolveGardenSkyMode(14, true)).toBe('night');
    expect(resolveGardenSkyMode(10, true)).toBe('night');
    expect(resolveGardenSkyMode(14, false)).toBe('day');
    expect(resolveGardenSkyMode(17, false)).toBe('sunset');
    expect(resolveGardenSkyMode(21, false)).toBe('night');
    expect(resolveGardenSkyMode(4, false)).toBe('night');
  });

  it('sanitizeAppUrl trims whitespace and trailing slashes to prevent broken /delete-account URLs', () => {
    expect(sanitizeAppUrl('https://pathflower.vercel.app ')).toBe('https://pathflower.vercel.app');
    expect(sanitizeAppUrl('  https://pathflower.vercel.app///  ')).toBe('https://pathflower.vercel.app');
    expect(sanitizeAppUrl('')).toBe('https://pathflower.vercel.app');
  });

  it('reconcilePodMembers keeps member list aligned with live presence without losing sessionsDone', () => {
    const self: FocusPodMember = {
      id: 'u1',
      name: 'Minh',
      status: 'focusing',
      sessionsDone: 2,
      lastActiveAt: '2026-12-22T01:00:00Z',
    };
    const stale: FocusPodMember = {
      id: 'u_stale',
      name: 'Offline User',
      status: 'focusing',
      sessionsDone: 1,
      lastActiveAt: '2026-12-22T00:00:00Z',
    };
    const pod: FocusPodState = {
      code: 'POD-TEST01',
      name: 'Test Pod',
      durationMinutes: 50,
      groupStreakDays: 1,
      timerRunning: false,
      timerEndsAt: null,
      timerSecondsLeft: 3000,
      timerUpdatedAt: Date.now(),
      members: [self, stale],
      cheers: [],
    };

    const next = reconcilePodMembers(pod, self, [
      { id: 'u1', name: 'Minh', status: 'focusing', sessionsDone: 0, lastActiveAt: '2026-12-22T01:05:00Z' },
    ]);
    expect(next.members).toHaveLength(1);
    expect(next.members[0].id).toBe('u1');
    expect(next.members[0].sessionsDone).toBe(2);
  });

  it('countRealUsersInRoom counts deduplicated real users per roomCode, returns 0 when empty or Guest', () => {
    const peers = [
      { userId: 'u1', roomCode: 'POD-GLIMMER01' },
      { userId: 'u1', roomCode: 'pod-glimmer01' }, // duplicate across tabs
      { userId: 'u2', roomCode: 'POD-GLIMMER01' },
      { userId: 'u3', roomCode: 'POD-QUIET02' },
      { userId: 'u4' }, // online in lobby, not in a room
    ];

    // Deduplicated peers + currentUser already in peers
    expect(
      countRealUsersInRoom({
        roomCode: 'POD-GLIMMER01',
        onlinePeers: peers,
        currentUserId: 'u1',
        currentActiveRoomCode: 'POD-GLIMMER01',
        isGuest: false,
      })
    ).toBe(2);

    // Current user in room not yet echoed in peers still counts (+1)
    expect(
      countRealUsersInRoom({
        roomCode: 'POD-QUIET02',
        onlinePeers: peers,
        currentUserId: 'u9',
        currentActiveRoomCode: 'POD-QUIET02',
        isGuest: false,
      })
    ).toBe(2);

    // Empty room returns 0 (never fake numbers)
    expect(
      countRealUsersInRoom({
        roomCode: 'POD-OCEAN03',
        onlinePeers: peers,
        currentUserId: 'u1',
        currentActiveRoomCode: null,
        isGuest: false,
      })
    ).toBe(0);

    // Guest mode never exposes real online peer count
    expect(
      countRealUsersInRoom({
        roomCode: 'POD-GLIMMER01',
        onlinePeers: peers,
        currentUserId: GUEST_ACCOUNT_ID,
        currentActiveRoomCode: null,
        isGuest: true,
      })
    ).toBe(0);
  });
});
