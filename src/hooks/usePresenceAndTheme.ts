import { useCallback, useEffect, useRef, useState } from 'react';
import { AppData, SystemAnnouncement, UserAccount } from '../types';
import {
  AppThemeDefinition,
  applyAppThemeToDocument,
  BUILT_IN_THEMES,
  getSavedActiveThemeId,
  loadPinnedThemeIds,
  persistActiveThemeId,
  recordThemeUsage,
  resolveThemeById,
} from '../utils/themeEngine';
import {
  addFriendConnection,
  clearPendingFriendInvite,
  extractFriendInviteFromWindow,
  FriendConnection,
  GlobalPresenceHandle,
  loadFriendsList,
  OnlinePresencePeer,
  subscribeGlobalPresence,
} from '../services/friendsService';
import {
  loadUserPresenceStatus,
  saveUserPresenceStatus,
  subscribePresenceStatusChanges,
  UserPresenceStatus,
} from '../utils/presenceStatus';
import { fetchCloudAnnouncement } from '../services/cloudService';
import { loadLocalAnnouncement, shouldSubscribePresence } from '../utils/accounts';
import {
  registerNativeNotificationActionListener,
  syncNativeReminders,
  syncNativeStatusBar,
} from '../utils/nativeBridge';
import {
  AmbientOverlayMode,
  loadAmbientOverlayMode,
  runCircularThemeTransition,
  saveAmbientOverlayMode,
  ThemeTransitionOrigin,
} from '../utils/motionEffects';

