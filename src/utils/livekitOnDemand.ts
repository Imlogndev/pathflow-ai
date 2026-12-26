import type { UserPresenceStatus } from './presenceStatus';

/** Grace period before auto-disconnecting LiveKit when the last user turns off Cam & Mic */
export const LIVEKIT_IDLE_DISCONNECT_MS = 15_000;

/** Lightweight study-room video profile to conserve 50GB/month free bandwidth & mobile battery */
export const LIVEKIT_LOW_BANDWIDTH_VIDEO = {
  width: 640,
  height: 360,
  frameRate: 15,
  maxBitrate: 350_000,
} as const;

export const MAX_ROOM_CHAT_LENGTH = 240;
export const ROOM_CHAT_COOLDOWN_MS = 1500;

export type LiveKitMediaGateResult =
  | { allowed: true }
  | { allowed: false; reason: 'guest_blocked' | 'invisible_blocked'; message: string };

/**
 * Enforces privacy & quota rules before connecting to LiveKit:
 * - Guest Mode is strictly blocked from burning LiveKit free-tier minutes.
 * - Invisible status warns user so their camera/voice never leaks their presence unexpectedly.
 */
export function evaluateLiveKitMediaAccess(params: {
  isGuest: boolean;
  presenceStatus: UserPresenceStatus;
}): LiveKitMediaGateResult {
  if (params.isGuest) {
    return {
      allowed: false,
      reason: 'guest_blocked',
      message: 'Hãy đăng nhập tài khoản miễn phí để bật hoặc xem Camera/Mic trong phòng học.',
    };
  }
  if (params.presenceStatus === 'invisible') {
    return {
      allowed: false,
      reason: 'invisible_blocked',
      message:
        'Bạn đang ở trạng thái Ẩn. Hãy chuyển sang Trực tuyến trước khi bật Camera/Mic cùng mọi người.',
    };
  }
  return { allowed: true };
}

/**
 * Pure On-Demand connection decision:
 * - Default on entering a room (cam=false, mic=false, viewerOptedIn=false) -> FALSE (0 LiveKit minutes).
 * - Connects ONLY if self publishes Cam/Mic OR user explicitly opted in to view active remote Cam/Mic.
 * - As soon as nobody in the room has Cam/Mic ON -> returns FALSE (starts 15s auto-disconnect timer).
 */
export function shouldStayConnectedToLiveKit(params: {
  selfCamOn: boolean;
  selfMicOn: boolean;
  viewerOptedIn: boolean;
  activeRemoteMediaCount: number;
}): boolean {
  if (params.selfCamOn || params.selfMicOn) return true;
  if (params.viewerOptedIn && params.activeRemoteMediaCount > 0) return true;
  return false;
}

export function sanitizeRoomChatMessage(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_ROOM_CHAT_LENGTH);
}

export function canSendChatMessage(
  lastSentAtMs: number,
  nowMs: number = Date.now(),
  cooldownMs: number = ROOM_CHAT_COOLDOWN_MS
): boolean {
  if (lastSentAtMs <= 0) return true;
  return nowMs - lastSentAtMs >= cooldownMs;
}
