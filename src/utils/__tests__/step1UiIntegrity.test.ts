import { describe, expect, it } from 'vitest';
import { buildGuestWorkspaceFromWizard, BusyPreset } from '../guestMode';
import { COMMUNITY_ROADMAP_TEMPLATES } from '../../data/communityTemplates';
import { getDayBlockStats, getTodayKey, getWeekDates } from '../date';
import { Chronotype, TimelineBlock } from '../../types';

function findOverlapsOnDay(blocks: TimelineBlock[], dateKey: string): [TimelineBlock, TimelineBlock][] {
  const sorted = blocks
    .filter((b) => b.date === dateKey)
    .sort((a, b) => a.startMinute - b.startMinute);
  const overlaps: [TimelineBlock, TimelineBlock][] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (a.startMinute + a.durationMinutes > b.startMinute) {
      overlaps.push([a, b]);
    }
  }
  return overlaps;
}

describe('Step 1 & Consistency UI Integrity (Fresh Guest 7-day zero-overlap, full titles, unified counts)', () => {
  const presets: BusyPreset[] = ['morning-classes', 'office-9to5', 'flexible-shifts'];
  const chronotypes: Chronotype[] = ['early-bird', 'day-balanced', 'night-owl'];

  it('1. Fresh guest starter schedule has 0 overlapping blocks on EVERY day of the 7-day week across all presets, chronotypes & starter templates', () => {
    const weekDates = getWeekDates(getTodayKey());
    expect(weekDates).toHaveLength(7);

    const sampleTemplates = COMMUNITY_ROADMAP_TEMPLATES.slice(0, 3);
    for (const tpl of sampleTemplates) {
      for (const busyPreset of presets) {
        for (const chronotype of chronotypes) {
          const { data } = buildGuestWorkspaceFromWizard({
            displayName: 'Bạn mới',
            userMode: busyPreset === 'office-9to5' ? 'professional' : 'student',
            chronotype,
            busyPreset,
            templateId: tpl.id,
          });
          for (const dk of weekDates) {
            const overlaps = findOverlapsOnDay(data.timelineBlocks, dk);
            expect(
              overlaps,
              `Overlap on ${dk} for ${tpl.id}/${busyPreset}/${chronotype}: ${JSON.stringify(
                overlaps.map(
                  ([a, b]) =>
                    `${a.title} (${a.startMinute}+${a.durationMinutes}) vs ${b.title} (${b.startMinute}+${b.durationMinutes})`
                )
              )}`
            ).toEqual([]);
          }
        }
      }
    }
  });

  it('2. Spaced review block titles preserve the full lesson title without mid-word truncation', () => {
    const { data } = buildGuestWorkspaceFromWizard({
      displayName: 'Bạn mới',
      userMode: 'student',
      chronotype: 'day-balanced',
      busyPreset: 'morning-classes',
    });

    const spacedBlocks = data.timelineBlocks.filter((b) =>
      b.title.startsWith('Ôn ngắt quãng (+24h):')
    );
    expect(spacedBlocks.length).toBeGreaterThan(0);
    for (const b of spacedBlocks) {
      expect(b.title).not.toMatch(/phân t$/);
      const suffix = b.title.replace('Ôn ngắt quãng (+24h): ', '');
      const knownTitles = [
        ...data.roadmaps.flatMap((r) =>
          r.milestones.flatMap((m) => m.lessons.map((l) => l.title))
        ),
        ...data.profile.fixedWeeklyEvents.map((e) => e.title),
      ];
      expect(knownTitles.includes(suffix)).toBe(true);
    }
  });

  it('3. getDayBlockStats unifies task count and active minutes across Overview and Timeline', () => {
    const today = '2026-12-23';
    const blocks: TimelineBlock[] = [
      {
        id: 'b1',
        date: today,
        startMinute: 8 * 60,
        durationMinutes: 90,
        title: 'Học sâu',
        category: 'deep-focus',
        priority: 'high',
        completed: true,
      },
      {
        id: 'b2',
        date: today,
        startMinute: 12 * 60,
        durationMinutes: 60,
        title: 'Nghỉ trưa',
        category: 'break',
        priority: 'low',
        completed: false,
      },
      {
        id: 'b3',
        date: today,
        startMinute: 14 * 60,
        durationMinutes: 60,
        title: 'Làm bài tập',
        category: 'study',
        priority: 'medium',
        completed: false,
      },
    ];

    const stats = getDayBlockStats(blocks, today);
    expect(stats.totalCount).toBe(3);
    expect(stats.completedCount).toBe(1);
    expect(stats.activeMinutes).toBe(150); // Excludes 60m break consistently
  });
});
