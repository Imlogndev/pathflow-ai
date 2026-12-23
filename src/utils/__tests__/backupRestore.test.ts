import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createCustomUserWorkspaceData } from '../../data/seedData';
import { parseBackupFileText } from '../storage';
import { loadConflictBackups, saveConflictBackup } from '../cloudConflictBackup';

function makeWorkspace() {
  return createCustomUserWorkspaceData({
    displayName: 'QA Backup',
    roleTitle: 'QA',
    focusStyle: 'balanced',
    targetShiftsPerWeek: 4,
    initialGoalTitle: 'QA Backup Goal',
    initialGoalCategory: 'Học tập',
  });
}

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

describe('Backup & Restore validation (parseBackupFileText)', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('rejects malformed non-JSON file with a clear Vietnamese error', () => {
    const current = makeWorkspace();
    const res = parseBackupFileText('{ not valid json', current);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('JSON');
    }
  });

  it('rejects valid JSON that is not a PathFlow backup', () => {
    const current = makeWorkspace();
    const res = parseBackupFileText(JSON.stringify({ hello: 'world' }), current);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('định dạng');
    }
  });

  it('accepts valid PathFlow backup JSON and preserves pre-restore snapshot when backed up', () => {
    const current = makeWorkspace();
    const backupSource = makeWorkspace();
    backupSource.timelineBlocks[0] = {
      ...backupSource.timelineBlocks[0],
      title: 'Restored Block Title',
    };

    const res = parseBackupFileText(JSON.stringify(backupSource), current);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.timelineBlocks[0].title).toBe('Restored Block Title');
      expect(res.summary.blockCount).toBe(backupSource.timelineBlocks.length);
      expect(res.summary.roadmapCount).toBe(backupSource.roadmaps.length);
    }

    saveConflictBackup('qa-user', {
      replacedSource: 'local',
      reason: 'before-json-restore',
      remoteUpdatedAt: null,
      data: current,
    });
    const backups = loadConflictBackups('qa-user');
    expect(backups).toHaveLength(1);
    expect(backups[0].reason).toBe('before-json-restore');
  });
});

describe('Backup/Restore UI placement', () => {
  it('removes Export/Import buttons from Sidebar and places Sao lưu dữ liệu in ProfileView', () => {
    const sidebarSrc = readFileSync(
      resolve(process.cwd(), 'src/components/Sidebar.tsx'),
      'utf8'
    );
    expect(sidebarSrc).not.toContain('onExportJson');
    expect(sidebarSrc).not.toContain('onImportJson');

    const profileSrc = readFileSync(
      resolve(process.cwd(), 'src/components/ProfileView.tsx'),
      'utf8'
    );
    expect(profileSrc).toContain('Sao lưu dữ liệu');
    expect(profileSrc).toContain('Tải bản sao lưu');
    expect(profileSrc).toContain('Khôi phục từ file');
    expect(profileSrc).toContain('saved-local-backups-list');
    expect(profileSrc).toContain('Khôi phục bản này');

    // Friends always visible in Sidebar + Guest button is Đăng nhập + Admin separated at bottom
    expect(sidebarSrc).toContain('sidebar-friends-btn');
    expect(sidebarSrc).toContain('sidebar-guest-signin-btn');
    expect(sidebarSrc).toContain('sidebar-admin-btn');

    // Mobile Friends button at top of OverviewView
    const overviewSrc = readFileSync(
      resolve(process.cwd(), 'src/components/OverviewView.tsx'),
      'utf8'
    );
    expect(overviewSrc).toContain('mobile-friends-btn');

    // AuthScreen hides Google button & yellow panel when Google provider is disabled
    const authSrc = readFileSync(
      resolve(process.cwd(), 'src/components/AuthScreen.tsx'),
      'utf8'
    );
    expect(authSrc).not.toContain('Chờ kích hoạt');
    expect(authSrc).not.toContain('showGoogleSetupPanel');
    expect(authSrc).toContain('googleStatus.checked && googleStatus.enabled');
  });
});
