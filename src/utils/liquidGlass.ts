import { prefersReducedMotion } from './motionEffects';

export type LiquidGlassMode = 'off' | 'subtle' | 'extended';

export interface LiquidGlassSettings {
  mode: LiquidGlassMode;
  /** 0 = nearly opaque, 100 = maximum safe glass transparency */
  transparency: number;
}

export interface ComputedLiquidGlassVars {
  mode: LiquidGlassMode;
  transparency: number;
  /** Safe floating bar alpha in Light mode (strictly >= 0.52) */
  lightAlpha: number;
  /** Extended content card & Sidebar alpha in Light mode (strictly >= 0.42, ~0.62 at 50%) */
  lightCardAlpha: number;
  /** Safe surface alpha in Dark mode (strictly >= 0.56) */
  darkAlpha: number;
  /** Higher readability floor for dropdowns & modals */
  lightPopoverAlpha: number;
  darkPopoverAlpha: number;
  /** Always-dark dock alpha in FocusRoomLiveStage */
  dockAlpha: number;
  /** Backdrop blur radius in px (0 when off, capped <= 6px under reduced-motion) */
  blurPx: number;
  /** Backdrop saturation percentage */
  saturatePct: number;
}

export const LIQUID_GLASS_STORAGE_KEY = 'pathflow_liquid_glass_v1';

export const DEFAULT_LIQUID_GLASS_SETTINGS: LiquidGlassSettings = {
  mode: 'extended',
  transparency: 50,
};

/** Hard WCAG contrast safety floors even when transparency slider is pushed to 100% */
export const LIGHT_GLASS_MIN_ALPHA = 0.52;
export const LIGHT_CARD_MIN_ALPHA = 0.42;
export const DARK_GLASS_MIN_ALPHA = 0.56;
export const LIGHT_POPOVER_MIN_ALPHA = 0.64;
export const DARK_POPOVER_MIN_ALPHA = 0.66;
export const MAX_GLASS_BLUR_PX = 12;
export const MAX_GLASS_SATURATE_PCT = 125;
export const REDUCED_MOTION_MAX_BLUR_PX = 6;

