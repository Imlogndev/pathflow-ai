import { describe, expect, it } from 'vitest';
import { ensureRewardsState, awardPoints } from '../rewards';
import { validateImportedData } from '../storage';
import { isAdminOrTesterAccount } from '../planLimits';
import { loadAccountWorkspace, saveAccountWorkspace } from '../accounts';
import { generateTermScheduleRange, insertHangoutAndReschedule } from '../scheduler';
import { computeNextSrsState } from '../srs';
import { getWeekOfMonth } from '../date';
import { createInitialFocusPod, mergeFocusPodStates } from '../focusPod';
import { BUILT_IN_THEMES, getReadableAccentTextColor } from '../themeEngine';
import { countLiveUsersByRoom, OnlinePresencePeer } from '../../services/friendsService';
import { createCustomUserWorkspaceData } from '../../data/seedData';
import type { UserAccount, TimelineBlock } from '../../types';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function contrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = lum(hexA);
  const l2 = lum(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('PathFlow P0/P1 Audit Regression Suite (TDD)', () => {
  it('P0#3: ensureRewardsState & awardPoints preserve admin-granted isTester and unlockedAllGarden flags', () => {
    const base = ensureRewardsState({
      points: 100,
      totalEarned: 100,
      streakDays: 2,
      catalog: [],
      history: [],
      isTester: true,
      unlockedAllGarden: true,
    });
    expect(base.isTester).toBe(true);
    expect(base.unlockedAllGarden).toBe(true);

    const awarded = awardPoints(base, 50, 'Hoàn thành phiên học');
    expect(awarded.nextState.isTester).toBe(true);
    expect(awarded.nextState.unlockedAllGarden).toBe(true);
  });

  it('P0#3: validateImportedData strips privilege escalation fields and rejects malformed roadmaps', () => {
    const current = createCustomUserWorkspaceData({
      displayName: 'Test User',
      roleTitle: 'Sinh viên',
      focusStyle: 'balanced',
      targetShiftsPerWeek: 3,
      initialGoalTitle: 'Học tập',
      initialGoalCategory: 'Học tập',
    });

    const escalated = validateImportedData(
      {
        ...current,
        rewards: {
          points: 999999,
          totalEarned: 999999,
          streakDays: 99,
          catalog: [],
          history: [],
          isTester: true,
          unlockedAllGarden: true,
        },
      },
      current
    );
    expect(escalated).not.toBeNull();
    expect(escalated?.rewards?.isTester).toBeFalsy();
    expect(escalated?.rewards?.unlockedAllGarden).toBeFalsy();

    // Malformed roadmap / missing profile arrays must not produce crashable state
    const malformed = validateImportedData(
      {
        profile: {},
        roadmaps: [{}],
        timelineBlocks: [],
      },
      current
    );
    expect(malformed).toBeNull();
  });

  it('P0#3: isAdminOrTesterAccount rejects self-chosen username prefixes like tester_hacker or qa_123', () => {
    const fakeTester: UserAccount = {
      id: 'u_fake',
      username: 'tester_hacker',
      displayName: 'Fake Tester',
      roleTitle: 'Member',
      passwordHash: 'x',
      avatarColor: 'indigo',
      role: 'user',
      planTier: 'free',
      createdAt: new Date().toISOString(),
    };
    const fakeQa: UserAccount = { ...fakeTester, id: 'u_qa', username: 'qa_999' };
    expect(isAdminOrTesterAccount(fakeTester, null)).toBe(false);
    expect(isAdminOrTesterAccount(fakeQa, null)).toBe(false);

    // Real admin or admin-granted isTester flag still passes
    expect(isAdminOrTesterAccount({ ...fakeTester, role: 'admin' }, null)).toBe(true);
    expect(
      isAdminOrTesterAccount(fakeTester, {
        points: 0,
        totalEarned: 0,
        streakDays: 0,
        catalog: [],
        history: [],
        isTester: true,
      })
    ).toBe(true);
  });

  it('P0#6: loadAccountWorkspace preserves rewards and aiUsage across local reloads', () => {
    const store = new Map<string, string>();
    const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });
    try {
      const acc: UserAccount = {
        id: 'acc_local_reload_test',
        username: 'localuser',
        displayName: 'Local User',
        roleTitle: 'Member',
        passwordHash: 'x',
        avatarColor: 'indigo',
        role: 'user',
        planTier: 'free',
        createdAt: new Date().toISOString(),
      };
      const ws = createCustomUserWorkspaceData({
        displayName: acc.displayName,
        roleTitle: acc.roleTitle,
        focusStyle: 'balanced',
        targetShiftsPerWeek: 2,
        initialGoalTitle: 'Goal',
        initialGoalCategory: 'Học tập',
      });
      ws.rewards = {
        points: 350,
        totalEarned: 450,
        streakDays: 5,
        catalog: [],
        history: [],
        isTester: true,
      };
      ws.aiUsage = { date: '2026-12-22', count: 3 };

      saveAccountWorkspace(acc.id, ws);
      const reloaded = loadAccountWorkspace(acc);
      expect(reloaded.rewards?.points).toBe(350);
      expect(reloaded.rewards?.streakDays).toBe(5);
      expect(reloaded.rewards?.isTester).toBe(true);
      expect(reloaded.aiUsage?.count).toBe(3);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });

  it('P0#8: mergeFocusPodStates does not let stale joiner cheers overwrite active timer or wipe sessionsDone', () => {
    const host = {
      ...createInitialFocusPod('POD-SYNC01', 'Room', 'u1', 'An', 50),
      timerRunning: true,
      timerSecondsLeft: 1200,
      timerEndsAt: Date.now() + 1200_000,
      timerUpdatedAt: 2000,
      members: [
        {
          id: 'u1',
          name: 'An',
          status: 'focusing' as const,
          sessionsDone: 3,
          lastActiveAt: '2026-12-22T08:00:00.000Z',
        },
      ],
    };
    const joinerWithCheer = {
      ...createInitialFocusPod('POD-SYNC01', 'Room', 'u2', 'Bình', 50),
      timerRunning: false,
      timerSecondsLeft: 3000,
      timerEndsAt: null,
      timerUpdatedAt: 1000,
      members: [
        {
          id: 'u1',
          name: 'An',
          status: 'focusing' as const,
          sessionsDone: 0,
          lastActiveAt: '2026-12-22T08:05:00.000Z',
        },
        {
          id: 'u2',
          name: 'Bình',
          status: 'focusing' as const,
          sessionsDone: 0,
          lastActiveAt: '2026-12-22T08:05:00.000Z',
        },
      ],
    };
    const merged = mergeFocusPodStates(host, joinerWithCheer);
    expect(merged.timerRunning).toBe(true);
    expect(merged.timerSecondsLeft).toBe(1200);
    const u1 = merged.members.find((m) => m.id === 'u1');
    expect(u1?.sessionsDone).toBe(3);
  });

  it('P0#10: generateTermScheduleRange keeps completed blocks before fromDate and blocks after endDate', () => {
    const ws = createCustomUserWorkspaceData({
      displayName: 'Term User',
      roleTitle: 'Student',
      focusStyle: 'balanced',
      targetShiftsPerWeek: 2,
      initialGoalTitle: 'Math',
      initialGoalCategory: 'Học tập',
    });
    const completedBefore: TimelineBlock = {
      id: 'blk_done_mon',
      date: '2026-03-09', // Monday before Wed 2026-03-11
      title: 'Bài đã học xong thứ 2',
      startMinute: 540,
      durationMinutes: 60,
      category: 'study',
      priority: 'high',
      completed: true,
      isAutoGenerated: true,
    };
    const afterEndBlock: TimelineBlock = {
      id: 'blk_after_end',
      date: '2026-03-20', // Friday after Wed 2026-03-18
      title: 'Kế hoạch sau kỳ',
      startMinute: 600,
      durationMinutes: 60,
      category: 'study',
      priority: 'medium',
      completed: false,
      isAutoGenerated: true,
    };

    const res = generateTermScheduleRange(
      ws.profile,
      ws.roadmaps,
      [completedBefore, afterEndBlock],
      '2026-03-11', // Wednesday
      '2026-03-18'  // Wednesday next week
    );

    expect(res.nextBlocks.some((b) => b.id === 'blk_done_mon' && b.completed)).toBe(true);
    expect(res.nextBlocks.some((b) => b.id === 'blk_after_end')).toBe(true);
    // Should not generate brand-new auto blocks before fromDateKey
    const newBeforeStart = res.nextBlocks.filter(
      (b) => b.date < '2026-03-11' && b.id !== 'blk_done_mon'
    );
    expect(newBeforeStart).toHaveLength(0);
  });

  it('P1#19: SM-2 computeNextSrsState schedules hard <= good on new card and caps hard interval', () => {
    const hardNew = computeNextSrsState(undefined, 'hard', '2026-12-22');
    const goodNew = computeNextSrsState(undefined, 'good', '2026-12-22');
    expect(hardNew.intervalDays).toBeLessThanOrEqual(goodNew.intervalDays);

    const hardLarge = computeNextSrsState(
      { easeFactor: 2.5, intervalDays: 60, repetitions: 5, nextReviewDate: '2026-12-22' },
      'hard',
      '2026-12-22'
    );
    expect(hardLarge.intervalDays).toBeLessThanOrEqual(60);
  });

  it('P1#20: getWeekOfMonth distinguishes 5th week (day 29+) from week 4', () => {
    expect(getWeekOfMonth('2026-03-22')).toBe(4);
    expect(getWeekOfMonth('2026-03-29')).toBe(5);
  });

  it('P1#20: insertHangoutAndReschedule preserves manual personal blocks and completed study blocks', () => {
    const blocks: TimelineBlock[] = [
      {
        id: 'manual_doc',
        date: '2026-12-22',
        title: 'Khám răng định kỳ',
        startMinute: 18 * 60,
        durationMinutes: 60,
        category: 'personal',
        priority: 'high',
        completed: false,
        isAutoGenerated: false,
      },
      {
        id: 'done_study',
        date: '2026-12-22',
        title: 'Ôn xong chương 1',
        startMinute: 19 * 60,
        durationMinutes: 60,
        category: 'study',
        priority: 'high',
        completed: true,
        isAutoGenerated: true,
      },
    ];
    const res = insertHangoutAndReschedule(blocks, {
      date: '2026-12-22',
      startMinute: 18 * 60,
      durationMinutes: 120,
      title: 'Đi cà phê bạn bè',
    });
    expect(res.nextBlocks.some((b) => b.id === 'manual_doc')).toBe(true);
    const doneBlk = res.nextBlocks.find((b) => b.id === 'done_study');
    expect(doneBlk?.date).toBe('2026-12-22');
  });

  it('P0#11: all 10 built-in themes meet WCAG AA (>= 4.5:1) contrast on primary accent buttons', () => {
    for (const theme of BUILT_IN_THEMES) {
      const onAccent = getReadableAccentTextColor(theme.colors.accent);
      const ratio = contrastRatio(theme.colors.accent, onAccent);
      expect(ratio, `Theme ${theme.id} (${theme.colors.accent} vs ${onAccent})`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('Focus Room lobby counts real online peers per room (no hardcoded fake counts)', () => {
    const peers: OnlinePresencePeer[] = [
      {
        userId: 'u1',
        username: 'an',
        displayName: 'An',
        avatarColor: 'indigo',
        status: 'studying',
        roomCode: 'pod-glimmer01',
        roomName: 'The Glimmer',
        lastSeenAt: '2026-12-23T03:00:00.000Z',
      },
      {
        userId: 'u1', // duplicate tab/entry for same user should be deduplicated
        username: 'an',
        displayName: 'An',
        avatarColor: 'indigo',
        status: 'studying',
        roomCode: 'POD-GLIMMER01',
        roomName: 'The Glimmer',
        lastSeenAt: '2026-12-23T03:00:00.000Z',
      },
      {
        userId: 'u2',
        username: 'binh',
        displayName: 'Bình',
        avatarColor: 'emerald',
        status: 'studying',
        roomCode: 'POD-GLIMMER01',
        roomName: 'The Glimmer',
        lastSeenAt: '2026-12-23T03:00:00.000Z',
      },
      {
        userId: 'u3',
        username: 'chi',
        displayName: 'Chi',
        avatarColor: 'rose',
        status: 'online', // browsing Overview, not in any Focus Room
        lastSeenAt: '2026-12-23T03:00:00.000Z',
      },
    ];

    const counts = countLiveUsersByRoom(peers);
    expect(counts['POD-GLIMMER01']).toBe(2);
    expect(counts['POD-QUIET02']).toBeUndefined();

    const withSelf = countLiveUsersByRoom(peers, 'pod-quiet02');
    expect(withSelf['POD-GLIMMER01']).toBe(2);
    expect(withSelf['POD-QUIET02']).toBe(1);
    expect(countLiveUsersByRoom([])).toEqual({});
  });
});
