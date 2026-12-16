import { describe, expect, it } from 'vitest';
import {
  buildGuestWorkspaceFromWizard,
  GUEST_ACCOUNT_ID,
  isGuestAccount,
} from '../guestMode';
import { parseNaturalQuickTask } from '../quickCommand';
import { analyzeWeeklyBurnoutRisk } from '../burnoutRadar';
import {
  canShowExternalWebCheckout,
  detectRuntimePlatform,
  isNativeStoreApp,
} from '../platform';
import {
  computeFunnelConversionRows,
  createEmptyFunnelStore,
  FUNNEL_STEPS_META,
} from '../analytics';
import { getLegalSlugFromPath } from '../legalRoutes';
import { APP_CONFIG } from '../../config/appConfig';
import { syncNativeBlockReminders, syncNativeStatusBar } from '../nativeBridge';
import { addDays } from '../date';
import { Roadmap, TimelineBlock, UserLifestyleProfile } from '../../types';

describe('V4 Guest Mode & 30-Second Interactive Wizard', () => {
  it('builds a full 7-day science-optimized workspace for student guest in 1 call', () => {
    const built = buildGuestWorkspaceFromWizard({
      displayName: 'Nam',
      userMode: 'student',
      chronotype: 'early-bird',
      busyPreset: 'morning-classes',
    });

    expect(isGuestAccount(built.account)).toBe(true);
    expect(built.account.id).toBe(GUEST_ACCOUNT_ID);
    expect(built.data.roadmaps.length).toBe(1);
    expect(built.data.timelineBlocks.length).toBeGreaterThanOrEqual(8);
    expect(built.data.profile.habits?.chronotype).toBe('early-bird');
    expect(built.data.profile.fixedWeeklyEvents.length).toBe(3);
  });

  it('supports office professional mode and custom goal title override', () => {
    const built = buildGuestWorkspaceFromWizard({
      displayName: 'Trang',
      userMode: 'professional',
      chronotype: 'night-owl',
      busyPreset: 'office-9to5',
      customGoalTitle: 'Chinh phục chứng chỉ Phân tích Kinh doanh',
    });

    expect(built.data.roadmaps[0].title).toBe(
      'Chinh phục chứng chỉ Phân tích Kinh doanh'
    );
    expect(built.data.profile.workStartMinute).toBe(8 * 60 + 30);
    expect(built.data.profile.workEndMinute).toBe(17 * 60 + 30);
    expect(built.data.profile.habits?.chronotype).toBe('night-owl');
  });

  it('identifies non-guest accounts accurately', () => {
    expect(isGuestAccount(null)).toBe(false);
    expect(
      isGuestAccount({
        id: 'u_real_1',
        username: 'user1',
        displayName: 'User 1',
        roleTitle: 'Member',
        passwordHash: 'x',
        avatarColor: 'indigo',
        createdAt: '2027-01-01',
      })
    ).toBe(false);
  });
});

describe('V4 Ctrl+K Natural-Language Quick Capture Parser', () => {
  const baseDate = '2027-03-10';

  it('parses study task with hour:minute and minutes duration', () => {
    const blk = parseNaturalQuickTask('học giải thuật 19h30 90p', baseDate);
    expect(blk).not.toBeNull();
    expect(blk!.date).toBe(baseDate);
    expect(blk!.startMinute).toBe(19 * 60 + 30);
    expect(blk!.durationMinutes).toBe(90);
    expect(blk!.title).toBe('Học giải thuật');
    expect(blk!.category).toBe('deep-focus');
  });

  it('parses tomorrow work meeting with hour duration', () => {
    const blk = parseNaturalQuickTask('ngày mai 8:00 họp nhóm dự án 1.5h', baseDate);
    expect(blk).not.toBeNull();
    expect(blk!.date).toBe(addDays(baseDate, 1));
    expect(blk!.startMinute).toBe(8 * 60);
    expect(blk!.durationMinutes).toBe(90);
    expect(blk!.category).toBe('work');
  });

  it('infers social and personal categories cleanly', () => {
    const social = parseNaturalQuickTask('cafe với bạn thân 20h 2 tiếng', baseDate);
    expect(social?.category).toBe('social');
    expect(social?.durationMinutes).toBe(120);

    const gym = parseNaturalQuickTask('chạy bộ gym 17h30 45p', baseDate);
    expect(gym?.category).toBe('personal');
    expect(gym?.durationMinutes).toBe(45);
  });

  it('rejects invalid times or inputs without time tokens', () => {
    expect(parseNaturalQuickTask('chỉ là ghi chú không có giờ', baseDate)).toBeNull();
    expect(parseNaturalQuickTask('học bài 25h30', baseDate)).toBeNull();
    expect(parseNaturalQuickTask('hi', baseDate)).toBeNull();
  });
});