const LIGHT_MAX_ALPHA = 0.96;
const LIGHT_CARD_MAX_ALPHA = 0.82;
const DARK_MAX_ALPHA = 0.95;
const LIGHT_POPOVER_MAX_ALPHA = 0.97;
const DARK_POPOVER_MAX_ALPHA = 0.96;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function clampGlassTransparency(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return DEFAULT_LIQUID_GLASS_SETTINGS.transparency;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function normalizeLiquidGlassSettings(
  raw: Partial<LiquidGlassSettings> | null | undefined
): LiquidGlassSettings {
  const mode: LiquidGlassMode =
    raw?.mode === 'off' || raw?.mode === 'subtle' || raw?.mode === 'extended'
      ? raw.mode
      : DEFAULT_LIQUID_GLASS_SETTINGS.mode;
  const transparency =
    raw && 'transparency' in raw
      ? clampGlassTransparency(raw.transparency)
      : DEFAULT_LIQUID_GLASS_SETTINGS.transparency;
  return { mode, transparency };
}

export function computeLiquidGlassVars(
  settings: LiquidGlassSettings,
  reducedMotion = false
): ComputedLiquidGlassVars {
  const normalized = normalizeLiquidGlassSettings(settings);
  if (normalized.mode === 'off') {
    return {
      mode: 'off',
      transparency: normalized.transparency,
      lightAlpha: 1,
      lightCardAlpha: 1,
      darkAlpha: 1,
      lightPopoverAlpha: 1,
      darkPopoverAlpha: 1,
      dockAlpha: 1,
      blurPx: 0,
      saturatePct: 100,
    };
  }

  const t = normalized.transparency / 100;
  const lightAlpha = round2(
    Math.max(LIGHT_GLASS_MIN_ALPHA, LIGHT_MAX_ALPHA - t * (LIGHT_MAX_ALPHA - LIGHT_GLASS_MIN_ALPHA))
  );
  const lightCardAlpha = round2(
    Math.max(
      LIGHT_CARD_MIN_ALPHA,
      LIGHT_CARD_MAX_ALPHA - t * (LIGHT_CARD_MAX_ALPHA - LIGHT_CARD_MIN_ALPHA)
    )
  );
  const darkAlpha = round2(
    Math.max(DARK_GLASS_MIN_ALPHA, DARK_MAX_ALPHA - t * (DARK_MAX_ALPHA - DARK_GLASS_MIN_ALPHA))
  );
  const lightPopoverAlpha = round2(
    Math.max(
      LIGHT_POPOVER_MIN_ALPHA,
      LIGHT_POPOVER_MAX_ALPHA - t * (LIGHT_POPOVER_MAX_ALPHA - LIGHT_POPOVER_MIN_ALPHA)
    )
  );
  const darkPopoverAlpha = round2(
    Math.max(
      DARK_POPOVER_MIN_ALPHA,
      DARK_POPOVER_MAX_ALPHA - t * (DARK_POPOVER_MAX_ALPHA - DARK_POPOVER_MIN_ALPHA)
    )
  );
  const dockAlpha = round2(Math.max(DARK_GLASS_MIN_ALPHA, 0.92 - t * (0.92 - 0.58)));

  const normalBlurPx = Math.min(MAX_GLASS_BLUR_PX, Math.round(6 + t * 6)); // 6px..12px (9px at 50%, 11px at 85%)
  const blurPx = reducedMotion
    ? Math.min(REDUCED_MOTION_MAX_BLUR_PX, Math.round(4 + t * 2))
    : normalBlurPx;
  const saturatePct = reducedMotion
    ? 110
    : Math.min(MAX_GLASS_SATURATE_PCT, Math.round(110 + t * 15)); // 110%..125% (118% at 50%, 123% at 85%)

  return {
    mode: normalized.mode,
    transparency: normalized.transparency,
    lightAlpha,
    lightCardAlpha,
    darkAlpha,
    lightPopoverAlpha,
    darkPopoverAlpha,
    dockAlpha,
    blurPx,
    saturatePct,
  };
}

export function loadLiquidGlassSettings(): LiquidGlassSettings {
  try {
    const raw = localStorage.getItem(LIQUID_GLASS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LIQUID_GLASS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<LiquidGlassSettings>;
    return normalizeLiquidGlassSettings(parsed);
  } catch {
    return { ...DEFAULT_LIQUID_GLASS_SETTINGS };
  }
}

export function saveLiquidGlassSettings(settings: LiquidGlassSettings): LiquidGlassSettings {
  const normalized = normalizeLiquidGlassSettings(settings);
  try {
    localStorage.setItem(LIQUID_GLASS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage quota errors
  }
  return normalized;
}

export function applyLiquidGlassToDocument(
  settings: LiquidGlassSettings,
  isDark = false
): ComputedLiquidGlassVars {
  const computed = computeLiquidGlassVars(settings, prefersReducedMotion());
  if (typeof document === 'undefined') return computed;

  const root = document.documentElement;
  root.dataset.glassMode = computed.mode;
  root.style.setProperty('--pf-glass-opacity', String(isDark ? computed.darkAlpha : computed.lightAlpha));
  root.style.setProperty('--pf-glass-light-alpha', String(computed.lightAlpha));
  root.style.setProperty('--pf-glass-card-light-alpha', String(computed.lightCardAlpha));
  root.style.setProperty('--pf-glass-dark-alpha', String(computed.darkAlpha));
  root.style.setProperty('--pf-glass-light-pct', `${Math.round(computed.lightAlpha * 100)}%`);
  root.style.setProperty('--pf-glass-card-light-pct', `${Math.round(computed.lightCardAlpha * 100)}%`);
  root.style.setProperty('--pf-glass-dark-pct', `${Math.round(computed.darkAlpha * 100)}%`);
  root.style.setProperty(
    '--pf-glass-popover-light-pct',
    `${Math.round(computed.lightPopoverAlpha * 100)}%`
  );
  root.style.setProperty(
    '--pf-glass-popover-dark-pct',
    `${Math.round(computed.darkPopoverAlpha * 100)}%`
  );
  root.style.setProperty('--pf-glass-dock-alpha', String(computed.dockAlpha));
  root.style.setProperty('--pf-glass-blur', `${computed.blurPx}px`);
  root.style.setProperty('--pf-glass-saturate', `${computed.saturatePct}%`);

  return computed;
}
