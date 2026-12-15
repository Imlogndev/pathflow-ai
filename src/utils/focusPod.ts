export interface FocusPodMember {
  id: string;
  name: string;
  status: 'focusing' | 'break' | 'completed';
  sessionsDone: number;
  lastActiveAt: string;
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
  durationMinutes: 25 | 50 | 90;
  groupStreakDays: number;
  members: FocusPodMember[];
  cheers: FocusPodCheer[];
}

const POD_STORAGE_PREFIX = 'pathflow_focus_pod_v1_';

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

export function buildFocusPodInviteUrl(code: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://pathflower.vercel.app';
  return `${origin}/?pod=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function extractFocusPodCodeFromWindow(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('pod')?.trim().toUpperCase();
  if (raw && /^POD-[A-Z0-9]{4,16}$/.test(raw)) return raw;
  return null;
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
  durationMinutes: 25 | 50 | 90 = 50
): FocusPodState {
  const now = new Date().toISOString();
  return {
    code: code.trim().toUpperCase(),
    name: name.trim() || 'Phòng Focus Nhóm',
    durationMinutes,
    groupStreakDays: 1,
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
        text: 'đã mở Phòng Focus — mời bạn bè cùng vào giữ Streak!',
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
    : [...pod.members, member].slice(0, 8);
  return { ...pod, members };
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
