import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BUILT_IN_THEMES, resolveThemeById } from '../themeEngine';
import {
  CUSTOM_WALLPAPER_STORAGE_KEY,
  isValidWallpaperDataUrl,
  loadCustomWallpaperDataUrl,
  saveCustomWallpaperDataUrl,
} from '../wallpaperUpload';

describe('Mèo Cam Full-Width Bar, Custom Wallpaper Upload & Modal Header Protection', () => {
  it('safely falls back any retired anime theme ID to matcha without breaking saved preferences', () => {
    for (const retiredId of [
      'anime-leaf',
      'anime-cursed',
      'anime-scout',
      'anime-dragon',
      'anime-reaper',
    ]) {
      expect(BUILT_IN_THEMES.some((t) => t.id === retiredId)).toBe(false);
      expect(resolveThemeById(retiredId).id).toBe('matcha');
    }
  });

  it('validates and persists custom wallpaper data URLs safely in localStorage', () => {
    expect(isValidWallpaperDataUrl('data:image/webp;base64,AAAA')).toBe(true);
    expect(isValidWallpaperDataUrl('data:image/jpeg;base64,BBBB')).toBe(true);
    expect(isValidWallpaperDataUrl('data:image/png;base64,CCCC')).toBe(true);
    expect(isValidWallpaperDataUrl('javascript:alert(1)')).toBe(false);
    expect(isValidWallpaperDataUrl('https://evil.example/x.jpg')).toBe(false);
    expect(isValidWallpaperDataUrl(null)).toBe(false);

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
      expect(saveCustomWallpaperDataUrl('data:image/webp;base64,TEST123')).toBe(true);
      expect(store.get(CUSTOM_WALLPAPER_STORAGE_KEY)).toBe('data:image/webp;base64,TEST123');
      expect(loadCustomWallpaperDataUrl()).toBe('data:image/webp;base64,TEST123');

      expect(saveCustomWallpaperDataUrl(null)).toBe(true);
      expect(loadCustomWallpaperDataUrl()).toBeNull();
    } finally {
      (globalThis as { localStorage?: unknown }).localStorage = prevLS;
    }
  });

  it('keeps full-width Mèo Cam bar layout in OverviewView and scopes wallpaper header CSS strictly to .pf-app-topbar', () => {
    const overviewSrc = readFileSync(
      resolve(process.cwd(), 'src/components/OverviewView.tsx'),
      'utf8'
    );
    expect(overviewSrc).toContain('data-testid="overview-pet-strip"');
    expect(overviewSrc).toContain('Lời nhắn hôm nay');
    expect(overviewSrc).toContain('text-sm sm:text-base font-medium');

    const cssSrc = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    // Must NEVER use broad `.pf-workspace-shell > div > header` that overrides FocusSanctuaryModal's dark header
    expect(cssSrc).not.toContain('.pf-workspace-shell > div > header');
    expect(cssSrc).toContain('.pf-app-topbar');
  });
});
