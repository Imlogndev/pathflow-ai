import { useCallback, useEffect, useRef, useState } from 'react';
import { AppData, UserAccount } from '../types';
import { saveAccountWorkspace } from '../utils/accounts';
import { isGuestAccount, saveGuestSession } from '../utils/guestMode';
import { CloudSaveResult, saveCloudWorkspace } from '../services/cloudService';
import { saveConflictBackup } from '../utils/cloudConflictBackup';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

export interface CloudSyncConflict {
  localData: AppData;
  remoteData: AppData;
  remoteAccount: UserAccount;
  remoteUpdatedAt: string | null;
  detectedAt: string;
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
  const lastSyncedUpdatedAtRef = useRef<string | null>(null);
  const conflictActiveRef = useRef<boolean>(false);
  const pendingCloudSyncRef = useRef<{ account: UserAccount; data: AppData } | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setCloudUpdatedAt = useCallback((updatedAt: string | null) => {
    lastSyncedUpdatedAtRef.current = updatedAt;
  }, []);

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
          pendingCloudSyncRef.current = null;
          conflictActiveRef.current = false;
          setConflictState(null);
          setSyncStatus('saved');
          return res;
        }

        if (res.status === 'conflict') {
          pendingCloudSyncRef.current = { account, data: payload };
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
        setSyncStatus('error');
        return res;
      } catch (err) {
        if (seq === saveSeqRef.current) {
          pendingCloudSyncRef.current = { account, data: payload };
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

  // Flush pending sync on tab hide/close or network reconnect (still conditional!)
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
    const handleOnline = () => flushNow(true);
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow(false);
    };
    const handlePageHide = () => flushNow(false);

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [isCloud, executeCloudSave, onOnlineSynced]);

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
    pendingCloudSyncRef.current = null;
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
    saveSeqRef.current += 1;
    setConflictState(null);

    if (isCloud && pending && !isGuestAccount(pending.account) && !hadConflict) {
      await saveCloudWorkspace(pending.account, pending.data, {
        expectedUpdatedAt: expected,
      }).catch(() => null);
    }
    setSyncStatus('idle');
  }, [isCloud]);

  return {
    syncStatus,
    setSyncStatus,
    conflictState,
    resolvingConflict,
    setCloudUpdatedAt,
    resolveConflictUseRemote,
    resolveConflictKeepLocal,
    skipNextCloudSaveRef,
    flushAndResetBeforeLogout,
  };
}
