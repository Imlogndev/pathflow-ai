import { getPublicAppOrigin } from '../config/appConfig';

export interface FocusPodMember {
  id: string;
  name: string;
  status: 'focusing' | 'break' | 'completed';
  sessionsDone: number;
  lastActiveAt: string;
  petId?: 'lofi-cat' | 'matcha-fox' | 'night-owl';
  petStage?: 1 | 2 | 3;
}

export interface FocusPodCheer {
  id: string;
  from: string;
  text: string;
  at: string;
}

export interface FocusPodState {
  code: string;
  name: string;
  durationMinutes: number;
  groupStreakDays: number;
  members: FocusPodMember[];
  cheers: FocusPodCheer[];
  timerRunning?: boolean;
  timerEndsAt?: number | null;
  timerSecondsLeft?: number;
  timerUpdatedAt?: number;
}

const POD_STORAGE_PREFIX = 'pathflow_focus_pod_v1_';
const PENDING_POD_SESSION_KEY = 'pathflow_pending_pod_code';

export function clampPodDuration(minutes: number): number {
  if (!Number.isFinite(minutes)) return 50;
  return Math.min(180, Math.max(5, Math.round(minutes)));
}

export function calculateSharedFocusPoints(
  minutes: number,
  memberCount = 1
): {
  totalPoints: number;
  basePoints: number;
  coStudyBonus: number;
  multiplierLabel: string;
} {
  const safeMins = clampPodDuration(minutes);
  // Scales transparently with duration (~1.6 pts/min: 15m=24, 25m=40, 45m=72, 50m=80, 90m=144, 120m=192)
  const basePoints = Math.max(15, Math.round(safeMins * 1.6));
  const multiplier = memberCount >= 4 ? 1.25 : memberCount >= 2 ? 1.15 : 1.0;
  const totalPoints = Math.round(basePoints * multiplier);
  const coStudyBonus = Math.max(0, totalPoints - basePoints);
  const multiplierLabel =
    memberCount >= 4 ? '+25% nhóm ≥4 người' : memberCount >= 2 ? '+15% học chung' : 'Chuẩn theo phút';
  return { totalPoints, basePoints, coStudyBonus, multiplierLabel };
}

export function generateFocusPodCode(roomName?: string): string {
  const clean = (roomName || 'FLOW')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 5);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `POD-${clean || 'FLOW'}${rand}`;
}

export function parseFocusPodInput(input: string): string | null {
  const raw = input.trim().toUpperCase();
  if (!raw) return null;

  const urlMatch = raw.match(/(?:POD|ROOM)=([A-Z0-9-]{4,24})/i);
  let candidate = urlMatch ? urlMatch[1].toUpperCase() : raw;
  candidate = candidate.replace(/[^A-Z0-9-]/g, '');

  if (/^POD-[A-Z0-9]{4,16}$/.test(candidate)) {
    return candidate;
  }
  if (/^[A-Z0-9]{4,16}$/.test(candidate)) {
    return `POD-${candidate}`;
  }
  return null;
}

