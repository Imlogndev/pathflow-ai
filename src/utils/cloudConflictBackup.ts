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
  localBlockCount: number;
  remoteBlockCount: number;
  onlyInLocal: string[];
  onlyInRemote: string[];
  modifiedInBoth: string[];
}

const MAX_CONFLICT_BACKUPS = 5;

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

  return {
    localBlockCount: localData.timelineBlocks.length,
    remoteBlockCount: remoteData.timelineBlocks.length,
    onlyInLocal: onlyInLocal.slice(0, 4),
    onlyInRemote: onlyInRemote.slice(0, 4),
    modifiedInBoth: modifiedInBoth.slice(0, 4),
  };
}
