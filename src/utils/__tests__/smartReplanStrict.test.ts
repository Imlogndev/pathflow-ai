import { describe, expect, it } from 'vitest';
import {
  buildSmartReplanProposal,
  detectDeadlineStress,
  isBlockFixedOrLocked,
  REST_GAP_MINUTES,
} from '../smartReplan';
import { TimelineBlock, UserLifestyleProfile } from '../../types';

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

describe('smartReplan strict constraints (TDD)', () => {
  const today = '2026-12-23'; // Wednesday (dayOfWeek = 3)
  const tomorrow = '2026-12-24';

  it('1. Preserves fixed/locked blocks (school, work, event, isLocked, fixedWeeklyEvents) untouched and does not trigger replan when only fixed blocks passed', () => {
    const profile = makeProfile({
      fixedWeeklyEvents: [
        {
          id: 'fe_1',
          dayOfWeek: 3,
          title: 'Họp nhóm cố định',
          startMinute: 9 * 60,
          durationMinutes: 60,
          category: 'personal',
        },
      ],
    });

    const blocks: TimelineBlock[] = [
      {
        id: 'b_school',
        date: today,
        startMinute: 7 * 60 + 30,
        durationMinutes: 90,
        title: 'Tiết học cố định trên lớp',
        category: 'school',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b_work',
        date: today,
        startMinute: 10 * 60,
        durationMinutes: 120,
        title: 'Ca làm việc cố định',
        category: 'work',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b_locked',
        date: today,
        startMinute: 12 * 60,
        durationMinutes: 45,
        title: 'Khối tự học đã khóa',
        category: 'study',
        priority: 'high',
        completed: false,
        isLocked: true,
      },
      {
        id: 'b_fixed_ev',
        date: today,
        startMinute: 9 * 60,
        durationMinutes: 60,
        title: 'Họp nhóm cố định',
        category: 'personal',
        priority: 'medium',
        completed: false,
      },
    ];

    expect(isBlockFixedOrLocked(blocks[0], profile)).toBe(true);
    expect(isBlockFixedOrLocked(blocks[1], profile)).toBe(true);
    expect(isBlockFixedOrLocked(blocks[2], profile)).toBe(true);
    expect(isBlockFixedOrLocked(blocks[3], profile)).toBe(true);

    // At 15:00, all 4 blocks have passed, yet none should be moved or trigger deadline rescue
    const stress = detectDeadlineStress(blocks, [], today, 15 * 60, profile);
    expect(stress.needsRescue).toBe(false);
    expect(stress.overdueCount).toBe(0);

    const proposal = buildSmartReplanProposal(blocks, profile, today, 15 * 60);
    expect(proposal.changes).toHaveLength(0);
    expect(proposal.nextBlocks).toEqual(blocks);
  });

  it('2. Never schedules a rescheduled block overlapping sleepTimeMinute or before wakeTimeMinute', () => {
    const profile = makeProfile({
      wakeTimeMinute: 7 * 60,
      sleepTimeMinute: 22 * 60, // 22:00 strict sleep time
    });

    const blocks: TimelineBlock[] = [
      {
        id: 'b_missed',
        date: today,
        startMinute: 9 * 60,
        durationMinutes: 90,
        title: 'Ôn thuật toán chuyên sâu',
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
    ];

    // Now is 21:00 -> only 60 mins left before 22:00 sleep -> 90m block MUST NOT overlap sleep, must move to tomorrow >= wakeTimeMinute
    const proposal = buildSmartReplanProposal(blocks, profile, today, 21 * 60);
    expect(proposal.changes).toHaveLength(1);
    const moved = proposal.nextBlocks.find((b) => b.id === 'b_missed')!;
    expect(moved.date).toBe(tomorrow);
    expect(moved.startMinute).toBeGreaterThanOrEqual(profile.wakeTimeMinute);
    expect(moved.startMinute + moved.durationMinutes).toBeLessThanOrEqual(profile.sleepTimeMinute);
  });

  it('3. Leaves at least REST_GAP_MINUTES (15m) rest gap BOTH before and after existing blocks and between rescheduled blocks', () => {
    const profile = makeProfile({
      wakeTimeMinute: 7 * 60,
      sleepTimeMinute: 23 * 60,
    });

    const blocks: TimelineBlock[] = [
      {
        id: 'b_missed_1',
        date: today,
        startMinute: 8 * 60,
        durationMinutes: 45,
        title: 'Bài tập 1 bị lỡ',
        category: 'study',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b_missed_2',
        date: today,
        startMinute: 9 * 60,
        durationMinutes: 45,
        title: 'Bài tập 2 bị lỡ',
        category: 'study',
        priority: 'medium',
        completed: false,
      },
      {
        // Tight window before this block: at now=14:00, earliest is 14:15.
        // Putting a 45m block at 14:15..15:00 would leave 0m gap before 15:00 -> MUST skip to after 16:00 + 15m!
        id: 'b_existing_future',
        date: today,
        startMinute: 15 * 60,
        durationMinutes: 60,
        title: 'Họp cố định chiều',
        category: 'work',
        priority: 'high',
        completed: false,
      },
    ];

    const proposal = buildSmartReplanProposal(blocks, profile, today, 14 * 60);
    expect(proposal.changes).toHaveLength(2);

    const m1 = proposal.nextBlocks.find((b) => b.id === 'b_missed_1')!;
    const m2 = proposal.nextBlocks.find((b) => b.id === 'b_missed_2')!;
    const fixed = proposal.nextBlocks.find((b) => b.id === 'b_existing_future')!;

    expect(m1.date).toBe(today);
    expect(m2.date).toBe(today);
    expect(fixed.startMinute).toBe(15 * 60); // Fixed block unchanged

    // m1 must start >= 16:15 (15m after fixed ends at 16:00) because 14:15..15:00 has 0m gap before 15:00
    expect(m1.startMinute).toBeGreaterThanOrEqual(fixed.startMinute + fixed.durationMinutes + REST_GAP_MINUTES);
    // m2 must start >= m1 end + 15m
    expect(m2.startMinute).toBeGreaterThanOrEqual(m1.startMinute + m1.durationMinutes + REST_GAP_MINUTES);
  });

  it('4. Spills overflow blocks cleanly to tomorrow without deleting any block', () => {
    const profile = makeProfile({
      wakeTimeMinute: 7 * 60,
      sleepTimeMinute: 21 * 60, // 21:00
    });

    const blocks: TimelineBlock[] = [
      {
        id: 'b_fit_today',
        date: today,
        startMinute: 8 * 60,
        durationMinutes: 60,
        title: 'Việc 1 (đủ chỗ hôm nay)',
        category: 'study',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b_spill_tomorrow',
        date: today,
        startMinute: 10 * 60,
        durationMinutes: 90,
        title: 'Việc 2 (tràn sang ngày mai)',
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b_busy_evening',
        date: today,
        startMinute: 19 * 60 + 30,
        durationMinutes: 90,
        title: 'Sự kiện tối cố định',
        category: 'event',
        priority: 'high',
        completed: false,
      },
    ];

    // Now is 18:00 -> 18:15..19:15 fits b_fit_today (with 15m gap before 19:30 event),
    // after 21:00 is sleep -> b_spill_tomorrow MUST spill to tomorrow, and total blocks = 3 (none deleted)
    const proposal = buildSmartReplanProposal(blocks, profile, today, 18 * 60);
    expect(proposal.nextBlocks).toHaveLength(blocks.length);
    expect(proposal.preservedCount).toBe(blocks.length);

    const fitToday = proposal.nextBlocks.find((b) => b.id === 'b_fit_today')!;
    const spilled = proposal.nextBlocks.find((b) => b.id === 'b_spill_tomorrow')!;
    const spilledChange = proposal.changes.find((c) => c.blockId === 'b_spill_tomorrow')!;

    expect(fitToday.date).toBe(today);
    expect(fitToday.startMinute).toBe(18 * 60 + 15);
    expect(spilled.date).toBe(tomorrow);
    expect(spilledChange.movedToTomorrow).toBe(true);
  });

  it('5. Does not mutate original blocks so Undo restores exact original state', () => {
    const profile = makeProfile();
    const originalBlocks: TimelineBlock[] = [
      {
        id: 'b_undo_1',
        date: today,
        startMinute: 8 * 60,
        durationMinutes: 60,
        title: 'Đọc chương 3',
        category: 'study',
        priority: 'medium',
        completed: false,
      },
      {
        id: 'b_undo_fixed',
        date: today,
        startMinute: 14 * 60,
        durationMinutes: 90,
        title: 'Lớp học chiều',
        category: 'school',
        priority: 'high',
        completed: false,
      },
    ];

    const snapshotBefore = structuredClone(originalBlocks);
    const proposal = buildSmartReplanProposal(originalBlocks, profile, today, 13 * 60);

    expect(proposal.changes).toHaveLength(1);
    // Original array & objects remain completely untouched (pure function)
    expect(originalBlocks).toEqual(snapshotBefore);

    // Simulating Apply -> Undo restores exact original state
    let currentBlocks = proposal.nextBlocks;
    expect(currentBlocks.find((b) => b.id === 'b_undo_1')?.startMinute).not.toBe(8 * 60);
    currentBlocks = snapshotBefore;
    expect(currentBlocks).toEqual(originalBlocks);
  });
});
