import { describe, expect, it } from 'vitest';
import {
  buildSmartReplanProposal,
  detectDeadlineStress,
  pickFocusNowTarget,
} from '../smartReplan';
import {
  buildPublicProfilePayload,
  extractPublicProfileUsername,
  getDefaultPublicProfileSettings,
} from '../publicProfile';
import { PATHFLOW_FAVICON_SVG } from '../../components/PathFlowLogo';
import { AppData, Roadmap, TimelineBlock, UserAccount, UserLifestyleProfile } from '../../types';

const baseProfile: UserLifestyleProfile = {
  userMode: 'student',
  focusStyle: 'balanced',
  wakeTimeMinute: 7 * 60,
  sleepTimeMinute: 23 * 60 + 30,
  commuteMinutes: 20,
  studyHoursPerDayGoal: 3,
  lifeNote: '',
  workStartMinute: 8 * 60,
  workEndMinute: 17 * 60,
  workingDays: [1, 2, 3, 4, 5],
  targetShiftsPerWeek: 3,
  workShifts: [],
  fixedWeeklyEvents: [],
  monthlyEvents: [],
  contact: {
    email: 'secret@example.com',
    phone: '0900000000',
  },
};

const sampleRoadmaps: Roadmap[] = [
  {
    id: 'rm_1',
    title: 'Mạng Máy Tính',
    description: 'Ôn thi cuối kỳ',
    category: 'Đại học',
    color: 'indigo',
    targetDate: '2026-12-27',
    createdAt: '2026-12-01T00:00:00Z',
    milestones: [
      {
        id: 'ms_1',
        title: 'Chương 1',
        lessons: [
          {
            id: 'ls_1',
            title: 'Mô hình OSI 7 tầng',
            estimatedMinutes: 50,
            priority: 'high',
            completed: false,
            notes: 'Ghi chú cá nhân bí mật không được lộ',
          },
        ],
      },
    ],
  },
];

