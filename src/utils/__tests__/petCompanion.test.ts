import { describe, expect, it } from 'vitest';
import {
  BUILTIN_PET_QUOTES,
  MAX_CUSTOM_QUOTE_LENGTH,
  PET_FEED_POINT_COST,
  feedCompanionPet,
  getPetGrowthStage,
  grantDailyFreeMeal,
  hasAvailableFreeMeal,
  loadLocalDailyQuoteOverride,
  normalizeCompanionPetSettings,
  normalizeCustomQuoteText,
  pickDailyPetQuote,
  pickNextDifferentPetQuote,
  saveLocalDailyQuoteOverride,
} from '../../data/petQuotes';
import { DEFAULT_FREE_PETS, ISLAND_PETS_CATALOG } from '../focusGarden';
import { buildExportableAppData, validateImportedData } from '../storage';
import { mergeGardenTreesById } from '../../services/cloudService';
import type { AppData, UserRewardsState } from '../../types';

describe('Companion Pet & Daily Motivational Quotes', () => {
  it('provides at least 60 built-in quotes (22 per tone), all <= 100 chars, with zero blaming language', () => {
    const all = [
      ...BUILTIN_PET_QUOTES.gentle,
      ...BUILTIN_PET_QUOTES.funny,
      ...BUILTIN_PET_QUOTES.firm,
    ];
    expect(all.length).toBeGreaterThanOrEqual(60);
    expect(BUILTIN_PET_QUOTES.gentle.length).toBeGreaterThanOrEqual(20);
    expect(BUILTIN_PET_QUOTES.funny.length).toBeGreaterThanOrEqual(20);
    expect(BUILTIN_PET_QUOTES.firm.length).toBeGreaterThanOrEqual(20);

    const blamingPattern = /lười|thất vọng|bỏ lỡ|trễ hẹn|tệ quá|kém cỏi|đáng trách/i;
    for (const q of all) {
      expect(q.length).toBeLessThanOrEqual(MAX_CUSTOM_QUOTE_LENGTH);
      expect(blamingPattern.test(q)).toBe(false);
    }
  });

  it('unlocks lofi-cat free by default while preserving existing unlocked pets and custom names', () => {
    expect(DEFAULT_FREE_PETS).toEqual(['lofi-cat']);
    const catSpec = ISLAND_PETS_CATALOG.find((p) => p.id === 'lofi-cat');
    expect(catSpec?.unlockCost).toBe(0);

    // Existing user who already unlocked matcha-fox (no companionPet saved yet) keeps matcha-fox
    const migrated = normalizeCompanionPetSettings(undefined, ['lofi-cat', 'matcha-fox']);
    expect(migrated.petId).toBe('matcha-fox');
    expect(migrated.customName).toBe('Cáo Matcha');

    // Existing user who already picked night-owl and renamed it keeps both
    const preserved = normalizeCompanionPetSettings(
      {
        petId: 'night-owl',
        customName: 'Bác Cú',
        tone: 'firm',
        sourceMode: 'mixed',
        showBubble: true,
        customQuotes: [{ id: 'q1', text: 'Cố lên nhé!' }],
      },
      ['lofi-cat', 'night-owl']
    );
    expect(preserved.petId).toBe('night-owl');
    expect(preserved.customName).toBe('Bác Cú');
    expect(preserved.tone).toBe('firm');
  });

  it('is reload-stable within the same day and updates immediately when tone or custom quote changes', () => {
    const settings = normalizeCompanionPetSettings({
      petId: 'lofi-cat',
      customName: 'Mèo Cam',
      tone: 'gentle',
      sourceMode: 'mixed',
      showBubble: true,
      customQuotes: [],
    });

    const first = pickDailyPetQuote(settings, '2026-12-24', 'user_1');
    const reload = pickDailyPetQuote(settings, '2026-12-24', 'user_1');
    expect(reload).toEqual(first);

    // Changing tone immediately returns a quote from the new tone
    const funnyQuote = pickDailyPetQuote({ ...settings, tone: 'funny' }, '2026-12-24', 'user_1');
    expect(BUILTIN_PET_QUOTES.funny).toContain(funnyQuote.text);
    expect(funnyQuote.text).not.toBe(first.text);

    // Editing a custom quote in custom_only mode updates immediately
    const customV1 = pickDailyPetQuote(
      {
        ...settings,
        sourceMode: 'custom_only',
        customQuotes: [{ id: 'c1', text: 'Câu tự viết bản 1' }],
      },
      '2026-12-24',
      'user_1'
    );
    const customV2 = pickDailyPetQuote(
      {
        ...settings,
        sourceMode: 'custom_only',
        customQuotes: [{ id: 'c1', text: 'Câu tự viết bản 2 đã sửa' }],
      },
      '2026-12-24',
      'user_1'
    );
    expect(customV1.text).toBe('Câu tự viết bản 1');
    expect(customV2.text).toBe('Câu tự viết bản 2 đã sửa');
  });

  it('surfaces custom quotes frequently (~50%) in mixed mode even with only 1 custom quote', () => {
    const settings = normalizeCompanionPetSettings({
      petId: 'lofi-cat',
      customName: 'Mèo Cam',
      tone: 'gentle',
      sourceMode: 'mixed',
      showBubble: true,
      customQuotes: [{ id: 'c1', text: 'Tập trung 25 phút rồi uống trà nhé!' }],
    });

    let customHits = 0;
    for (let day = 1; day <= 60; day++) {
      const dateKey = `2026-01-${String(day).padStart(2, '0')}`;
      const res = pickDailyPetQuote(settings, dateKey, 'user_mix_test');
      if (res.isCustom) customHits++;
    }
    // Should appear roughly ~50% of days (between 30% and 70%), never drowned out (~4%)
    expect(customHits).toBeGreaterThanOrEqual(18);
    expect(customHits).toBeLessThanOrEqual(42);
  });

  it('enforces 100-char plain-text limit and preserves companionPet across backup import', () => {
    const longRaw = `<b>${'A'.repeat(130)}\nline2</b>`;
    const normalized = normalizeCustomQuoteText(longRaw);
    expect(normalized.length).toBe(MAX_CUSTOM_QUOTE_LENGTH);
    expect(normalized).not.toContain('\n');

    const base: AppData = {
      version: 2,
      profile: {
        userMode: 'student',
        focusStyle: 'balanced',
        wakeTimeMinute: 420,
        sleepTimeMinute: 1380,
        targetShiftsPerWeek: 2,
        commuteMinutes: 15,
        studyHoursPerDayGoal: 3,
        lifeNote: '',
        workShifts: [],
        fixedWeeklyEvents: [],
        monthlyEvents: [],
      },
      roadmaps: [],
      timelineBlocks: [],
      aiSettings: { geminiApiKey: '', model: 'gemini-3.8-flash' },
      aiMessages: [],
      theme: 'light',
    };
    const withPet = {
      ...base,
      profile: {
        ...base.profile,
        companionPet: {
          petId: 'lofi-cat' as const,
          customName: 'Mimi',
          tone: 'funny' as const,
          sourceMode: 'custom_only' as const,
          showBubble: true,
          customQuotes: [{ id: 'q1', text: 'A'.repeat(120) }],
        },
      },
    };
    const imported = validateImportedData(withPet, base);
    expect(imported).not.toBeNull();
    expect(imported?.profile.companionPet?.customName).toBe('Mimi');
    expect(imported?.profile.companionPet?.tone).toBe('funny');
    expect(imported?.profile.companionPet?.customQuotes[0]?.text.length).toBe(100);
  });

  it('grants free daily meal only once per day (idempotent across untick/retick/reload) and keeps it until used', () => {
    const basePet = normalizeCompanionPetSettings({
      petId: 'lofi-cat',
      customName: 'Mèo Cam',
      tone: 'gentle',
      sourceMode: 'mixed',
      showBubble: true,
      customQuotes: [],
    });

    expect(hasAvailableFreeMeal(basePet, '2026-12-24')).toBe(false);

    // 1st task completion grants free meal
    const g1 = grantDailyFreeMeal(basePet, '2026-12-24');
    expect(g1.newlyGranted).toBe(true);
    expect(hasAvailableFreeMeal(g1.nextSettings, '2026-12-24')).toBe(true);

    // Untick + retick on same day does NOT grant again
    const g2 = grantDailyFreeMeal(g1.nextSettings, '2026-12-24');
    expect(g2.newlyGranted).toBe(false);

    // Unused free meal persists across normalize/reload on same day, expires next day
    const reloaded = normalizeCompanionPetSettings(g1.nextSettings);
    expect(hasAvailableFreeMeal(reloaded, '2026-12-24')).toBe(true);
    expect(hasAvailableFreeMeal(reloaded, '2026-12-25')).toBe(false);

    // Consuming free meal spends 0 points and marks freeMealUsedDate
    const fedFree = feedCompanionPet(reloaded, { points: 0, totalEarned: 0, streakDays: 1, catalog: [], history: [] }, '2026-12-24');
    expect(fedFree.ok).toBe(true);
    if (fedFree.ok) {
      expect(fedFree.usedFreeMeal).toBe(true);
      expect(fedFree.pointsSpent).toBe(0);
      expect(fedFree.nextSettings.feedCount).toBe(1);
      expect(hasAvailableFreeMeal(fedFree.nextSettings, '2026-12-24')).toBe(false);

      // Completing another task same day does NOT re-grant a 2nd free meal
      const g3 = grantDailyFreeMeal(fedFree.nextSettings, '2026-12-24');
      expect(g3.newlyGranted).toBe(false);
      expect(hasAvailableFreeMeal(g3.nextSettings, '2026-12-24')).toBe(false);
    }
  });

  it('handles paid feeding (10pts), insufficient points, 3/day cap, and 3 growth stages', () => {
    expect(getPetGrowthStage(0).stage).toBe(1);
    expect(getPetGrowthStage(4).stage).toBe(1);
    expect(getPetGrowthStage(5).stage).toBe(2);
    expect(getPetGrowthStage(14).stage).toBe(2);
    expect(getPetGrowthStage(15).stage).toBe(3);

    let pet = normalizeCompanionPetSettings({
      petId: 'lofi-cat',
      customName: 'Bông',
      tone: 'gentle',
      sourceMode: 'mixed',
      showBubble: true,
      customQuotes: [],
      feedCount: 4,
    });

    // Insufficient points (<10)
    const poor = feedCompanionPet(pet, { points: 5, totalEarned: 5, streakDays: 1, catalog: [], history: [] }, '2026-12-24');
    expect(poor.ok).toBe(false);
    if (!poor.ok) {
      expect(poor.reason).toBe('insufficient_points');
      expect(poor.neededPoints).toBe(PET_FEED_POINT_COST);
    }

    // Paid feed levels up from stage 1 (4) -> stage 2 (5)
    let rewards: UserRewardsState = { points: 35, totalEarned: 35, streakDays: 1, catalog: [], history: [] };
    const f1 = feedCompanionPet(pet, rewards, '2026-12-24');
    expect(f1.ok).toBe(true);
    if (f1.ok) {
      expect(f1.leveledUp).toBe(true);
      expect(f1.newStage.stage).toBe(2);
      expect(f1.nextRewards.points).toBe(25);
      pet = f1.nextSettings;
      rewards = f1.nextRewards;
    }

    // Feed 2 & 3 succeed; 4th feed hits daily limit (3/day)
    const f2 = feedCompanionPet(pet, rewards, '2026-12-24');
    expect(f2.ok).toBe(true);
    if (f2.ok) { pet = f2.nextSettings; rewards = f2.nextRewards; }
    const f3 = feedCompanionPet(pet, rewards, '2026-12-24');
    expect(f3.ok).toBe(true);
    if (f3.ok) { pet = f3.nextSettings; rewards = f3.nextRewards; }
    const f4 = feedCompanionPet(pet, rewards, '2026-12-24');
    expect(f4.ok).toBe(false);
    if (!f4.ok) expect(f4.reason).toBe('daily_limit');
  });

  it('merges trees across devices without loss and keeps existing trees when restoring old backup without trees', () => {
    const merged = mergeGardenTreesById(
      [{ id: 't_local', species: 'sprout', plantedAt: '2026-12-23T10:00:00Z' }],
      [
        { id: 't_local', species: 'sprout', plantedAt: '2026-12-23T10:00:00Z' },
        { id: 't_cloud', species: 'sunflower', plantedAt: '2026-12-24T01:00:00Z' },
      ]
    );
    expect(merged.length).toBe(2);

    const currentWithTrees: AppData = {
      version: 2,
      profile: {
        userMode: 'student',
        focusStyle: 'balanced',
        wakeTimeMinute: 420,
        sleepTimeMinute: 1380,
        targetShiftsPerWeek: 2,
        commuteMinutes: 15,
        studyHoursPerDayGoal: 3,
        lifeNote: '',
        workShifts: [],
        fixedWeeklyEvents: [],
        monthlyEvents: [],
        companionPet: normalizeCompanionPetSettings({ petId: 'lofi-cat', customName: 'Bông', feedCount: 6 }),
      },
      roadmaps: [],
      timelineBlocks: [],
      aiSettings: { geminiApiKey: 'secret_key', model: 'gemini-3.8-flash' },
      aiMessages: [],
      syncedExtras: {
        gardenTrees: [{ id: 't_existing', species: 'sakura', plantedAt: '2026-12-24T00:00:00Z' }],
      },
      theme: 'light',
    };

    // Export strips API key and preserves trees + pet
    const exported = buildExportableAppData(currentWithTrees);
    expect(exported.aiSettings.geminiApiKey).toBe('');
    expect(exported.syncedExtras?.gardenTrees?.length).toBe(1);
    expect(exported.profile.companionPet?.feedCount).toBe(6);

    // Restoring an OLD backup that has NO syncedExtras keeps currentWithTrees's existing trees!
    const oldBackupNoTrees = { ...exported, syncedExtras: undefined };
    const restoredOld = validateImportedData(oldBackupNoTrees, currentWithTrees);
    expect(restoredOld?.syncedExtras?.gardenTrees?.length).toBe(1);
    expect((restoredOld?.syncedExtras?.gardenTrees?.[0] as { id: string }).id).toBe('t_existing');
  });

  it('cycles to a different quote respecting tone/sourceMode, no-ops on single quote, and persists locally for the day', () => {
    const funnySettings = normalizeCompanionPetSettings({
      petId: 'lofi-cat',
      customName: 'Mèo Cam',
      tone: 'funny',
      sourceMode: 'mixed',
      showBubble: true,
      customQuotes: [],
    });
    const first = pickDailyPetQuote(funnySettings, '2026-12-24', 'u_cycle').text;
    const next = pickNextDifferentPetQuote(funnySettings, first, 1);
    expect(next.changed).toBe(true);
    expect(next.text).not.toBe(first);
    expect(BUILTIN_PET_QUOTES.funny).toContain(next.text);

    // Single custom quote in custom_only mode -> does nothing
    const singleCustom = normalizeCompanionPetSettings({
      petId: 'lofi-cat',
      customName: 'Mèo Cam',
      tone: 'gentle',
      sourceMode: 'custom_only',
      showBubble: true,
      customQuotes: [{ id: 'only1', text: 'Câu duy nhất của tôi' }],
    });
    const noChange = pickNextDifferentPetQuote(singleCustom, 'Câu duy nhất của tôi', 5);
    expect(noChange.changed).toBe(false);
    expect(noChange.text).toBe('Câu duy nhất của tôi');

    // Local daily override persists on same day/tone/mode and expires next day or when tone changes
    const store = new Map<string, string>();
    const prevStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    try {
      saveLocalDailyQuoteOverride('u_cycle', '2026-12-24', funnySettings, next.text);
      expect(loadLocalDailyQuoteOverride('u_cycle', '2026-12-24', funnySettings)).toBe(next.text);
      // Next day -> invalidates
      expect(loadLocalDailyQuoteOverride('u_cycle', '2026-12-25', funnySettings)).toBeNull();
      // Different tone -> invalidates
      expect(
        loadLocalDailyQuoteOverride('u_cycle', '2026-12-24', { ...funnySettings, tone: 'firm' })
      ).toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: prevStorage });
    }
  });
});
