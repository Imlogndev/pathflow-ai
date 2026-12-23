import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { AppData, Roadmap, TimelineBlock } from '../../types';
import { createCustomUserWorkspaceData } from '../../data/seedData';
import {
  clearGuestCarryoverPending,
  detectGuestMergeOverlaps,
  isGuestCarryoverPending,
  isWorkspaceTrulyEmpty,
  markGuestCarryoverPending,
  mergeGuestIntoCloudWorkspace,
} from '../guestCarryover';
import { loadConflictBackups, saveConflictBackup } from '../cloudConflictBackup';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
  });
}

function makeEmptyWorkspace(): AppData {
  const base = createCustomUserWorkspaceData({
    displayName: 'Cloud User',
    roleTitle: 'User',
    focusStyle: 'balanced',
    targetShiftsPerWeek: 4,
    initialGoalTitle: 'Init',
    initialGoalCategory: 'Học tập',
  });
  return {
    ...base,
    profile: {
      ...base.profile,
      workShifts: [],
      fixedWeeklyEvents: [],
      monthlyEvents: [],
    },
    roadmaps: [],
    timelineBlocks: [],
    aiMessages: [],
    rewards: {
      points: 0,
      totalEarned: 0,
      streakDays: 0,
      catalog: [],
      history: [],
    },
  };
}

function makeBlock(id: string, title: string, startMinute: number, durationMinutes = 60): TimelineBlock {
  return {
    id,
    title,
    date: '2026-12-23',
    startMinute,
    durationMinutes,
    category: 'study',
    priority: 'medium',
    completed: false,
  };
}

function makeRoadmap(id: string, title: string): Roadmap {
  return {
    id,
    title,
    description: 'Test',
    category: 'Học tập',
    color: 'indigo',
    targetDate: '2027-01-30',
    createdAt: '2026-12-23T00:00:00.000Z',
    milestones: [
      {
        id: `${id}-ms`,
        title: 'M1',
        lessons: [],
      },
    ],
  };
}

