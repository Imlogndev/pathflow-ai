import { describe, expect, it } from 'vitest';
import { getCuratedStarterCommunityPacks } from '../../services/studyStudioService';
import {
  FUNNEL_STEPS_META,
  computeFunnelConversionRows,
  createEmptyFunnelStore,
} from '../analytics';
import { ErrorBoundary } from '../../components/ErrorBoundary';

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
});
