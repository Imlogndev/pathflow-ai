import { describe, expect, it, vi } from 'vitest';
import {
  computeDeduplicatedWeeklyStudyMinutes,
  computeWeeklyStoryStats,
  isFlashcardMastered,
  MASTERED_CARD_RULE_FRIENDLY,
  MASTERED_CARD_RULE_TECHNICAL,
  shareWeeklyStoryCard,
} from '../weeklyStoryCard';
import type {
  ActiveRecallCard,
  Roadmap,
  StudyPack,
  TimelineBlock,
  UserLifestyleProfile,
} from '../../types';
import type { FocusGardenTree } from '../focusGarden';
import { createCustomUserWorkspaceData } from '../../data/seedData';

const WEEK_DATES = [
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
  '2026-12-24',
  '2026-12-25',
  '2026-12-26',
  '2026-12-27',
];

function makeBaseProfile(feedCount = 0): UserLifestyleProfile {
  const base = createCustomUserWorkspaceData({
    displayName: 'secret.user@gmail.com',
    roleTitle: 'Sinh viên',
    focusStyle: 'balanced',
    targetShiftsPerWeek: 3,
    initialGoalTitle: 'PRJ301',
    initialGoalCategory: 'Học tập',
  }).profile;
  return {
    ...base,
    companionPet: {
      petId: 'matcha-fox',
      customName: 'Cáo Matcha',
      tone: 'gentle',
      sourceMode: 'mixed',
      showBubble: true,
      customQuotes: [],
      feedCount,
    },
  };
}