describe('Guest-to-Cloud carryover rules (zero <= 5 threshold)', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('treats Cloud as empty ONLY when 0 blocks, 0 roadmaps, and 0 other user data', () => {
    const empty = makeEmptyWorkspace();
    expect(isWorkspaceTrulyEmpty(empty)).toBe(true);
    expect(isWorkspaceTrulyEmpty(null)).toBe(false);
    expect(isWorkspaceTrulyEmpty(undefined)).toBe(false);

    // 2, 5, 6 blocks -> NEVER empty
    for (const count of [2, 5, 6]) {
      const ws = makeEmptyWorkspace();
      ws.timelineBlocks = Array.from({ length: count }, (_, i) =>
        makeBlock(`c-${i}`, `Cloud Task ${i + 1}`, 540 + i * 90)
      );
      expect(isWorkspaceTrulyEmpty(ws)).toBe(false);
    }

    // 0 blocks + 1 roadmap -> NEVER empty
    const roadmapOnly = makeEmptyWorkspace();
    roadmapOnly.roadmaps = [makeRoadmap('rm-cloud', 'Cloud Roadmap')];
    expect(isWorkspaceTrulyEmpty(roadmapOnly)).toBe(false);

    // 0 blocks + 0 roadmaps + 1 fixed event -> NEVER empty
    const eventOnly = makeEmptyWorkspace();
    eventOnly.profile.fixedWeeklyEvents = [
      {
        id: 'fe-1',
        title: 'Fixed class',
        dayOfWeek: 3,
        startMinute: 480,
        durationMinutes: 90,
        category: 'study',
      },
    ];
    expect(isWorkspaceTrulyEmpty(eventOnly)).toBe(false);
  });

  it('merges guest blocks without losing Cloud blocks for 2, 5, 6 blocks and roadmap-only Cloud', () => {
    const guest = makeEmptyWorkspace();
    guest.timelineBlocks = [makeBlock('g-1', 'Guest Task 3', 1260, 60)];
    guest.roadmaps = [makeRoadmap('rm-guest', 'Guest Roadmap')];

    for (const count of [2, 5, 6]) {
      const cloud = makeEmptyWorkspace();
      cloud.timelineBlocks = Array.from({ length: count }, (_, i) =>
        makeBlock(`c-${i}`, `Cloud Task ${i + 1}`, 540 + i * 90)
      );

      const merged = mergeGuestIntoCloudWorkspace(cloud, guest);
      expect(merged.timelineBlocks).toHaveLength(count + 1);
      expect(merged.timelineBlocks.some((b) => b.title === 'Cloud Task 1')).toBe(true);
      expect(merged.timelineBlocks.some((b) => b.title === 'Guest Task 3')).toBe(true);
    }

    // Roadmap-only Cloud
    const cloudRoadmapOnly = makeEmptyWorkspace();
    cloudRoadmapOnly.roadmaps = [makeRoadmap('rm-cloud', 'Cloud Roadmap')];
    const mergedRm = mergeGuestIntoCloudWorkspace(cloudRoadmapOnly, guest);
    expect(mergedRm.roadmaps.map((r) => r.title)).toContain('Cloud Roadmap');
    expect(mergedRm.roadmaps.map((r) => r.title)).toContain('Guest Roadmap');
    expect(mergedRm.timelineBlocks.map((b) => b.title)).toContain('Guest Task 3');
  });

  it('is idempotent when merged twice (login twice produces zero duplicate blocks or roadmaps)', () => {
    const cloud = makeEmptyWorkspace();
    cloud.timelineBlocks = [
      makeBlock('c-1', 'Cloud Task 1', 540),
      makeBlock('c-2', 'Cloud Task 2', 840),
    ];
    const guest = makeEmptyWorkspace();
    guest.timelineBlocks = [makeBlock('g-1', 'Guest Task 3', 1260)];
    guest.roadmaps = [makeRoadmap('rm-g', 'Guest Roadmap')];

    const first = mergeGuestIntoCloudWorkspace(cloud, guest);
    const second = mergeGuestIntoCloudWorkspace(first, guest);

    expect(first.timelineBlocks).toHaveLength(3);
    expect(second.timelineBlocks).toHaveLength(3);
    expect(second.roadmaps).toHaveLength(1);
  });

  it('detects time overlaps between new guest blocks and existing Cloud blocks before merging', () => {
    const cloudBlocks = [
      makeBlock('c-1', 'Cloud Task 1', 540, 60), // 09:00-10:00
      makeBlock('c-2', 'Cloud Task 2', 840, 60), // 14:00-15:00
    ];
    const guestBlocks = [
      makeBlock('g-overlap', 'Guest Overlap', 570, 60), // 09:30-10:30 overlaps Cloud Task 1
      makeBlock('g-free', 'Guest Free', 1260, 60), // 21:00-22:00 no overlap
    ];

    const overlaps = detectGuestMergeOverlaps(cloudBlocks, guestBlocks);
    expect(overlaps).toHaveLength(1);
    expect(overlaps[0].guestBlock.title).toBe('Guest Overlap');
    expect(overlaps[0].cloudBlock.title).toBe('Cloud Task 1');
  });

  it('persists pending carryover flag in localStorage across reload/close and saves backup on skip', () => {
    expect(isGuestCarryoverPending()).toBe(false);
    markGuestCarryoverPending();
    expect(isGuestCarryoverPending()).toBe(true);

    // Simulate skip saving a recoverable backup copy of guest data
    const guest = makeEmptyWorkspace();
    guest.timelineBlocks = [makeBlock('g-1', 'Guest Task 3', 1260)];
    saveConflictBackup('user-qa', {
      replacedSource: 'local',
      reason: 'guest-carryover-skipped',
      remoteUpdatedAt: null,
      data: guest,
    });
    clearGuestCarryoverPending();
    expect(isGuestCarryoverPending()).toBe(false);

    const backups = loadConflictBackups('user-qa');
    expect(backups).toHaveLength(1);
    expect(backups[0].reason).toBe('guest-carryover-skipped');
    expect(backups[0].data.timelineBlocks[0].title).toBe('Guest Task 3');
  });

  it('App.tsx contains zero <= 5 timelineBlocks thresholds', () => {
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSrc).not.toContain('timelineBlocks.length <= 5');
    expect(appSrc).not.toContain('existingBlocks.length <= 5');
  });
});
