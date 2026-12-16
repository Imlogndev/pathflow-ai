import { describe, expect, it } from 'vitest';
import { getCuratedStarterCommunityPacks } from '../../services/studyStudioService';
import {
  FUNNEL_STEPS_META,
  computeFunnelConversionRows,
  createEmptyFunnelStore,
} from '../analytics';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import {
  FOCUS_YOUTUBE_STATIONS,
  buildYouTubeEmbedUrl,
  evaluateFocusClaimEligibility,
  extractYouTubeVideoId,
} from '../focusSanctuaryRules';

describe('V8 Full-Stack Investor & Production Readiness', () => {
  it('provides curated neutral UGC Community Study Packs with valid MCQs and SM-2 flashcards', () => {
    const packs = getCuratedStarterCommunityPacks();
    expect(packs.length).toBeGreaterThanOrEqual(3);
    for (const item of packs) {
      expect(item.title.length).toBeGreaterThan(5);
      expect(item.cloneCount).toBeGreaterThan(0);
      expect(item.pack.mcqs.length).toBeGreaterThanOrEqual(3);
      expect(item.pack.flashcards.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('tracks all 12 investor funnel events including Study Studio viral & UGC stages', () => {
    expect(FUNNEL_STEPS_META.length).toBe(12);
    const store = createEmptyFunnelStore();
    store.counts.landing_view = 100;
    store.counts.study_pack_created = 40;
    store.counts.study_pack_shared = 20;
    store.counts.study_pack_published = 10;
    store.counts.study_pack_cloned = 35;

    const rows = computeFunnelConversionRows(store);
    const createdRow = rows.find((r) => r.key === 'study_pack_created');
    const clonedRow = rows.find((r) => r.key === 'study_pack_cloned');
    expect(createdRow?.percentOfMax).toBe(40);
    expect(clonedRow?.percentOfMax).toBe(35);
  });

  it('derives safe fallback state in global ErrorBoundary without throwing', () => {
    const state = ErrorBoundary.getDerivedStateFromError(new Error('Simulated UI fault'));
    expect(state.hasError).toBe(true);
    expect(state.errorMessage).toBe('Simulated UI fault');
  });

  it('blocks early Focus tree/XP cheating below 80% real elapsed focus time', () => {
    // 1 second into a 50-minute session -> MUST be blocked (0 credited minutes)
    const early = evaluateFocusClaimEligibility(50, 1);
    expect(early.eligible).toBe(false);
    expect(early.creditedMinutes).toBe(0);
    expect(early.remainingSecondsToUnlock).toBe(40 * 60 - 1);

    // 39m59s into 50m -> still locked (79.9%)
    const almostThere = evaluateFocusClaimEligibility(50, 40 * 60 - 1);
    expect(almostThere.eligible).toBe(false);

    // 40m00s into 50m -> unlocked with exact 40 credited minutes (never inflated to 50)
    const unlocked = evaluateFocusClaimEligibility(50, 40 * 60);
    expect(unlocked.eligible).toBe(true);
    expect(unlocked.creditedMinutes).toBe(40);
  });

  it('parses YouTube Piano & Rain focus URLs cleanly into privacy-enhanced embeds', () => {
    expect(FOCUS_YOUTUBE_STATIONS.map((s) => s.videoId)).toEqual([
      'KZIeCradL0c',
      'n61ULEU7CO0',
      'sjkrrmBnpGE',
      'lTRiuFIWV54',
    ]);
    expect(
      extractYouTubeVideoId(
        'https://www.youtube.com/watch?v=KZIeCradL0c&list=RDKZIeCradL0c&start_radio=1&t=5978s'
      )
    ).toBe('KZIeCradL0c');
    expect(extractYouTubeVideoId('https://youtu.be/n61ULEU7CO0')).toBe('n61ULEU7CO0');
    expect(extractYouTubeVideoId('https://example.com/not-youtube')).toBeNull();
    expect(buildYouTubeEmbedUrl('KZIeCradL0c')).toContain(
      'https://www.youtube-nocookie.com/embed/KZIeCradL0c'
    );
  });
});
