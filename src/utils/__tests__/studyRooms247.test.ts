import { describe, expect, it } from 'vitest';
import {
  computeActiveRoomVisibleCount,
  getSharedRoomClockState,
  resolveStudyRoom247,
  ROOM_CHEER_EMOJIS,
  STUDY_ROOMS_247,
} from '../studyRooms247';
import { countRealUsersInRoom } from '../focusPod';
import { AMBIENT_CHANNELS, AmbientSoundEngine } from '../ambientAudio';

describe('Batch 4 — 24/7 Quiet Study Rooms', () => {
  it('defines exactly 4 quiet 24/7 rooms with original procedural audio and zero YouTube/external URLs', () => {
    expect(STUDY_ROOMS_247).toHaveLength(4);
    expect(STUDY_ROOMS_247.map((r) => r.name)).toEqual([
      'Cà phê mưa',
      'Thư viện đêm',
      'Sáng bên biển',
      'Phòng tuyết',
    ]);

    const codes = new Set(STUDY_ROOMS_247.map((r) => r.code));
    expect(codes.size).toBe(4);

    // Ensure no external URL or YouTube reference exists in room definitions
    const serialized = JSON.stringify(STUDY_ROOMS_247);
    expect(serialized).not.toMatch(/youtube|youtu\.be|http:\/\/|https:\/\//i);
  });

  it('resolves both new 24/7 room codes and legacy room aliases safely', () => {
    expect(resolveStudyRoom247('POD-GLIMMER01')?.name).toBe('Cà phê mưa');
    expect(resolveStudyRoom247('POD-NIGHTLIB')?.name).toBe('Thư viện đêm');
    expect(resolveStudyRoom247('POD-OCEAN03')?.name).toBe('Sáng bên biển');
    expect(resolveStudyRoom247('POD-SNOW04')?.name).toBe('Phòng tuyết');
    // Legacy links continue working cleanly
    expect(resolveStudyRoom247('POD-QUIET02')?.name).toBe('Thư viện đêm');
    expect(resolveStudyRoom247('POD-ZEN04')?.name).toBe('Thư viện đêm');
    expect(resolveStudyRoom247('POD-MIDNIGHT05')?.name).toBe('Cà phê mưa');
    expect(resolveStudyRoom247('UNKNOWN-999')).toBeNull();
  });

  it('synchronizes the 24/7 shared clock deterministically across users from UTC timestamp', () => {
    const rainCafe = STUDY_ROOMS_247[0]; // 50/10 = 60m cycle
    const baseHourMs = Date.UTC(2026, 11, 25, 14, 0, 0);

    // Start of hour -> 50:00 focus
    const startA = getSharedRoomClockState(rainCafe, baseHourMs);
    const startB = getSharedRoomClockState(rainCafe, baseHourMs);
    expect(startA).toEqual(startB);
    expect(startA.phase).toBe('focus');
    expect(startA.mm).toBe('50');
    expect(startA.ss).toBe('00');

    // 35m 15s into hour -> 14:45 left in focus
    const mid = getSharedRoomClockState(rainCafe, baseHourMs + (35 * 60 + 15) * 1000);
    expect(mid.phase).toBe('focus');
    expect(mid.mm).toBe('14');
    expect(mid.ss).toBe('45');

    // 50m into hour -> switches cleanly to 10:00 break
    const brk = getSharedRoomClockState(rainCafe, baseHourMs + 50 * 60 * 1000);
    expect(brk.phase).toBe('break');
    expect(brk.mm).toBe('10');
    expect(brk.ss).toBe('00');

    // 25/5 room (Sáng bên biển) -> 30m cycle
    const ocean = STUDY_ROOMS_247[2];
    const oceanFocusEnd = getSharedRoomClockState(ocean, baseHourMs + (24 * 60 + 59) * 1000);
    expect(oceanFocusEnd.phase).toBe('focus');
    expect(oceanFocusEnd.mm).toBe('00');
    expect(oceanFocusEnd.ss).toBe('01');

    const oceanBreak = getSharedRoomClockState(ocean, baseHourMs + 25 * 60 * 1000);
    expect(oceanBreak.phase).toBe('break');
    expect(oceanBreak.mm).toBe('05');
    expect(oceanBreak.ss).toBe('00');

    const oceanNextCycle = getSharedRoomClockState(ocean, baseHourMs + 30 * 60 * 1000);
    expect(oceanNextCycle.phase).toBe('focus');
    expect(oceanNextCycle.cycleIndex).toBe(oceanBreak.cycleIndex + 1);
  });

  it('counts only real unique online users per 24/7 room and returns 0 in Guest Mode', () => {
    const peers = [
      { userId: 'u1', roomCode: 'POD-GLIMMER01' },
      { userId: 'u1', roomCode: 'POD-GLIMMER01' }, // duplicate session
      { userId: 'u2', roomCode: 'POD-GLIMMER01' },
      { userId: 'u3', roomCode: 'POD-SNOW04' },
    ];

    expect(
      countRealUsersInRoom({
        roomCode: 'POD-GLIMMER01',
        onlinePeers: peers,
        isGuest: false,
      })
    ).toBe(2);

    expect(
      countRealUsersInRoom({
        roomCode: 'POD-NIGHTLIB',
        onlinePeers: peers,
        isGuest: false,
      })
    ).toBe(0);

    // Guest mode never leaks public presence count
    expect(
      countRealUsersInRoom({
        roomCode: 'POD-GLIMMER01',
        onlinePeers: peers,
        isGuest: true,
      })
    ).toBe(0);
  });

  it('supports new procedural library & snow audio channels while preserving legacy AMBIENT_CHANNELS', () => {
    expect(AMBIENT_CHANNELS.map((c) => c.id)).toEqual(['rain', 'brown', 'alpha40', 'cafe']);
    const engine = new AmbientSoundEngine();
    expect(() => engine.setChannelVolume('library', 0.5)).not.toThrow();
    expect(() => engine.setChannelVolume('snow', 0.5)).not.toThrow();
    expect(() => engine.stopAll()).not.toThrow();
    expect(() => engine.dispose()).not.toThrow();
  });

  it('exposes 5 preset emoji cheers for quiet non-chat encouragement', () => {
    expect(ROOM_CHEER_EMOJIS).toHaveLength(5);
    expect(ROOM_CHEER_EMOJIS.every((c) => c.emoji.length > 0 && c.label.length > 0)).toBe(true);
  });

  it('computes active room visible learner count accurately for Guest, Invisible, and Online states', () => {
    expect(
      computeActiveRoomVisibleCount({
        isGuest: true,
        isInvisible: false,
        currentUserId: 'guest',
        liveMemberIds: ['u1', 'u2'],
      })
    ).toBe(0);

    expect(
      computeActiveRoomVisibleCount({
        isGuest: false,
        isInvisible: true,
        currentUserId: 'me',
        liveMemberIds: ['me'],
      })
    ).toBe(0);

    expect(
      computeActiveRoomVisibleCount({
        isGuest: false,
        isInvisible: true,
        currentUserId: 'me',
        liveMemberIds: ['me', 'friend1'],
      })
    ).toBe(1);

    expect(
      computeActiveRoomVisibleCount({
        isGuest: false,
        isInvisible: false,
        currentUserId: 'me',
        liveMemberIds: [],
      })
    ).toBe(1);
  });
});
