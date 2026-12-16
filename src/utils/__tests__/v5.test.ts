import { describe, expect, it } from 'vitest';
import { planDayReorganization } from '../voiceReplanner';
import { buildConsistencyHeatmap } from '../heatmap';
import { getGrowthStage, TREE_SPECIES_META } from '../focusGarden';
import { AMBIENT_CHANNELS, AmbientSoundEngine } from '../ambientAudio';
import { launchCelebrationConfetti } from '../confetti';
import { getEnergyLevelAtHour } from '../../components/EnergyWaveChart';
import { TimelineBlock } from '../../types';

function makeSampleDayBlocks(): TimelineBlock[] {
  return [
    {
      id: 'b_fixed_work',
      date: '2027-03-10',
      title: 'Ca làm chiều cố định',
      startMinute: 13 * 60,
      durationMinutes: 240,
      category: 'work',
      priority: 'high',
      completed: false,
    },
    {
      id: 'b_hard_study',
      date: '2027-03-10',
      title: 'Học sâu: Bài giải thuật cây',
      startMinute: 19 * 60,
      durationMinutes: 90,
      category: 'deep-focus',
      priority: 'high',
      completed: false,
    },
    {
      id: 'b_morning_tomorrow',
      date: '2027-03-11',
      title: 'Tự học đọc tài liệu sáng',
      startMinute: 7 * 60 + 30,
      durationMinutes: 60,
      category: 'study',
      priority: 'medium',
      completed: false,
    },
  ];
}

describe('V5 Voice AI Re-Planner (Compound Vietnamese Intents)', () => {
  it('inserts spontaneous hangout and auto-shifts colliding flexible study while keeping fixed work', () => {
    const res = planDayReorganization(
      'Tối nay 19h bạn rủ đi ăn nướng 2 tiếng, sắp lại lịch giúp tôi',
      makeSampleDayBlocks(),
      '2027-03-10'
    );
    expect(res.ok).toBe(true);
    expect(res.changes.some((c) => c.kind === 'added' && c.title.includes('ăn nướng'))).toBe(true);
    expect(res.changes.some((c) => c.kind === 'moved' && c.title.includes('giải thuật'))).toBe(true);
    const work = res.nextBlocks.find((b) => b.id === 'b_fixed_work');
    expect(work?.date).toBe('2027-03-10');
    expect(work?.startMinute).toBe(13 * 60);
  });

  it('shortens heavy 90m sessions to 45m and inserts a 20m Power Nap when user feels tired', () => {
    const res = planDayReorganization(
      'Hôm nay tôi hơi mệt và buồn ngủ',
      makeSampleDayBlocks(),
      '2027-03-10'
    );
    expect(res.ok).toBe(true);
    const study = res.nextBlocks.find((b) => b.id === 'b_hard_study');
    expect(study?.durationMinutes).toBe(45);
    expect(res.nextBlocks.some((b) => b.title.includes('Power Nap'))).toBe(true);
  });

  it('shifts tomorrow early flexible blocks when user wants to wake up late', () => {
    const res = planDayReorganization(
      'Sáng mai tôi muốn dậy muộn 9h',
      makeSampleDayBlocks(),
      '2027-03-10'
    );
    expect(res.ok).toBe(true);
    const tm = res.nextBlocks.find((b) => b.id === 'b_morning_tomorrow');
    expect(tm!.startMinute).toBeGreaterThanOrEqual(9 * 60);
  });

  it('handles compound multi-intent sentences (hangout + fatigue + wake up late) in one pass', () => {
    const res = planDayReorganization(
      'Tối nay 20h đi cà phê với bạn, hôm nay hơi mệt, sáng mai dậy muộn 9h',
      makeSampleDayBlocks(),
      '2027-03-10'
    );
    expect(res.ok).toBe(true);
    expect(res.changes.length).toBeGreaterThanOrEqual(3);
  });

  it('defers a named task to tomorrow cleanly', () => {
    const res = planDayReorganization(
      'Đẩy bài giải thuật sang ngày mai giúp tôi',
      makeSampleDayBlocks(),
      '2027-03-10'
    );
    expect(res.ok).toBe(true);
    const moved = res.nextBlocks.find((b) => b.id === 'b_hard_study');
    expect(moved?.date).toBe('2027-03-11');
  });

  it('returns helpful error for empty or unrecognized utterances', () => {
    const empty = planDayReorganization('hi', makeSampleDayBlocks(), '2027-03-10');
    expect(empty.ok).toBe(false);
    const unknown = planDayReorganization(
      'hôm nay trời rất đẹp nhé',
      makeSampleDayBlocks(),
      '2027-03-10'
    );
    expect(unknown.ok).toBe(false);
  });
});

