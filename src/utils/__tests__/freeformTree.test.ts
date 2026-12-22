import { describe, expect, it, beforeEach } from 'vitest';
import {
  addFreeformSticker,
  clearFreeformStickers,
  createRandomFreeformDesign,
  DEFAULT_FREEFORM_DESIGN,
  FREEFORM_CREATOR_COST,
  FREEFORM_CREATOR_UNLOCK_ID,
  FreeformTreeDesign,
  isFreeformCreatorUnlocked,
  sanitizeFreeformDesign,
  undoFreeformSticker,
  unlockFreeformCreatorWithPoints,
} from '../freeformTree';
import {
  loadCustomTreeConfig,
  saveCustomTreeConfig,
  saveTreeToCollection,
  loadSavedCustomTrees,
  duplicateSavedCustomTree,
} from '../treeCustomizer';
import { ensureRewardsState } from '../rewards';
import { plantGardenTree, loadFocusGarden } from '../focusGarden';

describe('Free-Form Custom Tree Creator — TDD suite', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => store.clear(),
      },
    });
  });

  it('unlocks automatically for Pro, Admin/Tester (fullUnlock), or unlockedAllGarden', () => {
    const emptyRewards = ensureRewardsState(undefined);
    expect(isFreeformCreatorUnlocked(emptyRewards, false, false)).toBe(false);
    expect(isFreeformCreatorUnlocked(emptyRewards, true, false)).toBe(true);
    expect(isFreeformCreatorUnlocked(emptyRewards, false, true)).toBe(true);
    expect(
      isFreeformCreatorUnlocked({ ...emptyRewards, unlockedAllGarden: true }, false, false)
    ).toBe(true);
  });

  it('deducts 200 Focus points on unlock, persists unlockedItems, and rejects insufficient points', () => {
    const poor = ensureRewardsState({
      points: 120,
      totalEarned: 120,
      streakDays: 1,
      catalog: [],
      history: [],
    });
    const failRes = unlockFreeformCreatorWithPoints(poor);
    expect(failRes.ok).toBe(false);
    expect(failRes.nextState.points).toBe(120);
    expect(isFreeformCreatorUnlocked(failRes.nextState, false, false)).toBe(false);

    const rich = ensureRewardsState({
      points: 260,
      totalEarned: 260,
      streakDays: 3,
      catalog: [],
      history: [],
    });
    const okRes = unlockFreeformCreatorWithPoints(rich);
    expect(okRes.ok).toBe(true);
    expect(okRes.nextState.points).toBe(260 - FREEFORM_CREATOR_COST);
    expect(okRes.nextState.unlockedItems).toContain(FREEFORM_CREATOR_UNLOCK_ID);
    expect(isFreeformCreatorUnlocked(okRes.nextState, false, false)).toBe(true);
    // Re-running ensureRewardsState preserves unlockedItems (Cloud Sync safe)
    const rehydrated = ensureRewardsState(okRes.nextState);
    expect(rehydrated.unlockedItems).toContain(FREEFORM_CREATOR_UNLOCK_ID);
    // Idempotent if already unlocked (does not double-charge)
    const secondRes = unlockFreeformCreatorWithPoints(rehydrated);
    expect(secondRes.ok).toBe(true);
    expect(secondRes.nextState.points).toBe(260 - FREEFORM_CREATOR_COST);
  });

  it('handles interactive sticker placement, clamping, undo, clear, and randomize cleanly', () => {
    let design: FreeformTreeDesign = { ...DEFAULT_FREEFORM_DESIGN, stickers: [] };
    design = addFreeformSticker(design, 'lantern', 110, 95, 1.2);
    design = addFreeformSticker(design, 'butterfly', 999, -50, 3.0);
    expect(design.stickers).toHaveLength(2);
    // Coordinates & scale clamped safely within SVG bounds
    expect(design.stickers[1].x).toBeLessThanOrEqual(200);
    expect(design.stickers[1].y).toBeGreaterThanOrEqual(20);
    expect(design.stickers[1].scale).toBeLessThanOrEqual(1.5);

    design = undoFreeformSticker(design);
    expect(design.stickers).toHaveLength(1);
    expect(design.stickers[0].kind).toBe('lantern');

    design = clearFreeformStickers(design);
    expect(design.stickers).toHaveLength(0);

    const rnd = createRandomFreeformDesign();
    expect(rnd.layers).toBeGreaterThanOrEqual(2);
    expect(rnd.layers).toBeLessThanOrEqual(5);
    expect(rnd.stickers.length).toBeGreaterThan(0);
  });

  it('preserves backward compatibility with legacy CustomTreeConfig and supports duplicate + garden planting', () => {
    const uid = 'u_freeform_test';
    // Legacy config without mode/freeform
    localStorage.setItem(
      `pathflow_custom_tree_v1_${uid}`,
      JSON.stringify({ styleId: 'sakura-moon', treeName: 'Old Tree' })
    );
    const loaded = loadCustomTreeConfig(uid);
    expect(loaded.styleId).toBe('sakura-moon');
    expect(loaded.treeName).toBe('Old Tree');
    expect(sanitizeFreeformDesign(loaded.freeform)).toEqual(DEFAULT_FREEFORM_DESIGN);

    // Save freeform tree + duplicate in collection
    const customConfig = {
      ...loaded,
      mode: 'freeform' as const,
      treeName: 'Bonsai Đêm Đèn Lồng',
      freeform: addFreeformSticker(
        { ...DEFAULT_FREEFORM_DESIGN, stickers: [] },
        'lantern',
        105,
        110,
        1.1
      ),
    };
    saveCustomTreeConfig(uid, customConfig);
    const col = saveTreeToCollection(uid, customConfig);
    expect(col).toHaveLength(1);
    const dupCol = duplicateSavedCustomTree(uid, col[0].id!);
    expect(dupCol).toHaveLength(2);
    expect(dupCol[0].id).not.toBe(col[0].id);
    expect(dupCol[0].freeform?.stickers).toHaveLength(1);
    expect(loadSavedCustomTrees(uid)).toHaveLength(2);

    // Plant custom tree into LivingGardenScene storage
    plantGardenTree(uid, {
      title: 'Tập trung cùng Bonsai Đêm Đèn Lồng',
      minutes: 50,
      species: 'lotus',
      customTree: customConfig,
    });
    const garden = loadFocusGarden(uid);
    expect(garden[0].customTree?.mode).toBe('freeform');
    expect(garden[0].customTree?.freeform?.stickers).toHaveLength(1);
  });
});