describe('V4 Cognitive Burnout Radar', () => {
  const profile: UserLifestyleProfile = {
    userMode: 'student',
    focusStyle: 'balanced',
    targetShiftsPerWeek: 3,
    wakeTimeMinute: 6 * 60 + 30,
    sleepTimeMinute: 23 * 60,
    commuteMinutes: 20,
    studyHoursPerDayGoal: 3,
    lifeNote: '',
    workShifts: [],
    fixedWeeklyEvents: [],
    monthlyEvents: [],
  };

  it('reports healthy status for a balanced week with social and rest blocks', () => {
    const blocks: TimelineBlock[] = [
      {
        id: 'b1',
        date: '2027-03-08',
        title: 'Học sâu sáng',
        startMinute: 9 * 60,
        durationMinutes: 90,
        category: 'deep-focus',
        priority: 'high',
        completed: false,
      },
      {
        id: 'b2',
        date: '2027-03-08',
        title: 'Đi cà phê tối',
        startMinute: 19 * 60,
        durationMinutes: 90,
        category: 'social',
        priority: 'medium',
        completed: false,
      },
    ];
    const report = analyzeWeeklyBurnoutRisk(blocks, [], profile, '2027-03-08');
    expect(report.level).toBe('healthy');
    expect(report.riskScore).toBeLessThan(38);
  });

  it('flags overload when week has heavy days, late-night study, no rest and huge SRS backlog', () => {
    const heavyBlocks: TimelineBlock[] = [
      // Day 1: 8h load + ends after 23:00
      { id: 'h1', date: '2027-03-08', title: 'Ca sáng', startMinute: 7 * 60, durationMinutes: 300, category: 'work', priority: 'high', completed: false },
      { id: 'h2', date: '2027-03-08', title: 'Học khuya', startMinute: 21 * 60, durationMinutes: 180, category: 'deep-focus', priority: 'high', completed: false },
      // Day 2: 8h load + ends after 23:00
      { id: 'h3', date: '2027-03-09', title: 'Ca chiều', startMinute: 13 * 60, durationMinutes: 300, category: 'work', priority: 'high', completed: false },
      { id: 'h4', date: '2027-03-09', title: 'Học khuya 2', startMinute: 21 * 60, durationMinutes: 180, category: 'deep-focus', priority: 'high', completed: false },
      // Extra blocks so weekBlocks >= 6 with 0 social/rest
      { id: 'h5', date: '2027-03-10', title: 'Tự học', startMinute: 9 * 60, durationMinutes: 120, category: 'study', priority: 'medium', completed: false },
      { id: 'h6', date: '2027-03-11', title: 'Tự học 2', startMinute: 9 * 60, durationMinutes: 120, category: 'study', priority: 'medium', completed: false },
    ];

    const hugeCards = Array.from({ length: 24 }, (_, i) => ({
      id: `rc_${i}`,
      question: `Q${i}`,
      answer: `A${i}`,
    }));
    const rm: Roadmap = {
      id: 'rm_ov',
      title: 'Môn nặng',
      description: '',
      category: 'Học tập',
      color: 'indigo',
      createdAt: '2027-01-01',
      milestones: [
        {
          id: 'ms_1',
          title: 'M1',
          lessons: [
            {
              id: 'ls_1',
              title: 'L1',
              estimatedMinutes: 60,
              priority: 'high',
              completed: false,
              recallCards: hugeCards,
            },
          ],
        },
      ],
    };

    const report = analyzeWeeklyBurnoutRisk(heavyBlocks, [rm], profile, '2027-03-08');
    expect(report.level).toBe('overload');
    expect(report.riskScore).toBeGreaterThanOrEqual(65);
    expect(report.reasons.length).toBeGreaterThanOrEqual(3);
  });
});

