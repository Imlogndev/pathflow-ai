import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ensureReadableThemeColors,
  getContrastRatio,
  getSavedLastDarkThemeId,
  getSavedLastLightThemeId,
  getThemePatternStyle,
  loadCustomThemes,
  persistActiveThemeId,
  resolveThemeById,
  resolveToggledTheme,
  AppThemeDefinition,
} from '../themeEngine';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
  });
}

describe('Theme Studio Fixes — Contrast >= 4.5:1, Legacy Theme Rescue & Distinct Patterns', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('auto-adjusts text & muted colors when contrast ratio is below 4.5:1 and reports warning flag', () => {
    // Low contrast: light gray text on light cream bg
    const badLight = ensureReadableThemeColors(
      {
        bg: '#FAF5EB',
        sidebar: '#F4EDE0',
        card: '#FFFFFF',
        border: '#E5D8C5',
        accent: '#6366F1',
        accentSoft: '#EEF2FF',
        text: '#D4CFC7',
        muted: '#E5E0D8',
      },
      false
    );
    expect(badLight.textAdjusted).toBe(true);
    expect(badLight.originalTextContrast).toBeLessThan(4.5);
    expect(getContrastRatio(badLight.colors.text, badLight.colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(badLight.colors.text, badLight.colors.card)).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(badLight.colors.muted, badLight.colors.bg)).toBeGreaterThanOrEqual(4.5);

    // Low contrast: dark text on dark obsidian bg
    const badDark = ensureReadableThemeColors(
      {
        bg: '#0F172A',
        sidebar: '#131C31',
        card: '#1E293B',
        border: '#334155',
        accent: '#38BDF8',
        accentSoft: '#0C4A6E',
        text: '#1E293B',
        muted: '#334155',
      },
      true
    );
    expect(badDark.textAdjusted).toBe(true);
    expect(getContrastRatio(badDark.colors.text, badDark.colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(badDark.colors.text, badDark.colors.card)).toBeGreaterThanOrEqual(4.5);
  });

  it('rescues previously saved custom themes in localStorage that had unreadable low-contrast text', () => {
    const legacyBadTheme: AppThemeDefinition = {
      id: 'custom_legacy_bad_1',
      name: 'Old Unreadable Dark',
      emoji: '🌙',
      category: 'custom',
      description: 'Legacy broken contrast',
      isDark: true,
      isCustom: true,
      moodKey: 'custom',
      pattern: 'aurora',
      cardStyle: 'glass',
      iconShape: 'rounded',
      fontStyle: 'sans',
      mascot: 'none',
      colors: {
        bg: '#12131A',
        sidebar: '#181A24',
        card: '#1E2130',
        border: '#2D3145',
        accent: '#8B5CF6',
        accentSoft: '#2E1065',
        text: '#241E18', // dark text on dark bg!
        muted: '#2C2620',
      },
    };
    localStorage.setItem('pathflow_custom_themes_v1', JSON.stringify([legacyBadTheme]));

    const loaded = loadCustomThemes();
    expect(loaded).toHaveLength(1);
    expect(getContrastRatio(loaded[0].colors.text, loaded[0].colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(loaded[0].colors.text, loaded[0].colors.card)).toBeGreaterThanOrEqual(4.5);
  });

  it('returns distinct background styles for none, dots, grid, and aurora in both Light and Dark modes', () => {
    for (const isDark of [false, true]) {
      const noneStyle = getThemePatternStyle('none', isDark, '#6366F1', '#EEF2FF');
      const dotsStyle = getThemePatternStyle('dots', isDark, '#6366F1', '#EEF2FF');
      const gridStyle = getThemePatternStyle('grid', isDark, '#6366F1', '#EEF2FF');
      const auroraStyle = getThemePatternStyle('aurora', isDark, '#6366F1', '#EEF2FF');

      expect(noneStyle.backgroundImage).toBe('none');
      expect(dotsStyle.backgroundImage).toContain('radial-gradient');
      expect(gridStyle.backgroundImage).toContain('linear-gradient');
      expect(auroraStyle.backgroundImage).toContain('radial-gradient');
      expect(auroraStyle.backgroundImage).not.toBe(noneStyle.backgroundImage);
      expect(auroraStyle.backgroundImage).not.toBe(dotsStyle.backgroundImage);
    }
  });

  it('remembers exact Light <-> Dark theme pair (Matcha -> Obsidian -> Matcha, and Cyber Neon -> Matcha -> Cyber Neon)', () => {
    const matcha = resolveThemeById('matcha');
    expect(matcha.id).toBe('matcha');
    expect(matcha.isDark).toBe(false);

    // User selects Matcha (Light)
    persistActiveThemeId('matcha');
    expect(getSavedLastLightThemeId()).toBe('matcha');

    // Toggle Light -> Dark (defaults to midnight Obsidian)
    const darkTheme = resolveToggledTheme(matcha);
    expect(darkTheme.id).toBe('midnight');
    expect(darkTheme.isDark).toBe(true);
    persistActiveThemeId(darkTheme.id);
    expect(getSavedLastDarkThemeId()).toBe('midnight');

    // Toggle Dark -> Light MUST return to Matcha (NOT Scrapbook!)
    const backToLight = resolveToggledTheme(darkTheme);
    expect(backToLight.id).toBe('matcha');
    expect(backToLight.isDark).toBe(false);

    // If user later chooses Cyber Neon (Dark), toggling Light -> Dark returns to Cyber Neon
    const cyber = resolveThemeById('cyber-neon');
    persistActiveThemeId(cyber.id);
    expect(getSavedLastDarkThemeId()).toBe('cyber-neon');

    const backLight2 = resolveToggledTheme(cyber);
    expect(backLight2.id).toBe('matcha');
    const backDark2 = resolveToggledTheme(backLight2);
    expect(backDark2.id).toBe('cyber-neon');
  });
});
