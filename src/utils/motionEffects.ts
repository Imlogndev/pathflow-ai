export type AmbientOverlayMode = 'none' | 'snow' | 'rain' | 'fireflies';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

const AMBIENT_OVERLAY_KEY = 'pathflow_ambient_overlay_v1';
const DAILY_CONFETTI_PREFIX = 'pathflow_daily_all_done_confetti_v1_';

/**
 * Checks whether the user/OS prefers reduced motion.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Runs a circular reveal Light/Dark theme transition from the clicked button coordinates
 * using the View Transitions API, with graceful immediate fallback when unsupported
 * or when `prefers-reduced-motion: reduce` is enabled.
 */
export function runCircularThemeTransition(
  applyTheme: () => void,
  origin?: ThemeTransitionOrigin | null
): 'view-transition' | 'fallback' {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyTheme();
    return 'fallback';
  }

  const docWithVt = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
    };
  };

  if (prefersReducedMotion() || typeof docWithVt.startViewTransition !== 'function') {
    applyTheme();
    return 'fallback';
  }

  const x =
    typeof origin?.x === 'number' && Number.isFinite(origin.x)
      ? origin.x
      : Math.max(0, window.innerWidth - 48);
  const y =
    typeof origin?.y === 'number' && Number.isFinite(origin.y) ? origin.y : 28;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  try {
    const transition = docWithVt.startViewTransition(() => {
      applyTheme();
    });

    void transition.ready
      .then(() => {
        if (typeof document.documentElement.animate !== 'function') return;
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${Math.ceil(endRadius)}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Ignore aborted transitions when toggled rapidly
      });

    return 'view-transition';
  } catch {
    applyTheme();
    return 'fallback';
  }
}

/**
 * Computes whether completing a task should trigger the short 100%-day confetti burst.
 * Guards against repeated firing when a user ticks/unticks/re-ticks tasks on the same day.
 */
export function shouldTriggerDailyAllDoneConfetti(params: {
  dateKey: string;
  wasAllDoneBefore: boolean;
  isAllDoneNow: boolean;
  totalTasksForDay: number;
  celebratedDates: Set<string>;
  reducedMotion?: boolean;
}): boolean {
  const {
    dateKey,
    wasAllDoneBefore,
    isAllDoneNow,
    totalTasksForDay,
    celebratedDates,
    reducedMotion = prefersReducedMotion(),
  } = params;

  if (reducedMotion) return false;
  if (!dateKey || totalTasksForDay <= 0) return false;
  if (wasAllDoneBefore || !isAllDoneNow) return false;
  if (celebratedDates.has(dateKey)) return false;

  try {
    if (
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem(`${DAILY_CONFETTI_PREFIX}${dateKey}`) === '1'
    ) {
      celebratedDates.add(dateKey);
      return false;
    }
  } catch {
    // ignore storage errors
  }

  return true;
}

export function markDailyAllDoneConfettiFired(
  dateKey: string,
  celebratedDates: Set<string>
): void {
  if (!dateKey) return;
  celebratedDates.add(dateKey);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(`${DAILY_CONFETTI_PREFIX}${dateKey}`, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export function isValidAmbientOverlayMode(val: unknown): val is AmbientOverlayMode {
  return val === 'none' || val === 'snow' || val === 'rain' || val === 'fireflies';
}

/**
 * Ambient snow/rain/fireflies overlay is STRICTLY OFF ('none') by default.
 */
export function loadAmbientOverlayMode(): AmbientOverlayMode {
  if (typeof localStorage === 'undefined') return 'none';
  try {
    const raw = localStorage.getItem(AMBIENT_OVERLAY_KEY);
    return isValidAmbientOverlayMode(raw) ? raw : 'none';
  } catch {
    return 'none';
  }
}

export function saveAmbientOverlayMode(mode: AmbientOverlayMode): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AMBIENT_OVERLAY_KEY, mode);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pathflow:ambient-overlay-changed', { detail: mode }));
    }
  } catch {
    // ignore
  }
}

/**
 * Pure helper deciding whether ambient particles should actively animate right now.
 * Always paused when mode === 'none', tab is hidden (visibilityState === 'hidden'), or prefers-reduced-motion.
 */
export function shouldAnimateAmbientEffects(params: {
  mode: AmbientOverlayMode | 'petals';
  visibilityState: DocumentVisibilityState | string;
  reducedMotion: boolean;
}): boolean {
  if (params.mode === 'none') return false;
  if (params.reducedMotion) return false;
  if (params.visibilityState === 'hidden') return false;
  return true;
}
