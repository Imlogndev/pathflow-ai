import { useCallback, useEffect, useRef, useState } from 'react';
import { AppData, UserAccount } from '../types';
import { saveAccountWorkspace } from '../utils/accounts';
import { isGuestAccount, saveGuestSession } from '../utils/guestMode';
import {
  CloudSaveResult,
  fetchCloudWorkspaceIfNewer,
  saveCloudWorkspace,
} from '../services/cloudService';
import {
  areWorkspacesIdentical,
  loadCloudDirtyFlag,
  saveCloudDirtyFlag,
  saveCloudLastSyncedAt,
  saveConflictBackup,
} from '../utils/cloudConflictBackup';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

export interface CloudSyncConflict {
  localData: AppData;
  remoteData: AppData;
  remoteAccount: UserAccount;
  remoteUpdatedAt: string | null;
  detectedAt: string;
}

export function isUserEditingInForm(): boolean {
  if (typeof document === 'undefined') return false;
  if (document.querySelector('[role="dialog"][aria-modal="true"]')) return true;
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName?.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function canSafeAutoPullCloud(state: {
  isCloud: boolean;
  isOnline: boolean;
  hasUnsavedDirty: boolean;
  hasPendingDebounce: boolean;
  hasPendingSync: boolean;
  syncStatus: SyncStatus;
  conflictActive: boolean;
  isEditingForm: boolean;
}): boolean {
  if (!state.isCloud || !state.isOnline) return false;
  if (state.hasUnsavedDirty || state.hasPendingDebounce || state.hasPendingSync) return false;
  if (state.conflictActive) return false;
  if (
    state.syncStatus === 'saving' ||
    state.syncStatus === 'error' ||
    state.syncStatus === 'conflict'
  ) {
    return false;
  }
  if (state.isEditingForm) return false;
  return true;
}

export function useCloudWorkspaceSync(params: {
  activeAccount: UserAccount | null;
  data: AppData | null;
  isCloud: boolean;
  onOnlineSynced: () => void;
  onApplyRemoteData: (remoteData: AppData, remoteAccount: UserAccount) => void;
  onConflictResolved?: (message: string) => void;
}) {
  const {
    activeAccount,
    data,
    isCloud,
    onOnlineSynced,
    onApplyRemoteData,
    onConflictResolved,
  } = params;

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [conflictState, setConflictState] = useState<CloudSyncConflict | null>(null);
  const [resolvingConflict, setResolvingConflict] = useState(false);

  const skipNextCloudSaveRef = useRef<boolean>(false);
  const saveSeqRef = useRef<number>(0);
  const localEditVersionRef = useRef<number>(0);
  const lastSyncedUpdatedAtRef = useRef<string | null>(null);
  const conflictActiveRef = useRef<boolean>(false);
  const dirtyRef = useRef<boolean>(false);
  const syncStatusRef = useRef<SyncStatus>('idle');
  const pendingCloudSyncRef = useRef<{ account: UserAccount; data: AppData } | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoCheckAtRef = useRef<number>(0);
  const activeAccountRef = useRef<UserAccount | null>(activeAccount);
  const latestDataRef = useRef<AppData | null>(data);

  activeAccountRef.current = activeAccount;
  latestDataRef.current = data;
  syncStatusRef.current = syncStatus;

  const setCloudUpdatedAt = useCallback((updatedAt: string | null, userId?: string | null) => {
    lastSyncedUpdatedAtRef.current = updatedAt;
    const uid = userId ?? activeAccountRef.current?.id ?? null;
    if (uid && updatedAt) {
      saveCloudLastSyncedAt(uid, updatedAt);
    }
  }, []);

  const openExternalConflict = useCallback(
    (conflict: CloudSyncConflict) => {
      conflictActiveRef.current = true;
      dirtyRef.current = true;
      if (activeAccountRef.current && !isGuestAccount(activeAccountRef.current)) {
        saveCloudDirtyFlag(activeAccountRef.current.id, true);
      }
      setConflictState(conflict);
      setSyncStatus('conflict');
    },
    []
  );

  const executeCloudSave = useCallback(
    async (
      account: UserAccount,
      payload: AppData,
      overrideExpectedUpdatedAt?: string | null
    ): Promise<CloudSaveResult> => {
      const seq = ++saveSeqRef.current;
      setSyncStatus('saving');
      const expected =
        overrideExpectedUpdatedAt !== undefined
          ? overrideExpectedUpdatedAt
          : lastSyncedUpdatedAtRef.current;

      try {
        const res = await saveCloudWorkspace(account, payload, {
          expectedUpdatedAt: expected,
        });
        if (seq !== saveSeqRef.current) return res;

        if (res.status === 'saved') {
          lastSyncedUpdatedAtRef.current = res.updatedAt;
          saveCloudLastSyncedAt(account.id, res.updatedAt);
          pendingCloudSyncRef.current = null;
          dirtyRef.current = false;
          saveCloudDirtyFlag(account.id, false);
          conflictActiveRef.current = false;
          setConflictState(null);
          setSyncStatus('saved');
          try {
            localStorage.setItem(`pathflow_cloud_sync_ping_v1_${account.id}`, res.updatedAt);
          } catch {
            // ignore storage errors
          }
          return res;
        }

        if (res.status === 'conflict') {
          // Requirement 1: If canonical full-data comparison is identical, sync silently without popup!
          if (areWorkspacesIdentical(payload, res.remoteData)) {
            lastSyncedUpdatedAtRef.current = res.remoteUpdatedAt;
            if (res.remoteUpdatedAt) saveCloudLastSyncedAt(account.id, res.remoteUpdatedAt);
            pendingCloudSyncRef.current = null;
            dirtyRef.current = false;
            saveCloudDirtyFlag(account.id, false);
            conflictActiveRef.current = false;
            setConflictState(null);
            setSyncStatus('saved');
            return { status: 'saved', updatedAt: res.remoteUpdatedAt ?? new Date().toISOString() };
          }

          // Requirement 5: Both sides truly differ -> ask user, NEVER auto-merge!
          pendingCloudSyncRef.current = { account, data: payload };
          dirtyRef.current = true;
          saveCloudDirtyFlag(account.id, true);
          conflictActiveRef.current = true;
          setConflictState({
            localData: payload,
            remoteData: res.remoteData,
            remoteAccount: res.remoteAccount,
            remoteUpdatedAt: res.remoteUpdatedAt,
            detectedAt: new Date().toISOString(),
          });
          setSyncStatus('conflict');
          return res;
        }

        pendingCloudSyncRef.current = { account, data: payload };
        dirtyRef.current = true;
        saveCloudDirtyFlag(account.id, true);
        setSyncStatus('error');
        return res;
      } catch (err) {
        if (seq === saveSeqRef.current) {
          pendingCloudSyncRef.current = { account, data: payload };
          dirtyRef.current = true;
          saveCloudDirtyFlag(account.id, true);
          setSyncStatus('error');
        }
        return {
          status: 'error',
          message: err instanceof Error ? err.message : 'Lỗi kết nối Cloud.',
        };
      }
    },
    []
  );

  // Offline-first local cache + debounced conditional Cloud sync
  useEffect(() => {
    if (!activeAccount || !data) return;

    if (isGuestAccount(activeAccount)) {
      saveGuestSession(activeAccount, data);
      return;
    }
    saveAccountWorkspace(activeAccount.id, data);

    if (!isCloud) return;

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    // Mark dirty persistently BEFORE debounce so closing tab / reload / offline never loses unsaved state
    localEditVersionRef.current += 1;
    dirtyRef.current = true;
    saveCloudDirtyFlag(activeAccount.id, true);
    pendingCloudSyncRef.current = { account: activeAccount, data };

    // Never auto-overwrite while an unresolved conflict is waiting for user decision
    if (conflictActiveRef.current) {
      setConflictState((prev) => (prev ? { ...prev, localData: data } : prev));
      setSyncStatus('conflict');
      return;
    }

    setSyncStatus('saving');

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      void executeCloudSave(activeAccount, data);
    }, 700);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [activeAccount, data, isCloud, executeCloudSave]);

  // Flush pending sync on tab hide/close or network reconnect; safe auto-pull on focus ONLY when clean
  useEffect(() => {
    if (!isCloud) return;

    const flushNow = (notifyOnSuccess: boolean) => {
      if (conflictActiveRef.current) return;
      const pending = pendingCloudSyncRef.current;
      if (!pending) return;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      void executeCloudSave(pending.account, pending.data).then((res) => {
        if (res.status === 'saved' && notifyOnSuccess) onOnlineSynced();
      });
    };

    const trySafeAutoPull = async (forceCheck = false) => {
      const account = activeAccountRef.current;
      const currentData = latestDataRef.current;
      if (!account || !currentData || isGuestAccount(account)) return;

      const now = Date.now();
      if (!forceCheck && now - lastAutoCheckAtRef.current < 4000) return;

      const safeBefore = canSafeAutoPullCloud({
        isCloud,
        isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
        hasUnsavedDirty: dirtyRef.current || loadCloudDirtyFlag(account.id),
        hasPendingDebounce: debounceTimerRef.current !== null,
        hasPendingSync: pendingCloudSyncRef.current !== null,
        syncStatus: syncStatusRef.current,
        conflictActive: conflictActiveRef.current,
        isEditingForm: isUserEditingInForm(),
      });
      if (!safeBefore) return;

      lastAutoCheckAtRef.current = now;
      const editVersionBefore = localEditVersionRef.current;
      const knownAt = lastSyncedUpdatedAtRef.current;

      const remote = await fetchCloudWorkspaceIfNewer(account, knownAt);
      if (!remote.hasUpdate) return;

      // Requirement 3: Cancel auto-pull immediately if user edited anything or opened a form mid-flight!
      const stillSafe =
        localEditVersionRef.current === editVersionBefore &&
        activeAccountRef.current?.id === account.id &&
        canSafeAutoPullCloud({
          isCloud,
          isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
          hasUnsavedDirty: dirtyRef.current || loadCloudDirtyFlag(account.id),
          hasPendingDebounce: debounceTimerRef.current !== null,
          hasPendingSync: pendingCloudSyncRef.current !== null,
          syncStatus: syncStatusRef.current,
          conflictActive: conflictActiveRef.current,
          isEditingForm: isUserEditingInForm(),
        });
      if (!stillSafe) return;

      // If identical content, just advance expectedUpdatedAt cleanly
      if (areWorkspacesIdentical(currentData, remote.remoteData)) {
        lastSyncedUpdatedAtRef.current = remote.remoteUpdatedAt;
        if (remote.remoteUpdatedAt) saveCloudLastSyncedAt(account.id, remote.remoteUpdatedAt);
        return;
      }

      // Requirement 4: Save bounded local backup BEFORE auto-replacing clean idle tab!
      saveConflictBackup(account.id, {
        replacedSource: 'local',
        reason: 'auto-refresh-idle-tab',
        remoteUpdatedAt: remote.remoteUpdatedAt,
        data: currentData,
      });
      lastSyncedUpdatedAtRef.current = remote.remoteUpdatedAt;
      if (remote.remoteUpdatedAt) saveCloudLastSyncedAt(account.id, remote.remoteUpdatedAt);
      skipNextCloudSaveRef.current = true;
      onApplyRemoteData(remote.remoteData, remote.remoteAccount);
      setSyncStatus('saved');
    };

    const handleOnline = () => flushNow(true);
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushNow(false);
      } else if (document.visibilityState === 'visible') {
        void trySafeAutoPull();
      }
    };
    const handleFocus = () => {
      void trySafeAutoPull(false);
    };
    const handleStorage = (e: StorageEvent) => {
      const account = activeAccountRef.current;
      if (!account || isGuestAccount(account)) return;
      if (e.key === `pathflow_cloud_sync_ping_v1_${account.id}` && e.newValue) {
        if (e.newValue !== lastSyncedUpdatedAtRef.current) {
          void trySafeAutoPull(true);
        }
      }
    };
    const handlePageHide = () => flushNow(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [isCloud, executeCloudSave, onOnlineSynced, onApplyRemoteData]);

  const resolveConflictUseRemote = useCallback(() => {
    if (!conflictState || !activeAccount) return;
    setResolvingConflict(true);
    saveConflictBackup(activeAccount.id, {
      replacedSource: 'local',
      reason: 'user-chose-remote',
      remoteUpdatedAt: conflictState.remoteUpdatedAt,
      data: conflictState.localData,
    });
    lastSyncedUpdatedAtRef.current = conflictState.remoteUpdatedAt;
    if (conflictState.remoteUpdatedAt) {
      saveCloudLastSyncedAt(activeAccount.id, conflictState.remoteUpdatedAt);
    }
    pendingCloudSyncRef.current = null;
    dirtyRef.current = false;
    saveCloudDirtyFlag(activeAccount.id, false);
    conflictActiveRef.current = false;
    skipNextCloudSaveRef.current = true;
    const { remoteData, remoteAccount } = conflictState;
    setConflictState(null);
    setSyncStatus('saved');
    setResolvingConflict(false);
    onApplyRemoteData(remoteData, remoteAccount);
    onConflictResolved?.(
      'Đã tải bản mới nhất từ Cloud (bản sao bản cũ trên máy đã được lưu dự phòng).'
    );
  }, [conflictState, activeAccount, onApplyRemoteData, onConflictResolved]);

  const resolveConflictKeepLocal = useCallback(async () => {
    if (!conflictState || !activeAccount) return;
    setResolvingConflict(true);
    saveConflictBackup(activeAccount.id, {
      replacedSource: 'remote',
      reason: 'user-kept-local',
      remoteUpdatedAt: conflictState.remoteUpdatedAt,
      data: conflictState.remoteData,
    });
    const res = await executeCloudSave(
      activeAccount,
      conflictState.localData,
      conflictState.remoteUpdatedAt
    );
    setResolvingConflict(false);
    if (res.status === 'saved') {
      onConflictResolved?.(
        'Đã giữ bản của bạn và cập nhật lên Cloud (bản sao bản Cloud cũ đã được lưu dự phòng).'
      );
    }
  }, [conflictState, activeAccount, executeCloudSave, onConflictResolved]);

  // Flush pending edits safely before logout & clear queue (conditional, never overwrites conflict)
  const flushAndResetBeforeLogout = useCallback(async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const pending = pendingCloudSyncRef.current;
    const expected = lastSyncedUpdatedAtRef.current;
    const hadConflict = conflictActiveRef.current;

    pendingCloudSyncRef.current = null;
    conflictActiveRef.current = false;
    lastSyncedUpdatedAtRef.current = null;
    dirtyRef.current = false;
    saveSeqRef.current += 1;
    setConflictState(null);

    if (isCloud && pending && !isGuestAccount(pending.account) && !hadConflict) {
      const res = await saveCloudWorkspace(pending.account, pending.data, {
        expectedUpdatedAt: expected,
      }).catch(() => null);
      if (res?.status === 'saved') {
        saveCloudLastSyncedAt(pending.account.id, res.updatedAt);
        saveCloudDirtyFlag(pending.account.id, false);
      }
    }
    setSyncStatus('idle');
  }, [isCloud]);

  return {
    syncStatus,
    setSyncStatus,
    conflictState,
    resolvingConflict,
    setCloudUpdatedAt,
    openExternalConflict,
    resolveConflictUseRemote,
    resolveConflictKeepLocal,
    skipNextCloudSaveRef,
    flushAndResetBeforeLogout,
  };
}
