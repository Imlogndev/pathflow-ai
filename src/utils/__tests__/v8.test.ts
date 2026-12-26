import { describe, expect, it } from 'vitest';
import { getCuratedStarterCommunityPacks } from '../../services/studyStudioService';
import {
  FUNNEL_STEPS_META,
  computeFunnelConversionRows,
  createEmptyFunnelStore,
} from '../analytics';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import {
  FOCUS_YOUTUBE_STATIONS,
  buildYouTubeEmbedUrl,
  evaluateFocusClaimEligibility,
  extractYouTubeVideoId,
} from '../focusSanctuaryRules';
import {
  calculateSharedFocusPoints,
  clampPodDuration,
  createInitialFocusPod,
  mergeFocusPodStates,
  parseFocusPodInput,
} from '../focusPod';
import {
  BUILT_IN_THEMES,
  decodeThemeShareCode,
  encodeThemeShareCode,
} from '../themeEngine';
import {
  DEFAULT_FREE_SPECIES,
  evaluateSpeciesAvailability,
  getEffectiveGardenUnlocks,
  ISLAND_PETS_CATALOG,
  pickBestAvailableSpecies,
  TREE_SPECIES_CATALOG,
} from '../focusGarden';
import { normalizeFriendUsername } from '../../services/friendsService';
import {
  DEFAULT_CUSTOM_TREE_CONFIG,
  resolveTreeColors,
  TREE_BASE_LIST,
  TREE_TOPPER_LIST,
} from '../treeCustomizer';

