import { AppData } from '../types';

export interface ConflictBackupEntry {
  id: string;
  createdAt: string;
  userId: string;
  replacedSource: 'local' | 'remote';
  reason: string;
  remoteUpdatedAt: string | null;
  data: AppData;
}

export interface WorkspaceDiffSummary {
  isIdentical: boolean;
  localBlockCount: number;
  remoteBlockCount: number;
  onlyInLocal: string[];
  onlyInRemote: string[];
  modifiedInBoth: string[];
  changedSections: string[];
}

export const MAX_CONFLICT_BACKUPS = 5;

const DIRTY_FLAG_PREFIX = 'pathflow_cloud_dirty_v1_';
const LAST_SYNCED_AT_PREFIX = 'pathflow_cloud_last_synced_v1_';

export function loadCloudDirtyFlag(userId: string): boolean {
  if (typeof localStorage === 'undefined' || !userId) return false;
  try {
    return localStorage.getItem(`${DIRTY_FLAG_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

export function saveCloudDirtyFlag(userId: string, dirty: boolean): void {
  if (typeof localStorage === 'undefined' || !userId) return;
  try {
    if (dirty) {
      localStorage.setItem(`${DIRTY_FLAG_PREFIX}${userId}`, '1');
    } else {
      localStorage.removeItem(`${DIRTY_FLAG_PREFIX}${userId}`);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadCloudLastSyncedAt(userId: string): string | null {
  if (typeof localStorage === 'undefined' || !userId) return null;
  try {
    const val = localStorage.getItem(`${LAST_SYNCED_AT_PREFIX}${userId}`);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function saveCloudLastSyncedAt(userId: string, updatedAt: string | null): void {
  if (typeof localStorage === 'undefined' || !userId) return;
  try {
    if (updatedAt && updatedAt.trim()) {
      localStorage.setItem(`${LAST_SYNCED_AT_PREFIX}${userId}`, updatedAt.trim());
    } else {
      localStorage.removeItem(`${LAST_SYNCED_AT_PREFIX}${userId}`);
    }
  } catch {
    // ignore storage quota errors
  }
}

export type DirtyBootDecision =
  | 'identical_clear_dirty'
  | 'auto_push_local'
  | 'ask_conflict';

/**
 * Decide what to do on boot/reload when the device still has a persisted dirty flag:
 * - If local and Cloud are canonically identical -> clear dirty flag silently.
 * - If we have a persisted lastSyncedAt AND Cloud's updated_at still matches it -> Cloud did NOT change, safe to auto-push local edits.
 * - Otherwise (Cloud changed OR persisted lastSyncedAt is missing) -> MUST ask user via CloudConflictModal, never auto-overwrite.
 */
export function decideDirtyBootAction(params: {
  localData: AppData;
  remoteData: AppData;
  persistedLastSyncedAt: string | null;
  remoteUpdatedAt: string | null;
}): DirtyBootDecision {
  if (areWorkspacesIdentical(params.localData, params.remoteData)) {
    return 'identical_clear_dirty';
  }
  if (
    params.persistedLastSyncedAt &&
    params.remoteUpdatedAt &&
    params.persistedLastSyncedAt === params.remoteUpdatedAt
  ) {
    return 'auto_push_local';
  }
  return 'ask_conflict';
}

/**
 * Recursively serializes any JSON value with sorted object keys so two semantically
 * identical objects always produce the exact same string (regardless of key order).
 * Unknown/extra fields are included — any difference anywhere yields a different string.
 */
export function canonicalStableStringify(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStableStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${canonicalStableStringify(obj[k])}`)
    .join(',')}}`;
}

function normalizeWorkspaceForCompare(data: AppData): unknown {
  return {
    ...data,
    // Cloud intentionally strips personal geminiApiKey before saving
    aiSettings: data.aiSettings
      ? { ...data.aiSettings, geminiApiKey: '' }
      : { geminiApiKey: '', model: 'gemini-3.8-flash' },
  };
}

export function areWorkspacesIdentical(localData: AppData, remoteData: AppData): boolean {
  return (
    canonicalStableStringify(normalizeWorkspaceForCompare(localData)) ===
    canonicalStableStringify(normalizeWorkspaceForCompare(remoteData))
  );
}

function backupStorageKey(userId: string): string {
  return `pathflow_conflict_backups_v1_${userId}`;
}

export function loadConflictBackups(userId: string): ConflictBackupEntry[] {
  if (typeof localStorage === 'undefined' || !userId) return [];
  try {
    const raw = localStorage.getItem(backupStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ConflictBackupEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveConflictBackup(
  userId: string,
  input: {
    replacedSource: 'local' | 'remote';
    reason: string;
    remoteUpdatedAt: string | null;
    data: AppData;
  }
): ConflictBackupEntry | null {
  if (typeof localStorage === 'undefined' || !userId) return null;
  const entry: ConflictBackupEntry = {
    id: `cb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    userId,
    replacedSource: input.replacedSource,
    reason: input.reason,
    remoteUpdatedAt: input.remoteUpdatedAt,
    data: input.data,
  };
  try {
    const existing = loadConflictBackups(userId);
    const next = [entry, ...existing].slice(0, MAX_CONFLICT_BACKUPS);
    localStorage.setItem(backupStorageKey(userId), JSON.stringify(next));
    return entry;
  } catch {
    // Retry keeping only the newest backup if localStorage quota is tight
    try {
      localStorage.setItem(backupStorageKey(userId), JSON.stringify([entry]));
      return entry;
    } catch {
      return null;
    }
  }
}

