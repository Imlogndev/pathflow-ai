import { AppData, Roadmap } from '../types';
import { getTodayKey } from './date';

export function exportAppDataToJson(data: AppData, username = 'user'): void {
  // Never export raw API key in backup file for safety
  const safeCopy: AppData = {
    ...data,
    aiSettings: {
      ...data.aiSettings,
      geminiApiKey: '',
    },
  };
  const payload = JSON.stringify(safeCopy, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pathflow-${username}-${getTodayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateImportedData(raw: unknown, currentData: AppData): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.roadmaps) || !Array.isArray(obj.timelineBlocks)) {
    return null;
  }
  return {
    version: 2,
    profile:
      obj.profile && typeof obj.profile === 'object'
        ? (obj.profile as AppData['profile'])
        : currentData.profile,
    roadmaps: obj.roadmaps as AppData['roadmaps'],
    timelineBlocks: obj.timelineBlocks as AppData['timelineBlocks'],
    aiSettings: currentData.aiSettings,
    aiMessages: Array.isArray(obj.aiMessages)
      ? (obj.aiMessages as AppData['aiMessages'])
      : currentData.aiMessages,
    aiUsage: currentData.aiUsage,
    rewards:
      obj.rewards && typeof obj.rewards === 'object'
        ? (obj.rewards as AppData['rewards'])
        : currentData.rewards,
    theme: obj.theme === 'dark' ? 'dark' : 'light',
  };
}

export function getRoadmapStats(roadmap: Roadmap) {
  let totalLessons = 0;
  let completedLessons = 0;
  let totalMinutes = 0;
  let remainingMinutes = 0;

  for (const ms of roadmap.milestones) {
    for (const ls of ms.lessons) {
      totalLessons += 1;
      totalMinutes += ls.estimatedMinutes || 0;
      if (ls.completed) {
        completedLessons += 1;
      } else {
        remainingMinutes += ls.estimatedMinutes || 0;
      }
    }
  }

  const percent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);
  return {
    totalLessons,
    completedLessons,
    totalMinutes,
    remainingMinutes,
    percent,
  };
}
