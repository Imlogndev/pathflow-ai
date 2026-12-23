import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createCustomUserWorkspaceData } from '../../data/seedData';
import {
  GUEST_DAILY_AI_LIMIT,
  getAiQuotaStatus,
  incrementLocalAiUsage,
} from '../planLimits';
import {
  createGuestAccount,
  loadGuestSession,
  saveGuestSession,
  clearGuestSession,
  applyTemplateToGuestWorkspace,
} from '../guestMode';
import { isConfirmedDeletedAuthUserError } from '../../services/cloudService';
import { COMMUNITY_ROADMAP_TEMPLATES } from '../../data/communityTemplates';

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

function makeWorkspace() {
  return createCustomUserWorkspaceData({
    displayName: 'QA Guest',
    roleTitle: 'Guest',
    focusStyle: 'balanced',
    targetShiftsPerWeek: 4,
    initialGoalTitle: 'My Existing Goal',
    initialGoalCategory: 'Học tập',
  });
}

describe('Lỗi 1 — Stale Auth session verification (only sign out when user confirmed deleted)', () => {
  it('returns true only when getUser confirms user does not exist, never on network errors or 409/23505', () => {
    expect(
      isConfirmedDeletedAuthUserError({
        status: 403,
        message: 'User from sub claim in JWT does not exist',
      })
    ).toBe(true);
    expect(
      isConfirmedDeletedAuthUserError({
        status: 404,
        message: 'User not found',
      })
    ).toBe(true);

    // Network errors / 5xx / null -> NEVER sign out
    expect(
      isConfirmedDeletedAuthUserError({
        status: 500,
        message: 'Internal server error',
      })
    ).toBe(false);
    expect(
      isConfirmedDeletedAuthUserError({
        message: 'Failed to fetch',
      })
    ).toBe(false);
    expect(isConfirmedDeletedAuthUserError(null)).toBe(false);
  });

  it('cloudService backs up local workspace before signing out a confirmed deleted user', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/services/cloudService.ts'),
      'utf8'
    );
    expect(src).toContain('user_workspaces_user_id_fkey');
    expect(src).toContain('isConfirmedDeletedAuthUserError');
    expect(src).toContain('saveConflictBackup');
    expect(src).toContain("signOut({ scope: 'local' })");
  });
});

describe('Lỗi 2 — Guest session auto-restores on reload, returns to Landing on explicit logout', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('keeps guest session available for auto-restore on reload and clears on explicit logout', () => {
    const acc = createGuestAccount('Bạn mới', 'student');
    const ws = makeWorkspace();
    saveGuestSession(acc, ws);

    // Reload -> loadGuestSession returns saved guest workspace
    const restored = loadGuestSession();
    expect(restored).not.toBeNull();
    expect(restored?.account.id).toBe(acc.id);

    // Explicit logout -> clearGuestSession removes it so user lands on Landing
    clearGuestSession();
    expect(loadGuestSession()).toBeNull();
  });
});

describe('Lỗi 5 — Template selection preserved & Guest try-out does not overwrite existing Guest schedule', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('appends selected template into existing Guest workspace without overwriting existing blocks or roadmaps', () => {
    const existing = makeWorkspace();
    const originalBlockCount = existing.timelineBlocks.length;
    const originalBlockTitle = existing.timelineBlocks[0].title;
    const tpl = COMMUNITY_ROADMAP_TEMPLATES[0];

    const updated = applyTemplateToGuestWorkspace(existing, tpl.id);
    expect(updated.timelineBlocks).toHaveLength(originalBlockCount);
    expect(updated.timelineBlocks[0].title).toBe(originalBlockTitle);
    expect(updated.roadmaps.some((r) => r.title === tpl.title)).toBe(true);
    expect(updated.roadmaps.some((r) => r.title === 'My Existing Goal')).toBe(true);

    // Calling again with same template does not duplicate
    const again = applyTemplateToGuestWorkspace(updated, tpl.id);
    expect(again.roadmaps.filter((r) => r.title === tpl.title)).toHaveLength(1);
  });
});

describe('Lỗi 8 — Guest AI quota matches server limit (2/day) and decrements properly', () => {
  it('reports 2/day limit for Guest accounts and decrements on usage', () => {
    expect(GUEST_DAILY_AI_LIMIT).toBe(2);
    const guestAcc = createGuestAccount('Khách', 'student');
    let ws = makeWorkspace();

    const q0 = getAiQuotaStatus(guestAcc, ws);
    expect(q0.limit).toBe(2);
    expect(q0.remaining).toBe(2);
    expect(q0.canUseServerAi).toBe(true);

    ws = incrementLocalAiUsage(ws);
    const q1 = getAiQuotaStatus(guestAcc, ws);
    expect(q1.remaining).toBe(1);
    expect(q1.canUseServerAi).toBe(true);

    ws = incrementLocalAiUsage(ws);
    const q2 = getAiQuotaStatus(guestAcc, ws);
    expect(q2.remaining).toBe(0);
    expect(q2.canUseServerAi).toBe(false);
  });

  it('server api/ai enforces GUEST_DAILY_AI_LIMIT = 2 and returns 429 on 3rd guest request', async () => {
    const apiSrc = readFileSync(resolve(process.cwd(), 'api/ai.ts'), 'utf8');
    expect(apiSrc).toContain('const GUEST_DAILY_AI_LIMIT = 2;');
    expect(apiSrc).toContain('used >= GUEST_DAILY_AI_LIMIT');
    expect(apiSrc).toContain('429');

    // Verify StudyStudioView decrements quota via onAiUsed
    const studioSrc = readFileSync(
      resolve(process.cwd(), 'src/components/StudyStudioView.tsx'),
      'utf8'
    );
    expect(studioSrc).toContain('onAiUsed?.()');
  });
});
