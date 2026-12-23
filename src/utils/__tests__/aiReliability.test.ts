import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  TOTAL_SERVER_BUDGET_MS,
  computeModelAttemptBudgetMs,
  getCandidateModelsForAction,
  getThinkingLevelForModel,
  sanitizeAiLogMessage,
} from '../../../api/ai';
import { CLIENT_AI_TIMEOUT_MS } from '../../services/serverAiClient';
import { generateStudyPackFromSource, SAMPLE_STUDY_SOURCES } from '../../services/studyStudioService';

describe('AI Reliability: timeout budget, fallback, log safety & quota accounting', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps total server budget strictly under 30s and client timeout strictly above 30s', () => {
    expect(TOTAL_SERVER_BUDGET_MS).toBeLessThan(30_000);
    expect(CLIENT_AI_TIMEOUT_MS).toBeGreaterThan(30_000);

    // Simulate 1.5s spent on auth + cache lookup
    const afterOverhead = TOTAL_SERVER_BUDGET_MS - 1500;
    const firstAttempt = computeModelAttemptBudgetMs(afterOverhead, 0, 2);
    const remainingAfterFirst = afterOverhead - firstAttempt;
    const secondAttempt = computeModelAttemptBudgetMs(remainingAfterFirst, 1, 2);

    expect(firstAttempt).toBeGreaterThanOrEqual(10_000);
    expect(secondAttempt).toBeGreaterThanOrEqual(10_000);
    // Auth/cache (1500) + attempt 1 + attempt 2 + reserve must stay strictly under 30s
    expect(1500 + firstAttempt + secondAttempt).toBeLessThan(30_000);
    // Low remaining budget returns 0 instead of risking 504
    expect(computeModelAttemptBudgetMs(1800, 1, 2)).toBe(0);
  });

  it('retries gemini-3.5-flash-lite for study-pack and study-chat within 30s budget', () => {
    expect(getCandidateModelsForAction('study-pack')).toEqual([
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
    ]);
    expect(getCandidateModelsForAction('study-chat')).toEqual([
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
    ]);
    expect(getThinkingLevelForModel('gemini-3.5-flash-lite')).toBe('minimal');
    expect(getThinkingLevelForModel('gemini-3.8-flash')).toBe('low');
  });

  it('strips API keys and bearer tokens from error logs', () => {
    const leaky =
      'Request failed with key AIzaSyD1234567890abcdefXYZ and Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.secret';
    const safe = sanitizeAiLogMessage(leaky);
    expect(safe).not.toContain('AIzaSyD1234567890abcdefXYZ');
    expect(safe).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(safe).toContain('[REDACTED_KEY]');
    expect(safe).toContain('Bearer [REDACTED]');
  });

  it('marks local fallback clearly as non-AI with retry prompt and does not mark usedGemini on 502', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'Timeout after 14500ms' }), {
          status: 502,
          headers: { 'content-type': 'application/json' },
        })
      )
    );

    const sample = SAMPLE_STUDY_SOURCES[0];
    const res = await generateStudyPackFromSource({
      title: sample.title,
      subjectTag: sample.subjectTag,
      sourceName: sample.sourceName,
      sourceText: sample.text,
    });

    expect(res.usedGemini).toBe(false);
    expect(res.cached).toBe(false);
    expect(res.pack.generatedBy).toBe('local');
    expect(res.notice).toContain('không phải kết quả AI');
    expect(res.notice).toContain('Thử lại bằng AI');
  });

  it('returns usedGemini=true and cached=true when server serves cached response', async () => {
    const validPayload = {
      summaryBullets: ['Ý 1', 'Ý 2'],
      keyTerms: [{ term: 'OSI', meaning: '7 tầng' }],
      mindmap: [{ topic: 'OSI', subpoints: ['Physical', 'Network'] }],
      flashcards: [
        { question: 'Q1?', answer: 'A1', sourcePage: 1, sourceQuote: 'Trích dẫn trang 1 mẫu dài đủ' },
        { question: 'Q2?', answer: 'A2', sourcePage: 2, sourceQuote: 'Trích dẫn trang 2 mẫu dài đủ' },
      ],
      mcqs: [
        { question: 'M1?', options: ['A', 'B', 'C', 'D'], correctIndex: 0, explanation: 'E1' },
        { question: 'M2?', options: ['A', 'B', 'C', 'D'], correctIndex: 1, explanation: 'E2' },
      ],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            text: JSON.stringify(validPayload),
            model: 'gemini-3.8-flash',
            cached: true,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      )
    );

    const sample = SAMPLE_STUDY_SOURCES[0];
    const res = await generateStudyPackFromSource({
      title: sample.title,
      subjectTag: sample.subjectTag,
      sourceName: sample.sourceName,
      sourceText: sample.text,
    });

    expect(res.usedGemini).toBe(true);
    expect(res.cached).toBe(true);
    expect(res.pack.generatedBy).toBe('gemini');
  });
});