describe('Weekly 9:16 Story Card (Stage 2)', () => {
  it('defines mastered flashcards strictly by SM-2 repetitions >= 2 and intervalDays >= 3', () => {
    const mastered: ActiveRecallCard = {
      id: 'c1',
      question: 'Q1',
      answer: 'A1',
      srs: {
        repetitions: 2,
        intervalDays: 3,
        easeFactor: 2.5,
        nextReviewDate: '2026-12-28',
        lastReviewedAt: '2026-12-25T08:00:00.000Z',
      },
    };
    const notEnoughReps: ActiveRecallCard = {
      ...mastered,
      id: 'c2',
      srs: { ...mastered.srs!, repetitions: 1, intervalDays: 3 },
    };
    const notEnoughInterval: ActiveRecallCard = {
      ...mastered,
      id: 'c3',
      srs: { ...mastered.srs!, repetitions: 2, intervalDays: 1 },
    };
    const noSrs: ActiveRecallCard = { id: 'c4', question: 'Q4', answer: 'A4' };

    expect(isFlashcardMastered(mastered)).toBe(true);
    expect(isFlashcardMastered(notEnoughReps)).toBe(false);
    expect(isFlashcardMastered(notEnoughInterval)).toBe(false);
    expect(isFlashcardMastered(noSrs)).toBe(false);
  });

  it('never double-counts Focus 25m + completing a 25m task (both Focus-then-tick AND tick-then-Focus)', () => {
    const taskBlock: TimelineBlock = {
      id: 'blk_25m',
      title: 'Ôn công thức Xác suất',
      date: '2026-12-25',
      startMinute: 540,
      durationMinutes: 25,
      category: 'study',
      priority: 'high',
      completed: true,
    };

    // Order A: Focus 25m first (linked by sourceBlockId), then tick task completed -> MUST be 25m (not 50m!)
    const focusFirstTree: FocusGardenTree = {
      id: 'tree_a',
      title: 'Ôn công thức Xác suất',
      minutes: 25,
      species: 'clover',
      plantedAt: '2026-12-25T09:25:00.000Z',
      sourceBlockId: 'blk_25m',
    };
    expect(
      computeDeduplicatedWeeklyStudyMinutes([taskBlock], [focusFirstTree], WEEK_DATES)
    ).toBe(25);

    // Order B: Tick task completed first, then run Focus 25m (even without sourceBlockId, matched by title + date) -> MUST be 25m!
    const tickFirstTree: FocusGardenTree = {
      id: 'tree_b',
      title: '  ôn công thức   xác suất ',
      minutes: 25,
      species: 'clover',
      plantedAt: '2026-12-25T10:00:00.000Z',
    };
    expect(
      computeDeduplicatedWeeklyStudyMinutes([taskBlock], [tickFirstTree], WEEK_DATES)
    ).toBe(25);

    // Unrelated standalone Focus 30m + completed task 25m -> 55m
    const unrelatedTree: FocusGardenTree = {
      id: 'tree_c',
      title: 'Tự đọc sách tiếng Anh',
      minutes: 30,
      species: 'sunflower',
      plantedAt: '2026-12-25T14:00:00.000Z',
    };
    expect(
      computeDeduplicatedWeeklyStudyMinutes([taskBlock], [unrelatedTree], WEEK_DATES)
    ).toBe(55);
  });

  it('computes real study hours, mastered cards, exact pet growth stage, friendly vs technical rule, and leaks ZERO sensitive strings', () => {
    const blocks: TimelineBlock[] = [
      {
        id: 'b1',
        title: 'Ôn thi Giải tích mật',
        date: '2026-12-24',
        startMinute: 540,
        durationMinutes: 90,
        category: 'deep-focus',
        priority: 'high',
        completed: true,
      },
      {
        id: 'b1_rev',
        title: 'Ôn ngắt quãng (+24h)',
        date: '2026-12-24',
        startMinute: 630,
        durationMinutes: 30,
        category: 'review',
        priority: 'medium',
        completed: true,
      },
      {
        id: 'b2',
        title: 'Chưa học không được tính',
        date: '2026-12-24',
        startMinute: 660,
        durationMinutes: 120,
        category: 'study',
        priority: 'medium',
        completed: false,
      },
      {
        id: 'b3',
        title: 'Hẹn hò bí mật',
        date: '2026-12-25',
        startMinute: 1140,
        durationMinutes: 90,
        category: 'social',
        priority: 'low',
        completed: true,
      },
    ];

    const gardenTrees: FocusGardenTree[] = [
      {
        id: 't1',
        title: 'Phiên focus môn PRJ301',
        minutes: 50,
        species: 'sakura',
        plantedAt: '2026-12-25T10:00:00.000Z',
      },
    ];

    const masteredCard: ActiveRecallCard = {
      id: 'card_dup',
      question: 'Mật khẩu đề thi',
      answer: 'Đáp án mật',
      srs: {
        repetitions: 3,
        intervalDays: 7,
        easeFactor: 2.6,
        nextReviewDate: '2027-01-01',
        lastReviewedAt: '2026-12-25T09:00:00.000Z',
      },
    };

    const studyPacks: StudyPack[] = [
      {
        id: 'pack1',
        title: 'PRJ301 Java Web Secret',
        subjectTag: 'PRJ301',
        sourceName: 'slide.pdf',
        sourceText: 'secret',
        summaryBullets: [],
        keyTerms: [],
        mindmap: [],
        flashcards: [masteredCard],
        mcqs: [],
        chatHistory: [],
        generatedBy: 'gemini',
        createdAt: '2026-12-24T00:00:00.000Z',
        updatedAt: '2026-12-25T00:00:00.000Z',
      },
    ];

    const roadmaps: Roadmap[] = [
      {
        id: 'rm1',
        title: 'Lộ trình PRJ301 Mật',
        description: 'desc',
        category: 'Học tập',
        color: 'indigo',
        createdAt: '2026-12-20T00:00:00.000Z',
        milestones: [
          {
            id: 'ms1',
            title: 'Chương 1',
            lessons: [
              {
                id: 'ls1',
                title: 'Bài 1',
                estimatedMinutes: 60,
                priority: 'medium',
                completed: true,
                recallCards: [
                  masteredCard, // duplicate id should not double-count
                  {
                    id: 'card_2',
                    question: 'Q2',
                    answer: 'A2',
                    srs: {
                      repetitions: 2,
                      intervalDays: 3,
                      easeFactor: 2.5,
                      nextReviewDate: '2026-12-28',
                      lastReviewedAt: '2026-12-24T12:00:00.000Z',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ];

    const stats = computeWeeklyStoryStats({
      blocks,
      roadmaps,
      studyPacks,
      gardenTrees,
      profile: makeBaseProfile(16), // Stage 3 Trưởng thành
      weekDates: WEEK_DATES,
    });

    expect(stats.studyMinutes).toBe(170);
    expect(stats.masteredThisWeekCount).toBe(2);
    expect(stats.masteredDisplayCount).toBe(2);
    expect(stats.masteredScopeLabel).toBe('THẺ ĐÃ THUỘC TUẦN NÀY');
    expect(stats.hasWeeklyActivity).toBe(true);
    expect(stats.petId).toBe('matcha-fox');
    expect(stats.petStage).toBe(3);
    expect(stats.petStageLabel).toBe('Trưởng thành');

    // Friendly wording on card vs technical SM-2 below preview
    expect(stats.masteredRuleFriendly).toBe(MASTERED_CARD_RULE_FRIENDLY);
    expect(stats.masteredRuleFriendly).not.toContain('SM-2');
    expect(stats.masteredRuleFriendly).not.toContain('repetitions');
    expect(stats.masteredRuleTechnical).toBe(MASTERED_CARD_RULE_TECHNICAL);
    expect(stats.masteredRuleTechnical).toContain('SM-2');

    // Privacy check: ZERO task names, schedule, subject names, or email anywhere in stats!
    const serialized = JSON.stringify(stats);
    expect(serialized).not.toContain('secret.user@gmail.com');
    expect(serialized).not.toContain('Giải tích');
    expect(serialized).not.toContain('Hẹn hò');
    expect(serialized).not.toContain('PRJ301');
    expect(serialized).not.toContain('Mật khẩu');
  });

  it('hides mastered-card 0 when studied with 0 mastered cards, and explicitly labels all-time total when mastered earlier', () => {
    const studiedBlock: TimelineBlock[] = [
      {
        id: 'b_done',
        title: 'Học 45p',
        date: '2026-12-25',
        startMinute: 540,
        durationMinutes: 45,
        category: 'study',
        priority: 'medium',
        completed: true,
      },
    ];

    // Case A: 45m studied, 0 mastered cards -> masteredDisplayCount is 0 (hidden on card, never shows 0!)
    const noMastered = computeWeeklyStoryStats({
      blocks: studiedBlock,
      roadmaps: [],
      studyPacks: [],
      gardenTrees: [],
      profile: makeBaseProfile(2),
      weekDates: WEEK_DATES,
    });
    expect(noMastered.hasWeeklyActivity).toBe(true);
    expect(noMastered.studyMinutes).toBe(45);
    expect(noMastered.masteredDisplayCount).toBe(0);

    // Case B: 45m studied this week + 1 card mastered in an EARLIER week -> explicitly labeled all-time total!
    const earlierPack: StudyPack[] = [
      {
        id: 'p_old',
        title: 'Old pack',
        subjectTag: 'Old',
        sourceName: 'old.pdf',
        sourceText: 'old',
        summaryBullets: [],
        keyTerms: [],
        mindmap: [],
        flashcards: [
          {
            id: 'c_old',
            question: 'Q',
            answer: 'A',
            srs: {
              repetitions: 3,
              intervalDays: 14,
              easeFactor: 2.5,
              nextReviewDate: '2026-12-29',
              lastReviewedAt: '2026-12-10T09:00:00.000Z',
            },
          },
        ],
        mcqs: [],
        chatHistory: [],
        generatedBy: 'gemini',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-10T00:00:00.000Z',
      },
    ];
    const withEarlierTotal = computeWeeklyStoryStats({
      blocks: studiedBlock,
      roadmaps: [],
      studyPacks: earlierPack,
      gardenTrees: [],
      profile: makeBaseProfile(2),
      weekDates: WEEK_DATES,
    });
    expect(withEarlierTotal.masteredThisWeekCount).toBe(0);
    expect(withEarlierTotal.masteredTotalCount).toBe(1);
    expect(withEarlierTotal.masteredDisplayCount).toBe(1);
    expect(withEarlierTotal.masteredScopeLabel).toContain('TỪ TRƯỚC ĐẾN NAY');
  });

  it('shows encouragement without boasting zeros when week has no study activity', () => {
    const uncompletedBlocks: TimelineBlock[] = [
      {
        id: 'b_uncomp',
        title: 'Chưa học',
        date: '2026-12-24',
        startMinute: 540,
        durationMinutes: 90,
        category: 'study',
        priority: 'medium',
        completed: false,
      },
    ];

    const stats = computeWeeklyStoryStats({
      blocks: uncompletedBlocks,
      roadmaps: [],
      studyPacks: [],
      gardenTrees: [],
      profile: makeBaseProfile(6), // Stage 2 Đang lớn
      weekDates: WEEK_DATES,
    });

    expect(stats.hasWeeklyActivity).toBe(false);
    expect(stats.studyMinutes).toBe(0);
    expect(stats.studyTimeLabel).toBe('');
    expect(stats.masteredDisplayCount).toBe(0);
    expect(stats.petStage).toBe(2);
    expect(stats.petStageLabel).toBe('Đang lớn');
    expect(stats.encouragementHeadline.length).toBeGreaterThan(5);
    expect(stats.encouragementBody).toContain('Cáo Matcha');
  });

  it('handles mobile Web Share cancellation (AbortError) silently without throwing or error', async () => {
    const fakeCanvas = {
      toBlob: (cb: (b: Blob | null) => void) => cb(new Blob(['png'], { type: 'image/png' })),
    } as unknown as HTMLCanvasElement;

    const abortErr = new Error('User cancelled share');
    abortErr.name = 'AbortError';

    const shareMock = vi.fn().mockRejectedValue(abortErr);
    const canShareMock = vi.fn().mockReturnValue(true);

    const res = await shareWeeklyStoryCard({
      canvas: fakeCanvas,
      filename: 'test-9x16.png',
      nav: { share: shareMock, canShare: canShareMock },
    });

    expect(shareMock).toHaveBeenCalledTimes(1);
    expect(res).toEqual({ status: 'cancelled' });

    const shareOk = vi.fn().mockResolvedValue(undefined);
    const resOk = await shareWeeklyStoryCard({
      canvas: fakeCanvas,
      filename: 'test-9x16.png',
      nav: { share: shareOk, canShare: canShareMock },
    });
    expect(resOk).toEqual({ status: 'shared' });
  });
});