describe('V5 90-Day Consistency Heatmap, Focus Garden & Ambient Audio', () => {
  it('builds an exact 84-day heatmap with accurate intensity buckets and totals', () => {
    const blocks: TimelineBlock[] = [
      {
        id: 'hm1',
        date: '2027-03-10',
        title: 'Deep Focus 1',
        startMinute: 9 * 60,
        durationMinutes: 150,
        category: 'deep-focus',
        priority: 'high',
        completed: true,
      },
      {
        id: 'hm2',
        date: '2027-03-10',
        title: 'Deep Focus 2',
        startMinute: 14 * 60,
        durationMinutes: 120,
        category: 'study',
        priority: 'high',
        completed: true,
      },
      {
        id: 'hm3',
        date: '2027-03-09',
        title: 'Ôn thẻ',
        startMinute: 20 * 60,
        durationMinutes: 30,
        category: 'review',
        priority: 'medium',
        completed: true,
      },
    ];

    const hm = buildConsistencyHeatmap(blocks, '2027-03-10', 84);
    expect(hm.cells).toHaveLength(84);
    expect(hm.cells[83].date).toBe('2027-03-10');
    expect(hm.cells[83].intensity).toBe(4);
    expect(hm.cells[82].intensity).toBe(1);
    expect(hm.activeDaysCount).toBe(2);
    expect(hm.totalFocusedHours).toBe(5);
  });

  it('maps Focus Sanctuary progress across all 5 plant growth stages and 4 species', () => {
    expect(getGrowthStage(0).stage).toBe(1);
    expect(getGrowthStage(20).stage).toBe(2);
    expect(getGrowthStage(50).stage).toBe(3);
    expect(getGrowthStage(80).stage).toBe(4);
    expect(getGrowthStage(100).stage).toBe(5);
    expect(Object.keys(TREE_SPECIES_META)).toHaveLength(4);
  });

  it('exposes 4 ambient focus sound channels and safely no-ops audio/confetti in Node', () => {
    expect(AMBIENT_CHANNELS.map((c) => c.id)).toEqual([
      'rain',
      'brown',
      'alpha40',
      'cafe',
    ]);
    const engine = new AmbientSoundEngine();
    expect(() => engine.setChannelVolume('rain', 0.5)).not.toThrow();
    expect(() => engine.stopAll()).not.toThrow();
    expect(() => launchCelebrationConfetti()).not.toThrow();
  });
});

describe('V6 Circadian 24h Energy Wave Model', () => {
  it('peaks in the morning for early-bird and in the evening for night-owl', () => {
    const ebMorning = getEnergyLevelAtHour(9, 'early-bird');
    const ebNight = getEnergyLevelAtHour(21, 'early-bird');
    expect(ebMorning).toBeGreaterThan(ebNight);
    expect(ebMorning).toBeGreaterThan(0.8);

    const noMorning = getEnergyLevelAtHour(8, 'night-owl');
    const noNight = getEnergyLevelAtHour(21, 'night-owl');
    expect(noNight).toBeGreaterThan(noMorning);
    expect(noNight).toBeGreaterThan(0.8);
  });

  it('produces bounded alertness values (0.18..0.96) with afternoon post-lunch dip for day-balanced', () => {
    const peakMorning = getEnergyLevelAtHour(10, 'day-balanced');
    const postLunch = getEnergyLevelAtHour(13.3, 'day-balanced');
    const peakAfternoon = getEnergyLevelAtHour(16, 'day-balanced');
    expect(peakMorning).toBeGreaterThan(postLunch);
    expect(peakAfternoon).toBeGreaterThan(postLunch);

    for (let h = 6; h <= 23; h += 0.5) {
      const lv = getEnergyLevelAtHour(h, 'day-balanced');
      expect(lv).toBeGreaterThanOrEqual(0.18);
      expect(lv).toBeLessThanOrEqual(0.96);
    }
  });
});
