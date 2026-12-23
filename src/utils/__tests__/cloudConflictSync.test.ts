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
  loadConflictBackups,
  saveConflictBackup,
  summarizeWorkspaceDiff,
} from '../cloudConflictBackup';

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
});
