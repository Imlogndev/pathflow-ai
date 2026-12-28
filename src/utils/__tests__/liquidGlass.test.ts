import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  applyLiquidGlassToDocument,
  clampGlassTransparency,
  computeLiquidGlassVars,
  DARK_GLASS_MIN_ALPHA,
  DARK_POPOVER_MIN_ALPHA,
  DEFAULT_LIQUID_GLASS_SETTINGS,
  LIGHT_CARD_MIN_ALPHA,
  LIGHT_GLASS_MIN_ALPHA,
  LIGHT_POPOVER_MIN_ALPHA,
  LIQUID_GLASS_STORAGE_KEY,
  loadLiquidGlassSettings,
  MAX_GLASS_BLUR_PX,
  MAX_GLASS_SATURATE_PCT,
  REDUCED_MOTION_MAX_BLUR_PX,
  saveLiquidGlassSettings,
} from '../liquidGlass';

function installMemoryStorage() {
  const map = new Map<string, string>();
  const store: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
  };
  vi.stubGlobal('localStorage', store);
}

describe('ColorOS-style Liquid Glass Customizer', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults cleanly to extended + 50% and persists across reload', () => {
    expect(loadLiquidGlassSettings()).toEqual(DEFAULT_LIQUID_GLASS_SETTINGS);
    expect(loadLiquidGlassSettings()).toEqual({ mode: 'extended', transparency: 50 });

    const saved = saveLiquidGlassSettings({ mode: 'subtle', transparency: 85 });
    expect(saved).toEqual({ mode: 'subtle', transparency: 85 });
    expect(loadLiquidGlassSettings()).toEqual({ mode: 'subtle', transparency: 85 });

    // Corrupted localStorage falls back safely
    localStorage.setItem(LIQUID_GLASS_STORAGE_KEY, '{bad-json');
    expect(loadLiquidGlassSettings()).toEqual(DEFAULT_LIQUID_GLASS_SETTINGS);

    // Invalid mode + out-of-range transparency get sanitized
    localStorage.setItem(
      LIQUID_GLASS_STORAGE_KEY,
      JSON.stringify({ mode: 'ultra-fake', transparency: 999 })
    );
    expect(loadLiquidGlassSettings()).toEqual({ mode: 'extended', transparency: 100 });
    expect(clampGlassTransparency(-40)).toBe(0);
    expect(clampGlassTransparency(NaN)).toBe(50);
  });

  it('locks safe readability contrast floors even at 100% transparency and honors mode=off and prefers-reduced-motion', () => {
    const defaultGlass = computeLiquidGlassVars({ mode: 'extended', transparency: 50 }, false);
    expect(defaultGlass.lightCardAlpha).toBe(0.62);

    const maxGlass = computeLiquidGlassVars({ mode: 'extended', transparency: 100 }, false);
    expect(maxGlass.lightAlpha).toBeGreaterThanOrEqual(LIGHT_GLASS_MIN_ALPHA);
    expect(maxGlass.lightAlpha).toBe(0.52);
    expect(maxGlass.lightCardAlpha).toBeGreaterThanOrEqual(LIGHT_CARD_MIN_ALPHA);
    expect(maxGlass.lightCardAlpha).toBe(0.42);
    expect(maxGlass.darkAlpha).toBeGreaterThanOrEqual(DARK_GLASS_MIN_ALPHA);
    expect(maxGlass.darkAlpha).toBe(0.56);
    expect(maxGlass.lightPopoverAlpha).toBeGreaterThanOrEqual(LIGHT_POPOVER_MIN_ALPHA);
    expect(maxGlass.darkPopoverAlpha).toBeGreaterThanOrEqual(DARK_POPOVER_MIN_ALPHA);
    expect(maxGlass.blurPx).toBeLessThanOrEqual(MAX_GLASS_BLUR_PX);
    expect(maxGlass.blurPx).toBe(12);
    expect(maxGlass.saturatePct).toBeLessThanOrEqual(MAX_GLASS_SATURATE_PCT);
    expect(maxGlass.saturatePct).toBe(125);

    const preview85 = computeLiquidGlassVars({ mode: 'extended', transparency: 85 }, false);
    expect(preview85.lightAlpha).toBeGreaterThanOrEqual(0.52);
    expect(preview85.darkAlpha).toBeGreaterThanOrEqual(0.56);
    expect(preview85.blurPx).toBe(11);
    expect(preview85.saturatePct).toBeLessThanOrEqual(125);

    const offGlass = computeLiquidGlassVars({ mode: 'off', transparency: 85 }, false);
    expect(offGlass.blurPx).toBe(0);
    expect(offGlass.lightAlpha).toBe(1);
    expect(offGlass.darkAlpha).toBe(1);
    expect(offGlass.saturatePct).toBe(100);

    // Reduced motion softens blur <= 8px
    const reduced = computeLiquidGlassVars({ mode: 'extended', transparency: 100 }, true);
    expect(reduced.blurPx).toBeLessThanOrEqual(REDUCED_MOTION_MAX_BLUR_PX);
  });

  it('writes data-glass-mode, --pf-glass-opacity, and --pf-glass-blur onto documentElement', () => {
    const props = new Map<string, string>();
    const dataset: Record<string, string> = {};
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal('document', {
      documentElement: {
        dataset,
        style: {
          setProperty: (k: string, v: string) => props.set(k, v),
        },
      },
    });

    const lightApplied = applyLiquidGlassToDocument({ mode: 'extended', transparency: 85 }, false);
    expect(dataset.glassMode).toBe('extended');
    expect(props.get('--pf-glass-opacity')).toBe(String(lightApplied.lightAlpha));
    expect(props.get('--pf-glass-blur')).toBe(`${lightApplied.blurPx}px`);
    expect(Number(props.get('--pf-glass-opacity'))).toBeGreaterThanOrEqual(0.52);

    const darkApplied = applyLiquidGlassToDocument({ mode: 'extended', transparency: 100 }, true);
    expect(dataset.glassMode).toBe('extended');
    expect(props.get('--pf-glass-opacity')).toBe(String(darkApplied.darkAlpha));
    expect(Number(props.get('--pf-glass-opacity'))).toBeGreaterThanOrEqual(0.56);
  });

  it('eliminates GPU bottlenecks (no background-attachment: fixed, zero mass card blur, no hover/focus glass thrash) while protecting FocusSanctuaryModal', () => {
    const cssSrc = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    const cssNoComments = cssSrc.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(cssNoComments).not.toContain('background-attachment: fixed');
    expect(cssNoComments).not.toContain('.bg-white:not(.pf-keep-dark):not(.pf-liquid-glass):not(:hover)');
    expect(cssNoComments).not.toContain('bg-zinc-900:not(.pf-liquid-glass):not(:hover)');
    expect(cssNoComments).toContain('not([data-glass-mode="extended"]) .pf-main-sidebar');
    expect(cssNoComments).toContain('linear-gradient(155deg');
    expect(cssNoComments).toContain('body::before');
    expect(cssNoComments).toContain('transform: translateZ(0)');
    expect(cssNoComments).toContain('html[data-glass-mode="off"]');
    expect(cssNoComments).toContain('html[data-glass-mode="extended"] .pf-main-sidebar');
    expect(cssNoComments).toContain('html[data-glass-mode="extended"] .pf-modal-panel:not(.pf-keep-dark)');
    expect(cssNoComments).toContain('.pf-mobile-drawer.pf-liquid-glass');
    expect(cssNoComments).toContain('.pf-drawer-enter');
    expect(cssNoComments).toContain('.pf-workspace-shell > div > main .pf-pet-strip');
    expect(cssNoComments).not.toContain('will-change:');

    // Modal overlay must NOT stack a second backdrop-blur layer behind .pf-modal-panel
    // and must support disablePanelBlur / pf-modal-panel-scroll-fast for dense scrollable modals
    const modalSrc = readFileSync(resolve(process.cwd(), 'src/components/Modal.tsx'), 'utf8');
    expect(modalSrc).not.toContain('backdrop-blur-');
    expect(modalSrc).toContain('disablePanelBlur');
    expect(modalSrc).toContain('pf-modal-panel-scroll-fast');
    expect(cssNoComments).toContain(
      'html[data-glass-mode="extended"] .pf-modal-panel.pf-modal-panel-scroll-fast:not(.pf-keep-dark)'
    );
    expect(cssNoComments).toContain('backdrop-filter: none;');

    // ThemeStudioModal must keep local draftGlass during slider drag + disable outer blur + contain layout paint
    const studioSrc = readFileSync(
      resolve(process.cwd(), 'src/components/ThemeStudioModal.tsx'),
      'utf8'
    );
    expect(studioSrc).toContain('disablePanelBlur');
    expect(studioSrc).toContain('draftGlass');
    expect(studioSrc).toContain("contain: 'layout paint'");
    expect(studioSrc).toContain('onPointerUp');

    // Extended mode cards & wallpaper cards must NEVER run backdrop-filter or :not(:hover):not(:focus)
    const wallpaperAndGlassSection = cssSrc
      .slice(
        cssSrc.indexOf('CUSTOM WALLPAPER BACKDROP'),
        cssSrc.indexOf('TACTILE HOVER & PRESS FEEDBACK')
      )
      .replace(/\/\*[\s\S]*?\*\//g, '');
    expect(wallpaperAndGlassSection).not.toContain(':not(:hover):not(:focus)');
    expect(wallpaperAndGlassSection).toContain(':not(button):not(a):not(input)');

    const extendedCardsBlock = cssNoComments.slice(
      cssNoComments.indexOf('html[data-glass-mode="extended"] .pf-main-sidebar'),
      cssNoComments.indexOf('html[data-glass-mode="extended"] .pf-modal-panel:not(.pf-keep-dark)')
    );
    expect(extendedCardsBlock).not.toContain('backdrop-filter');

    // Every remaining real backdrop-filter inside glass rules must be preceded by -webkit-backdrop-filter
    const webkitMatches = wallpaperAndGlassSection.match(/-webkit-backdrop-filter:/g) ?? [];
    const stdMatches = wallpaperAndGlassSection.match(/\n\s+backdrop-filter:/g) ?? [];
    expect(webkitMatches.length).toBeGreaterThanOrEqual(3);
    expect(stdMatches.length).toBe(webkitMatches.length);

    // FocusSanctuaryModal must remain isolated from modal/glass overrides
    const sanctuarySrc = readFileSync(
      resolve(process.cwd(), 'src/components/FocusSanctuaryModal.tsx'),
      'utf8'
    );
    expect(sanctuarySrc).toContain('pf-keep-dark');
    expect(sanctuarySrc).not.toContain('pf-modal-panel');
    expect(sanctuarySrc).not.toContain('pf-liquid-glass');
  });
});
