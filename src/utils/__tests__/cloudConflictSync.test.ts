import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createCustomUserWorkspaceData } from '../../data/seedData';

function makeTestWorkspace() {
  return createCustomUserWorkspaceData({
    displayName: 'QA User',
    roleTitle: 'QA',
    focusStyle: 'balanced',
    targetShiftsPerWeek: 4,
    initialGoalTitle: 'QA Goal',
    initialGoalCategory: 'Học tập',
  });
}
import {
  MAX_CONFLICT_BACKUPS,
  areWorkspacesIdentical,
  canonicalStableStringify,
  decideDirtyBootAction,
  loadCloudDirtyFlag,
  loadCloudLastSyncedAt,
  loadConflictBackups,
  saveCloudDirtyFlag,
  saveCloudLastSyncedAt,
  saveConflictBackup,
  summarizeWorkspaceDiff,
} from '../cloudConflictBackup';
import { canSafeAutoPullCloud } from '../../hooks/useCloudWorkspaceSync';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  vi.stubGlobal('localStorage', mockStorage);
}

describe('Cloud conflict backup & diff utilities', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('saves a backup copy of the replaced workspace and caps history at 5 entries', () => {
    const base = makeTestWorkspace();
    for (let i = 1; i <= 7; i++) {
      saveConflictBackup('user-1', {
        replacedSource: i % 2 === 0 ? 'remote' : 'local',
        reason: `conflict-${i}`,
        remoteUpdatedAt: `2026-12-23T10:00:0${i}.000Z`,
        data: base,
      });
    }

    const backups = loadConflictBackups('user-1');
    expect(backups).toHaveLength(5);
    expect(backups[0].reason).toBe('conflict-7');
    expect(backups[4].reason).toBe('conflict-3');
    expect(backups[0].data.timelineBlocks.length).toBe(base.timelineBlocks.length);
  });

  it('summarizes differences when two tabs edit different tasks or the same task', () => {
    const base = makeTestWorkspace();
    const local = structuredClone(base);
    const remote = structuredClone(base);

    // Edit same task in both tabs
    local.timelineBlocks[0] = { ...local.timelineBlocks[0], title: 'Edited Local' };
    remote.timelineBlocks[0] = { ...remote.timelineBlocks[0], title: 'Edited Remote' };

    // Add a new task only in local, and another only in remote
    local.timelineBlocks.push({
      ...base.timelineBlocks[0],
      id: 'local-only-1',
      title: 'Local Only Task',
    });
    remote.timelineBlocks.push({
      ...base.timelineBlocks[0],
      id: 'remote-only-1',
      title: 'Remote Only Task',
    });

    const diff = summarizeWorkspaceDiff(local, remote);
    expect(diff.localBlockCount).toBe(local.timelineBlocks.length);
    expect(diff.remoteBlockCount).toBe(remote.timelineBlocks.length);
    expect(diff.modifiedInBoth).toContain('Edited Local');
    expect(diff.onlyInLocal).toContain('Local Only Task');
    expect(diff.onlyInRemote).toContain('Remote Only Task');
  });
});

