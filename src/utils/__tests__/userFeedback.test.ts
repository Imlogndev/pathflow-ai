import { describe, expect, it } from 'vitest';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_MOODS,
  checkSlidingWindowRateLimit,
  sanitizePageTab,
  validateAndSanitizeFeedback,
} from '../feedbackValidation';
import {
  checkFeedbackRateLimit as checkServerRateLimit,
  validateFeedbackBody,
} from '../../../api/feedback';

describe('V13 User Feedback — Validation, Zero-PII Sanitization & Rate Limit', () => {
  it('exposes exactly 4 categories and 4 quick moods', () => {
    expect(FEEDBACK_CATEGORIES.map((c) => c.id)).toEqual(['bug', 'feature', 'ux', 'other']);
    expect(FEEDBACK_MOODS.map((m) => m.id)).toEqual(['love', 'good', 'confused', 'frustrated']);
  });

  it('validates clean feedback and strips any unexpected PII fields (schedules, PDFs, notes, userId)', () => {
    const raw = {
      category: 'bug',
      mood: 'confused',
      message: '  Nút chuyển tab trên màn hình nhỏ hơi sát mép dưới.  ',
      contact: '  zalo 0912345678  ',
      pageTab: 'Timeline/2026?secret=123',
      viewport: 'mobile',
      // Injected private fields that MUST be stripped
      userId: 'fake-admin-uuid',
      timelineBlocks: [{ title: 'Lịch học bí mật' }],
      pdfContent: 'Tài liệu nội bộ',
      notes: 'Ghi chú cá nhân',
      status: 'resolved',
      admin_note: 'hacked',
    };

    const clientRes = validateAndSanitizeFeedback(raw);
    expect(clientRes.ok).toBe(true);
    if (!clientRes.ok) return;
    expect(clientRes.data).toEqual({
      category: 'bug',
      mood: 'confused',
      message: 'Nút chuyển tab trên màn hình nhỏ hơi sát mép dưới.',
      contact: 'zalo 0912345678',
      page_tab: 'timeline2026secret123',
      viewport: 'mobile',
    });
    expect(Object.keys(clientRes.data).sort()).toEqual([
      'category',
      'contact',
      'message',
      'mood',
      'page_tab',
      'viewport',
    ]);

    const serverRes = validateFeedbackBody(raw);
    expect(serverRes.ok).toBe(true);
    if (!serverRes.ok) return;
    expect(serverRes.data).toEqual(clientRes.data);
  });

  it('rejects invalid category, message too short (<5), message too long (>1000), or contact >120', () => {
    expect(
      validateAndSanitizeFeedback({ category: 'hack', mood: 'good', message: 'Valid feedback text' }).ok
    ).toBe(false);
    expect(
      validateFeedbackBody({ category: 'bug', mood: 'good', message: '   hi  ' }).ok
    ).toBe(false);
    expect(
      validateFeedbackBody({
        category: 'feature',
        mood: 'love',
        message: 'a'.repeat(FEEDBACK_MAX_LENGTH + 1),
      }).ok
    ).toBe(false);
    expect(
      validateFeedbackBody({
        category: 'ux',
        mood: 'good',
        message: 'Giao diện rất ổn áp!',
        contact: 'x'.repeat(121),
      }).ok
    ).toBe(false);
  });

  it('normalizes unknown mood/viewport/pageTab safely', () => {
    expect(sanitizePageTab('  Focus-Room_247!! ')).toBe('focus-room_247');
    expect(sanitizePageTab('   ')).toBe('unknown');

    const res = validateFeedbackBody({
      category: 'other',
      mood: 'invalid_mood',
      message: 'Góp ý chung cho bản dùng thử.',
      viewport: 'tablet',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.mood).toBe('good');
    expect(res.data.viewport).toBe('desktop');
    expect(res.data.page_tab).toBe('unknown');
    expect(res.data.contact).toBeNull();
  });

  it('enforces anti-spam rate limit (5 submissions / 15 min) and resets after window', () => {
    const clientBuckets = new Map<string, number[]>();
    const serverBuckets = new Map<string, number[]>();
    const t0 = 1_700_000_000_000;

    for (let i = 0; i < 5; i++) {
      const c = checkSlidingWindowRateLimit(clientBuckets, 'ip:1.2.3.4', t0 + i * 1000);
      const s = checkServerRateLimit('ip:1.2.3.4', t0 + i * 1000, serverBuckets);
      expect(c.ok).toBe(true);
      expect(s.ok).toBe(true);
      expect(s.remaining).toBe(4 - i);
    }

    // 6th submission within 15 minutes must be blocked
    const blockedClient = checkSlidingWindowRateLimit(clientBuckets, 'ip:1.2.3.4', t0 + 10_000);
    const blockedServer = checkServerRateLimit('ip:1.2.3.4', t0 + 10_000, serverBuckets);
    expect(blockedClient.ok).toBe(false);
    expect(blockedServer.ok).toBe(false);
    expect(blockedServer.retryAfterSec).toBeGreaterThan(800);

    // After 15 minutes + 5s (all 5 earlier timestamps expired), window clears and allows again
    const afterWindow = checkServerRateLimit(
      'ip:1.2.3.4',
      t0 + 15 * 60 * 1000 + 5000,
      serverBuckets
    );
    expect(afterWindow.ok).toBe(true);
    expect(afterWindow.remaining).toBe(4);
  });
});