export function buildFocusPodInviteUrl(code: string): string {
  return `${getPublicAppOrigin()}/?pod=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function extractFocusPodCodeFromWindow(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('pod') || params.get('room');
  const parsed = raw ? parseFocusPodInput(raw) : null;
  if (parsed) {
    try {
      sessionStorage.setItem(PENDING_POD_SESSION_KEY, parsed);
    } catch {
      // ignore
    }
    return parsed;
  }
  try {
    const saved = sessionStorage.getItem(PENDING_POD_SESSION_KEY);
    return saved ? parseFocusPodInput(saved) : null;
  } catch {
    return null;
  }
}

export function clearPendingFocusPodCode(): void {
  try {
    sessionStorage.removeItem(PENDING_POD_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function loadLocalFocusPod(code: string): FocusPodState | null {
  try {
    const raw = localStorage.getItem(`${POD_STORAGE_PREFIX}${code}`);
    return raw ? (JSON.parse(raw) as FocusPodState) : null;
  } catch {
    return null;
  }
}

export function saveLocalFocusPod(pod: FocusPodState): void {
  try {
    localStorage.setItem(`${POD_STORAGE_PREFIX}${pod.code}`, JSON.stringify(pod));
  } catch {
    // ignore storage quota errors
  }
}

export function createInitialFocusPod(
  code: string,
  name: string,
  hostId: string,
  hostName: string,
  durationMinutes = 50
): FocusPodState {
  const safeDuration = clampPodDuration(durationMinutes);
  const now = new Date().toISOString();
  return {
    code: code.trim().toUpperCase(),
    name: name.trim() || 'Phòng học chung',
    durationMinutes: safeDuration,
    groupStreakDays: 1,
    timerRunning: false,
    timerEndsAt: null,
    timerSecondsLeft: safeDuration * 60,
    timerUpdatedAt: 0,
    members: [
      {
        id: hostId,
        name: hostName,
        status: 'focusing',
        sessionsDone: 0,
        lastActiveAt: now,
      },
    ],
    cheers: [
      {
        id: `ch_${Date.now()}`,
        from: hostName,
        text: 'đã mở Phòng học chung — gửi link hoặc mã phòng để bạn bè ghép học ngay!',
        at: now,
      },
    ],
  };
}

export function upsertPodMember(
  pod: FocusPodState,
  member: FocusPodMember
): FocusPodState {
  const exists = pod.members.some((m) => m.id === member.id);
  const members = exists
    ? pod.members.map((m) => (m.id === member.id ? member : m))
    : [...pod.members, member].slice(0, 12);
  return { ...pod, members };
}

export interface RoomPresencePeer {
  userId: string;
  roomCode?: string;
}

export function countRealUsersInRoom(params: {
  roomCode: string;
  onlinePeers: RoomPresencePeer[];
  currentUserId?: string;
  currentActiveRoomCode?: string | null;
  isGuest?: boolean;
}): number {
  if (params.isGuest) return 0;
  const target = params.roomCode.trim().toUpperCase();
  if (!target) return 0;
  const ids = new Set<string>();
  for (const peer of params.onlinePeers) {
    if (peer.userId && peer.roomCode && peer.roomCode.trim().toUpperCase() === target) {
      ids.add(peer.userId);
    }
  }
  if (
    params.currentUserId &&
    params.currentActiveRoomCode &&
    params.currentActiveRoomCode.trim().toUpperCase() === target
  ) {
    ids.add(params.currentUserId);
  }
  return ids.size;
}

export function reconcilePodMembers(
  pod: FocusPodState,
  selfMember: FocusPodMember,
  liveMembers: FocusPodMember[]
): FocusPodState {
  const prevMap = new Map(pod.members.map((m) => [m.id, m]));
  const nextMap = new Map<string, FocusPodMember>();
  const prevSelf = prevMap.get(selfMember.id);
  nextMap.set(selfMember.id, {
    ...selfMember,
    sessionsDone: Math.max(prevSelf?.sessionsDone ?? 0, selfMember.sessionsDone ?? 0),
  });
  for (const lm of liveMembers) {
    const prev = nextMap.get(lm.id) ?? prevMap.get(lm.id);
    nextMap.set(lm.id, {
      ...lm,
      status: prev?.status ?? lm.status,
      sessionsDone: Math.max(prev?.sessionsDone ?? 0, lm.sessionsDone ?? 0),
    });
  }
  return {
    ...pod,
    members: Array.from(nextMap.values()).slice(0, 12),
  };
}

export function addPodCheer(
  pod: FocusPodState,
  from: string,
  text: string
): FocusPodState {
  const nextCheer: FocusPodCheer = {
    id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    from,
    text,
    at: new Date().toISOString(),
  };
  return {
    ...pod,
    cheers: [nextCheer, ...pod.cheers].slice(0, 20),
  };
}

export function mergeFocusPodStates(
  current: FocusPodState,
  incoming: FocusPodState
): FocusPodState {
  const memberMap = new Map<string, FocusPodMember>();
  for (const m of current.members) memberMap.set(m.id, m);
  for (const m of incoming.members) {
    const prev = memberMap.get(m.id);
    if (!prev || m.lastActiveAt >= prev.lastActiveAt) {
      memberMap.set(m.id, {
        ...m,
        sessionsDone: Math.max(prev?.sessionsDone ?? 0, m.sessionsDone ?? 0),
      });
    }
  }

  const cheerMap = new Map<string, FocusPodCheer>();
  for (const c of [...incoming.cheers, ...current.cheers]) {
    if (!cheerMap.has(c.id)) cheerMap.set(c.id, c);
  }
  const mergedCheers = Array.from(cheerMap.values())
    .sort((a, b) => (b.at > a.at ? 1 : -1))
    .slice(0, 20);

  const curTimerTs = current.timerUpdatedAt ?? 0;
  const incTimerTs = incoming.timerUpdatedAt ?? 0;
  const acceptIncomingTimer = incTimerTs >= curTimerTs;

  return {
    ...current,
    ...incoming,
    durationMinutes: acceptIncomingTimer ? incoming.durationMinutes : current.durationMinutes,
    timerRunning: acceptIncomingTimer ? incoming.timerRunning : current.timerRunning,
    timerEndsAt: acceptIncomingTimer ? incoming.timerEndsAt : current.timerEndsAt,
    timerSecondsLeft: acceptIncomingTimer ? incoming.timerSecondsLeft : current.timerSecondsLeft,
    timerUpdatedAt: Math.max(curTimerTs, incTimerTs),
    name:
      incoming.name && !incoming.name.startsWith('Phòng học chung POD-') && !incoming.name.startsWith('Phòng Focus POD-')
        ? incoming.name
        : current.name,
    groupStreakDays: Math.max(current.groupStreakDays, incoming.groupStreakDays),
    members: Array.from(memberMap.values()).slice(0, 12),
    cheers: mergedCheers,
  };
}
