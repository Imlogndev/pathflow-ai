import { describe, expect, it } from 'vitest';
import {
  buildNativeNotificationPlan,
  isMinuteInQuietHours,
  isPathFlowManagedNotificationId,
  PATHFLOW_NOTIFICATION_CHANNEL_ID,
  PATHFLOW_SRS_ID,
} from '../nativeBridge';
import { Roadmap, TimelineBlock, UserLifestyleProfile } from '../../types';

const makeProfile = (overrides?: Partial<UserLifestyleProfile>): UserLifestyleProfile => ({
  userMode: 'student',
  focusStyle: 'balanced',
  wakeTimeMinute: 7 * 60, // 07:00
  sleepTimeMinute: 22 * 60 + 30, // 22:30
  commuteMinutes: 15,
  studyHoursPerDayGoal: 3,
  lifeNote: '',
  workStartMinute: 8 * 60,
  workEndMinute: 17 * 60,
  workingDays: [1, 2, 3, 4, 5],
  targetShiftsPerWeek: 3,
  workShifts: [],
  fixedWeeklyEvents: [],
  monthlyEvents: [],
  ...overrides,
});

const makeRoadmapsWithDueCards = (count: number, todayKey: string): Roadmap[] => [
  {
    id: 'rm_1',
    title: 'Hệ điều hành',
    description: 'Ôn tập',
    category: 'Đại học',
    color: 'indigo',
    createdAt: '2026-12-01T00:00:00Z',
    milestones: [
      {
        id: 'ms_1',
        title: 'Chương 1',
        lessons: [
          {
            id: 'ls_1',
            title: 'Tiến trình & Luồng',
            estimatedMinutes: 45,
            priority: 'high',
            completed: false,
            recallCards: Array.from({ length: count }, (_, idx) => ({
              id: `card_${idx + 1}`,
              question: `Câu hỏi ${idx + 1}`,
              answer: `Đáp án ${idx + 1}`,
              srs: {
                intervalDays: 1,
                easeFactor: 2.5,
                repetitions: 1,
                nextReviewDate: todayKey,
              },
            })),
          },
        ],
      },
    ],
  },
];

