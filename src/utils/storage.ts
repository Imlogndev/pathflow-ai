import { AppData, Roadmap } from '../types';
import { getTodayKey } from './date';
import { normalizeCompanionPetSettings } from '../data/petQuotes';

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

  // Validate roadmap & milestone structure to prevent crash loops on malformed JSON
  const validRoadmaps = obj.roadmaps.every(
    (rm) =>
      rm &&
      typeof rm === 'object' &&
      typeof (rm as Record<string, unknown>).id === 'string' &&
      typeof (rm as Record<string, unknown>).title === 'string' &&
      Array.isArray((rm as Record<string, unknown>).milestones) &&
      ((rm as Record<string, unknown>).milestones as unknown[]).every(
        (ms) =>
          ms &&
          typeof ms === 'object' &&
          Array.isArray((ms as Record<string, unknown>).lessons)
      )
  );
  if (!validRoadmaps) return null;

  const validBlocks = obj.timelineBlocks.every(
    (b) =>
      b &&
      typeof b === 'object' &&
      typeof (b as Record<string, unknown>).id === 'string' &&
      typeof (b as Record<string, unknown>).date === 'string' &&
      typeof (b as Record<string, unknown>).startMinute === 'number' &&
      typeof (b as Record<string, unknown>).durationMinutes === 'number'
  );
  if (!validBlocks) return null;

  const rawProfile =
    obj.profile && typeof obj.profile === 'object'
      ? (obj.profile as Partial<AppData['profile']>)
      : null;

  const safeProfile: AppData['profile'] = rawProfile
    ? {
        ...currentData.profile,
        ...rawProfile,
        workShifts: Array.isArray(rawProfile.workShifts)
          ? rawProfile.workShifts
          : currentData.profile.workShifts,
        fixedWeeklyEvents: Array.isArray(rawProfile.fixedWeeklyEvents)
          ? rawProfile.fixedWeeklyEvents
          : currentData.profile.fixedWeeklyEvents,
        monthlyEvents: Array.isArray(rawProfile.monthlyEvents)
          ? rawProfile.monthlyEvents
          : currentData.profile.monthlyEvents,
        companionPet: rawProfile.companionPet
          ? normalizeCompanionPetSettings(rawProfile.companionPet)
          : currentData.profile.companionPet,
      }
    : currentData.profile;

  // Never allow JSON import to self-grant Admin/Tester/Garden privilege flags or inflate points
  const rawRewards =
    obj.rewards && typeof obj.rewards === 'object'
      ? (obj.rewards as Partial<NonNullable<AppData['rewards']>>)
      : null;
  const safeRewards: AppData['rewards'] = rawRewards
    ? {
        points: currentData.rewards?.points ?? 0,
        totalEarned: currentData.rewards?.totalEarned ?? 0,
        streakDays:
          typeof rawRewards.streakDays === 'number'
            ? rawRewards.streakDays
            : currentData.rewards?.streakDays ?? 0,
        lastActiveDate: rawRewards.lastActiveDate ?? currentData.rewards?.lastActiveDate,
        catalog: Array.isArray(rawRewards.catalog)
          ? rawRewards.catalog
          : currentData.rewards?.catalog ?? [],
        history: Array.isArray(rawRewards.history)
          ? rawRewards.history
          : currentData.rewards?.history ?? [],
        isTester: currentData.rewards?.isTester,
        unlockedAllGarden: currentData.rewards?.unlockedAllGarden,
      }
    : currentData.rewards;

  return {
    version: 2,
    profile: safeProfile,
    roadmaps: obj.roadmaps as AppData['roadmaps'],
    timelineBlocks: obj.timelineBlocks as AppData['timelineBlocks'],
    aiSettings: currentData.aiSettings,
    aiMessages: Array.isArray(obj.aiMessages)
      ? (obj.aiMessages as AppData['aiMessages'])
      : currentData.aiMessages,
    aiUsage: currentData.aiUsage,
    rewards: safeRewards,
    theme: obj.theme === 'dark' ? 'dark' : 'light',
  };
}

export type ParseBackupResult =
  | {
      ok: true;
      data: AppData;
      summary: { roadmapCount: number; blockCount: number };
    }
  | { ok: false; error: string };

export function parseBackupFileText(
  rawText: string,
  currentData: AppData
): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error:
        'File không phải định dạng JSON hợp lệ. Vui lòng chọn đúng file sao lưu .json của PathFlow (dữ liệu hiện tại chưa bị thay đổi).',
    };
  }

  const valid = validateImportedData(parsed, currentData);
  if (!valid) {
    return {
      ok: false,
      error:
        'File JSON sai định dạng sao lưu PathFlow (thiếu danh sách lộ trình hoặc khung giờ hợp lệ). Dữ liệu hiện tại chưa bị thay đổi.',
    };
  }

  return {
    ok: true,
    data: valid,
    summary: {
      roadmapCount: valid.roadmaps.length,
      blockCount: valid.timelineBlocks.length,
    },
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
