import { describe, expect, it } from 'vitest';
import {
  generateBalancedWeekSchedule,
  generateTermScheduleRange,
  getTermPhaseForDate,
  insertHangoutAndReschedule,
  isFixedEventActiveOnDate,
} from '../scheduler';
import { computeNextSrsState, getDueFlashcards } from '../srs';
import {
  parseCsvScheduleContent,
  parseIcsFileContent,
  parseRawTextOffline,
} from '../../services/importService';
import {
  decodeAnonymousBusyCode,
  encodeAnonymousBusyCode,
  findCommonFreeSlots,
} from '../freeSlotShare';
import {
  awardPoints,
  DEFAULT_REWARD_CATALOG,
  getDefaultRewardsState,
  getLevelInfo,
  redeemReward,
} from '../rewards';
import { addDays, getTodayKey, getWeekDates } from '../date';
import { Roadmap, TimelineBlock, UserLifestyleProfile } from '../../types';

function makeGenericProfile(overrides?: Partial<UserLifestyleProfile>): UserLifestyleProfile {
  return {
    userMode: 'student',
    focusStyle: 'balanced',
    targetShiftsPerWeek: 3,
    wakeTimeMinute: 6 * 60 + 30,
    sleepTimeMinute: 23 * 60,
    commuteMinutes: 20,
    studyHoursPerDayGoal: 3,
    lifeNote: 'Cân bằng học tập, làm việc và nghỉ ngơi',
    enableSpacedRepetition: true,
    studyMethod: 'ultradian-90',
    termConfig: {
      termName: 'Học kỳ Mẫu',
      termStartDate: '2027-02-01',
      termEndDate: '2027-04-30',
    },
    habits: {
      chronotype: 'early-bird',
      preferredStudyPeriod: 'auto',
      exerciseDays: [2, 4, 6],
      exerciseTimeMinute: 17 * 60 + 30,
      preferredSocialDays: [6, 0],
      maxDailyFocusHours: 4,
      autoAdaptFromHistory: true,
    },
    workShifts: [
      { id: 'sh_m', name: 'Ca sáng', startMinute: 7 * 60, endMinute: 11 * 60 + 30, enabled: true },
      { id: 'sh_a', name: 'Ca chiều', startMinute: 13 * 60, endMinute: 17 * 60, enabled: true },
      { id: 'sh_e', name: 'Ca tối', startMinute: 18 * 60, endMinute: 21 * 60 + 30, enabled: true },
    ],
    fixedWeeklyEvents: [
      {
        id: 'fe_1',
        dayOfWeek: 1,
        title: 'Lớp Môn Chuyên Ngành A',
        startMinute: 8 * 60,
        durationMinutes: 120,
        category: 'school',
      },
      {
        id: 'fe_2',
        dayOfWeek: 3,
        title: 'Lớp Môn Cơ Sở B',
        startMinute: 13 * 60 + 30,
        durationMinutes: 120,
        category: 'school',
      },
    ],
    monthlyEvents: [],
    ...overrides,
  };
}

function makeGenericRoadmaps(): Roadmap[] {
  return [
    {
      id: 'rm_hard',
      title: 'Giải thuật & Cấu trúc dữ liệu',
      description: 'Môn lõi có độ khó cao và deadline sớm',
      category: 'Chuyên ngành',
      color: 'indigo',
      difficulty: 'hard',
      targetDate: '2027-02-20',
      createdAt: '2027-01-15T00:00:00.000Z',
      milestones: [
        {
          id: 'ms_h1',
          title: 'Chương 1: Đệ quy & Cây',
          dueDate: '2027-02-12',
          lessons: [
            {
              id: 'ls_h1',
              title: 'Bài 1: Phân tích độ phức tạp & Đệ quy',
              estimatedMinutes: 90,
              priority: 'high',
              completed: false,
            },
            {
              id: 'ls_h2',
              title: 'Bài 2: Cây nhị phân tìm kiếm',
              estimatedMinutes: 90,
              priority: 'high',
              completed: false,
            },
          ],
        },
      ],
    },
    {
      id: 'rm_easy',
      title: 'Kỹ năng thuyết trình cơ bản',
      description: 'Môn nhẹ hơn, deadline xa hơn',
      category: 'Kỹ năng mềm',
      color: 'emerald',
      difficulty: 'easy',
      targetDate: '2027-04-20',
      createdAt: '2027-01-15T00:00:00.000Z',
      milestones: [
        {
          id: 'ms_e1',
          title: 'Chương 1: Cấu trúc bài nói',
          dueDate: '2027-04-05',
          lessons: [
            {
              id: 'ls_e1',
              title: 'Bài 1: Mở đầu thu hút khán giả',
              estimatedMinutes: 45,
              priority: 'low',
              completed: false,
            },
          ],
        },
      ],
    },
  ];
}

