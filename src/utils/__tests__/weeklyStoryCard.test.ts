import { describe, expect, it, vi } from 'vitest';
import {
  computeWeeklyStoryStats,
  isFlashcardMastered,
  MASTERED_CARD_RULE_SHORT,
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

  it('computes real study hours, mastered cards, exact pet growth stage, and leaks ZERO sensitive strings', () => {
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

    // 90m completed deep-work + 30m completed review + 50m focus tree = 170m (uncompleted 120m & social 90m excluded)
    expect(stats.studyMinutes).toBe(170);
    expect(stats.masteredCardsCount).toBe(2);
    expect(stats.hasWeeklyActivity).toBe(true);
    expect(stats.petId).toBe('matcha-fox');
    expect(stats.petStage).toBe(3);
    expect(stats.petStageLabel).toBe('Trưởng thành');
    expect(stats.masteredRuleText).toBe(MASTERED_CARD_RULE_SHORT);

    // Privacy check: ZERO task names, schedule, subject names, or email anywhere in stats!
    const serialized = JSON.stringify(stats);
    expect(serialized).not.toContain('secret.user@gmail.com');
    expect(serialized).not.toContain('Giải tích');
    expect(serialized).not.toContain('Hẹn hò');
    expect(serialized).not.toContain('PRJ301');
    expect(serialized).not.toContain('Mật khẩu');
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
    expect(stats.masteredCardsCount).toBe(0);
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

    // And when user completes share:
    const shareOk = vi.fn().mockResolvedValue(undefined);
    const resOk = await shareWeeklyStoryCard({
      canvas: fakeCanvas,
      filename: 'test-9x16.png',
      nav: { share: shareOk, canShare: canShareMock },
    });
    expect(resOk).toEqual({ status: 'shared' });
  });
});
