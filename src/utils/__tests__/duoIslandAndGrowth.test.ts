import { describe, expect, it, beforeEach } from 'vitest';
import {
  createDuoIslandLocal,
  evaluateIslandMistState,
  extractIslandInviteCode,
  getDuoIslandLimits,
  joinDuoIslandLocal,
  plantTreeOnDuoIsland,
} from '../duoIsland';
import { resolveTreeGrowthVisuals } from '../freeformTree';

describe('Combo F1 (Co-op Duo Island) & U2 (5-Stage Growth) — TDD suite', () => {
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

  it('enforces Free (1 duo island, max 2 members) vs Pro/Admin (3 islands, max 5 members, decor)', () => {
    const free = getDuoIslandLimits(false, false);
    expect(free).toEqual({ maxIslands: 1, maxMembers: 2, canUseDecorations: false });

    const pro = getDuoIslandLimits(true, false);
    expect(pro).toEqual({ maxIslands: 3, maxMembers: 5, canUseDecorations: true });

    const admin = getDuoIslandLimits(false, true);
    expect(admin).toEqual({ maxIslands: 3, maxMembers: 5, canUseDecorations: true });
  });

  it('parses island invite codes from URLs and raw codes cleanly', () => {
    expect(extractIslandInviteCode('https://pathflower.vercel.app/?island=ISLAND-AB12CD')).toBe(
      'ISLAND-AB12CD'
    );
    expect(extractIslandInviteCode('island-xy99zz')).toBe('ISLAND-XY99ZZ');
    expect(extractIslandInviteCode('invalid')).toBeNull();
  });

  it('applies gentle mist when nobody studied today and clears mist + increments Duo Streak when any member plants', () => {
    const today = '2026-12-23';
    const yesterday = '2026-12-22';

    const created = createDuoIslandLocal({
      ownerId: 'u1',
      ownerName: 'Minh Anh',
      name: 'Đảo Đôi Ôn Thi',
      isPro: false,
      fullUnlock: false,
    });
    expect(created.ok).toBe(true);
    const island = created.island!;

    // Join 2nd member succeeds on Free
    const join2 = joinDuoIslandLocal(island.code, { id: 'u2', name: 'Hoàng Nam' });
    expect(join2.ok).toBe(true);
    expect(join2.island?.members).toHaveLength(2);

    // 3rd member blocked on Free (max 2)
    const join3 = joinDuoIslandLocal(island.code, { id: 'u3', name: 'Lan Chi' });
    expect(join3.ok).toBe(false);

    // Simulate yesterday's tree -> today has gentle mist (trees NOT killed)
    const prevState = {
      ...join2.island!,
      streakDays: 4,
      lastPlantedDate: yesterday,
      trees: [
        {
          id: 't_old',
          title: 'Ôn Giải tích',
          minutes: 50,
          species: 'lotus' as const,
          plantedAt: `${yesterday}T10:00:00Z`,
          plantedById: 'u1',
          plantedByName: 'Minh Anh',
        },
      ],
    };
    const mistBefore = evaluateIslandMistState(prevState, today);
    expect(mistBefore.hasMist).toBe(true);
    expect(prevState.trees).toHaveLength(1);

    // Partner u2 completes 1 Focus session today -> mist clears & Duo Streak increments to 5!
    const updated = plantTreeOnDuoIsland(
      prevState,
      {
        title: 'Luyện đề IELTS',
        minutes: 50,
        species: 'sakura',
        plantedById: 'u2',
        plantedByName: 'Hoàng Nam',
      },
      today
    );
    expect(updated.trees).toHaveLength(2);
    expect(updated.trees[0].plantedByName).toBe('Hoàng Nam');
    expect(updated.streakDays).toBe(5);
    expect(evaluateIslandMistState(updated, today).hasMist).toBe(false);
  });

  it('maps 0..100% focus progress cleanly to 5 visual tree growth stages', () => {
    const s1 = resolveTreeGrowthVisuals(10);
    expect(s1.stage).toBe(1);
    expect(s1.showCanopy).toBe(false);
    expect(s1.showStickers).toBe(false);

    const s2 = resolveTreeGrowthVisuals(30);
    expect(s2.stage).toBe(2);
    expect(s2.showCanopy).toBe(false);
    expect(s2.trunkScale).toBeGreaterThan(s1.trunkScale);

    const s3 = resolveTreeGrowthVisuals(60);
    expect(s3.stage).toBe(3);
    expect(s3.showCanopy).toBe(true);
    expect(s3.showGlow).toBe(false);

    const s4 = resolveTreeGrowthVisuals(85);
    expect(s4.stage).toBe(4);
    expect(s4.showGlow).toBe(true);
    expect(s4.showStickers).toBe(false);

    const s5 = resolveTreeGrowthVisuals(100);
    expect(s5.stage).toBe(5);
    expect(s5.showCanopy).toBe(true);
    expect(s5.showGlow).toBe(true);
    expect(s5.showStickers).toBe(true);
  });
});