describe('Scheduler & Science Optimization Engine', () => {
  it('classifies term phases accurately across pre-term, active-term, exam-sprint and post-term', () => {
    const profile = makeGenericProfile();
    expect(getTermPhaseForDate('2027-01-20', profile).phase).toBe('pre-term');
    expect(getTermPhaseForDate('2027-02-10', profile).phase).toBe('active-term');
    expect(getTermPhaseForDate('2027-04-20', profile).phase).toBe('exam-sprint');
    expect(getTermPhaseForDate('2027-05-05', profile).phase).toBe('post-term');
  });

  it('activates fixed school events only within term start and end dates', () => {
    const profile = makeGenericProfile();
    const schoolEvent = profile.fixedWeeklyEvents[0];
    expect(isFixedEventActiveOnDate(schoolEvent, '2027-01-25', profile)).toBe(false);
    expect(isFixedEventActiveOnDate(schoolEvent, '2027-02-01', profile)).toBe(true);
    expect(isFixedEventActiveOnDate(schoolEvent, '2027-04-30', profile)).toBe(true);
    expect(isFixedEventActiveOnDate(schoolEvent, '2027-05-03', profile)).toBe(false);
  });

  it('ranks hard/urgent subjects into longer cognitive-peak blocks and links Spaced Repetition reviews', () => {
    const profile = makeGenericProfile();
    const roadmaps = makeGenericRoadmaps();
    const res = generateBalancedWeekSchedule(profile, roadmaps, '2027-02-02');

    expect(res.summary.classesCount).toBe(2);
    expect(res.summary.studyBlocksCount).toBeGreaterThan(0);

    const hardStudy = res.blocks.find(
      (b) =>
        b.linkedRoadmapId === 'rm_hard' &&
        (b.category === 'deep-focus' || b.category === 'study')
    );
    expect(hardStudy).toBeDefined();
    expect(hardStudy!.durationMinutes).toBeGreaterThanOrEqual(75);

    const easyStudy = res.blocks.find(
      (b) =>
        b.linkedRoadmapId === 'rm_easy' &&
        (b.category === 'deep-focus' || b.category === 'study')
    );
    if (easyStudy) {
      expect(easyStudy.durationMinutes).toBeLessThanOrEqual(60);
    }

    const spacedReviews = res.blocks.filter((b) => b.scienceTag === 'Spaced +24h');
    expect(spacedReviews.length).toBeGreaterThan(0);
    const linkedSpacedReviews = spacedReviews.filter((b) =>
      Boolean(b.linkedLessonId && b.linkedRoadmapId)
    );
    expect(linkedSpacedReviews.length).toBeGreaterThan(0);

    // Verify zero time overlaps across all auto-generated blocks on every day
    const byDate = new Map<string, TimelineBlock[]>();
    for (const blk of res.blocks) {
      const list = byDate.get(blk.date) ?? [];
      list.push(blk);
      byDate.set(blk.date, list);
    }
    for (const [, dayBlocks] of byDate) {
      const sorted = [...dayBlocks].sort((a, b) => a.startMinute - b.startMinute);
      for (let i = 1; i < sorted.length; i++) {
        const prevEnd = sorted[i - 1].startMinute + sorted[i - 1].durationMinutes;
        expect(sorted[i].startMinute).toBeGreaterThanOrEqual(prevEnd);
      }
    }
  });

  it('generates multi-week term schedule while preserving user manual blocks', () => {
    const profile = makeGenericProfile();
    const roadmaps = makeGenericRoadmaps();
    const manualBlock: TimelineBlock = {
      id: 'tb_manual_keep',
      date: '2027-02-04',
      title: 'Khám sức khỏe định kỳ (Thủ công)',
      startMinute: 10 * 60,
      durationMinutes: 60,
      category: 'personal',
      priority: 'high',
      completed: false,
      isAutoGenerated: false,
    };

    const termRes = generateTermScheduleRange(
      profile,
      roadmaps,
      [manualBlock],
      '2027-01-25',
      '2027-02-21'
    );

    expect(termRes.summary.totalWeeks).toBeGreaterThanOrEqual(4);
    expect(termRes.summary.preTermWeeks).toBeGreaterThanOrEqual(1);
    expect(termRes.summary.activeTermWeeks).toBeGreaterThanOrEqual(2);
    expect(termRes.nextBlocks.some((b) => b.id === 'tb_manual_keep')).toBe(true);
  });

  it('inserts spontaneous hangout and shifts flexible study without touching fixed classes', () => {
    const existing: TimelineBlock[] = [
      {
        id: 'tb_school',
        date: '2027-02-05',
        title: 'Tiết học bắt buộc',
        startMinute: 8 * 60,
        durationMinutes: 120,
        category: 'school',
        priority: 'high',
        completed: false,
      },
      {
        id: 'tb_flex',
        date: '2027-02-05',
        title: 'Tự học chủ đề mới',
        startMinute: 19 * 60,
        durationMinutes: 90,
        category: 'study',
        priority: 'medium',
        completed: false,
      },
    ];

    const res = insertHangoutAndReschedule(existing, {
      date: '2027-02-05',
      title: 'Cà phê cùng bạn thân',
      startMinute: 18 * 60 + 30,
      durationMinutes: 120,
    });

    expect(res.fixedConflicts).toHaveLength(0);
    expect(res.movedBlocks).toHaveLength(1);
    expect(res.movedBlocks[0].id).toBe('tb_flex');
    expect(res.movedBlocks[0].toDate).not.toBe('2027-02-05');
    const keptSchool = res.nextBlocks.find((b) => b.id === 'tb_school');
    expect(keptSchool?.date).toBe('2027-02-05');
  });
});