export function downloadBackupSnapshot(entry: {
  label: string;
  data: AppData;
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const blob = new Blob([JSON.stringify(entry.data, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pathflow-backup-${entry.label}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    // ignore download errors
  }
}

export function summarizeWorkspaceDiff(
  localData: AppData,
  remoteData: AppData
): WorkspaceDiffSummary {
  const localMap = new Map(localData.timelineBlocks.map((b) => [b.id, b]));
  const remoteMap = new Map(remoteData.timelineBlocks.map((b) => [b.id, b]));

  const onlyInLocal: string[] = [];
  const onlyInRemote: string[] = [];
  const modifiedInBoth: string[] = [];

  for (const [id, lb] of localMap.entries()) {
    const rb = remoteMap.get(id);
    if (!rb) {
      onlyInLocal.push(lb.title);
    } else if (
      lb.title !== rb.title ||
      lb.date !== rb.date ||
      lb.startMinute !== rb.startMinute ||
      lb.durationMinutes !== rb.durationMinutes ||
      lb.completed !== rb.completed
    ) {
      modifiedInBoth.push(lb.title);
    }
  }

  for (const [id, rb] of remoteMap.entries()) {
    if (!localMap.has(id)) {
      onlyInRemote.push(rb.title);
    }
  }

  const isIdentical = areWorkspacesIdentical(localData, remoteData);
  const changedSections: string[] = [];

  if (onlyInLocal.length > 0 || onlyInRemote.length > 0 || modifiedInBoth.length > 0) {
    const parts: string[] = [];
    if (onlyInLocal.length > 0) parts.push(`+${onlyInLocal.length} việc trên máy`);
    if (onlyInRemote.length > 0) parts.push(`+${onlyInRemote.length} việc trên Cloud`);
    if (modifiedInBoth.length > 0) parts.push(`${modifiedInBoth.length} việc đổi giờ/trạng thái`);
    changedSections.push(`Lịch học (${parts.join(', ')})`);
  }

  if (canonicalStableStringify(localData.roadmaps) !== canonicalStableStringify(remoteData.roadmaps)) {
    changedSections.push(
      localData.roadmaps.length !== remoteData.roadmaps.length
        ? `Lộ trình & bài học (${localData.roadmaps.length} vs ${remoteData.roadmaps.length} lộ trình)`
        : 'Lộ trình & bài học'
    );
  }

  if (
    canonicalStableStringify(localData.profile.companionPet) !==
    canonicalStableStringify(remoteData.profile.companionPet)
  ) {
    const lp = localData.profile.companionPet;
    const rp = remoteData.profile.companionPet;
    changedSections.push(
      `Thú đồng hành (${lp?.customName || 'Mèo Cam'} · ${lp?.feedCount ?? 0} lần ăn vs ${rp?.customName || 'Mèo Cam'} · ${rp?.feedCount ?? 0} lần ăn)`
    );
  }

  const localProfileWithoutPet = { ...localData.profile, companionPet: undefined };
  const remoteProfileWithoutPet = { ...remoteData.profile, companionPet: undefined };
  if (
    canonicalStableStringify(localProfileWithoutPet) !==
    canonicalStableStringify(remoteProfileWithoutPet)
  ) {
    changedSections.push('Hồ sơ & cài đặt cá nhân');
  }

  if (localData.theme !== remoteData.theme) {
    changedSections.push(
      `Giao diện (${localData.theme === 'dark' ? 'Tối' : 'Sáng'} vs ${remoteData.theme === 'dark' ? 'Tối' : 'Sáng'})`
    );
  }

  if (canonicalStableStringify(localData.rewards) !== canonicalStableStringify(remoteData.rewards)) {
    const lp = localData.rewards?.points ?? 0;
    const rp = remoteData.rewards?.points ?? 0;
    changedSections.push(
      lp !== rp ? `Điểm thưởng & chuỗi (${lp}đ vs ${rp}đ)` : 'Điểm thưởng & chuỗi'
    );
  }

  if (canonicalStableStringify(localData.aiUsage) !== canonicalStableStringify(remoteData.aiUsage)) {
    changedSections.push(
      `Lượt AI hôm nay (${localData.aiUsage?.count ?? 0} vs ${remoteData.aiUsage?.count ?? 0})`
    );
  }

  if (
    canonicalStableStringify(localData.syncedExtras) !==
    canonicalStableStringify(remoteData.syncedExtras)
  ) {
    const lt = Array.isArray(localData.syncedExtras?.gardenTrees)
      ? localData.syncedExtras!.gardenTrees.length
      : 0;
    const rt = Array.isArray(remoteData.syncedExtras?.gardenTrees)
      ? remoteData.syncedExtras!.gardenTrees.length
      : 0;
    changedSections.push(
      lt !== rt ? `Đảo Cây & vật phẩm (${lt} vs ${rt} cây)` : 'Đảo Cây & cài đặt giao diện'
    );
  }

  if (
    canonicalStableStringify(localData.aiMessages) !==
    canonicalStableStringify(remoteData.aiMessages)
  ) {
    changedSections.push('Lịch sử trò chuyện AI');
  }

  if (!isIdentical && changedSections.length === 0) {
    changedSections.push('Một số trường dữ liệu khác trong workspace');
  }

  return {
    isIdentical,
    localBlockCount: localData.timelineBlocks.length,
    remoteBlockCount: remoteData.timelineBlocks.length,
    onlyInLocal: onlyInLocal.slice(0, 4),
    onlyInRemote: onlyInRemote.slice(0, 4),
    modifiedInBoth: modifiedInBoth.slice(0, 4),
    changedSections,
  };
}
