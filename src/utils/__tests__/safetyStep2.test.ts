import { afterEach, describe, expect, it } from 'vitest';
import { validateImportedData } from '../storage';
import { buildGuestWorkspaceFromWizard } from '../guestMode';
import { getDayBlockStats } from '../date';
import { AppData, TimelineBlock } from '../../types';
import paymentHandler from '../../../api/payment';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Step 2 Safety Checks (Legacy Data Compatibility & Day Stats Accuracy)', () => {
  it('2.1 Legacy user localStorage/Cloud data opens in new version without losing or altering schedule blocks', () => {
    const legacyBlocks: TimelineBlock[] = [
      {
        id: 'legacy_blk_1',
        date: '2026-12-23',
        title: 'Lịch học cũ của user',
        startMinute: 8 * 60,
        durationMinutes: 90,
        category: 'school',
        priority: 'high',
        completed: false,
      },
      {
        id: 'legacy_blk_2',
        date: '2026-12-23',
        title: 'Tự học buổi chiều',
        startMinute: 14 * 60,
        durationMinutes: 60,
        category: 'study',
        priority: 'medium',
        completed: true,
      },
    ];

    // Simulate an older V1 workspace missing newer optional fields (isLocked, sourcePackId, notifications, publicProfile, etc.)
    const legacyRaw = {
      version: 1,
      profile: {
        userMode: 'student',
        focusStyle: 'balanced',
        wakeTimeMinute: 7 * 60,
        sleepTimeMinute: 23 * 60,
        commuteMinutes: 15,
        studyHoursPerDayGoal: 3,
        lifeNote: 'Lịch cũ',
        workShifts: [],
        fixedWeeklyEvents: [
          {
            id: 'legacy_fe_1',
            dayOfWeek: 3,
            title: 'Lớp sáng Thứ 4',
            startMinute: 8 * 60,
            durationMinutes: 90,
            category: 'school',
          },
        ],
        monthlyEvents: [],
      },
      roadmaps: [],
      timelineBlocks: legacyBlocks,
      theme: 'light',
    };

    const fallbackBase = buildGuestWorkspaceFromWizard({
      userMode: 'student',
      chronotype: 'day-balanced',
      busyPreset: 'morning-classes',
    }).data;
    const hydrated = validateImportedData(legacyRaw, fallbackBase) as AppData;

    expect(hydrated).not.toBeNull();
    expect(hydrated.timelineBlocks).toHaveLength(2);
    expect(hydrated.timelineBlocks[0]).toMatchObject(legacyBlocks[0]);
    expect(hydrated.timelineBlocks[1]).toMatchObject(legacyBlocks[1]);
    expect(hydrated.profile.fixedWeeklyEvents).toHaveLength(1);
    expect(hydrated.profile.fixedWeeklyEvents[0].title).toBe('Lớp sáng Thứ 4');
    // Defaults filled safely without crashing
    expect(hydrated.rewards).toBeDefined();
    expect(hydrated.aiSettings).toBeDefined();
  });

  it('2.2 Task count & active hours stay accurate on add, complete, delete, break, and across 00:00 midnight', () => {
    const day1 = '2026-12-23';
    const day2 = '2026-12-24';

    let blocks: TimelineBlock[] = [
      {
        id: 't1',
        date: day1,
        title: 'Học thuật toán',
        startMinute: 9 * 60,
        durationMinutes: 90,
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
      {
        id: 't2',
        date: day1,
        title: 'Nghỉ trưa',
        startMinute: 12 * 60,
        durationMinutes: 45,
        category: 'break',
        priority: 'low',
        completed: false,
      },
    ];

    // Initial Day 1: 2 blocks total, 0 done, 90m active (excludes 45m break)
    expect(getDayBlockStats(blocks, day1)).toEqual({
      totalCount: 2,
      completedCount: 0,
      activeMinutes: 90,
    });

    // Add a new 60m study block on Day 1
    blocks = [
      ...blocks,
      {
        id: 't3',
        date: day1,
        title: 'Ôn tiếng Anh',
        startMinute: 20 * 60,
        durationMinutes: 60,
        category: 'study',
        priority: 'medium',
        completed: false,
      },
    ];
    expect(getDayBlockStats(blocks, day1)).toEqual({
      totalCount: 3,
      completedCount: 0,
      activeMinutes: 150,
    });

    // Complete t1
    blocks = blocks.map((b) => (b.id === 't1' ? { ...b, completed: true } : b));
    expect(getDayBlockStats(blocks, day1)).toEqual({
      totalCount: 3,
      completedCount: 1,
      activeMinutes: 150,
    });

    // Delete t3
    blocks = blocks.filter((b) => b.id !== 't3');
    expect(getDayBlockStats(blocks, day1)).toEqual({
      totalCount: 2,
      completedCount: 1,
      activeMinutes: 90,
    });

    // Cross midnight 23:59 -> 00:00 (Day 2 has 1 block of 45m)
    blocks = [
      ...blocks,
      {
        id: 't_day2',
        date: day2,
        title: 'Việc ngày hôm sau',
        startMinute: 8 * 60,
        durationMinutes: 45,
        category: 'study',
        priority: 'high',
        completed: false,
      },
    ];
    expect(getDayBlockStats(blocks, day2)).toEqual({
      totalCount: 1,
      completedCount: 0,
      activeMinutes: 45,
    });
    // Day 1 unaffected by Day 2
    expect(getDayBlockStats(blocks, day1)).toEqual({
      totalCount: 2,
      completedCount: 1,
      activeMinutes: 90,
    });
  });
});

