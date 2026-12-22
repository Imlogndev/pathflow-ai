import { useCallback, useEffect, useRef, useState } from 'react';
import { AppData, UserAccount } from '../types';
import { saveAccountWorkspace } from '../utils/accounts';
import { isGuestAccount, saveGuestSession } from '../utils/guestMode';
import { saveCloudWorkspace } from '../services/cloudService';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useCloudWorkspaceSync(params: {
  activeAccount: UserAccount | null;
  data: AppData | null;
  isCloud: boolean;
  onOnlineSynced: () => void;
}) {
  const { activeAccount, data, isCloud, onOnlineSynced } = params;
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');

  const skipNextCloudSaveRef = useRef<boolean>(false);
  const saveSeqRef = useRef<number>(0);
  const pendingCloudSyncRef = useRef<{ account: UserAccount; data: AppData } | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const executeCloudSave = useCallback((account: UserAccount, payload: AppData) => {
    const seq = ++saveSeqRef.current;
    setSyncStatus('saving');
    return saveCloudWorkspace(account, payload)
      .then((ok) => {
        // Ignore out-of-order response from an older request
        if (seq !== saveSeqRef.current) return ok;
        if (ok) {
          pendingCloudSyncRef.current = null;
          setSyncStatus('saved');
        } else {
          pendingCloudSyncRef.current = { account, data: payload };
          setSyncStatus('error');
        }
        return ok;
      })
      .catch(() => {
        if (seq === saveSeqRef.current) {
          pendingCloudSyncRef.current = { account, data: payload };
          setSyncStatus('error');
        }
        return false;
      });
  }, []);

  // Offline-first local cache + debounced Cloud sync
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

  // Flush pending sync on tab hide/close or network reconnect
  useEffect(() => {
    if (!isCloud) return;
    const flushNow = (notifyOnSuccess: boolean) => {
      const pending = pendingCloudSyncRef.current;
      if (!pending) return;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      void executeCloudSave(pending.account, pending.data).then((ok) => {
        if (ok && notifyOnSuccess) onOnlineSynced();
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

  // Flush pending edits safely before logout & clear queue so cross-account flush never happens
  const flushAndResetBeforeLogout = useCallback(async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const pending = pendingCloudSyncRef.current;
    pendingCloudSyncRef.current = null;
    saveSeqRef.current += 1;
    if (isCloud && pending && !isGuestAccount(pending.account)) {
      await saveCloudWorkspace(pending.account, pending.data).catch(() => false);
    }
    setSyncStatus('idle');
  }, [isCloud]);

  return {
    syncStatus,
    setSyncStatus,
    skipNextCloudSaveRef,
    flushAndResetBeforeLogout,
  };
}
