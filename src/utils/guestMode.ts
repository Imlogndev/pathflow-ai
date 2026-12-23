import {
  AppData,
  Chronotype,
  FixedWeeklyEvent,
  Roadmap,
  UserAccount,
  UserLifestyleProfile,
  UserMode,
} from '../types';
import {
  COMMUNITY_ROADMAP_TEMPLATES,
  instantiateCommunityTemplate,
} from '../data/communityTemplates';
import { generateBalancedWeekSchedule } from './scheduler';
import { createId, getTodayKey } from './date';
import { getDefaultRewardsState } from './rewards';

export const GUEST_ACCOUNT_ID = 'guest_local_sandbox';
const GUEST_STORAGE_KEY = 'pathflow_guest_workspace_v1';

export type BusyPreset = 'morning-classes' | 'office-9to5' | 'flexible-shifts';

export interface GuestWizardInput {
  displayName?: string;
  userMode: UserMode;
  chronotype: Chronotype;
  busyPreset: BusyPreset;
  templateId?: string;
  customGoalTitle?: string;
}

export function isGuestAccount(account: UserAccount | null | undefined): boolean {
  return account?.id === GUEST_ACCOUNT_ID;
}

export function applyTemplateToGuestWorkspace(
  existingData: AppData,
  templateId: string
): AppData {
  const tpl = COMMUNITY_ROADMAP_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return existingData;
  const alreadyExists = existingData.roadmaps.some(
    (r) => r.title.trim().toLowerCase() === tpl.title.trim().toLowerCase()
  );
  if (alreadyExists) return existingData;
  const cloned = instantiateCommunityTemplate(tpl);
  return {
    ...existingData,
    roadmaps: [cloned, ...existingData.roadmaps],
  };
}

export function createGuestAccount(
  displayName: string,
  userMode: UserMode
): UserAccount {
  const roleTitle =
    userMode === 'student'
      ? 'Sinh viên (Trải nghiệm nhanh)'
      : userMode === 'freelancer'
      ? 'Freelancer (Trải nghiệm nhanh)'
      : 'Người đi làm (Trải nghiệm nhanh)';
  return {
    id: GUEST_ACCOUNT_ID,
    username: 'khach_trai_nghiem',
    displayName: displayName.trim() || 'Bạn mới',
    roleTitle,
    passwordHash: 'guest',
    avatarColor: 'indigo',
    role: 'user',
    planTier: 'free',
    createdAt: new Date().toISOString(),
  };
}

function buildStarterFixedEvents(preset: BusyPreset): FixedWeeklyEvent[] {
  if (preset === 'morning-classes') {
    return [
      {
        id: createId('fixev'),
        dayOfWeek: 1,
        title: 'Lịch học cố định sáng Thứ 2',
        startMinute: 7 * 60 + 30,
        durationMinutes: 150,
        category: 'school',
      },
      {
        id: createId('fixev'),
        dayOfWeek: 3,
        title: 'Lịch học cố định sáng Thứ 4',
        startMinute: 7 * 60 + 30,
        durationMinutes: 150,
        category: 'school',
      },
      {
        id: createId('fixev'),
        dayOfWeek: 5,
        title: 'Lịch học cố định sáng Thứ 6',
        startMinute: 7 * 60 + 30,
        durationMinutes: 150,
        category: 'school',
      },
    ];
  }
  if (preset === 'office-9to5') {
    return [
      {
        id: createId('fixev'),
        dayOfWeek: 1,
        title: 'Họp giao ban đầu tuần',
        startMinute: 9 * 60,
        durationMinutes: 60,
        category: 'work',
      },
      {
        id: createId('fixev'),
        dayOfWeek: 4,
        title: 'Review tiến độ dự án',
        startMinute: 14 * 60,
        durationMinutes: 60,
        category: 'work',
      },
    ];
  }
  return [];
}

