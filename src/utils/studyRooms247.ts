import type { ExtendedAmbientChannelId } from './ambientAudio';

export type StudyRoomThemeId =
  | 'rain-cafe'
  | 'night-library'
  | 'midnight-genz'
  | 'ocean-morning'
  | 'snow-cabin'
  | 'zen-moon';

export interface StudyRoomVibePreset {
  id: StudyRoomThemeId;
  label: string;
  conceptTag: 'Cổ điển' | 'GenZ' | 'Thiên nhiên';
  emoji: string;
  soundLabel: string;
  primaryAudio: ExtendedAmbientChannelId;
  secondaryAudio?: ExtendedAmbientChannelId;
  secondaryAudioLabel?: string;
  accentGradient: string;
  badgeClass: string;
  glowColor: string;
}

export const STUDY_ROOM_VIBES: Record<StudyRoomThemeId, StudyRoomVibePreset> = {
  'rain-cafe': {
    id: 'rain-cafe',
    label: 'Cà phê mưa',
    conceptTag: 'Cổ điển',
    emoji: '🌧️',
    soundLabel: 'Mưa rơi êm dịu',
    primaryAudio: 'rain',
    secondaryAudio: 'alpha40',
    secondaryAudioLabel: 'Piano Lo-fi nhẹ',
    accentGradient: 'from-amber-400/70 via-indigo-400/65 to-sky-500/70',
    badgeClass: 'text-amber-200 bg-amber-950/75 border-amber-400/35',
    glowColor: 'rgba(251, 191, 36, 0.22)',
  },
  'night-library': {
    id: 'night-library',
    label: 'Thư viện cổ điển',
    conceptTag: 'Cổ điển',
    emoji: '🌙',
    soundLabel: 'Không gian thư viện & lật trang',
    primaryAudio: 'library',
    secondaryAudio: 'cafe',
    secondaryAudioLabel: 'Chuông gỗ êm',
    accentGradient: 'from-emerald-400/70 via-teal-400/65 to-indigo-500/70',
    badgeClass: 'text-emerald-200 bg-emerald-950/75 border-emerald-400/35',
    glowColor: 'rgba(16, 185, 129, 0.22)',
  },
  'midnight-genz': {
    id: 'midnight-genz',
    label: 'Midnight Cram GenZ',
    conceptTag: 'GenZ',
    emoji: '⚡',
    soundLabel: 'Piano Lo-fi cày đêm',
    primaryAudio: 'alpha40',
    secondaryAudio: 'rain',
    secondaryAudioLabel: 'Mưa ngoài cửa kính',
    accentGradient: 'from-fuchsia-400/75 via-violet-400/70 to-cyan-400/70',
    badgeClass: 'text-fuchsia-200 bg-fuchsia-950/75 border-fuchsia-400/35',
    glowColor: 'rgba(192, 132, 252, 0.25)',
  },
  'ocean-morning': {
    id: 'ocean-morning',
    label: 'Sáng bên biển',
    conceptTag: 'Thiên nhiên',
    emoji: '🌊',
    soundLabel: 'Sóng biển & gió sớm',
    primaryAudio: 'brown',
    secondaryAudio: 'alpha40',
    secondaryAudioLabel: 'Piano Lo-fi nhẹ',
    accentGradient: 'from-sky-400/75 via-cyan-300/65 to-amber-300/65',
    badgeClass: 'text-sky-200 bg-sky-950/75 border-sky-400/35',
    glowColor: 'rgba(56, 189, 248, 0.24)',
  },
  'snow-cabin': {
    id: 'snow-cabin',
    label: 'Phòng tuyết',
    conceptTag: 'Thiên nhiên',
    emoji: '❄️',
    soundLabel: 'Gió tuyết & lò sưởi ấm',
    primaryAudio: 'snow',
    secondaryAudio: 'cafe',
    secondaryAudioLabel: 'Chuông gỗ êm',
    accentGradient: 'from-indigo-300/75 via-sky-300/65 to-violet-400/70',
    badgeClass: 'text-indigo-200 bg-indigo-950/75 border-indigo-400/35',
    glowColor: 'rgba(165, 180, 252, 0.24)',
  },
  'zen-moon': {
    id: 'zen-moon',
    label: 'Thanh Nguyệt',
    conceptTag: 'Cổ điển',
    emoji: '🎋',
    soundLabel: 'Chuông gỗ & đêm tĩnh',
    primaryAudio: 'cafe',
    secondaryAudio: 'library',
    secondaryAudioLabel: 'Không gian tĩnh lặng',
    accentGradient: 'from-amber-300/75 via-yellow-300/60 to-indigo-400/70',
    badgeClass: 'text-amber-200 bg-amber-950/75 border-amber-300/35',
    glowColor: 'rgba(251, 191, 36, 0.2)',
  },
};

