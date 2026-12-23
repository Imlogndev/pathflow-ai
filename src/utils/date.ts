export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function daysBetween(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function getWeekDates(centerDateKey: string): string[] {
  const dt = parseDateKey(centerDateKey);
  const day = dt.getDay(); // 0 = Sun, 1 = Mon ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(dt);
  monday.setDate(dt.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toDateKey(d);
  });
}

const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WEEKDAY_FULL = [
  'Chủ nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

export function formatWeekdayShort(dateKey: string): string {
  return WEEKDAY_SHORT[parseDateKey(dateKey).getDay()];
}

export function getDayOfWeek(dateKey: string): number {
  return parseDateKey(dateKey).getDay();
}

export function getWeekOfMonth(dateKey: string): 1 | 2 | 3 | 4 | 5 {
  const dayOfMonth = parseDateKey(dateKey).getDate();
  const wk = Math.ceil(dayOfMonth / 7);
  return Math.min(5, Math.max(1, wk)) as 1 | 2 | 3 | 4 | 5;
}

export const DAY_OPTIONS = [
  { value: 1, label: 'Thứ 2' },
  { value: 2, label: 'Thứ 3' },
  { value: 3, label: 'Thứ 4' },
  { value: 4, label: 'Thứ 5' },
  { value: 5, label: 'Thứ 6' },
  { value: 6, label: 'Thứ 7' },
  { value: 0, label: 'Chủ nhật' },
];

export function formatFullDateVi(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const wd = WEEKDAY_FULL[d.getDay()];
  return `${wd}, ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function formatShortDateVi(dateKey?: string): string {
  if (!dateKey) return '';
  const d = parseDateKey(dateKey);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function formatMinutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, minutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 9 * 60;
  return Math.max(0, Math.min(23 * 60 + 59, h * 60 + m));
}

export function sortTimelineBlocks<T extends { date: string; startMinute: number }>(blocks: T[]): T[] {
  return [...blocks].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
  );
}

export function formatDurationVi(minutes: number): string {
  if (minutes < 60) return `${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} giờ` : `${h}g ${m}p`;
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}


/**
 * Single source of truth for daily task count and active focus/work minutes
 * shared between OverviewView and TimelineView.
 */
export function getDayBlockStats(
  blocks: { date: string; completed: boolean; category: string; durationMinutes: number }[],
  dateKey: string
): { totalCount: number; completedCount: number; activeMinutes: number } {
  const dayBlocks = blocks.filter((b) => b.date === dateKey);
  const completedCount = dayBlocks.filter((b) => b.completed).length;
  const activeMinutes = dayBlocks
    .filter((b) => b.category !== 'break')
    .reduce((sum, b) => sum + b.durationMinutes, 0);
  return { totalCount: dayBlocks.length, completedCount, activeMinutes };
}
