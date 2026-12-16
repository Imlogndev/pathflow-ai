import { TimelineBlock } from '../types';
import { addDays, getTodayKey } from './date';

export interface HeatmapDayCell {
  date: string;
  totalMinutes: number;
  completedBlocks: number;
  scheduledBlocks: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface ConsistencyHeatmapData {
  cells: HeatmapDayCell[];
  activeDaysCount: number;
  totalFocusedHours: number;
}

/**
 * Computes an 84-day (12-week) GitHub/Duolingo-style consistency heatmap
 * ending on `todayKey`.
 */
export function buildConsistencyHeatmap(
  blocks: TimelineBlock[],
  todayKey: string = getTodayKey(),
  totalDays = 84
): ConsistencyHeatmapData {
  const map = new Map<
    string,
    { totalMinutes: number; completed: number; scheduled: number }
  >();

  for (const b of blocks) {
    const entry = map.get(b.date) ?? { totalMinutes: 0, completed: 0, scheduled: 0 };
    entry.scheduled += 1;
    if (b.completed) {
      entry.completed += 1;
      entry.totalMinutes += b.durationMinutes;
    } else if (b.date <= todayKey && b.category !== 'break') {
      // Count scheduled focus lightly (0.35x) so newly generated schedules show subtle activity
      entry.totalMinutes += Math.round(b.durationMinutes * 0.35);
    }
    map.set(b.date, entry);
  }

  const cells: HeatmapDayCell[] = [];
  let activeDaysCount = 0;
  let totalMinutesAll = 0;

  for (let i = totalDays - 1; i >= 0; i--) {
    const date = addDays(todayKey, -i);
    const stat = map.get(date);
    const mins = stat?.totalMinutes ?? 0;
    const completed = stat?.completed ?? 0;
    const scheduled = stat?.scheduled ?? 0;

    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (mins >= 240 || completed >= 4) intensity = 4;
    else if (mins >= 150 || completed >= 3) intensity = 3;
    else if (mins >= 75 || completed >= 2) intensity = 2;
    else if (mins >= 20 || completed >= 1 || scheduled >= 2) intensity = 1;

    if (intensity > 0) activeDaysCount += 1;
    totalMinutesAll += mins;

    cells.push({
      date,
      totalMinutes: mins,
      completedBlocks: completed,
      scheduledBlocks: scheduled,
      intensity,
    });
  }

  return {
    cells,
    activeDaysCount,
    totalFocusedHours: Math.round((totalMinutesAll / 60) * 10) / 10,
  };
}