export const STUDY_ROOM_VIBE_LIST: StudyRoomVibePreset[] = Object.values(STUDY_ROOM_VIBES);

export function getStudyRoomVibe(vibeId?: string | null): StudyRoomVibePreset {
  if (vibeId && vibeId in STUDY_ROOM_VIBES) {
    return STUDY_ROOM_VIBES[vibeId as StudyRoomThemeId];
  }
  return STUDY_ROOM_VIBES['rain-cafe'];
}

export interface StudyRoom247 {
  id: StudyRoomThemeId;
  /** Realtime presence room code (preserves legacy codes where applicable) */
  code: string;
  name: string;
  tagline: string;
  soundLabel: string;
  primaryAudio: ExtendedAmbientChannelId;
  secondaryAudio?: ExtendedAmbientChannelId;
  secondaryAudioLabel?: string;
  focusMinutes: number;
  breakMinutes: number;
  accentGradient: string;
  badgeClass: string;
  glowColor: string;
  emoji: string;
}

/**
 * 4 quiet 24/7 Focus Rooms — zero camera, zero free-text chat, zero third-party media/YouTube.
 * Visuals: 100% original inline SVG (`StudyRoomBackdropSvg.tsx`).
 * Audio: 100% procedural Web Audio API (`ambientAudio.ts`), muted by default until user taps speaker.
 */
export const STUDY_ROOMS_247: StudyRoom247[] = [
  {
    id: 'rain-cafe',
    code: 'POD-GLIMMER01',
    name: 'Cà phê mưa',
    tagline: 'Quán nhỏ bên cửa sổ mưa rơi · Ấm áp, dễ vào guồng',
    soundLabel: 'Mưa rơi êm dịu',
    primaryAudio: 'rain',
    secondaryAudio: 'alpha40',
    secondaryAudioLabel: 'Piano Lo-fi nhẹ',
    focusMinutes: 50,
    breakMinutes: 10,
    accentGradient: 'from-amber-400/70 via-indigo-400/65 to-sky-500/70',
    badgeClass: 'text-amber-200 bg-amber-950/75 border-amber-400/35',
    glowColor: 'rgba(251, 191, 36, 0.22)',
    emoji: '🌧️',
  },
  {
    id: 'night-library',
    code: 'POD-NIGHTLIB',
    name: 'Thư viện đêm',
    tagline: 'Đèn bàn xanh cổ điển · Tĩnh lặng để học sâu & ôn thi',
    soundLabel: 'Không gian thư viện & lật trang',
    primaryAudio: 'library',
    secondaryAudio: 'cafe',
    secondaryAudioLabel: 'Chuông gỗ êm',
    focusMinutes: 50,
    breakMinutes: 10,
    accentGradient: 'from-emerald-400/70 via-teal-400/65 to-indigo-500/70',
    badgeClass: 'text-emerald-200 bg-emerald-950/75 border-emerald-400/35',
    glowColor: 'rgba(16, 185, 129, 0.22)',
    emoji: '🌙',
  },
  {
    id: 'ocean-morning',
    code: 'POD-OCEAN03',
    name: 'Sáng bên biển',
    tagline: 'Bình minh dịu mắt & sóng vỗ nhịp 10 giây · Phiên ngắn gọn',
    soundLabel: 'Sóng biển & gió sớm',
    primaryAudio: 'brown',
    secondaryAudio: 'alpha40',
    secondaryAudioLabel: 'Piano Lo-fi nhẹ',
    focusMinutes: 25,
    breakMinutes: 5,
    accentGradient: 'from-sky-400/75 via-cyan-300/65 to-amber-300/65',
    badgeClass: 'text-sky-200 bg-sky-950/75 border-sky-400/35',
    glowColor: 'rgba(56, 189, 248, 0.24)',
    emoji: '🌊',
  },
  {
    id: 'snow-cabin',
    code: 'POD-SNOW04',
    name: 'Phòng tuyết',
    tagline: 'Nhà gỗ nhìn ra rừng thông tuyết rơi · Lò sưởi ấm áp',
    soundLabel: 'Gió tuyết & lò sưởi ấm',
    primaryAudio: 'snow',
    secondaryAudio: 'cafe',
    secondaryAudioLabel: 'Chuông gỗ êm',
    focusMinutes: 50,
    breakMinutes: 10,
    accentGradient: 'from-indigo-300/75 via-sky-300/65 to-violet-400/70',
    badgeClass: 'text-indigo-200 bg-indigo-950/75 border-indigo-400/35',
    glowColor: 'rgba(165, 180, 252, 0.24)',
    emoji: '❄️',
  },
];