export function buildGuestWorkspaceFromWizard(input: GuestWizardInput): {
  account: UserAccount;
  data: AppData;
  summary: {
    blocksGenerated: number;
    spacedReviews: number;
    roadmapTitle: string;
  };
} {
  const today = getTodayKey();
  const account = createGuestAccount(input.displayName || 'Bạn mới', input.userMode);

  const tpl =
    COMMUNITY_ROADMAP_TEMPLATES.find((t) => t.id === input.templateId) ??
    COMMUNITY_ROADMAP_TEMPLATES[0];

  const primaryRoadmap: Roadmap = input.customGoalTitle?.trim()
    ? {
        ...instantiateCommunityTemplate(tpl),
        title: input.customGoalTitle.trim(),
        description: 'Lộ trình khởi tạo nhanh trong 30 giây theo mục tiêu riêng của bạn.',
      }
    : instantiateCommunityTemplate(tpl);

  const wakeTimeMinute =
    input.chronotype === 'early-bird'
      ? 6 * 60
      : input.chronotype === 'night-owl'
      ? 8 * 60
      : 6 * 60 + 45;
  const sleepTimeMinute =
    input.chronotype === 'early-bird'
      ? 22 * 60 + 30
      : input.chronotype === 'night-owl'
      ? 23 * 60 + 55
      : 23 * 60 + 15;

  const profile: UserLifestyleProfile = {
    userMode: input.userMode,
    focusStyle: 'balanced',
    targetShiftsPerWeek: input.busyPreset === 'flexible-shifts' ? 3 : 2,
    workStartMinute: input.busyPreset === 'office-9to5' ? 8 * 60 + 30 : undefined,
    workEndMinute: input.busyPreset === 'office-9to5' ? 17 * 60 + 30 : undefined,
    workingDays: input.busyPreset === 'office-9to5' ? [1, 2, 3, 4, 5] : undefined,
    wakeTimeMinute,
    sleepTimeMinute,
    commuteMinutes: 20,
    studyHoursPerDayGoal: input.userMode === 'student' ? 3 : 2,
    lifeNote: 'Cân bằng giữa học tập, công việc, thể dục và những buổi đi chơi nạp năng lượng.',
    studyMethod: 'ultradian-90',
    enableSpacedRepetition: true,
    habits: {
      chronotype: input.chronotype,
      preferredStudyPeriod: 'auto',
      exerciseDays: [2, 4, 6],
      exerciseTimeMinute: 17 * 60 + 30,
      preferredSocialDays: [6, 0],
      maxDailyFocusHours: input.userMode === 'student' ? 4 : 3,
      autoAdaptFromHistory: true,
    },
    workShifts: [
      { id: 'sh_1', name: 'Ca sáng', startMinute: 7 * 60, endMinute: 11 * 60 + 30, enabled: true },
      { id: 'sh_2', name: 'Ca chiều', startMinute: 13 * 60, endMinute: 17 * 60, enabled: true },
      { id: 'sh_3', name: 'Ca tối', startMinute: 18 * 60, endMinute: 21 * 60 + 30, enabled: true },
    ],
    fixedWeeklyEvents: buildStarterFixedEvents(input.busyPreset),
    monthlyEvents: [],
  };

  const weekRes = generateBalancedWeekSchedule(profile, [primaryRoadmap], today);

  // Defensive zero-overlap pass for guest starter schedule
  const byDate = new Map<string, typeof weekRes.blocks>();
  for (const blk of weekRes.blocks) {
    const list = byDate.get(blk.date) ?? [];
    list.push(blk);
    byDate.set(blk.date, list);
  }
  const cleanBlocks: typeof weekRes.blocks = [];
  for (const list of byDate.values()) {
    const sorted = [...list].sort((a, b) => a.startMinute - b.startMinute);
    let lastEnd = -1;
    for (const blk of sorted) {
      if (blk.startMinute < lastEnd) {
        const shiftedStart = Math.min(23 * 60 - blk.durationMinutes, lastEnd + 15);
        if (shiftedStart >= lastEnd) {
          cleanBlocks.push({ ...blk, startMinute: shiftedStart });
          lastEnd = shiftedStart + blk.durationMinutes;
        }
      } else {
        cleanBlocks.push(blk);
        lastEnd = blk.startMinute + blk.durationMinutes;
      }
    }
  }

  const data: AppData = {
    version: 1,
    profile,
    roadmaps: [primaryRoadmap],
    timelineBlocks: cleanBlocks,
    aiSettings: {
      geminiApiKey: '',
      model: 'gemini-3.8-flash',
    },
    aiMessages: [
      {
        id: createId('msg'),
        role: 'assistant',
        content: `Chào ${account.displayName}! Tôi vừa thiết lập nhanh lộ trình "${primaryRoadmap.title}" và xếp sẵn ${weekRes.blocks.length} khung giờ cân bằng tuần này theo nhịp sinh học của bạn. Bạn có thể kéo-thả khung giờ, bấm Học ngay hoặc đăng ký miễn phí để lưu lên Cloud nhé!`,
        createdAt: new Date().toISOString(),
        engine: 'offline',
      },
    ],
    rewards: getDefaultRewardsState(),
    theme: 'light',
  };

  return {
    account,
    data,
    summary: {
      blocksGenerated: weekRes.blocks.length,
      spacedReviews: weekRes.summary.spacedReviewCount,
      roadmapTitle: primaryRoadmap.title,
    },
  };
}

export function saveGuestSession(account: UserAccount, data: AppData): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify({ account, data }));
  } catch {
    // ignore quota errors
  }
}

export function loadGuestSession(): { account: UserAccount; data: AppData } | null {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { account?: UserAccount; data?: AppData };
    if (parsed.account && parsed.data) {
      return { account: parsed.account, data: parsed.data };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearGuestSession(): void {
  try {
    localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch {
    // ignore
  }
}