describe('Conditional Cloud workspace save contract', () => {
  it('saveCloudWorkspace does not use unconditional upsert on user_workspaces', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/services/cloudService.ts'),
      'utf8'
    );
    const fnStart = src.indexOf('export async function saveCloudWorkspace(');
    const fnEnd = src.indexOf('export async function uploadStudyFileToCloud(');
    expect(fnStart).toBeGreaterThan(-1);
    expect(fnEnd).toBeGreaterThan(fnStart);

    const fnBody = src.slice(fnStart, fnEnd);
    expect(fnBody).not.toContain('.upsert(');
    expect(fnBody).toContain(".eq('updated_at'");
    expect(fnBody).toContain(".select('updated_at')");
  });

  it('returns saved with new updatedAt when expectedUpdatedAt matches, and conflict when 0 rows updated', async () => {
    const base = makeTestWorkspace();
    const updateSelectMock = vi.fn();
    const maybeSingleMock = vi.fn();

    vi.resetModules();
    vi.doMock('../../services/supabaseClient', () => ({
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'anon',
      isSupabaseConfigured: true,
      supabase: {
        from: () => ({
          update: () => ({
            eq: () => ({
              eq: () => ({
                select: updateSelectMock,
              }),
            }),
          }),
          select: () => ({
            eq: () => ({
              maybeSingle: maybeSingleMock,
            }),
          }),
        }),
      },
    }));

    const { saveCloudWorkspace } = await import('../../services/cloudService');
    const account = {
      id: 'user-qa-1',
      username: 'qa_test',
      displayName: 'QA',
      roleTitle: 'QA',
      passwordHash: 'cloud_auth',
      avatarColor: 'indigo' as const,
      role: 'user' as const,
      planTier: 'free' as const,
      createdAt: '2026-12-23T00:00:00.000Z',
    };

    // 1. Matching version -> saved with strictly newer updated_at
    updateSelectMock.mockResolvedValueOnce({
      data: [{ updated_at: '2026-12-23T10:00:02.000Z' }],
      error: null,
    });
    const okRes = await saveCloudWorkspace(account, base, {
      expectedUpdatedAt: '2026-12-23T10:00:01.000Z',
    });
    expect(okRes.status).toBe('saved');
    if (okRes.status === 'saved') {
      expect(okRes.updatedAt).toBe('2026-12-23T10:00:02.000Z');
      expect(okRes.updatedAt).not.toBe('2026-12-23T10:00:01.000Z');
    }

    // 2. Stale version -> 0 rows updated -> conflict with remote snapshot
    const remoteData = structuredClone(base);
    remoteData.timelineBlocks[0] = {
      ...remoteData.timelineBlocks[0],
      title: 'Newer Remote Title',
    };
    updateSelectMock.mockResolvedValueOnce({
      data: [],
      error: null,
    });
    maybeSingleMock.mockResolvedValueOnce({
      data: {
        user_id: account.id,
        username: account.username,
        display_name: account.displayName,
        role_title: account.roleTitle,
        avatar_color: account.avatarColor,
        role: 'user',
        plan_tier: 'free',
        data: remoteData,
        created_at: account.createdAt,
        updated_at: '2026-12-23T10:00:05.000Z',
      },
      error: null,
    });

    const conflictRes = await saveCloudWorkspace(account, base, {
      expectedUpdatedAt: '2026-12-23T10:00:01.000Z',
    });
    expect(conflictRes.status).toBe('conflict');
    if (conflictRes.status === 'conflict') {
      expect(conflictRes.remoteUpdatedAt).toBe('2026-12-23T10:00:05.000Z');
      expect(conflictRes.remoteData.timelineBlocks[0].title).toBe('Newer Remote Title');
    }

    // 3. Offline network error followed by online reconnect against a newer remote version -> conflict (never overwrites)
    updateSelectMock.mockResolvedValueOnce({
      data: null,
      error: { message: 'Failed to fetch (offline)' },
    });
    const offlineRes = await saveCloudWorkspace(account, base, {
      expectedUpdatedAt: '2026-12-23T10:00:01.000Z',
    });
    expect(offlineRes.status).toBe('error');

    // Reconnect flush retries with the same stale expectedUpdatedAt -> 0 rows updated -> conflict
    updateSelectMock.mockResolvedValueOnce({
      data: [],
      error: null,
    });
    maybeSingleMock.mockResolvedValueOnce({
      data: {
        user_id: account.id,
        username: account.username,
        display_name: account.displayName,
        role_title: account.roleTitle,
        avatar_color: account.avatarColor,
        role: 'user',
        plan_tier: 'free',
        data: remoteData,
        created_at: account.createdAt,
        updated_at: '2026-12-23T10:00:09.000Z',
      },
      error: null,
    });
    const reconnectRes = await saveCloudWorkspace(account, base, {
      expectedUpdatedAt: '2026-12-23T10:00:01.000Z',
    });
    expect(reconnectRes.status).toBe('conflict');
    if (reconnectRes.status === 'conflict') {
      expect(reconnectRes.remoteUpdatedAt).toBe('2026-12-23T10:00:09.000Z');
    }

    vi.doUnmock('../../services/supabaseClient');
  });

  it('compares full workspace canonically regardless of key order, catches unknown fields, and reports changedSections', () => {
    const a = makeTestWorkspace();
    const b = JSON.parse(JSON.stringify(a)) as typeof a;
    // Reorder all keys in top-level and nested object -> still identical
    const reorderedEntries = Object.keys(b)
      .reverse()
      .map((k) => [k, (b as unknown as Record<string, unknown>)[k]]);
    const reorderedB = Object.fromEntries(reorderedEntries) as typeof b;
    reorderedB.aiSettings = {
      model: b.aiSettings.model,
      geminiApiKey: 'local_only_key_ignored',
    };

    expect(canonicalStableStringify({ b: 1, a: 2 })).toBe(canonicalStableStringify({ a: 2, b: 1 }));
    expect(areWorkspacesIdentical(a, reorderedB)).toBe(true);

    // Unknown extra field differs -> NOT identical, and modal still gets a fallback description
    const withUnknown = { ...(JSON.parse(JSON.stringify(a)) as typeof a), futureFeatureFlag: true } as unknown as typeof a;
    const diffUnknown = summarizeWorkspaceDiff(a, withUnknown);
    expect(diffUnknown.isIdentical).toBe(false);
    expect(diffUnknown.changedSections.length).toBeGreaterThan(0);

    // Theme + pet difference -> explicitly listed in changedSections
    const themePetDiff = JSON.parse(JSON.stringify(a)) as typeof a;
    themePetDiff.theme = themePetDiff.theme === 'dark' ? 'light' : 'dark';
    themePetDiff.profile = {
      ...themePetDiff.profile,
      companionPet: {
        petId: 'lofi-cat',
        customName: 'Bông',
        tone: 'funny',
        sourceMode: 'mixed',
        showBubble: true,
        customQuotes: [],
        feedCount: 3,
      },
    };
    const summary = summarizeWorkspaceDiff(a, themePetDiff);
    expect(summary.isIdentical).toBe(false);
    expect(summary.changedSections.some((s) => s.includes('Giao diện'))).toBe(true);
    expect(summary.changedSections.some((s) => s.includes('Thú đồng hành'))).toBe(true);
  });

  it('persists dirty flag across reloads, enforces strict auto-pull guards, and bounds backup count', () => {
    const uid = 'qa_dirty_user';
    saveCloudDirtyFlag(uid, true);
    expect(loadCloudDirtyFlag(uid)).toBe(true);
    saveCloudDirtyFlag(uid, false);
    expect(loadCloudDirtyFlag(uid)).toBe(false);

    const baseGuard = {
      isCloud: true,
      isOnline: true,
      hasUnsavedDirty: false,
      hasPendingDebounce: false,
      hasPendingSync: false,
      syncStatus: 'saved' as const,
      conflictActive: false,
      isEditingForm: false,
    };
    expect(canSafeAutoPullCloud(baseGuard)).toBe(true);
    expect(canSafeAutoPullCloud({ ...baseGuard, isOnline: false })).toBe(false);
    expect(canSafeAutoPullCloud({ ...baseGuard, hasUnsavedDirty: true })).toBe(false);
    expect(canSafeAutoPullCloud({ ...baseGuard, hasPendingDebounce: true })).toBe(false);
    expect(canSafeAutoPullCloud({ ...baseGuard, hasPendingSync: true })).toBe(false);
    expect(canSafeAutoPullCloud({ ...baseGuard, syncStatus: 'saving' })).toBe(false);
    expect(canSafeAutoPullCloud({ ...baseGuard, syncStatus: 'error' })).toBe(false);
    expect(canSafeAutoPullCloud({ ...baseGuard, isEditingForm: true })).toBe(false);

    // Backup storage stays strictly capped at MAX_CONFLICT_BACKUPS (5)
    const sample = makeTestWorkspace();
    for (let i = 0; i < MAX_CONFLICT_BACKUPS + 3; i++) {
      saveConflictBackup(uid, {
        replacedSource: 'local',
        reason: `auto-refresh-${i}`,
        remoteUpdatedAt: null,
        data: sample,
      });
    }
    expect(loadConflictBackups(uid).length).toBe(MAX_CONFLICT_BACKUPS);
  });

  it('decides dirty-boot recovery strictly: auto-push only when Cloud unchanged and persistedLastSyncedAt exists', () => {
    const uid = 'qa_boot_recovery';
    const remote = makeTestWorkspace();
    const localEdited = JSON.parse(JSON.stringify(remote)) as typeof remote;
    localEdited.timelineBlocks.push({
      ...remote.timelineBlocks[0],
      id: 'blk_local_f5_only',
      title: 'Task F5 Unsaved',
    });

    // Persisted lastSyncedAt round-trip
    saveCloudLastSyncedAt(uid, '2026-12-24T06:00:00.000Z');
    expect(loadCloudLastSyncedAt(uid)).toBe('2026-12-24T06:00:00.000Z');

    // Case 1: Edit -> F5 immediately while Cloud has NOT changed -> auto_push_local (no popup)
    expect(
      decideDirtyBootAction({
        localData: localEdited,
        remoteData: remote,
        persistedLastSyncedAt: loadCloudLastSyncedAt(uid),
        remoteUpdatedAt: '2026-12-24T06:00:00.000Z',
      })
    ).toBe('auto_push_local');

    // Case 2: Edit -> F5 while another device already saved to Cloud -> ask_conflict (MUST ask)
    expect(
      decideDirtyBootAction({
        localData: localEdited,
        remoteData: remote,
        persistedLastSyncedAt: loadCloudLastSyncedAt(uid),
        remoteUpdatedAt: '2026-12-24T06:01:00.000Z',
      })
    ).toBe('ask_conflict');

    // Case 3: Missing persistedLastSyncedAt -> ask_conflict (NEVER auto-overwrite without baseline)
    saveCloudLastSyncedAt(uid, null);
    expect(loadCloudLastSyncedAt(uid)).toBeNull();
    expect(
      decideDirtyBootAction({
        localData: localEdited,
        remoteData: remote,
        persistedLastSyncedAt: null,
        remoteUpdatedAt: '2026-12-24T06:00:00.000Z',
      })
    ).toBe('ask_conflict');

    // Case 4: Both sides canonically identical -> identical_clear_dirty
    expect(
      decideDirtyBootAction({
        localData: JSON.parse(JSON.stringify(remote)),
        remoteData: remote,
        persistedLastSyncedAt: null,
        remoteUpdatedAt: '2026-12-24T06:00:00.000Z',
      })
    ).toBe('identical_clear_dirty');
  });
});
