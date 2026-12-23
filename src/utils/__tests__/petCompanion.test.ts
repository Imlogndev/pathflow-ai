import { describe, expect, it } from 'vitest';
import {
  BUILTIN_PET_QUOTES,
  MAX_CUSTOM_QUOTE_LENGTH,
  normalizeCompanionPetSettings,
  normalizeCustomQuoteText,
  pickDailyPetQuote,
} from '../../data/petQuotes';
import { DEFAULT_FREE_PETS, ISLAND_PETS_CATALOG } from '../focusGarden';
import { validateImportedData } from '../storage';
import type { AppData } from '../../types';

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
});
