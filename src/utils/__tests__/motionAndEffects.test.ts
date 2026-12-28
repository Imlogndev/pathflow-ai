import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  loadAmbientOverlayMode,
  markDailyAllDoneConfettiFired,
  runCircularThemeTransition,
  saveAmbientOverlayMode,
  shouldAnimateAmbientEffects,
  shouldTriggerDailyAllDoneConfetti,
} from '../motionEffects';
import { DEFAULT_CUSTOM_TREE_CONFIG } from '../treeCustomizer';

function installMemoryStorage() {
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const makeStore = (map: Map<string, string>): Storage => ({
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
  });
  vi.stubGlobal('localStorage', makeStore(localMap));
  vi.stubGlobal('sessionStorage', makeStore(sessionMap));
}

describe('Batch 2: Motion, Circular Theme Transition, Daily Confetti & Ambient Effects', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses View Transitions circular reveal from click coordinates when supported and falls back when unsupported or reduced-motion', async () => {
    const animateMock = vi.fn();
    const startViewTransitionMock = vi.fn((cb: () => void) => {
      cb();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });

    vi.stubGlobal('window', {
      innerWidth: 1440,
      innerHeight: 900,
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal('document', {
      startViewTransition: startViewTransitionMock,
      documentElement: { animate: animateMock },
    });

    const applyMock = vi.fn();
    const mode1 = runCircularThemeTransition(applyMock, { x: 1380, y: 32 });
    await Promise.resolve();

    expect(mode1).toBe('view-transition');
    expect(startViewTransitionMock).toHaveBeenCalledTimes(1);
    expect(applyMock).toHaveBeenCalledTimes(1);
    expect(animateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        clipPath: [
          'circle(0px at 1380px 32px)',
          expect.stringMatching(/^circle\(\d+px at 1380px 32px\)$/),
        ],
      }),
      expect.objectContaining({ pseudoElement: '::view-transition-new(root)' })
    );

    // Reduced motion -> MUST bypass View Transition and apply directly
    vi.stubGlobal('window', {
      innerWidth: 1440,
      innerHeight: 900,
      matchMedia: () => ({ matches: true }),
    });
    const applyReduced = vi.fn();
    const modeReduced = runCircularThemeTransition(applyReduced, { x: 100, y: 100 });
    expect(modeReduced).toBe('fallback');
    expect(applyReduced).toHaveBeenCalledTimes(1);
    expect(startViewTransitionMock).toHaveBeenCalledTimes(1);

    // Unsupported browser (no startViewTransition) -> fallback cleanly
    vi.stubGlobal('window', {
      innerWidth: 390,
      innerHeight: 844,
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal('document', { documentElement: {} });
    const applyUnsupported = vi.fn();
    const modeUnsupported = runCircularThemeTransition(applyUnsupported, { x: 350, y: 30 });
    expect(modeUnsupported).toBe('fallback');
    expect(applyUnsupported).toHaveBeenCalledTimes(1);
  });

  it('fires 100%-day confetti ONCE per day and blocks repeated bursts on tick/untick loops or reduced motion', () => {
    const celebrated = new Set<string>();
    const day = '2026-12-25';

    // 1st time reaching 100% -> fires!
    expect(
      shouldTriggerDailyAllDoneConfetti({
        dateKey: day,
        wasAllDoneBefore: false,
        isAllDoneNow: true,
        totalTasksForDay: 3,
        celebratedDates: celebrated,
        reducedMotion: false,
      })
    ).toBe(true);

    markDailyAllDoneConfettiFired(day, celebrated);

    // Untick & re-tick -> MUST NOT fire again on same day!
    expect(
      shouldTriggerDailyAllDoneConfetti({
        dateKey: day,
        wasAllDoneBefore: false,
        isAllDoneNow: true,
        totalTasksForDay: 3,
        celebratedDates: celebrated,
        reducedMotion: false,
      })
    ).toBe(false);

    // Even a fresh Set in same session sees sessionStorage guard -> still false!
    expect(
      shouldTriggerDailyAllDoneConfetti({
        dateKey: day,
        wasAllDoneBefore: false,
        isAllDoneNow: true,
        totalTasksForDay: 3,
        celebratedDates: new Set<string>(),
        reducedMotion: false,
      })
    ).toBe(false);

    // Next day with reducedMotion = true -> false!
    expect(
      shouldTriggerDailyAllDoneConfetti({
        dateKey: '2026-12-26',
        wasAllDoneBefore: false,
        isAllDoneNow: true,
        totalTasksForDay: 2,
        celebratedDates: celebrated,
        reducedMotion: true,
      })
    ).toBe(false);
  });

  it('defaults ambient snow/rain/fireflies to OFF and pauses immediately when tab hidden or reduced-motion', () => {
    expect(loadAmbientOverlayMode()).toBe('none');
    expect(DEFAULT_CUSTOM_TREE_CONFIG.particleMode).toBe('none');

    saveAmbientOverlayMode('snow');
    expect(loadAmbientOverlayMode()).toBe('snow');

    expect(
      shouldAnimateAmbientEffects({ mode: 'none', visibilityState: 'visible', reducedMotion: false })
    ).toBe(false);
    expect(
      shouldAnimateAmbientEffects({ mode: 'snow', visibilityState: 'visible', reducedMotion: false })
    ).toBe(true);
    expect(
      shouldAnimateAmbientEffects({ mode: 'rain', visibilityState: 'hidden', reducedMotion: false })
    ).toBe(false);
    expect(
      shouldAnimateAmbientEffects({ mode: 'fireflies', visibilityState: 'visible', reducedMotion: true })
    ).toBe(false);
  });

  it('enforces portal Modal, pointer-events-none ambient overlay, and zero leftover transform in CSS', () => {
    const modalSrc = readFileSync(resolve(process.cwd(), 'src/components/Modal.tsx'), 'utf8');
    expect(modalSrc).toContain('createPortal');

    const overlaySrc = readFileSync(
      resolve(process.cwd(), 'src/components/AmbientEffectOverlay.tsx'),
      'utf8'
    );
    expect(overlaySrc).toContain('pointer-events-none');
    expect(overlaySrc).toContain('visibilitychange');

    const cssSrc = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(cssSrc).toContain('::view-transition-new(root)');
    expect(cssSrc).toContain('.pf-menu-enter');
    expect(cssSrc).toContain('.pf-task-pop');
    expect(cssSrc).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('applies Selective Liquid Glass strictly to the 4 floating surfaces, isolates hover to @media (hover: hover), disables scale/translate under reduced-motion, and never touches FocusSanctuaryModal header', () => {
    const cssSrc = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    const cssNoComments = cssSrc.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(cssNoComments).toContain('--pf-ease-fluid: cubic-bezier(0.32, 0.72, 0, 1)');
    expect(cssNoComments).toContain('--pf-ease-spring: cubic-bezier(0.22, 1.12, 0.36, 1)');
    expect(cssNoComments).not.toContain('scroll-behavior: smooth');
    expect(cssNoComments).toContain('overflow-x: clip');
    expect(cssNoComments).toContain('transform-origin: top right');
    expect(cssNoComments).toContain('pf-view-enter 180ms var(--pf-ease-fluid)');
    expect(cssNoComments).toContain('pf-modal-enter 200ms var(--pf-ease-fluid)');
    expect(cssNoComments).toContain('pf-menu-enter 170ms var(--pf-ease-fluid)');

    // Button/card tactile transitions must never animate expensive box-shadow
    const tactileBlock = cssNoComments.slice(
      cssNoComments.indexOf('.pf-pressable,'),
      cssNoComments.indexOf('.pf-traveling-pill')
    );
    expect(tactileBlock).not.toContain('box-shadow');

    expect(cssSrc).toContain('.pf-liquid-glass');
    expect(cssSrc).toContain('blur(var(--pf-glass-blur, 9px)) saturate(var(--pf-glass-saturate, 120%))');
    // Standard backdrop-filter must come AFTER -webkit-backdrop-filter so LightningCSS keeps both
    expect(
      cssSrc.indexOf(
        '-webkit-backdrop-filter: blur(var(--pf-glass-blur, 9px)) saturate(var(--pf-glass-saturate, 120%))'
      )
    ).toBeLessThan(
      cssSrc.indexOf(
        '\n  backdrop-filter: blur(var(--pf-glass-blur, 9px)) saturate(var(--pf-glass-saturate, 120%))'
      )
    );
    expect(cssSrc).toContain('.pf-app-topbar.pf-liquid-glass::before');
    expect(cssSrc).toContain('inset 0 1px 0 rgba(255, 255, 255, 0.48)');
    expect(cssSrc).toContain('inset 0 1px 0 rgba(255, 255, 255, 0.16)');
    expect(cssSrc).toContain('@media (hover: hover)');
    expect(cssSrc).toContain('transform: translateY(-1px)');
    expect(cssSrc).toContain('transform: scale(0.97)');
    expect(cssSrc).toContain('transition-duration: 90ms');
    expect(cssSrc).toContain('button:focus-visible');

    // Reduced-motion section must cancel scale/translate transforms cleanly
    const reducedBlock = cssSrc.slice(cssSrc.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reducedBlock).toContain('.pf-pressable:active');
    expect(reducedBlock).toContain('transform: none !important');

    // Exact 4 floating surfaces use .pf-liquid-glass
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('pf-app-topbar pf-liquid-glass');
    expect(appSrc).toContain('pf-bottom-nav pf-liquid-glass');

    const topBarSrc = readFileSync(
      resolve(process.cwd(), 'src/components/TopRightAccountBar.tsx'),
      'utf8'
    );
    expect(topBarSrc).toContain('pf-menu-enter pf-liquid-glass');

    const notifSrc = readFileSync(
      resolve(process.cwd(), 'src/components/NotificationCenterPopover.tsx'),
      'utf8'
    );
    expect(notifSrc).toContain('pf-menu-enter pf-liquid-glass');

    const stageSrc = readFileSync(
      resolve(process.cwd(), 'src/components/FocusRoomLiveStage.tsx'),
      'utf8'
    );
    expect(stageSrc).toContain('pf-liquid-glass pf-liquid-glass-dark');

    // FocusSanctuaryModal dark header MUST NEVER receive .pf-liquid-glass or .pf-app-topbar
    const sanctuarySrc = readFileSync(
      resolve(process.cwd(), 'src/components/FocusSanctuaryModal.tsx'),
      'utf8'
    );
    expect(sanctuarySrc).not.toContain('pf-liquid-glass');
    expect(sanctuarySrc).not.toContain('pf-app-topbar');

    // Custom fixed inset-0 drawer & modals must use Silky Smooth glass + animations
    const sidebarSrc = readFileSync(resolve(process.cwd(), 'src/components/Sidebar.tsx'), 'utf8');
    expect(sidebarSrc).toContain('pf-drawer-enter pf-mobile-drawer pf-liquid-glass');
    expect(sidebarSrc).toContain('pf-backdrop-fade');
    expect(sidebarSrc).not.toContain('pf-safe-bottom bg-zinc-50 dark:bg-zinc-950');

    for (const modalFile of [
      'src/components/CommandPaletteModal.tsx',
      'src/components/PetCompanionModal.tsx',
      'src/components/ShareStudyPackModal.tsx',
      'src/components/CloudConflictModal.tsx',
      'src/components/GuestCarryoverModal.tsx',
    ]) {
      const mSrc = readFileSync(resolve(process.cwd(), modalFile), 'utf8');
      expect(mSrc, `${modalFile} needs pf-backdrop-fade`).toContain('pf-backdrop-fade');
      expect(mSrc, `${modalFile} needs pf-modal-enter pf-modal-panel`).toContain(
        'pf-modal-enter pf-modal-panel'
      );
    }

    // ZERO transition-all across ALL .ts/.tsx files under src/ (excluding __tests__)
    const walkSrcFiles = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(dir)) {
        if (entry === '__tests__' || entry === 'node_modules') continue;
        const full = join(dir, entry);
        const st = statSync(full);
        if (st.isDirectory()) {
          out.push(...walkSrcFiles(full));
        } else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
          out.push(full);
        }
      }
      return out;
    };
    const allSrcFiles = walkSrcFiles(resolve(process.cwd(), 'src'));
    expect(allSrcFiles.length).toBeGreaterThanOrEqual(40);
    for (const fullPath of allSrcFiles) {
      const src = readFileSync(fullPath, 'utf8');
      expect(src, `${fullPath} should not use transition-all`).not.toContain('transition-all');
    }

    // ZERO backdrop-blur double-blur on all 7 modal/drawer dark overlay wrappers
    for (const overlayFile of [
      'src/components/Modal.tsx',
      'src/components/Sidebar.tsx',
      'src/components/CommandPaletteModal.tsx',
      'src/components/PetCompanionModal.tsx',
      'src/components/ShareStudyPackModal.tsx',
      'src/components/CloudConflictModal.tsx',
      'src/components/GuestCarryoverModal.tsx',
    ]) {
      const oSrc = readFileSync(resolve(process.cwd(), overlayFile), 'utf8');
      const fixedOverlayMatches = oSrc.match(/className="[^"]*fixed inset-0[^"]*"/g) ?? [];
      expect(fixedOverlayMatches.length, `${overlayFile} fixed inset-0 overlay`).toBeGreaterThanOrEqual(1);
      for (const cls of fixedOverlayMatches) {
        expect(cls, `${overlayFile} overlay must not double-blur`).not.toContain('backdrop-blur');
      }
    }

    const componentsDir = resolve(process.cwd(), 'src/components');
    const componentFiles = readdirSync(componentsDir).filter((f) => f.endsWith('.tsx'));
    expect(componentFiles.length).toBeGreaterThanOrEqual(30);

    // 100% of <input type="range" ... /> controls use .pf-glass-slider + --pf-slider-pct
    let totalRangeInputs = 0;
    for (const file of componentFiles) {
      const src = readFileSync(resolve(componentsDir, file), 'utf8');
      const rangeTags = src.match(/<input[\s\S]*?type="range"[\s\S]*?\/>/g) ?? [];
      totalRangeInputs += rangeTags.length;
      for (const tag of rangeTags) {
        expect(tag, `${file} range input missing pf-glass-slider`).toContain('pf-glass-slider');
        expect(tag, `${file} range input missing --pf-slider-pct`).toContain('--pf-slider-pct');
      }
    }
    expect(totalRangeInputs).toBe(10);

    // 100% of role="switch" buttons use .pf-glass-switch + .pf-switch-thumb
    let totalSwitches = 0;
    for (const file of componentFiles) {
      const src = readFileSync(resolve(componentsDir, file), 'utf8');
      const switchBlocks = src.match(/<button[\s\S]*?role="switch"[\s\S]*?<\/button>/g) ?? [];
      totalSwitches += switchBlocks.length;
      for (const blk of switchBlocks) {
        expect(blk, `${file} switch missing pf-glass-switch`).toContain('pf-glass-switch');
        expect(blk, `${file} switch missing pf-switch-thumb`).toContain('pf-switch-thumb');
      }
    }
    expect(totalSwitches).toBeGreaterThanOrEqual(3);

    // Apple Liquid Glass interactive controls: Traveling Pill, Glass Slider Thumb, Glass Spring Switch
    expect(cssNoComments).toContain('.pf-traveling-pill');
    expect(cssNoComments).toContain('.pf-traveling-pill.pf-traveling-pill-dark');
    expect(cssNoComments).toContain('transform 240ms var(--pf-ease-spring)');
    expect(cssNoComments).toContain('.pf-glass-slider');
    expect(cssNoComments).toContain('transform: scale(1.15)');
    expect(cssNoComments).toContain('.pf-glass-switch');
    expect(cssNoComments).toContain('transform 220ms var(--pf-ease-spring)');
    expect(reducedBlock).toContain('.pf-traveling-pill.pf-traveling-pill-animated');
    expect(reducedBlock).toContain('.pf-glass-slider:active::-webkit-slider-thumb');

    const overviewSrc = readFileSync(resolve(componentsDir, 'OverviewView.tsx'), 'utf8');
    expect(overviewSrc).toContain('overview-mode-traveling-pill');
    const profileSrc = readFileSync(resolve(componentsDir, 'ProfileView.tsx'), 'utf8');
    expect(profileSrc).toContain('profile-tab-traveling-pill');
    expect(profileSrc).toContain('pf-glass-switch');
    expect(profileSrc).not.toContain('type="checkbox"');
    const studyStudioSrc = readFileSync(resolve(componentsDir, 'StudyStudioView.tsx'), 'utf8');
    expect(studyStudioSrc).toContain('useTravelingPill');
    expect(studyStudioSrc).toContain('study-studio-tab-traveling-pill');
    const sidePanelSrc = readFileSync(resolve(componentsDir, 'FocusRoomSidePanel.tsx'), 'utf8');
    expect(sidePanelSrc).toContain('useTravelingPill');
    expect(sidePanelSrc).toContain('room-panel-traveling-pill');
    const landingSrc = readFileSync(resolve(componentsDir, 'LandingPage.tsx'), 'utf8');
    expect(landingSrc).toContain('useTravelingPill');
    expect(landingSrc).toContain('landing-demo-traveling-pill');
    const petModalSrc = readFileSync(resolve(componentsDir, 'PetCompanionModal.tsx'), 'utf8');
    expect(petModalSrc).toContain('pf-glass-switch');
    expect(petModalSrc).toContain('pf-switch-thumb');
    expect(petModalSrc).toContain("e.key === 'Escape'");
    const treeStudioSrc = readFileSync(resolve(componentsDir, 'TreeCustomizerStudio.tsx'), 'utf8');
    expect(treeStudioSrc).toContain('select-none');
    expect(appSrc).toContain('mobile-nav-traveling-pill');
    const studioSrc = readFileSync(resolve(componentsDir, 'ThemeStudioModal.tsx'), 'utf8');
    expect(studioSrc).toContain('pf-glass-slider');
    const focusHubSrc = readFileSync(resolve(componentsDir, 'FocusRoomHubView.tsx'), 'utf8');
    expect(focusHubSrc).toContain('pf-glass-slider');
  });
});