describe('V8 Full-Stack Investor & Production Readiness', () => {
  it('provides curated neutral UGC Community Study Packs with valid MCQs and SM-2 flashcards', () => {
    const packs = getCuratedStarterCommunityPacks();
    expect(packs.length).toBeGreaterThanOrEqual(3);
    for (const item of packs) {
      expect(item.title.length).toBeGreaterThan(5);
      expect(item.cloneCount).toBeGreaterThan(0);
      expect(item.pack.mcqs.length).toBeGreaterThanOrEqual(3);
      expect(item.pack.flashcards.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('tracks all 12 investor funnel events including Study Studio viral & UGC stages', () => {
    expect(FUNNEL_STEPS_META.length).toBe(12);
    const store = createEmptyFunnelStore();
    store.counts.landing_view = 100;
    store.counts.study_pack_created = 40;
    store.counts.study_pack_shared = 20;
    store.counts.study_pack_published = 10;
    store.counts.study_pack_cloned = 35;

    const rows = computeFunnelConversionRows(store);
    const createdRow = rows.find((r) => r.key === 'study_pack_created');
    const clonedRow = rows.find((r) => r.key === 'study_pack_cloned');
    expect(createdRow?.percentOfMax).toBe(40);
    expect(clonedRow?.percentOfMax).toBe(35);
  });

  it('derives safe fallback state in global ErrorBoundary without throwing', () => {
    const state = ErrorBoundary.getDerivedStateFromError(new Error('Simulated UI fault'));
    expect(state.hasError).toBe(true);
    expect(state.errorMessage).toBe('Simulated UI fault');
  });

  it('blocks early Focus tree/XP cheating below 80% real elapsed focus time', () => {
    // 1 second into a 50-minute session -> MUST be blocked (0 credited minutes)
    const early = evaluateFocusClaimEligibility(50, 1);
    expect(early.eligible).toBe(false);
    expect(early.creditedMinutes).toBe(0);
    expect(early.remainingSecondsToUnlock).toBe(40 * 60 - 1);

    // 39m59s into 50m -> still locked (79.9%)
    const almostThere = evaluateFocusClaimEligibility(50, 40 * 60 - 1);
    expect(almostThere.eligible).toBe(false);

    // 40m00s into 50m -> unlocked with exact 40 credited minutes (never inflated to 50)
    const unlocked = evaluateFocusClaimEligibility(50, 40 * 60);
    expect(unlocked.eligible).toBe(true);
    expect(unlocked.creditedMinutes).toBe(40);
  });

  it('parses YouTube Piano & Rain focus URLs cleanly into privacy-enhanced embeds', () => {
    expect(FOCUS_YOUTUBE_STATIONS.map((s) => s.videoId)).toEqual([
      'KZIeCradL0c',
      'n61ULEU7CO0',
      'sjkrrmBnpGE',
      'lTRiuFIWV54',
    ]);
    expect(
      extractYouTubeVideoId(
        'https://www.youtube.com/watch?v=KZIeCradL0c&list=RDKZIeCradL0c&start_radio=1&t=5978s'
      )
    ).toBe('KZIeCradL0c');
    expect(extractYouTubeVideoId('https://youtu.be/n61ULEU7CO0')).toBe('n61ULEU7CO0');
    expect(extractYouTubeVideoId('https://example.com/not-youtube')).toBeNull();
    expect(buildYouTubeEmbedUrl('KZIeCradL0c')).toContain(
      'https://www.youtube-nocookie.com/embed/KZIeCradL0c'
    );
  });

  it('parses shared Focus Pod invite URLs and short room codes and clamps custom durations', () => {
    expect(parseFocusPodInput('https://pathflower.vercel.app/?pod=POD-FLOW1234')).toBe('POD-FLOW1234');
    expect(parseFocusPodInput('https://pathflower.vercel.app/?room=TEAM9988')).toBe('POD-TEAM9988');
    expect(parseFocusPodInput('pod-study2026')).toBe('POD-STUDY2026');
    expect(parseFocusPodInput('FLOW8899')).toBe('POD-FLOW8899');
    expect(parseFocusPodInput('xx')).toBeNull();

    expect(clampPodDuration(2)).toBe(5);
    expect(clampPodDuration(45)).toBe(45);
    expect(clampPodDuration(300)).toBe(180);

    const hostPod = createInitialFocusPod('POD-TEST1234', 'Nhóm ôn thi', 'u1', 'An', 45);
    const joinerPod = createInitialFocusPod('POD-TEST1234', 'Phòng học chung POD-TEST1234', 'u2', 'Bình', 45);
    const merged = mergeFocusPodStates(hostPod, joinerPod);
    expect(merged.name).toBe('Nhóm ôn thi');
    expect(merged.members.map((m) => m.id).sort()).toEqual(['u1', 'u2']);
  });

  it('provides 15 curated themes across Pastel/Anime/Lo-Fi/Vintage/Dark and round-trips share codes', () => {
    expect(BUILT_IN_THEMES.length).toBe(15);
    const ids = BUILT_IN_THEMES.map((t) => t.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'scrapbook',
        'peach',
        'lavender',
        'matcha',
        'anime-sakura',
        'anime-leaf',
        'anime-cursed',
        'anime-scout',
        'anime-dragon',
        'anime-reaper',
        'lofi-cafe',
        'vintage',
        'light',
        'midnight',
        'cyber-neon',
      ])
    );
    const vintage = BUILT_IN_THEMES.find((t) => t.id === 'vintage');
    expect(vintage?.fontStyle).toBe('serif');
    const peach = BUILT_IN_THEMES.find((t) => t.id === 'peach');
    expect(peach?.mascot).toBe('peach-bear');

    const code = encodeThemeShareCode(peach!);
    expect(code.startsWith('PF-THEME-')).toBe(true);
    const decoded = decodeThemeShareCode(code);
    expect(decoded?.name).toBe(peach?.name);
    expect(decoded?.mascot).toBe('peach-bear');
    expect(decodeThemeShareCode('invalid-code')).toBeNull();
  });

  it('enforces 3-tier Forest species duration locks and reward-point unlocks accurately', () => {
    expect(TREE_SPECIES_CATALOG.length).toBe(9);
    expect(ISLAND_PETS_CATALOG.length).toBe(3);

    const starterUnlocks = { unlockedSpecies: [...DEFAULT_FREE_SPECIES], unlockedPets: [] };
    // 25m allows basic sprout, blocks 45m sunflower by duration, blocks 90m sakura by points & duration
    expect(evaluateSpeciesAvailability('sprout', 25, starterUnlocks).canPlant).toBe(true);
    expect(evaluateSpeciesAvailability('sunflower', 25, starterUnlocks).lockedByDuration).toBe(true);
    expect(evaluateSpeciesAvailability('sunflower', 45, starterUnlocks).canPlant).toBe(true);
    expect(evaluateSpeciesAvailability('sakura', 90, starterUnlocks).lockedByPoints).toBe(true);

    // Once sakura is unlocked by points, 90m allows planting sakura, 25m still blocks it by duration
    const upgradedUnlocks = {
      unlockedSpecies: [...DEFAULT_FREE_SPECIES, 'sakura' as const],
      unlockedPets: [],
    };
    expect(evaluateSpeciesAvailability('sakura', 25, upgradedUnlocks).lockedByDuration).toBe(true);
    expect(evaluateSpeciesAvailability('sakura', 90, upgradedUnlocks).canPlant).toBe(true);
    expect(pickBestAvailableSpecies(25, upgradedUnlocks)).toBe('mushroom');
    expect(pickBestAvailableSpecies(90, upgradedUnlocks)).toBe('sakura');

    // Admin / Tester full unlock exposes all 9 species & 3 island pets immediately
    const adminUnlocks = getEffectiveGardenUnlocks('admin_test', true);
    expect(adminUnlocks.unlockedSpecies).toHaveLength(9);
    expect(adminUnlocks.unlockedPets).toHaveLength(3);
  });

  it('scales shared Focus Room reward points by duration + co-study bonus and normalizes friend handles', () => {
    const solo25 = calculateSharedFocusPoints(25, 1);
    const solo90 = calculateSharedFocusPoints(90, 1);
    const duo50 = calculateSharedFocusPoints(50, 2);
    const squad50 = calculateSharedFocusPoints(50, 4);

    expect(solo90.totalPoints).toBeGreaterThan(solo25.totalPoints * 3);
    expect(duo50.totalPoints).toBeGreaterThan(duo50.basePoints);
    expect(squad50.totalPoints).toBeGreaterThan(duo50.totalPoints);

    expect(normalizeFriendUsername('https://pathflower.vercel.app/?friend=Minh_Anh')).toBe('minh_anh');
    expect(normalizeFriendUsername('  @StudyBuddy01 ')).toBe('studybuddy01');
  });

  it('resolves preset vs custom tree colors and provides 5 toppers + 4 pot/base styles', () => {
    expect(TREE_TOPPER_LIST).toHaveLength(5);
    expect(TREE_BASE_LIST).toHaveLength(4);

    const preset = resolveTreeColors({
      paletteId: DEFAULT_CUSTOM_TREE_CONFIG.paletteId,
      useCustomColors: false,
    });
    expect(preset.primary).toBe('#4f7053');

    const custom = resolveTreeColors({
      paletteId: DEFAULT_CUSTOM_TREE_CONFIG.paletteId,
      useCustomColors: true,
      customColors: {
        ...preset,
        primary: '#ff55aa',
        accent: '#00ffd5',
      },
    });
    expect(custom.primary).toBe('#ff55aa');
    expect(custom.accent).toBe('#00ffd5');
  });
});
