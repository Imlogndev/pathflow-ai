import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BUILT_IN_THEMES,
  getContrastRatio,
  rememberThemePairPreference,
  resolveThemeById,
  resolveToggledTheme,
} from '../themeEngine';
import { isAnimeSilhouetteTheme } from '../../components/AnimeSilhouetteOverlay';
import { isValidWallpaperDataUrl } from '../wallpaperUpload';

const NEW_ANIME_THEMES = [
  { id: 'anime-leaf', isDark: false, file: 'anime-leaf.jpg' },
  { id: 'anime-cursed', isDark: true, file: 'anime-cursed.jpg' },
  { id: 'anime-scout', isDark: false, file: 'anime-scout.jpg' },
  { id: 'anime-dragon', isDark: true, file: 'anime-dragon.svg' },
  { id: 'anime-reaper', isDark: true, file: 'anime-reaper.svg' },
] as const;

describe('V15.1 — 5 Anime Wallpaper Themes, Silhouettes & WCAG Contrast', () => {
  it('registers all 5 new Anime themes under anime-lofi with real public/themes assets and overlays', () => {
    for (const spec of NEW_ANIME_THEMES) {
      const theme = BUILT_IN_THEMES.find((t) => t.id === spec.id);
      expect(theme).toBeDefined();
      expect(theme?.category).toBe('anime-lofi');
      expect(theme?.isDark).toBe(spec.isDark);
      expect(theme?.backgroundImage).toBe(`/themes/${spec.file}`);
      expect(theme?.backgroundOverlay).toBeTruthy();
      expect(isAnimeSilhouetteTheme(spec.id)).toBe(true);

      const assetPath = resolve(process.cwd(), 'public', 'themes', spec.file);
      expect(existsSync(assetPath)).toBe(true);
    }
  });

  it('guarantees WCAG AA >= 4.5:1 contrast for both text and muted colors on bg and card across all 5 Anime themes', () => {
    for (const spec of NEW_ANIME_THEMES) {
      const theme = resolveThemeById(spec.id);
      expect(getContrastRatio(theme.colors.text, theme.colors.bg)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(theme.colors.text, theme.colors.card)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(theme.colors.muted, theme.colors.bg)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(theme.colors.muted, theme.colors.card)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('preserves Light <-> Dark remembered theme pairs when toggling between Anime Light & Anime Dark themes', () => {
    const store = new Map<string, string>();
    const prevLS = (globalThis as { localStorage?: unknown }).localStorage;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    try {
      const leaf = resolveThemeById('anime-leaf');
      const cursed = resolveThemeById('anime-cursed');
      rememberThemePairPreference(leaf);
      rememberThemePairPreference(cursed);

      // Dark -> Light returns to anime-leaf; Light -> Dark returns to anime-cursed
      expect(resolveToggledTheme(cursed).id).toBe('anime-leaf');
      expect(resolveToggledTheme(leaf).id).toBe('anime-cursed');
    } finally {
      (globalThis as { localStorage?: unknown }).localStorage = prevLS;
    }
  });

  it('validates custom character wallpaper data URLs safely', () => {
    expect(isValidWallpaperDataUrl('data:image/webp;base64,AAAA')).toBe(true);
    expect(isValidWallpaperDataUrl('data:image/jpeg;base64,BBBB')).toBe(true);
    expect(isValidWallpaperDataUrl('data:image/png;base64,CCCC')).toBe(true);
    expect(isValidWallpaperDataUrl('javascript:alert(1)')).toBe(false);
    expect(isValidWallpaperDataUrl('https://evil.example/x.jpg')).toBe(false);
    expect(isValidWallpaperDataUrl(null)).toBe(false);
  });
});