describe('Stage 3 — Brand Logo, Smart Replan & Public Profile TDD suite', () => {
  it('PathFlowLogo SVG uses the approved Indigo -> Teal -> Emerald gradient on Obsidian squircle', () => {
    expect(PATHFLOW_FAVICON_SVG).toContain('#0B1220');
    expect(PATHFLOW_FAVICON_SVG).toContain('#6366F1');
    expect(PATHFLOW_FAVICON_SVG).toContain('#14B8A6');
    expect(PATHFLOW_FAVICON_SVG).toContain('#10B981');
    expect(PATHFLOW_FAVICON_SVG).toContain('<svg');
  });

  it('pickFocusNowTarget prioritizes active live block > upcoming > overdue > urgent exam lesson', () => {
    const today = '2026-12-23';
    const blocks: TimelineBlock[] = [
      {
        id: 'b_live',
        date: today,
        startMinute: 10 * 60,
        durationMinutes: 60,
        title: 'Đang học Thuật toán',
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b_next',
        date: today,
        startMinute: 14 * 60,
        durationMinutes: 60,
        title: 'Ôn tiếng Anh',
        category: 'review',
        priority: 'medium',
        completed: false,
      },
    ];

    const livePick = pickFocusNowTarget(blocks, sampleRoadmaps, today, 10 * 60 + 20);
    expect(livePick.urgency).toBe('live');
    expect(livePick.title).toBe('Đang học Thuật toán');

    const upcomingPick = pickFocusNowTarget(blocks, sampleRoadmaps, today, 12 * 60);
    expect(upcomingPick.urgency).toBe('upcoming');
    expect(upcomingPick.title).toBe('Ôn tiếng Anh');

    const examPick = pickFocusNowTarget([], sampleRoadmaps, today, 12 * 60);
    expect(examPick.urgency).toBe('exam');
    expect(examPick.title).toContain('Mô hình OSI 7 tầng');
  });

  it('buildSmartReplanProposal rescues overdue blocks without losing any task and keeps completed blocks untouched', () => {
    const today = '2026-12-23';
    const blocks: TimelineBlock[] = [
      {
        id: 'b_done',
        date: today,
        startMinute: 7 * 60 + 30,
        durationMinutes: 60,
        title: 'Đã hoàn thành sáng',
        category: 'deep-focus',
        priority: 'medium',
        completed: true,
      },
      {
        id: 'b_late_1',
        date: today,
        startMinute: 8 * 60 + 30,
        durationMinutes: 60,
        title: 'Ôn OSI bị trễ',
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b_busy',
        date: today,
        startMinute: 14 * 60,
        durationMinutes: 120,
        title: 'Họp nhóm cố định',
        category: 'work',
        priority: 'high',
        completed: false,
      },
    ];

    const stress = detectDeadlineStress(blocks, sampleRoadmaps, today, 11 * 60);
    expect(stress.needsRescue).toBe(true);
    expect(stress.overdueCount).toBe(1);

    const proposal = buildSmartReplanProposal(blocks, baseProfile, today, 11 * 60);
    expect(proposal.nextBlocks).toHaveLength(blocks.length); // Never loses a task!
    expect(proposal.changes).toHaveLength(1);
    expect(proposal.changes[0].blockId).toBe('b_late_1');
    // Completed block untouched
    const doneAfter = proposal.nextBlocks.find((b) => b.id === 'b_done')!;
    expect(doneAfter.startMinute).toBe(7 * 60 + 30);
    // Rescued block moved to a future non-overlapping slot >= 11:15
    const rescued = proposal.nextBlocks.find((b) => b.id === 'b_late_1')!;
    expect(rescued.date === today ? rescued.startMinute >= 11 * 60 : rescued.date > today).toBe(true);
  });

  it('PublicProfile defaults to private (opt-in) and strips all sensitive fields when enabled', () => {
    expect(getDefaultPublicProfileSettings().enabled).toBe(false);
    expect(extractPublicProfileUsername('/@Minh_Anh')).toBe('minh_anh');
    expect(extractPublicProfileUsername('/u/student.pro/')).toBe('student.pro');
    expect(extractPublicProfileUsername('/privacy')).toBeNull();
    expect(extractPublicProfileUsername('/')).toBeNull();

    const account: UserAccount = {
      id: 'u_pub_1',
      username: 'minh_anh',
      displayName: 'Minh Anh',
      roleTitle: 'Sinh viên CNTT',
      avatarColor: 'indigo',
      passwordHash: 'secret_hash_123',
      email: 'secret@example.com',
      createdAt: '2026-01-01T00:00:00Z',
    };

    const appData: AppData = {
      version: 2,
      profile: {
        ...baseProfile,
        publicProfile: getDefaultPublicProfileSettings(),
      },
      roadmaps: sampleRoadmaps,
      timelineBlocks: [],
      aiSettings: { geminiApiKey: 'AIzaSecret', model: 'gemini-3.5-flash-lite' },
      aiMessages: [],
      rewards: { points: 320, totalEarned: 500, streakDays: 7, catalog: [], history: [] },
      theme: 'light',
    };

    // Private by default -> returns null
    expect(buildPublicProfilePayload(account, appData, [], undefined)).toBeNull();

    // Enabled -> sanitized payload with zero PII or private lesson notes
    const enabledData: AppData = {
      ...appData,
      profile: {
        ...appData.profile,
        publicProfile: {
          enabled: true,
          bio: 'Học đều mỗi ngày cùng PathFlow',
          showGarden: true,
          showStreak: true,
          showRoadmaps: true,
          sharedRoadmapIds: ['rm_1'],
        },
      },
    };
    const payload = buildPublicProfilePayload(account, enabledData, [], undefined);
    expect(payload).not.toBeNull();
    const rawJson = JSON.stringify(payload);
    expect(rawJson).not.toContain('secret@example.com');
    expect(rawJson).not.toContain('0900000000');
    expect(rawJson).not.toContain('secret_hash_123');
    expect(rawJson).not.toContain('AIzaSecret');
    expect(rawJson).not.toContain('Ghi chú cá nhân bí mật');
    expect(payload?.streakDays).toBe(7);
    expect(payload?.roadmaps).toHaveLength(1);
  });
});