describe('Security Patches (Payment Webhook Idempotency & No Client Pro Self-Upgrade)', () => {
  const prevEnv = {
    VIETQR_BANK_ID: process.env.VIETQR_BANK_ID,
    VIETQR_ACCOUNT_NO: process.env.VIETQR_ACCOUNT_NO,
    SEPAY_WEBHOOK_SECRET: process.env.SEPAY_WEBHOOK_SECRET,
  };

  afterEach(() => {
    process.env.VIETQR_BANK_ID = prevEnv.VIETQR_BANK_ID;
    process.env.VIETQR_ACCOUNT_NO = prevEnv.VIETQR_ACCOUNT_NO;
    process.env.SEPAY_WEBHOOK_SECRET = prevEnv.SEPAY_WEBHOOK_SECRET;
  });

  const invokePayment = async (
    method: string,
    body?: Record<string, unknown>,
    headers: Record<string, string> = {}
  ) => {
    let statusCode = 0;
    let payload: unknown = null;
    const res = {
      setHeader() {},
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(data: unknown) {
        payload = data;
      },
    };
    await paymentHandler({ method, body, headers } as never, res as never);
    return { statusCode, payload };
  };

  it('api/payment rejects live webhook payloads missing id and referenceCode with HTTP 400 (strict idempotency)', async () => {
    process.env.VIETQR_BANK_ID = 'MB';
    process.env.VIETQR_ACCOUNT_NO = '000000';
    process.env.SEPAY_WEBHOOK_SECRET = 'qa_unit_test_secret';

    // Missing auth -> 401
    const unauth = await invokePayment('POST', {
      content: 'PATHFLOW 1Y qa_rls_a',
      transferAmount: 199000,
    });
    expect(unauth.statusCode).toBe(401);

    // Valid auth, but missing both id and referenceCode -> 400
    const missingRef = await invokePayment(
      'POST',
      {
        content: 'PATHFLOW 1Y qa_rls_a',
        transferAmount: 199000,
      },
      { authorization: 'Bearer qa_unit_test_secret' }
    );
    expect(missingRef.statusCode).toBe(400);
    expect(String((missingRef.payload as { error?: string })?.error || '')).toMatch(
      /Missing transaction reference/i
    );
  });

  it('App.tsx referral claim handler NEVER grants client-side Pro tier', () => {
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    const claimIdx = appSrc.indexOf('onClaimReferralCode=');
    expect(claimIdx).toBeGreaterThan(-1);
    const snippet = appSrc.slice(claimIdx, claimIdx + 900);
    expect(snippet).not.toContain("planTier: 'pro'");
    expect(snippet).not.toContain('handleUpdateAccount');
  });
});
