import crypto from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canSendChatMessage,
  evaluateLiveKitMediaAccess,
  LIVEKIT_IDLE_DISCONNECT_MS,
  LIVEKIT_LOW_BANDWIDTH_VIDEO,
  MAX_ROOM_CHAT_LENGTH,
  sanitizeRoomChatMessage,
  shouldStayConnectedToLiveKit,
} from '../livekitOnDemand';
import {
  loadRoomNotes,
  MAX_ACTIVE_USER_ROOMS,
  OFFICIAL_FOCUS_ROOMS_DEFAULT,
  removeRoomNote,
  upsertRoomNote,
  validateCreateRoomInput,
} from '../../services/focusRoomsService';
import { calculateSharedFocusPoints } from '../focusPod';
import { claimFocusSessionOnce } from '../focusSessionPersistence';
import { signLiveKitAccessToken } from '../../../api/livekit-token';

function installMemoryStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  });
}

describe('V12 LiveKit On-Demand Focus Rooms (Zero Wasted Free Minutes)', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('stays disconnected (0 LiveKit minutes) by default and only connects when publishing or viewer opts in', () => {
    // Default entering room -> 0 minutes
    expect(
      shouldStayConnectedToLiveKit({
        selfCamOn: false,
        selfMicOn: false,
        viewerOptedIn: false,
        activeRemoteMediaCount: 0,
      })
    ).toBe(false);

    // Remote peers have Cam on, but silent user did NOT tap "Xem trực tiếp" -> STILL 0 minutes!
    expect(
      shouldStayConnectedToLiveKit({
        selfCamOn: false,
        selfMicOn: false,
        viewerOptedIn: false,
        activeRemoteMediaCount: 3,
      })
    ).toBe(false);

    // User taps "Xem trực tiếp" while remote peer has Cam on -> connects
    expect(
      shouldStayConnectedToLiveKit({
        selfCamOn: false,
        selfMicOn: false,
        viewerOptedIn: true,
        activeRemoteMediaCount: 1,
      })
    ).toBe(true);

    // Last remote peer turns Cam/Mic OFF -> returns false so 15s auto-disconnect triggers!
    expect(
      shouldStayConnectedToLiveKit({
        selfCamOn: false,
        selfMicOn: false,
        viewerOptedIn: true,
        activeRemoteMediaCount: 0,
      })
    ).toBe(false);

    // User turns own Cam or Mic ON -> connects
    expect(
      shouldStayConnectedToLiveKit({
        selfCamOn: true,
        selfMicOn: false,
        viewerOptedIn: false,
        activeRemoteMediaCount: 0,
      })
    ).toBe(true);

    expect(LIVEKIT_IDLE_DISCONNECT_MS).toBeGreaterThanOrEqual(15_000);
    expect(LIVEKIT_LOW_BANDWIDTH_VIDEO.height).toBeLessThanOrEqual(480);
    expect(LIVEKIT_LOW_BANDWIDTH_VIDEO.frameRate).toBeLessThanOrEqual(15);
  });

  it('blocks Guest Mode and Invisible status from opening LiveKit media sessions', () => {
    const guestRes = evaluateLiveKitMediaAccess({
      isGuest: true,
      presenceStatus: 'online',
    });
    expect(guestRes.allowed).toBe(false);
    if (!guestRes.allowed) expect(guestRes.reason).toBe('guest_blocked');

    const invRes = evaluateLiveKitMediaAccess({
      isGuest: false,
      presenceStatus: 'invisible',
    });
    expect(invRes.allowed).toBe(false);
    if (!invRes.allowed) expect(invRes.reason).toBe('invisible_blocked');

    expect(
      evaluateLiveKitMediaAccess({
        isGuest: false,
        presenceStatus: 'online',
      })
    ).toEqual({ allowed: true });
  });

  it('mints verifiable HS256 LiveKit JWT grants with exact room and publish permissions', () => {
    const secret = 'test_livekit_secret_key_123456';
    const token = signLiveKitAccessToken({
      apiKey: 'APIkeyTest',
      apiSecret: secret,
      identity: 'user_abc',
      name: 'Minh Nguyen',
      roomCode: 'POD-GLIMMER01',
      canPublish: true,
      ttlSeconds: 1800,
      nowSec: 1_766_700_000,
    });

    const parts = token.split('.');
    expect(parts).toHaveLength(3);

    // Verify HMAC-SHA256 signature matches LiveKit specification
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${parts[0]}.${parts[1]}`)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
    expect(parts[2]).toBe(expectedSig);

    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      iss: string;
      sub: string;
      video: { room: string; roomJoin: boolean; canPublish: boolean; canSubscribe: boolean };
    };
    expect(payload.iss).toBe('APIkeyTest');
    expect(payload.sub).toBe('user_abc');
    expect(payload.video.room).toBe('POD-GLIMMER01');
    expect(payload.video.roomJoin).toBe(true);
    expect(payload.video.canPublish).toBe(true);
    expect(payload.video.canSubscribe).toBe(true);
  });

  it('enforces max 5 active rooms per regular user while exempting Admins, and ships 6 GenZ-to-Classic official rooms', () => {
    expect(OFFICIAL_FOCUS_ROOMS_DEFAULT).toHaveLength(6);
    expect(OFFICIAL_FOCUS_ROOMS_DEFAULT.map((r) => r.vibeId)).toEqual([
      'rain-cafe',
      'night-library',
      'midnight-genz',
      'ocean-morning',
      'snow-cabin',
      'zen-moon',
    ]);

    const ok4 = validateCreateRoomInput(
      {
        name: 'Phòng ôn thi giữa kỳ',
        vibeId: 'midnight-genz',
        focusMinutes: 50,
        breakMinutes: 10,
        visibility: 'public',
      },
      MAX_ACTIVE_USER_ROOMS - 1,
      false
    );
    expect(ok4.ok).toBe(true);

    const blocked5 = validateCreateRoomInput(
      {
        name: 'Phòng thứ 6 vượt giới hạn',
        vibeId: 'rain-cafe',
        focusMinutes: 50,
        breakMinutes: 10,
        visibility: 'public',
      },
      MAX_ACTIVE_USER_ROOMS,
      false
    );
    expect(blocked5.ok).toBe(false);

    // Admin is exempt from 5-room limit
    const adminAllowed = validateCreateRoomInput(
      {
        name: 'Phòng chính thức mới',
        vibeId: 'zen-moon',
        focusMinutes: 90,
        breakMinutes: 20,
        visibility: 'public',
        isOfficial: true,
      },
      10,
      true
    );
    expect(adminAllowed.ok).toBe(true);
  });

  it('sanitizes room chat messages and throttles rapid spam bursts', () => {
    expect(sanitizeRoomChatMessage('   Cố lên \n\t cả phòng!   ')).toBe('Cố lên cả phòng!');
    expect(sanitizeRoomChatMessage('a'.repeat(400)).length).toBe(MAX_ROOM_CHAT_LENGTH);
    expect(sanitizeRoomChatMessage('   ')).toBe('');

    expect(canSendChatMessage(0, 10_000)).toBe(true);
    expect(canSendChatMessage(10_000, 10_500)).toBe(false);
    expect(canSendChatMessage(10_000, 11_600)).toBe(true);
  });

  it('auto-saves Cloud Room Notes in-place without duplicates and prevents double focus-reward claims', () => {
    const first = upsertRoomNote('u1', {
      roomCode: 'POD-GLIMMER01',
      roomName: 'Cà phê mưa',
      title: 'Tóm tắt chương 3',
      content: 'Định lý 1: ...',
      lessonTitle: 'Giải tích chương 3',
    });
    expect(first.allNotes).toHaveLength(1);

    // Auto-save updates same note ID without duplicating
    const updated = upsertRoomNote('u1', {
      id: first.note.id,
      roomCode: 'POD-GLIMMER01',
      roomName: 'Cà phê mưa',
      title: 'Tóm tắt chương 3',
      content: 'Định lý 1 + Bài tập mẫu',
      lessonTitle: 'Giải tích chương 3',
    });
    expect(updated.allNotes).toHaveLength(1);
    expect(loadRoomNotes('u1')[0].content).toBe('Định lý 1 + Bài tập mẫu');

    const afterDelete = removeRoomNote('u1', first.note.id);
    expect(afterDelete).toHaveLength(0);

    // Shared focus points scale with group size and claimFocusSessionOnce blocks double-claims
    const soloPts = calculateSharedFocusPoints(50, 1);
    const groupPts = calculateSharedFocusPoints(50, 3);
    expect(groupPts.totalPoints).toBeGreaterThan(soloPts.totalPoints);
    expect(claimFocusSessionOnce('u1', 'fs_room_unique_1')).toBe(true);
    expect(claimFocusSessionOnce('u1', 'fs_room_unique_1')).toBe(false);
  });
});