describe('SM-2 Spaced Repetition Engine', () => {
  it('computes accurate SM-2 intervals and ease adjustments across ratings', () => {
    const today = '2027-02-10';
    const firstGood = computeNextSrsState(undefined, 'good', today);
    expect(firstGood.intervalDays).toBe(1);
    expect(firstGood.repetitions).toBe(1);
    expect(firstGood.nextReviewDate).toBe('2027-02-11');

    const secondGood = computeNextSrsState(firstGood, 'good', '2027-02-11');
    expect(secondGood.intervalDays).toBe(3);
    expect(secondGood.repetitions).toBe(2);

    const thirdGood = computeNextSrsState(secondGood, 'good', '2027-02-14');
    expect(thirdGood.intervalDays).toBe(7);

    const resetAgain = computeNextSrsState(thirdGood, 'again', '2027-02-21');
    expect(resetAgain.repetitions).toBe(0);
    expect(resetAgain.intervalDays).toBe(1);
    expect(resetAgain.easeFactor).toBeLessThan(thirdGood.easeFactor);

    const firstEasy = computeNextSrsState(undefined, 'easy', today);
    expect(firstEasy.intervalDays).toBe(3);
    expect(firstEasy.easeFactor).toBeGreaterThan(2.5);
  });

  it('filters due flashcards correctly for a target date', () => {
    const roadmaps: Roadmap[] = [
      {
        id: 'rm_1',
        title: 'Kinh tế vi mô',
        description: '',
        category: 'Đại học',
        color: 'sky',
        targetDate: '2027-05-01',
        createdAt: '2027-02-01T00:00:00.000Z',
        milestones: [
          {
            id: 'ms_1',
            title: 'Cung & Cầu',
            dueDate: '2027-02-20',
            lessons: [
              {
                id: 'ls_1',
                title: 'Độ co giãn của cầu',
                estimatedMinutes: 45,
                priority: 'medium',
                completed: false,
                recallCards: [
                  { id: 'c_new', question: 'Q1', answer: 'A1' },
                  {
                    id: 'c_due',
                    question: 'Q2',
                    answer: 'A2',
                    srs: {
                      intervalDays: 1,
                      easeFactor: 2.5,
                      repetitions: 1,
                      nextReviewDate: '2027-02-10',
                    },
                  },
                  {
                    id: 'c_future',
                    question: 'Q3',
                    answer: 'A3',
                    srs: {
                      intervalDays: 7,
                      easeFactor: 2.5,
                      repetitions: 3,
                      nextReviewDate: '2027-02-20',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ];

    const due = getDueFlashcards(roadmaps, '2027-02-10');
    expect(due.map((d) => d.card.id)).toEqual(['c_new', 'c_due']);
  });
});

describe('Smart Import Parsers (.ics, .csv, raw text & JSON)', () => {
  it('parses standard .ics calendar files into dated timeline blocks', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'SUMMARY:Họp nhóm đồ án cuối tuần',
      'DESCRIPTION:Thảo luận phân chia công việc',
      'DTSTART:20270215T090000',
      'DTEND:20270215T103000',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const bundle = parseIcsFileContent(ics);
    expect(bundle.timelineBlocks).toHaveLength(1);
    expect(bundle.timelineBlocks[0].date).toBe('2027-02-15');
    expect(bundle.timelineBlocks[0].startMinute).toBe(9 * 60);
    expect(bundle.timelineBlocks[0].durationMinutes).toBe(90);
  });

  it('parses .csv schedules and skips header rows', () => {
    const csv = [
      'Date,Start,End,Title',
      '2027-02-16,14:00,15:30,Tự học Ngoại ngữ',
      '2027-02-17,08:30,10:00,Họp tiến độ tuần',
    ].join('\n');

    const bundle = parseCsvScheduleContent(csv);
    expect(bundle.timelineBlocks.length).toBeGreaterThanOrEqual(2);
    expect(bundle.timelineBlocks[0].date).toBe('2027-02-16');
  });

  it('parses dated blocks, weekly fixed events, and external JSON offline', () => {
    const text = [
      'Thứ 2 08:00-10:00 Học Toán ứng dụng',
      '2027-02-18 19:00-21:00 Workshop kỹ năng viết CV',
    ].join('\n');

    const bundle = parseRawTextOffline(text, 'both');
    expect(bundle.fixedEvents).toHaveLength(1);
    expect(bundle.fixedEvents[0].dayOfWeek).toBe(1);
    expect(bundle.timelineBlocks).toHaveLength(1);
    expect(bundle.timelineBlocks[0].date).toBe('2027-02-18');

    const jsonBundle = parseRawTextOffline(
      JSON.stringify({
        summary: 'Lộ trình mẫu',
        roadmap: {
          title: 'Lộ trình Tiếng Anh giao tiếp',
          milestones: [
            {
              title: 'Giai đoạn 1',
              lessons: [{ title: 'Phát âm chuẩn IPA', estimatedMinutes: 45, priority: 'high' }],
            },
          ],
        },
        fixedEvents: [],
      }),
      'both'
    );
    expect(jsonBundle.engine).toBe('json');
    expect(jsonBundle.roadmap?.title).toBe('Lộ trình Tiếng Anh giao tiếp');
  });
});

describe('Privacy-Safe Group Free-Slot Matcher', () => {
  it('encodes only anonymous busy intervals without leaking block titles or notes', () => {
    const weekDates = getWeekDates('2027-02-08');
    const secretTitle = 'Lịch khám riêng tư tuyệt mật 999';
    const blocks: TimelineBlock[] = [
      {
        id: 'tb_1',
        date: weekDates[0],
        title: secretTitle,
        description: 'Ghi chú nội bộ bí mật',
        startMinute: 9 * 60,
        durationMinutes: 120,
        category: 'personal',
        priority: 'high',
        completed: false,
      },
    ];

    const { code } = encodeAnonymousBusyCode(blocks, weekDates, 'Minh');
    const decoded = decodeAnonymousBusyCode(code);
    expect(decoded).not.toBeNull();
    expect(JSON.stringify(decoded)).not.toContain(secretTitle);
    expect(JSON.stringify(decoded)).not.toContain('Ghi chú');
    expect(decoded!.b).toEqual([[0, 9 * 60, 11 * 60]]);
  });

  it('finds common free slots across user and friends', () => {
    const weekDates = getWeekDates('2027-02-08');
    const myBlocks: TimelineBlock[] = [
      {
        id: 'tb_me',
        date: weekDates[0],
        title: 'Ca sáng',
        startMinute: 8 * 60,
        durationMinutes: 240, // 08:00 - 12:00
        category: 'work',
        priority: 'high',
        completed: false,
      },
    ];
    const friend = {
      n: 'Lan',
      w: weekDates[0],
      b: [[0, 13 * 60, 17 * 60] as [number, number, number]], // 13:00 - 17:00
    };

    const slots = findCommonFreeSlots(myBlocks, [friend], weekDates, 120);
    const mondayEvening = slots.find(
      (s) => s.date === weekDates[0] && s.startMinute === 17 * 60 && s.endMinute === 22 * 60
    );
    expect(mondayEvening).toBeDefined();
    expect(mondayEvening!.durationMinutes).toBe(300);
  });
});

describe('Rewards, Streaks & Level System', () => {
  it('awards points, increments streak bonus on consecutive day, and computes levels', () => {
    const yesterday = addDays(getTodayKey(), -1);
    const initial = {
      ...getDefaultRewardsState(),
      points: 200,
      totalEarned: 200,
      streakDays: 2,
      lastActiveDate: yesterday,
    };

    const res = awardPoints(initial, 50, 'Hoàn thành bài tập');
    expect(res.nextState.streakDays).toBe(3);
    expect(res.streakBonus).toBe(30);
    expect(res.nextState.points).toBe(280);

    const lv = getLevelInfo(res.nextState.totalEarned);
    expect(lv.level).toBe(2);
    expect(lv.currentXpInLevel).toBe(30);
  });

  it('redeems rewards when points suffice and rejects when insufficient', () => {
    const coffee = DEFAULT_REWARD_CATALOG[0]; // 100 pts
    const okRes = redeemReward({ ...getDefaultRewardsState(), points: 150 }, coffee);
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.nextState.points).toBe(50);
    }

    const failRes = redeemReward({ ...getDefaultRewardsState(), points: 40 }, coffee);
    expect(failRes.ok).toBe(false);
  });
});