export function usePresenceAndTheme(params: {
  activeAccount: UserAccount | null;
  data: AppData | null;
  setData: React.Dispatch<React.SetStateAction<AppData | null>>;
  isCloud: boolean;
  showToast: (text: string, type?: 'success' | 'error') => void;
  onOpenBlockFromNotification?: (blockId: string) => void;
  onOpenSrsFromNotification?: () => void;
}) {
  const {
    activeAccount,
    data,
    setData,
    isCloud,
    showToast,
    onOpenBlockFromNotification,
    onOpenSrsFromNotification,
  } = params;

  const [activeTheme, setActiveTheme] = useState<AppThemeDefinition>(() =>
    resolveThemeById(getSavedActiveThemeId())
  );
  const [ambientOverlayMode, setAmbientOverlayMode] = useState<AmbientOverlayMode>(() =>
    loadAmbientOverlayMode()
  );
  const [pinnedThemeIds, setPinnedThemeIds] = useState<string[]>(() => loadPinnedThemeIds());
  const [friends, setFriends] = useState<FriendConnection[]>([]);
  const [onlinePeers, setOnlinePeers] = useState<OnlinePresencePeer[]>([]);
  const [presenceStatus, setPresenceStatus] = useState<UserPresenceStatus>(() =>
    loadUserPresenceStatus(activeAccount?.id)
  );
  const [activeStudyRoom, setActiveStudyRoom] = useState<{
    roomCode: string;
    roomName: string;
  } | null>(null);
  const presenceHandleRef = useRef<GlobalPresenceHandle | null>(null);
  const presenceStatusRef = useRef<UserPresenceStatus>(presenceStatus);
  presenceStatusRef.current = presenceStatus;
  const activeStudyRoomRef = useRef(activeStudyRoom);
  activeStudyRoomRef.current = activeStudyRoom;
  const [announcement, setAnnouncement] = useState<SystemAnnouncement | null>(() =>
    isCloud ? null : loadLocalAnnouncement()
  );
  const [dismissedAnnAt, setDismissedAnnAt] = useState<string>('');

  // Load global announcement
  useEffect(() => {
    if (!isCloud) return;
    fetchCloudAnnouncement().then((ann) => {
      if (ann) setAnnouncement(ann);
    });
  }, [isCloud, activeAccount?.id]);

  // Sync theme on <html> + Native Status Bar
  useEffect(() => {
    if (!activeAccount) {
      applyAppThemeToDocument(
        BUILT_IN_THEMES.find((t) => t.id === 'light') ?? BUILT_IN_THEMES[0]
      );
      void syncNativeStatusBar('light');
      return;
    }
    applyAppThemeToDocument(activeTheme);
    void syncNativeStatusBar(activeTheme.isDark ? 'dark' : 'light');
  }, [activeAccount?.id, activeTheme]);

  // Restore persisted presence status on account change & sync instantly across tabs
  useEffect(() => {
    if (!activeAccount) {
      setPresenceStatus('online');
      return;
    }
    const restored = loadUserPresenceStatus(activeAccount.id);
    setPresenceStatus(restored);
    return subscribePresenceStatusChanges(activeAccount.id, (nextStatus) => {
      setPresenceStatus(nextStatus);
      void presenceHandleRef.current?.updatePresence(nextStatus, activeStudyRoomRef.current);
    });
  }, [activeAccount?.id]);

  // Sync Friends list & subscribe to global presence (scoped to stable account primitives)
  useEffect(() => {
    if (!activeAccount) {
      setFriends([]);
      setOnlinePeers([]);
      presenceHandleRef.current = null;
      return;
    }
    setFriends(loadFriendsList(activeAccount.id));

    const pendingFriend = extractFriendInviteFromWindow();
    if (pendingFriend) {
      clearPendingFriendInvite();
      const res = addFriendConnection(activeAccount.id, activeAccount.username, pendingFriend);
      if (res.ok) {
        setFriends(res.friends);
        showToast(`Đã tự động kết bạn với @${res.added.username} qua link mời!`);
      }
    }

    if (!shouldSubscribePresence(activeAccount)) {
      setOnlinePeers([]);
      presenceHandleRef.current = null;
      return;
    }

    const initialStatus = loadUserPresenceStatus(activeAccount.id);
    const handle = subscribeGlobalPresence(
      activeAccount,
      activeStudyRoomRef.current,
      setOnlinePeers,
      initialStatus
    );
    presenceHandleRef.current = handle;
    return () => {
      handle.unsubscribe();
      if (presenceHandleRef.current === handle) {
        presenceHandleRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAccount?.id, activeAccount?.username]);

  // Push status or room changes to the active global presence channel immediately (triggers untrack when invisible)
  useEffect(() => {
    void presenceHandleRef.current?.updatePresence(presenceStatus, activeStudyRoom);
  }, [presenceStatus, activeStudyRoom?.roomCode, activeStudyRoom?.roomName]);

  const handleChangePresenceStatus = useCallback(
    (nextStatus: UserPresenceStatus) => {
      setPresenceStatus(nextStatus);
      if (activeAccount?.id) {
        saveUserPresenceStatus(activeAccount.id, nextStatus);
      }
      void presenceHandleRef.current?.updatePresence(nextStatus, activeStudyRoomRef.current);
    },
    [activeAccount?.id]
  );

  // Schedule or cancel PathFlow Native Android/iOS reminders (never auto-requests permission!)
  useEffect(() => {
    if (!data) return;
    void syncNativeReminders({
      blocks: data.timelineBlocks,
      roadmaps: data.roadmaps,
      profile: data.profile,
    });
  }, [
    data?.timelineBlocks,
    data?.roadmaps,
    data?.profile?.notifications,
    data?.profile?.sleepTimeMinute,
    data?.profile?.wakeTimeMinute,
  ]);

  // Handle tap on PathFlow local notifications (open exact block in Timeline or Flashcard SRS)
  useEffect(() => {
    if (!activeAccount) return;
    return registerNativeNotificationActionListener({
      onOpenBlock: (blockId) => onOpenBlockFromNotification?.(blockId),
      onOpenSrs: () => onOpenSrsFromNotification?.(),
    });
  }, [activeAccount?.id, onOpenBlockFromNotification, onOpenSrsFromNotification]);

  const handleSelectAppTheme = useCallback(
    (nextTheme: AppThemeDefinition, origin?: ThemeTransitionOrigin | null) => {
      const darkFlipped = nextTheme.isDark !== activeTheme.isDark;
      const apply = () => {
        setActiveTheme(nextTheme);
        persistActiveThemeId(nextTheme.id);
        recordThemeUsage(nextTheme.id);
        applyAppThemeToDocument(nextTheme);
        if (darkFlipped) {
          setData((prev) => (prev ? { ...prev, theme: nextTheme.isDark ? 'dark' : 'light' } : prev));
        }
      };
      if (darkFlipped || origin) {
        runCircularThemeTransition(apply, origin);
      } else {
        apply();
      }
    },
    [activeTheme.isDark, setData]
  );

  const handleToggleTheme = useCallback(
    (origin?: ThemeTransitionOrigin | null) => {
      const next = activeTheme.isDark
        ? BUILT_IN_THEMES.find((t) => t.id === 'scrapbook') ?? BUILT_IN_THEMES[0]
        : BUILT_IN_THEMES.find((t) => t.id === 'midnight') ?? BUILT_IN_THEMES[8];
      handleSelectAppTheme(next, origin);
    },
    [activeTheme.isDark, handleSelectAppTheme]
  );

  const handleChangeAmbientOverlayMode = useCallback((nextMode: AmbientOverlayMode) => {
    setAmbientOverlayMode(nextMode);
    saveAmbientOverlayMode(nextMode);
  }, []);

  return {
    activeTheme,
    ambientOverlayMode,
    handleChangeAmbientOverlayMode,
    pinnedThemeIds,
    setPinnedThemeIds,
    friends,
    setFriends,
    onlinePeers,
    presenceStatus,
    handleChangePresenceStatus,
    activeStudyRoom,
    setActiveStudyRoom,
    announcement,
    setAnnouncement,
    dismissedAnnAt,
    setDismissedAnnAt,
    handleSelectAppTheme,
    handleToggleTheme,
  };
}
