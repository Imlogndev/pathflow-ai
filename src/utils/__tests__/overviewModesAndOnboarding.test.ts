import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  computeDayClockArcs,
  describeClockArcPath,
  loadOverviewDisplayMode,
  MIN_CLOCK_VISUAL_MINUTES,
  minuteToClockAngleDeg,
  saveOverviewDisplayMode,
} from '../overviewModes';
import {
  buildGuestWorkspaceFromWizard,
  mergeOnboardingIntoExistingWorkspace,
  resolveOnboardingStudyConfig,
} from '../guestMode';
import type { TimelineBlock } from '../../types';

function makeBlock(partial: Partial<TimelineBlock> & { id: string; startMinute: number; durationMinutes: number }): TimelineBlock {
  return {
    date: '2026-12-25',
    title: `Block ${partial.id}`,
    category: 'study',
    priority: 'medium',
    completed: false,
    ...partial,
  };
}

describe('Batch 3 — Overview Display Modes & Day Clock Geometry', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    });
  });

  it('defaults to "standard" for existing users and persists valid opted-in modes', () => {
    expect(loadOverviewDisplayMode('existing_user_1')).toBe('standard');
    expect(loadOverviewDisplayMode(null)).toBe('standard');

    saveOverviewDisplayMode('existing_user_1', 'playground');
    expect(loadOverviewDisplayMode('existing_user_1')).toBe('playground');

    saveOverviewDisplayMode('existing_user_1', 'day-clock');
    expect(loadOverviewDisplayMode('existing_user_1')).toBe('day-clock');

    // Invalid stored value safely falls back to standard
    localStorage.setItem('pathflow_overview_mode_v1_existing_user_1', 'unknown-mode');
    expect(loadOverviewDisplayMode('existing_user_1')).toBe('standard');
  });

  it('maps 24h clock angles accurately (00h=0°, 06h=90°, 12h=180°, 18h=270°)', () => {
    expect(minuteToClockAngleDeg(0)).toBe(0);
    expect(minuteToClockAngleDeg(6 * 60)).toBe(90);
    expect(minuteToClockAngleDeg(12 * 60)).toBe(180);
    expect(minuteToClockAngleDeg(18 * 60)).toBe(270);
  });

  it('expands short 15–20p blocks visually to at least MIN_CLOCK_VISUAL_MINUTES so they stay tappable', () => {
    const shortBlock = makeBlock({ id: 'short-15', startMinute: 9 * 60, durationMinutes: 15 });
    const arcs = computeDayClockArcs([shortBlock]);

    expect(arcs).toHaveLength(1);
    const minSweepDeg = (MIN_CLOCK_VISUAL_MINUTES / (24 * 60)) * 360;
    expect(arcs[0].endAngleDeg - arcs[0].startAngleDeg).toBeCloseTo(minSweepDeg, 4);
    expect(arcs[0].endMinute - arcs[0].startMinute).toBe(15); // preserves real duration
    expect(describeClockArcPath(150, 150, arcs[0].radius, arcs[0].startAngleDeg, arcs[0].endAngleDeg)).toContain('A 116 116');
  });

  it('places overlapping blocks onto separate concentric rings (different lanes & radii) so none cover another', () => {
    const b1 = makeBlock({ id: 'ov-1', startMinute: 9 * 60, durationMinutes: 90 }); // 09:00–10:30
    const b2 = makeBlock({ id: 'ov-2', startMinute: 9 * 60 + 30, durationMinutes: 90 }); // 09:30–11:00
    const b3 = makeBlock({ id: 'ov-3', startMinute: 10 * 60, durationMinutes: 60 }); // 10:00–11:00
    const b4 = makeBlock({ id: 'later', startMinute: 14 * 60, durationMinutes: 60 }); // 14:00–15:00 (non-overlapping)

    const arcs = computeDayClockArcs([b1, b2, b3, b4]);
    const byId = Object.fromEntries(arcs.map((a) => [a.block.id, a]));

    expect(byId['ov-1'].lane).toBe(0);
    expect(byId['ov-2'].lane).toBe(1);
    expect(byId['ov-3'].lane).toBe(2);
    expect(byId['ov-1'].radius).not.toBe(byId['ov-2'].radius);
    expect(byId['ov-2'].radius).not.toBe(byId['ov-3'].radius);
    // Non-overlapping later block cleanly reuses outer ring (lane 0)
    expect(byId['later'].lane).toBe(0);
  });

  it('separates back-to-back short 15p blocks across rings so their expanded visual arcs do not collide', () => {
    const s1 = makeBlock({ id: 's1', startMinute: 8 * 60, durationMinutes: 15 });
    const s2 = makeBlock({ id: 's2', startMinute: 8 * 60 + 15, durationMinutes: 15 });
    const arcs = computeDayClockArcs([s1, s2]);
    expect(arcs[0].lane).toBe(0);
    expect(arcs[1].lane).toBe(1);
  });
});

