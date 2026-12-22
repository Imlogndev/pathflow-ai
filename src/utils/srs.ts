import { ActiveRecallCard, FlashcardSrsState, Roadmap } from '../types';
import { addDays, getTodayKey } from './date';

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface DueFlashcardItem {
  roadmapId: string;
  roadmapTitle: string;
  milestoneId: string;
  lessonId: string;
  lessonTitle: string;
  card: ActiveRecallCard;
}

export function createDefaultSrsState(todayKey = getTodayKey()): FlashcardSrsState {
  return {
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewDate: todayKey,
  };
}

/**
 * SuperMemo SM-2 Spaced Repetition algorithm tuned for real study intervals
 * (+1d -> +3d -> +7d -> +14d -> +30d, Cepeda et al., 2006).
 */
export function computeNextSrsState(
  prev: FlashcardSrsState | undefined,
  rating: SrsRating,
  todayKey = getTodayKey()
): FlashcardSrsState {
  const ease = prev?.easeFactor ?? 2.5;
  const reps = prev?.repetitions ?? 0;
  const prevInterval = prev?.intervalDays ?? 0;

  let nextEase = ease;
  let nextReps = reps;
  let nextInterval = 1;

  if (rating === 'again') {
    nextReps = 0;
    nextInterval = 1;
    nextEase = Math.max(1.3, ease - 0.2);
  } else if (rating === 'hard') {
    nextReps = Math.max(1, reps);
    nextInterval =
      prevInterval <= 0
        ? 1
        : Math.min(45, Math.max(1, Math.round(prevInterval * 1.2)));
    nextEase = Math.max(1.3, ease - 0.15);
  } else if (rating === 'good') {
    nextReps = reps + 1;
    if (nextReps === 1) nextInterval = 1;
    else if (nextReps === 2) nextInterval = 3;
    else if (nextReps === 3) nextInterval = 7;
    else nextInterval = Math.min(60, Math.max(1, Math.round(Math.max(1, prevInterval) * ease)));
  } else {
    // easy
    nextReps = reps + 1;
    if (nextReps === 1) nextInterval = 3;
    else if (nextReps === 2) nextInterval = 7;
    else nextInterval = Math.min(90, Math.max(1, Math.round(Math.max(1, prevInterval) * ease * 1.3)));
    nextEase = Math.min(3.0, ease + 0.15);
  }

  return {
    intervalDays: nextInterval,
    easeFactor: Math.round(nextEase * 100) / 100,
    repetitions: nextReps,
    nextReviewDate: addDays(todayKey, nextInterval),
    lastReviewedAt: new Date().toISOString(),
  };
}

export function getDueFlashcards(
  roadmaps: Roadmap[],
  todayKey = getTodayKey()
): DueFlashcardItem[] {
  const due: DueFlashcardItem[] = [];
  for (const rm of roadmaps) {
    for (const ms of rm.milestones) {
      for (const ls of ms.lessons) {
        for (const card of ls.recallCards ?? []) {
          const nextDate = card.srs?.nextReviewDate;
          if (!nextDate || nextDate <= todayKey) {
            due.push({
              roadmapId: rm.id,
              roadmapTitle: rm.title,
              milestoneId: ms.id,
              lessonId: ls.id,
              lessonTitle: ls.title,
              card,
            });
          }
        }
      }
    }
  }
  return due;
}

export function getSrsRatingPreviewDays(
  prev: FlashcardSrsState | undefined
): Record<SrsRating, number> {
  return {
    again: computeNextSrsState(prev, 'again').intervalDays,
    hard: computeNextSrsState(prev, 'hard').intervalDays,
    good: computeNextSrsState(prev, 'good').intervalDays,
    easy: computeNextSrsState(prev, 'easy').intervalDays,
  };
}
