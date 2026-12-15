import { TimelineBlock } from '../types';

export interface AnonymousBusySchedule {
  n: string; // display label (first name / alias)
  w: string; // Monday YYYY-MM-DD
  b: [number, number, number][]; // [dayIndex 0..6, startMinute, endMinute]
}

export interface CommonFreeSlot {
  date: string;
  dayIndex: number;
  startMinute: number;
  endMinute: number;
  durationMinutes: number;
  label: string;
}

function toB64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const bin = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes ONLY anonymous busy intervals [dayIdx, start, end] for the given week.
 * Never exports event titles, descriptions, subjects, or personal notes.
 */
export function encodeAnonymousBusyCode(
  blocks: TimelineBlock[],
  weekDates: string[],
  displayName: string
): { code: string; url: string } {
  const dateToIdx = new Map(weekDates.map((d, idx) => [d, idx]));
  const busy: [number, number, number][] = [];

  for (const blk of blocks) {
    const idx = dateToIdx.get(blk.date);
    if (idx === undefined) continue;
    busy.push([idx, blk.startMinute, blk.startMinute + blk.durationMinutes]);
  }

  const payload: AnonymousBusySchedule = {
    n: displayName.trim().slice(0, 20) || 'Bạn',
    w: weekDates[0],
    b: busy,
  };
  const code = `PFSL-${toB64Url(JSON.stringify(payload))}`;
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://pathflower.vercel.app';
  return {
    code,
    url: `${origin}/?free_slot=${code}`,
  };
}

export function decodeAnonymousBusyCode(raw: string): AnonymousBusySchedule | null {
  try {
    let token = raw.trim();
    if (token.includes('free_slot=')) {
      const m = token.match(/free_slot=([A-Za-z0-9_-]+)/);
      if (m) token = m[1];
    }
    if (token.startsWith('PFSL-')) {
      token = token.slice(5);
    }
    const parsed = JSON.parse(fromB64Url(token)) as AnonymousBusySchedule;
    if (!parsed || !Array.isArray(parsed.b)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createSampleFriendBusySchedule(weekStart: string): AnonymousBusySchedule {
  return {
    n: 'Bạn mẫu (Demo)',
    w: weekStart,
    b: [
      [0, 8 * 60 + 30, 17 * 60 + 30], // T2 bận hành chính
      [1, 8 * 60 + 30, 17 * 60 + 30], // T3 bận hành chính
      [2, 8 * 60 + 30, 17 * 60 + 30], // T4 bận hành chính
      [3, 8 * 60 + 30, 17 * 60 + 30], // T5 bận hành chính
      [4, 8 * 60 + 30, 17 * 60 + 30], // T6 bận hành chính
      [5, 9 * 60, 12 * 60], // T7 bận sáng
      [6, 10 * 60, 13 * 60], // CN bận trưa
    ],
  };
}

export function findCommonFreeSlots(
  myBlocks: TimelineBlock[],
  friends: AnonymousBusySchedule[],
  weekDates: string[],
  minDurationMinutes = 90
): CommonFreeSlot[] {
  const DAY_START = 7 * 60 + 30; // 07:30
  const DAY_END = 22 * 60; // 22:00
  const results: CommonFreeSlot[] = [];

  for (let dayIdx = 0; dayIdx < weekDates.length; dayIdx++) {
    const dk = weekDates[dayIdx];
    const intervals: { start: number; end: number }[] = [];

    for (const blk of myBlocks) {
      if (blk.date === dk) {
        intervals.push({
          start: blk.startMinute,
          end: blk.startMinute + blk.durationMinutes,
        });
      }
    }
    for (const fr of friends) {
      for (const [fDay, fStart, fEnd] of fr.b) {
        if (fDay === dayIdx) {
          intervals.push({ start: fStart, end: fEnd });
        }
      }
    }

    // Merge overlapping busy intervals
    intervals.sort((a, b) => a.start - b.start);
    const merged: { start: number; end: number }[] = [];
    for (const iv of intervals) {
      const clampedStart = Math.max(DAY_START, iv.start);
      const clampedEnd = Math.min(DAY_END, iv.end);
      if (clampedEnd <= clampedStart) continue;
      if (merged.length === 0 || clampedStart > merged[merged.length - 1].end) {
        merged.push({ start: clampedStart, end: clampedEnd });
      } else {
        merged[merged.length - 1].end = Math.max(
          merged[merged.length - 1].end,
          clampedEnd
        );
      }
    }

    // Compute complement (common free windows)
    let cursor = DAY_START;
    const freeGaps: { start: number; end: number }[] = [];
    for (const iv of merged) {
      if (iv.start - cursor >= minDurationMinutes) {
        freeGaps.push({ start: cursor, end: iv.start });
      }
      cursor = Math.max(cursor, iv.end);
    }
    if (DAY_END - cursor >= minDurationMinutes) {
      freeGaps.push({ start: cursor, end: DAY_END });
    }

    for (const gap of freeGaps) {
      const dur = gap.end - gap.start;
      const isWeekend = dayIdx >= 5;
      const isEvening = gap.start >= 17 * 60 + 30;
      const label = isWeekend
        ? 'Khung vàng cuối tuần'
        : isEvening
        ? 'Buổi tối rảnh chung'
        : 'Khung ban ngày rảnh chung';
      results.push({
        date: dk,
        dayIndex: dayIdx,
        startMinute: gap.start,
        endMinute: gap.end,
        durationMinutes: dur,
        label,
      });
    }
  }

  // Sort best hangout/study slots first (weekends & evenings & longer gaps)
  return results
    .sort((a, b) => {
      const score = (s: CommonFreeSlot) =>
        (s.dayIndex >= 5 ? 60 : 0) +
        (s.startMinute >= 17 * 60 + 30 ? 35 : 0) +
        Math.min(60, s.durationMinutes / 4);
      return score(b) - score(a);
    })
    .slice(0, 8);
}