describe('Batch 3 — 3-Step Onboarding Impact on scheduler.ts & Non-Overwrite Safety', () => {
  it('maps daily study budget & chronotype answers into distinct scheduler parameters', () => {
    const lightEarly = resolveOnboardingStudyConfig('light', 'early-bird');
    const intensiveNight = resolveOnboardingStudyConfig('intensive', 'night-owl');

    expect(lightEarly.studyHoursPerDayGoal).toBe(1);
    expect(lightEarly.studyMethod).toBe('pomodoro-25');
    expect(lightEarly.preferredStudyPeriod).toBe('morning');
    expect(lightEarly.wakeTimeMinute).toBeLessThan(intensiveNight.wakeTimeMinute);

    expect(intensiveNight.studyHoursPerDayGoal).toBe(4);
    expect(intensiveNight.studyMethod).toBe('ultradian-90');
    expect(intensiveNight.preferredStudyPeriod).toBe('evening');
  });

  it('produces measurably different schedules from scheduler.ts based on budget & chronotype answers', () => {
    const lightMorning = buildGuestWorkspaceFromWizard({
      userMode: 'student',
      busyPreset: 'flexible-shifts',
      dailyStudyBudget: 'light',
      chronotype: 'early-bird',
    });

    const intensiveEvening = buildGuestWorkspaceFromWizard({
      userMode: 'student',
      busyPreset: 'flexible-shifts',
      dailyStudyBudget: 'intensive',
      chronotype: 'night-owl',
    });

    expect(lightMorning.data.profile.studyHoursPerDayGoal).toBe(1);
    expect(intensiveEvening.data.profile.studyHoursPerDayGoal).toBe(4);
    expect(lightMorning.data.profile.habits?.preferredStudyPeriod).toBe('morning');
    expect(intensiveEvening.data.profile.habits?.preferredStudyPeriod).toBe('evening');

    const studyMinutes = (blocks: TimelineBlock[]) =>
      blocks
        .filter((b) => b.category === 'study' || b.category === 'deep-focus' || b.category === 'review')
        .reduce((acc, b) => acc + b.durationMinutes, 0);

    expect(studyMinutes(intensiveEvening.data.timelineBlocks)).toBeGreaterThan(
      studyMinutes(lightMorning.data.timelineBlocks)
    );

    const avgStart = (blocks: TimelineBlock[]) => {
      const focus = blocks.filter((b) => b.category === 'study' || b.category === 'deep-focus');
      return focus.reduce((sum, b) => sum + b.startMinute, 0) / Math.max(1, focus.length);
    };

    expect(avgStart(lightMorning.data.timelineBlocks)).toBeLessThan(
      avgStart(intensiveEvening.data.timelineBlocks)
    );
  });

  it('NEVER overwrites or deletes existing schedule when merging onboarding (add-to-free-slots)', () => {
    const existing = buildGuestWorkspaceFromWizard({
      userMode: 'student',
      busyPreset: 'morning-classes',
      dailyStudyBudget: 'light',
      chronotype: 'early-bird',
    });

    const customProtectedBlock = makeBlock({
      id: 'protected-user-block',
      date: existing.data.timelineBlocks[0]?.date ?? '2026-12-25',
      startMinute: 20 * 60,
      durationMinutes: 60,
      title: 'Lịch riêng cực kỳ quan trọng',
    });
    const existingWithCustom = {
      ...existing.data,
      timelineBlocks: [...existing.data.timelineBlocks, customProtectedBlock],
    };
    const originalIds = existingWithCustom.timelineBlocks.map((b) => b.id);
    const originalRoadmapIds = existingWithCustom.roadmaps.map((r) => r.id);

    const merged = mergeOnboardingIntoExistingWorkspace(
      existingWithCustom,
      {
        userMode: 'professional',
        busyPreset: 'flexible-shifts',
        dailyStudyBudget: 'intensive',
        chronotype: 'night-owl',
        customGoalTitle: 'Học thêm IELTS buổi tối',
      },
      'add-to-free-slots'
    );

    // 1. Every original block & roadmap MUST remain untouched
    const mergedIds = new Set(merged.data.timelineBlocks.map((b) => b.id));
    for (const id of originalIds) {
      expect(mergedIds.has(id)).toBe(true);
    }
    const mergedRoadmapIds = new Set(merged.data.roadmaps.map((r) => r.id));
    for (const rId of originalRoadmapIds) {
      expect(mergedRoadmapIds.has(rId)).toBe(true);
    }

    // 2. Newly added blocks MUST NOT overlap the protected block on the same date
    const sameDayBlocks = merged.data.timelineBlocks.filter(
      (b) => b.date === customProtectedBlock.date && b.id !== customProtectedBlock.id
    );
    const pStart = customProtectedBlock.startMinute;
    const pEnd = pStart + customProtectedBlock.durationMinutes;
    for (const blk of sameDayBlocks) {
      if (!originalIds.includes(blk.id)) {
        const bEnd = blk.startMinute + blk.durationMinutes;
        expect(blk.startMinute < pEnd && bEnd > pStart).toBe(false);
      }
    }
  });

  it('keeps timelineBlocks & roadmaps 100% identical when choosing "habits-only"', () => {
    const existing = buildGuestWorkspaceFromWizard({
      userMode: 'student',
      busyPreset: 'morning-classes',
      dailyStudyBudget: 'steady',
      chronotype: 'day-balanced',
    });

    const result = mergeOnboardingIntoExistingWorkspace(
      existing.data,
      {
        userMode: 'freelancer',
        busyPreset: 'flexible-shifts',
        dailyStudyBudget: 'intensive',
        chronotype: 'night-owl',
      },
      'habits-only'
    );

    expect(result.addedBlocksCount).toBe(0);
    expect(result.addedRoadmapTitle).toBeNull();
    expect(result.data.timelineBlocks).toEqual(existing.data.timelineBlocks);
    expect(result.data.roadmaps).toEqual(existing.data.roadmaps);
    expect(result.data.profile.habits?.chronotype).toBe('night-owl');
    expect(result.data.profile.studyHoursPerDayGoal).toBe(4);
  });
});
