import type { TimelineBlock } from '../types';
import { CATEGORY_STYLES } from './styles';

export type OverviewDisplayMode = 'standard' | 'playground' | 'day-clock';

const OVERVIEW_MODE_PREFIX = 'pathflow_overview_mode_v1_';

export function isValidOverviewMode(raw: unknown): raw is OverviewDisplayMode {
  return raw === 'standard' || raw === 'playground' || raw === 'day-clock';
}

/**
 * Backward-compatible overview layout mode loader:
 * ALWAYS defaults to 'standard' so existing users keep their exact current layout until they opt in.
 */
export function loadOverviewDisplayMode(userId: string | null | undefined): OverviewDisplayMode {
  if (!userId || typeof localStorage === 'undefined') return 'standard';
  try {
    const raw = localStorage.getItem(`${OVERVIEW_MODE_PREFIX}${userId}`);
    return isValidOverviewMode(raw) ? raw : 'standard';
  } catch {
    return 'standard';
  }
}

export function saveOverviewDisplayMode(userId: string, mode: OverviewDisplayMode): void {
  if (!userId || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${OVERVIEW_MODE_PREFIX}${userId}`, mode);
  } catch {
    // ignore quota errors
  }
}

export interface DayClockArcItem {
  block: TimelineBlock;
  startMinute: number;
  endMinute: number;
  /** Visual angles in degrees where 0° = 00:00 (top / 12 o'clock), clockwise to 360° = 24:00 */
  startAngleDeg: number;
  endAngleDeg: number;
  /** Concentric lane index (0 = outer ring, 1 = mid ring, 2 = inner ring) so overlapping blocks NEVER cover each other */
  lane: number;
  radius: number;
  strokeColor: string;
  pillarLabel: string;
}

const MINUTES_IN_DAY = 24 * 60;
/** Minimum visual duration (24 minutes = 6°) so short 15–20p blocks remain easy to see and tap */
export const MIN_CLOCK_VISUAL_MINUTES = 24;

const LANE_RADII = [116, 98, 80];

export function minuteToClockAngleDeg(minute: number): number {
  const clamped = Math.max(0, Math.min(MINUTES_IN_DAY, minute));
  return (clamped / MINUTES_IN_DAY) * 360;
}

export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDegFromTop: number
): { x: number; y: number } {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function describeClockArcPath(
  cx: number,
  cy: number,
  radius: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const safeSpan = Math.min(359.2, Math.max(2, endAngleDeg - startAngleDeg));
  const safeEnd = startAngleDeg + safeSpan;
  const start = polarToCartesian(cx, cy, radius, startAngleDeg);
  const end = polarToCartesian(cx, cy, radius, safeEnd);
  const largeArcFlag = safeSpan > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function getPillarStrokeColor(block: TimelineBlock): { color: string; label: string } {
  const pillar = CATEGORY_STYLES[block.category]?.pillar ?? 'study';
  if (block.completed) {
    return { color: '#10b981', label: 'Đã xong' };
  }
  if (pillar === 'study' || block.category === 'deep-focus') {
    return { color: '#6366f1', label: 'Học tập' };
  }
  if (pillar === 'income') {
    return { color: '#0ea5e9', label: 'Công việc' };
  }
  if (pillar === 'life') {
    return { color: '#ec4899', label: 'Đời sống' };
  }
  return { color: '#f59e0b', label: 'Nghỉ ngơi' };
}

/**
 * Pure geometry mapper for the 24-hour SVG Day Clock:
 * - Ensures short 15–20m blocks expand visually to MIN_CLOCK_VISUAL_MINUTES (24m) so they stay legible & tappable.
 * - Assigns overlapping blocks to separate concentric rings (lanes 0/1/2) so no block hides another.
 */
export function computeDayClockArcs(blocks: TimelineBlock[]): DayClockArcItem[] {
  const sorted = [...blocks].sort(
    (a, b) => a.startMinute - b.startMinute || b.durationMinutes - a.durationMinutes
  );

  // Track end minute of each concentric ring lane
  const laneEndMinutes: number[] = [];
  const results: DayClockArcItem[] = [];

  for (const block of sorted) {
    const startMinute = Math.max(0, Math.min(MINUTES_IN_DAY - 15, block.startMinute));
    const realEndMinute = Math.min(
      MINUTES_IN_DAY,
      startMinute + Math.max(10, Number(block.durationMinutes) || 15)
    );
    const visualEndMinute = Math.min(
      MINUTES_IN_DAY,
      Math.max(realEndMinute, startMinute + MIN_CLOCK_VISUAL_MINUTES)
    );

    // Greedy interval coloring across concentric rings (check against realEndMinute + small visual padding)
    let assignedLane = -1;
    for (let i = 0; i < laneEndMinutes.length; i++) {
      if (laneEndMinutes[i] <= startMinute) {
        assignedLane = i;
        break;
      }
    }
    if (assignedLane === -1) {
      assignedLane = Math.min(LANE_RADII.length - 1, laneEndMinutes.length);
    }
    laneEndMinutes[assignedLane] = Math.max(laneEndMinutes[assignedLane] ?? 0, visualEndMinute);

    const { color, label } = getPillarStrokeColor(block);
    results.push({
      block,
      startMinute,
      endMinute: realEndMinute,
      startAngleDeg: minuteToClockAngleDeg(startMinute),
      endAngleDeg: minuteToClockAngleDeg(visualEndMinute),
      lane: assignedLane,
      radius: LANE_RADII[assignedLane] ?? LANE_RADII[LANE_RADII.length - 1],
      strokeColor: color,
      pillarLabel: label,
    });
  }

  return results;
}