describe('V4 Store Platform Guard, Legal Routes, Funnel Analytics & Native Bridge', () => {
  it('enforces Store billing guard: allows VietQR on web, hides it on Capacitor Native', () => {
    expect(detectRuntimePlatform()).toBe('web');
    expect(isNativeStoreApp()).toBe(false);
    expect(canShowExternalWebCheckout()).toBe(true);

    // Simulate Capacitor Android runtime
    const g = globalThis as unknown as {
      window?: { Capacitor?: { isNativePlatform: () => boolean; getPlatform: () => string } };
    };
    const prevWin = g.window;
    g.window = {
      Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
    };
    try {
      expect(detectRuntimePlatform()).toBe('android-native');
      expect(isNativeStoreApp()).toBe(true);
      expect(canShowExternalWebCheckout()).toBe(false);
    } finally {
      g.window = prevWin;
    }
  });

  it('resolves mandatory Store legal routes accurately', () => {
    expect(getLegalSlugFromPath('/privacy')).toBe('privacy');
    expect(getLegalSlugFromPath('/privacy/')).toBe('privacy');
    expect(getLegalSlugFromPath('/terms')).toBe('terms');
    expect(getLegalSlugFromPath('/delete-account')).toBe('delete-account');
    expect(getLegalSlugFromPath('/')).toBeNull();
    expect(getLegalSlugFromPath('/unknown')).toBeNull();
  });

  it('maintains permanent Store App ID and computes funnel conversion rows', () => {
    expect(APP_CONFIG.appId).toBe('app.pathflow.ai');
    const store = createEmptyFunnelStore();
    store.counts.landing_view = 100;
    store.counts.wizard_start = 45;
    store.counts.wizard_complete = 36;
    const rows = computeFunnelConversionRows(store);
    expect(rows).toHaveLength(FUNNEL_STEPS_META.length);
    expect(rows.find((r) => r.key === 'landing_view')?.percentOfMax).toBe(100);
    expect(rows.find((r) => r.key === 'wizard_complete')?.percentOfMax).toBe(36);
  });

  it('safely no-ops Native StatusBar and LocalNotifications on Web runtime', async () => {
    await expect(syncNativeStatusBar('dark')).resolves.toBeUndefined();
    const count = await syncNativeBlockReminders([]);
    expect(count).toBe(0);
  });

  it('builds freelancer guest workspace cleanly with flexible shifts', () => {
    const built = buildGuestWorkspaceFromWizard({
      displayName: 'Khoa',
      userMode: 'freelancer',
      chronotype: 'day-balanced',
      busyPreset: 'flexible-shifts',
    });
    expect(built.account.roleTitle).toContain('Freelancer');
    expect(built.data.profile.targetShiftsPerWeek).toBe(3);
    expect(built.summary.blocksGenerated).toBeGreaterThan(0);
  });

  it('flags watch-level burnout when a single heavy day occurs', () => {
    const profile: UserLifestyleProfile = {
      userMode: 'professional',
      focusStyle: 'balanced',
      targetShiftsPerWeek: 0,
      wakeTimeMinute: 7 * 60,
      sleepTimeMinute: 23 * 60,
      commuteMinutes: 15,
      studyHoursPerDayGoal: 2,
      lifeNote: '',
      workShifts: [],
      fixedWeeklyEvents: [],
      monthlyEvents: [],
    };
    const watchBlocks: TimelineBlock[] = [
      { id: 'w1', date: '2027-03-08', title: 'Dự án sáng', startMinute: 8 * 60, durationMinutes: 300, category: 'work', priority: 'high', completed: false },
      { id: 'w2', date: '2027-03-08', title: 'Dự án tối muộn', startMinute: 20 * 60 + 30, durationMinutes: 180, category: 'deep-focus', priority: 'high', completed: false },
      { id: 'w3', date: '2027-03-09', title: 'Cà phê chiều', startMinute: 17 * 60, durationMinutes: 60, category: 'social', priority: 'low', completed: false },
    ];
    const report = analyzeWeeklyBurnoutRisk(watchBlocks, [], profile, '2027-03-08');
    expect(report.riskScore).toBeGreaterThanOrEqual(35);
    expect(report.reasons.length).toBeGreaterThanOrEqual(2);
  });

  it('infers high priority when Vietnamese urgency words appear in Ctrl+K capture', () => {
    const urgent = parseNaturalQuickTask('ôn thi gấp 20h 90p', '2027-03-10');
    expect(urgent?.priority).toBe('high');
    expect(urgent?.category).toBe('review');
  });

  it('infers break and school categories in Ctrl+K capture', () => {
    const nap = parseNaturalQuickTask('ngủ trưa nghỉ 12h30 25p', '2027-03-10');
    expect(nap?.category).toBe('break');
    expect(nap?.durationMinutes).toBe(25);

    const cls = parseNaturalQuickTask('lớp tiếng anh 9h 120p', '2027-03-10');
    expect(cls?.category).toBe('school');
    expect(cls?.durationMinutes).toBe(120);
  });

  it('parses decimal comma duration (1,5h) in Vietnamese natural capture', () => {
    const blk = parseNaturalQuickTask('hôm nay 14h đọc sách 1,5h', '2027-03-10');
    expect(blk?.durationMinutes).toBe(90);
    expect(blk?.startMinute).toBe(14 * 60);
  });

  it('detects iOS native platform and hides external web checkout for Apple compliance', () => {
    const g = globalThis as unknown as {
      window?: { Capacitor?: { isNativePlatform: () => boolean; getPlatform: () => string } };
    };
    const prevWin = g.window;
    g.window = {
      Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' },
    };
    try {
      expect(detectRuntimePlatform()).toBe('ios-native');
      expect(canShowExternalWebCheckout()).toBe(false);
    } finally {
      g.window = prevWin;
    }
  });

  it('provides all 3 required legal paths in APP_CONFIG', () => {
    expect(APP_CONFIG.legalPaths.privacy).toBe('/privacy');
    expect(APP_CONFIG.legalPaths.terms).toBe('/terms');
    expect(APP_CONFIG.legalPaths.deleteAccount).toBe('/delete-account');
  });
});
