import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeCoreProductFunnelRows,
  CORE_FUNNEL_EVENTS,
  evaluateRetentionMilestones,
  isAnalyticsOptedOut,
  loadFunnelMetrics,
  resetFunnelMetrics,
  sanitizeAnalyticsMetadata,
  setAnalyticsOptOut,
  trackFunnelEvent,
} from '../analytics';

describe('Anonymous Product Funnel — Zero PII, Opt-Out & D1/D7 Retention (TDD)', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => store.set(k, String(v)),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    });
    resetFunnelMetrics();
    setAnalyticsOptOut(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('1. PII filter strips task names, PDF content, notes, emails, phones, and keeps only safe technical metadata', () => {
    const dirty = {
      viewport: 'mobile',
      platform: 'android',
      source: 'timeline',
      taskTitle: 'Ôn thi Giải tích chương 2',
      pdfContent: 'Nội dung bí mật trang 1-20',
      fileName: 'de-cuong-mat.pdf',
      notes: 'Ghi chú riêng tư của sinh viên',
      email: 'student@example.com',
      phone: '0912345678',
      username: 'user123',
      // Attempt to smuggle PII inside an allowed key:
      step_version: 'student@example.com',
    };

    const clean = sanitizeAnalyticsMetadata(dirty);

    expect(clean.viewport).toBe('mobile');
    expect(clean.platform).toBe('android');
    expect(clean.source).toBe('timeline');

    // Sensitive keys MUST be stripped completely
    expect(clean).not.toHaveProperty('taskTitle');
    expect(clean).not.toHaveProperty('pdfContent');
    expect(clean).not.toHaveProperty('fileName');
    expect(clean).not.toHaveProperty('notes');
    expect(clean).not.toHaveProperty('email');
    expect(clean).not.toHaveProperty('phone');
    expect(clean).not.toHaveProperty('username');
    // Email smuggled inside allowed key MUST also be dropped
    expect(clean).not.toHaveProperty('step_version');
  });

  it('2. Respects Opt-Out toggle immediately: records 0 events and sends 0 network requests when disabled', () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);

    expect(isAnalyticsOptedOut()).toBe(false);
    setAnalyticsOptOut(true);
    expect(isAnalyticsOptedOut()).toBe(true);

    trackFunnelEvent('app_opened', { viewport: 'desktop' });
    trackFunnelEvent('pdf_uploaded', { viewport: 'mobile' });

    const store = loadFunnelMetrics();
    expect(store.counts.app_opened).toBe(0);
    expect(store.counts.pdf_uploaded).toBe(0);
    expect(fetchSpy).not.toHaveBeenCalled();

    // Turning back ON resumes recording
    setAnalyticsOptOut(false);
    trackFunnelEvent('app_opened', { viewport: 'desktop' });
    expect(loadFunnelMetrics().counts.app_opened).toBe(1);
  });

  it('3. Computes retained_d1 and retained_d7 accurately without duplicate firing', () => {
    const day0 = { firstSeenDate: '2026-12-20', emittedD1: false, emittedD7: false };

    // Same day (Day 0) -> no retention event
    const r0 = evaluateRetentionMilestones(day0, '2026-12-20');
    expect(r0.eventsToEmit).toEqual([]);
    expect(r0.nextState.emittedD1).toBe(false);

    // Day 1 -> emits retained_d1 once
    const r1 = evaluateRetentionMilestones(r0.nextState, '2026-12-21');
    expect(r1.eventsToEmit).toEqual(['retained_d1']);
    expect(r1.nextState.emittedD1).toBe(true);
    expect(r1.nextState.emittedD7).toBe(false);

    // Day 3 -> already emitted D1, not yet D7
    const r3 = evaluateRetentionMilestones(r1.nextState, '2026-12-23');
    expect(r3.eventsToEmit).toEqual([]);

    // Day 7 -> emits retained_d7 once
    const r7 = evaluateRetentionMilestones(r3.nextState, '2026-12-27');
    expect(r7.eventsToEmit).toEqual(['retained_d7']);
    expect(r7.nextState.emittedD7).toBe(true);

    // Day 10 -> no duplicates
    const r10 = evaluateRetentionMilestones(r7.nextState, '2026-12-30');
    expect(r10.eventsToEmit).toEqual([]);

    // Edge case: user skipped Day 1 and returned directly on Day 8 -> emits both D1 and D7 once
    const rJump = evaluateRetentionMilestones(day0, '2026-12-28');
    expect(rJump.eventsToEmit).toEqual(['retained_d1', 'retained_d7']);
  });

  it('4. Computes 7-step core funnel conversion and drop-off rates cleanly', () => {
    expect(CORE_FUNNEL_EVENTS).toEqual([
      'app_opened',
      'schedule_created',
      'first_task_completed',
      'pdf_uploaded',
      'flashcards_approved',
      'retained_d1',
      'retained_d7',
    ]);

    const rows = computeCoreProductFunnelRows({
      app_opened: 100,
      schedule_created: 60,
      first_task_completed: 45,
      pdf_uploaded: 30,
      flashcards_approved: 15,
      retained_d1: 20,
      retained_d7: 10,
    });

    expect(rows).toHaveLength(7);
    expect(rows[0].conversionFromTopPct).toBe(100);
    expect(rows[1].conversionFromTopPct).toBe(60);
    expect(rows[1].stepConversionPct).toBe(60);
    expect(rows[1].dropOffPct).toBe(40);
    expect(rows[4].stepConversionPct).toBe(50); // 15 / 30 = 50%
    expect(rows[4].dropOffPct).toBe(50);
  });
});