describe('nativeBridge notification planning (TDD)', () => {
  const today = '2026-12-23';
  const now = new Date(2026, 11, 23, 10, 0, 0); // 2026-12-23 10:00 local

  it('1. Defaults to OFF when nativeRemindersEnabled is unset or false (returns empty plan)', () => {
    const profile = makeProfile(); // notifications undefined
    const blocks: TimelineBlock[] = [
      {
        id: 'b_1',
        date: today,
        startMinute: 14 * 60,
        durationMinutes: 60,
        title: 'Ôn cấu trúc dữ liệu',
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
    ];

    expect(
      buildNativeNotificationPlan({
        blocks,
        roadmaps: makeRoadmapsWithDueCards(5, today),
        profile,
        now,
      })
    ).toEqual([]);
  });

  it('2. Schedules block reminders 5 minutes before start with block extra payload & channelId', () => {
    const profile = makeProfile({
      notifications: {
        nativeRemindersEnabled: true,
        srsReminderEnabled: false,
        quietHoursEnabled: false,
      },
    });

    const blocks: TimelineBlock[] = [
      {
        id: 'blk_focus_1',
        date: today,
        startMinute: 14 * 60, // 14:00 -> fires at 13:55
        durationMinutes: 60,
        title: 'Tập trung giải đề',
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
      {
        id: 'blk_done',
        date: today,
        startMinute: 15 * 60,
        durationMinutes: 45,
        title: 'Đã xong không nhắc',
        category: 'study',
        priority: 'medium',
        completed: true,
      },
      {
        id: 'blk_break',
        date: today,
        startMinute: 16 * 60,
        durationMinutes: 15,
        title: 'Nghỉ ngắn',
        category: 'break',
        priority: 'low',
        completed: false,
      },
    ];

    const plan = buildNativeNotificationPlan({ blocks, roadmaps: [], profile, now });
    expect(plan).toHaveLength(1);
    expect(plan[0].channelId).toBe(PATHFLOW_NOTIFICATION_CHANNEL_ID);
    expect(plan[0].at.getHours()).toBe(13);
    expect(plan[0].at.getMinutes()).toBe(55);
    expect(plan[0].extra).toEqual({ type: 'block', blockId: 'blk_focus_1' });
    expect(isPathFlowManagedNotificationId(plan[0].id)).toBe(true);
  });

  it('3. Bundles all due SRS flashcards into a SINGLE daily notification at configured time with srs extra', () => {
    const profile = makeProfile({
      notifications: {
        nativeRemindersEnabled: true,
        srsReminderEnabled: true,
        srsReminderHour: 20,
        srsReminderMinute: 30,
        quietHoursEnabled: true,
        quietHoursStartMinute: 22 * 60 + 30,
        quietHoursEndMinute: 7 * 60,
      },
    });

    const plan = buildNativeNotificationPlan({
      blocks: [],
      roadmaps: makeRoadmapsWithDueCards(7, today),
      profile,
      now,
    });

    expect(plan).toHaveLength(1);
    expect(plan[0].id).toBe(PATHFLOW_SRS_ID);
    expect(plan[0].at.getHours()).toBe(20);
    expect(plan[0].at.getMinutes()).toBe(30);
    expect(plan[0].extra).toEqual({ type: 'srs', dueCount: 7 });
    expect(plan[0].title).toContain('7');
    expect(isPathFlowManagedNotificationId(plan[0].id)).toBe(true);
  });

  it('4. Respects Quiet Hours (including overnight wrap-around) for both block and SRS notifications', () => {
    // Overnight quiet hours: 22:30 -> 07:00
    expect(isMinuteInQuietHours(23 * 60, 22 * 60 + 30, 7 * 60)).toBe(true);
    expect(isMinuteInQuietHours(2 * 60, 22 * 60 + 30, 7 * 60)).toBe(true);
    expect(isMinuteInQuietHours(6 * 60 + 59, 22 * 60 + 30, 7 * 60)).toBe(true);
    expect(isMinuteInQuietHours(7 * 60, 22 * 60 + 30, 7 * 60)).toBe(false);
    expect(isMinuteInQuietHours(15 * 60, 22 * 60 + 30, 7 * 60)).toBe(false);

    const profile = makeProfile({
      notifications: {
        nativeRemindersEnabled: true,
        srsReminderEnabled: true,
        srsReminderHour: 23, // 23:00 inside quiet hours -> suppressed!
        srsReminderMinute: 0,
        quietHoursEnabled: true,
        quietHoursStartMinute: 22 * 60 + 30,
        quietHoursEndMinute: 7 * 60,
      },
    });

    const blocks: TimelineBlock[] = [
      {
        id: 'blk_late',
        date: today,
        startMinute: 23 * 60, // fires 22:55 -> inside quiet hours -> suppressed
        durationMinutes: 45,
        title: 'Đọc khuya',
        category: 'study',
        priority: 'low',
        completed: false,
      },
      {
        id: 'blk_day',
        date: today,
        startMinute: 15 * 60, // fires 14:55 -> outside quiet hours -> scheduled
        durationMinutes: 60,
        title: 'Học chiều',
        category: 'study',
        priority: 'high',
        completed: false,
      },
    ];

    const plan = buildNativeNotificationPlan({
      blocks,
      roadmaps: makeRoadmapsWithDueCards(4, today),
      profile,
      now,
    });

    expect(plan).toHaveLength(1);
    expect(plan[0].extra).toEqual({ type: 'block', blockId: 'blk_day' });
  });

  it('5. Managed notification ID predicate isolates PathFlow IDs from unrelated IDs', () => {
    expect(isPathFlowManagedNotificationId(41000)).toBe(true);
    expect(isPathFlowManagedNotificationId(41015)).toBe(true);
    expect(isPathFlowManagedNotificationId(PATHFLOW_SRS_ID)).toBe(true);
    expect(isPathFlowManagedNotificationId(1)).toBe(false);
    expect(isPathFlowManagedNotificationId(99999)).toBe(false);
  });
});