const LEGACY_ROOM_ALIASES: Record<string, StudyRoomThemeId> = {
  'POD-GLIMMER01': 'rain-cafe',
  'POD-MIDNIGHT05': 'rain-cafe',
  'POD-QUIET02': 'night-library',
  'POD-ZEN04': 'night-library',
  'POD-NIGHTLIB': 'night-library',
  'POD-OCEAN03': 'ocean-morning',
  'POD-SNOW04': 'snow-cabin',
};

export function resolveStudyRoom247(codeOrId?: string | null): StudyRoom247 | null {
  if (!codeOrId) return null;
  const trimmed = codeOrId.trim();
  const upper = trimmed.toUpperCase();
  const direct = STUDY_ROOMS_247.find(
    (r) => r.code.toUpperCase() === upper || r.id === trimmed.toLowerCase()
  );
  if (direct) return direct;
  const aliasId = LEGACY_ROOM_ALIASES[upper];
  if (aliasId) {
    return STUDY_ROOMS_247.find((r) => r.id === aliasId) ?? null;
  }
  return null;
}

export interface SharedRoomClockState {
  phase: 'focus' | 'break';
  phaseLabel: string;
  secondsLeft: number;
  elapsedInPhaseSeconds: number;
  totalPhaseSeconds: number;
  progressPct: number;
  cycleIndex: number;
  mm: string;
  ss: string;
}

/**
 * Deterministic 24/7 shared clock derived purely from UTC wall-clock `nowMs`.
 * Every user entering the same room sees the exact same countdown & phase with zero extra DB/server state.
 */
export function getSharedRoomClockState(
  room: Pick<StudyRoom247, 'focusMinutes' | 'breakMinutes'>,
  nowMs: number = Date.now()
): SharedRoomClockState {
  const focusSeconds = Math.max(60, Math.round(room.focusMinutes * 60));
  const breakSeconds = Math.max(60, Math.round(room.breakMinutes * 60));
  const cycleSeconds = focusSeconds + breakSeconds;

  const safeNowSec = Math.max(0, Math.floor(nowMs / 1000));
  const cycleIndex = Math.floor(safeNowSec / cycleSeconds);
  const elapsedInCycle = safeNowSec % cycleSeconds;

  const isFocus = elapsedInCycle < focusSeconds;
  const phase: 'focus' | 'break' = isFocus ? 'focus' : 'break';
  const totalPhaseSeconds = isFocus ? focusSeconds : breakSeconds;
  const elapsedInPhaseSeconds = isFocus ? elapsedInCycle : elapsedInCycle - focusSeconds;
  const secondsLeft = Math.max(0, totalPhaseSeconds - elapsedInPhaseSeconds);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round((elapsedInPhaseSeconds / totalPhaseSeconds) * 100))
  );

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return {
    phase,
    phaseLabel: isFocus ? 'Đang tập trung' : 'Nghỉ giải lao',
    secondsLeft,
    elapsedInPhaseSeconds,
    totalPhaseSeconds,
    progressPct,
    cycleIndex,
    mm,
    ss,
  };
}

export interface RoomCheerEmojiPreset {
  id: string;
  emoji: string;
  label: string;
}

export const ROOM_CHEER_EMOJIS: RoomCheerEmojiPreset[] = [
  { id: 'fire', emoji: '🔥', label: 'Giữ nhịp cực cháy' },
  { id: 'clap', emoji: '👏', label: 'Cố lên bạn ơi' },
  { id: 'coffee', emoji: '☕', label: 'Uống ngụm nước nhé' },
  { id: 'sparkle', emoji: '✨', label: 'Tập trung siêu đỉnh' },
  { id: 'muscle', emoji: '💪', label: 'Sắp xong chặng rồi' },
];

/**
 * Computes exact visible learner count inside an active 24/7 room:
 * - Guest mode: always 0 (local-only, never leaks public presence).
 * - Invisible status: excludes self so only other tracked peers are counted.
 * - Online / Busy / Away: deduplicates by userId and includes self (always >= 1 while inside room).
 */
export function computeActiveRoomVisibleCount(params: {
  isGuest: boolean;
  isInvisible: boolean;
  currentUserId: string;
  liveMemberIds: string[];
}): number {
  if (params.isGuest) return 0;
  const ids = new Set(params.liveMemberIds.filter(Boolean));
  if (params.isInvisible) {
    ids.delete(params.currentUserId);
    return ids.size;
  }
  if (params.currentUserId) {
    ids.add(params.currentUserId);
  }
  return ids.size;
}
