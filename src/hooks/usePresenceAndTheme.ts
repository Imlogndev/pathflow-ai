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
  rememberThemePairPreference,
  resolveThemeById,
  resolveToggledTheme,
} from '../utils/themeEngine';
import {
  acceptCloudFriendRequest,
  addFriendConnection,
  cancelOrUnfriendCloud,
  clearPendingFriendInvite,
  declineCloudFriendRequest,
  extractFriendInviteFromWindow,
  fetchCloudFriendGraph,
  FriendConnection,
  FriendRequestRecord,
  GlobalPresenceHandle,
  loadFriendsList,
  OnlinePresencePeer,
  sendCloudFriendRequest,
  subscribeGlobalPresence,
} from '../services/friendsService';
import { isGuestAccount } from '../utils/guestMode';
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
import {
  applyLiquidGlassToDocument,
  LiquidGlassSettings,
  loadLiquidGlassSettings,
  saveLiquidGlassSettings,
} from '../utils/liquidGlass';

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
  const [liquidGlassSettings, setLiquidGlassSettings] = useState<LiquidGlassSettings>(() =>
    loadLiquidGlassSettings()
  );
  const [pinnedThemeIds, setPinnedThemeIds] = useState<string[]>(() => loadPinnedThemeIds());
  const [friends, setFriends] = useState<FriendConnection[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendRequestRecord[]>([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<FriendRequestRecord[]>([]);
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
      applyLiquidGlassToDocument(liquidGlassSettings, false);
      void syncNativeStatusBar('light');
      return;
    }
    applyAppThemeToDocument(activeTheme);
    applyLiquidGlassToDocument(liquidGlassSettings, activeTheme.isDark);
    void syncNativeStatusBar(activeTheme.isDark ? 'dark' : 'light');
  }, [activeAccount?.id, activeTheme, liquidGlassSettings]);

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

  const refreshFriendGraph = useCallback(async () => {
    if (!activeAccount || !isCloud || isGuestAccount(activeAccount)) return;
    const graph = await fetchCloudFriendGraph();
    if (!graph) return;
    setFriends(graph.accepted);
    setIncomingFriendRequests(graph.incomingPending);
    setOutgoingFriendRequests(graph.outgoingPending);
  }, [activeAccount, isCloud]);

  const handleSendFriendRequest = useCallback(
    async (input: string) => {
      if (!activeAccount || isGuestAccount(activeAccount)) {
        return { ok: false, error: 'Hãy đăng nhập tài khoản miễn phí để kết bạn 2 chiều.' };
      }
      if (!isCloud) {
        const res = addFriendConnection(activeAccount.id, activeAccount.username, input);
        if (!res.ok) return { ok: false, error: res.error };
        setFriends(res.friends);
        return {
          ok: true,
          peerUsername: res.added.username,
          peerDisplayName: res.added.displayName,
        };
      }
      const res = await sendCloudFriendRequest(activeAccount.id, activeAccount.username, input);
      if (res.ok) {
        await refreshFriendGraph();
      }
      return res;
    },
    [activeAccount, isCloud, refreshFriendGraph]
  );

  const handleAcceptFriendRequest = useCallback(
    async (requestId: string) => {
      const res = await acceptCloudFriendRequest(requestId);
      if (!res.ok) {
        showToast(res.error || 'Không chấp nhận được lời mời.', 'error');
        return;
      }
      await refreshFriendGraph();
      showToast('Đã chấp nhận lời mời kết bạn! Hai bạn đã kết nối với nhau.');
    },
    [refreshFriendGraph, showToast]
  );

  const handleDeclineFriendRequest = useCallback(
    async (requestId: string) => {
      const res = await declineCloudFriendRequest(requestId);
      if (!res.ok) {
        showToast(res.error || 'Không từ chối được lời mời.', 'error');
        return;
      }
      await refreshFriendGraph();
      showToast('Đã từ chối lời mời kết bạn.');
    },
    [refreshFriendGraph, showToast]
  );

  const handleCancelOrUnfriend = useCallback(
    async (requestId: string, username: string) => {
      const res = await cancelOrUnfriendCloud(requestId);
      if (!res.ok) {
        showToast(res.error || 'Không thể hủy kết nối lúc này.', 'error');
        return;
      }
      await refreshFriendGraph();
      showToast(`Đã gỡ kết nối với @${username}.`);
    },
    [refreshFriendGraph, showToast]
  );

  // Sync Friends list & subscribe to global presence (scoped to stable account primitives)
  useEffect(() => {
    if (!activeAccount) {
      setFriends([]);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      setOnlinePeers([]);
      presenceHandleRef.current = null;
      return;
    }

    const isGuest = isGuestAccount(activeAccount);
    if (isCloud && !isGuest) {
      void refreshFriendGraph();
    } else {
      setFriends(isGuest ? [] : loadFriendsList(activeAccount.id));
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
    }

    const pendingFriend = extractFriendInviteFromWindow();
    if (pendingFriend && !isGuest) {
      clearPendingFriendInvite();
      if (isCloud) {
        void sendCloudFriendRequest(activeAccount.id, activeAccount.username, pendingFriend).then(
          (res) => {
            if (res.ok) {
              void refreshFriendGraph();
              showToast(`Đã gửi lời mời kết bạn tới @${res.peerUsername} qua link mời!`);
            }
          }
        );
      } else {
        const res = addFriendConnection(activeAccount.id, activeAccount.username, pendingFriend);
        if (res.ok) {
          setFriends(res.friends);
          showToast(`Đã tự động kết bạn với @${res.added.username} qua link mời!`);
        }
      }
    }

    const onFocusRefresh = () => {
      if (isCloud && !isGuest) void refreshFriendGraph();
    };
    window.addEventListener('focus', onFocusRefresh);

    if (!shouldSubscribePresence(activeAccount)) {
      setOnlinePeers([]);
      presenceHandleRef.current = null;
      return () => {
        window.removeEventListener('focus', onFocusRefresh);
      };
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
      window.removeEventListener('focus', onFocusRefresh);
      handle.unsubscribe();
      if (presenceHandleRef.current === handle) {
        presenceHandleRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAccount?.id, activeAccount?.username, isCloud]);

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
        rememberThemePairPreference(nextTheme);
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
      const next = resolveToggledTheme(activeTheme);
      handleSelectAppTheme(next, origin);
    },
    [activeTheme, handleSelectAppTheme]
  );

  const handleChangeAmbientOverlayMode = useCallback((nextMode: AmbientOverlayMode) => {
    setAmbientOverlayMode(nextMode);
    saveAmbientOverlayMode(nextMode);
  }, []);

  const handleChangeLiquidGlassSettings = useCallback(
    (next: LiquidGlassSettings) => {
      const saved = saveLiquidGlassSettings(next);
      setLiquidGlassSettings(saved);
      applyLiquidGlassToDocument(saved, activeTheme.isDark);
    },
    [activeTheme.isDark]
  );

  return {
    activeTheme,
    ambientOverlayMode,
    handleChangeAmbientOverlayMode,
    liquidGlassSettings,
    handleChangeLiquidGlassSettings,
    pinnedThemeIds,
    setPinnedThemeIds,
    friends,
    setFriends,
    incomingFriendRequests,
    outgoingFriendRequests,
    refreshFriendGraph,
    handleSendFriendRequest,
    handleAcceptFriendRequest,
    handleDeclineFriendRequest,
    handleCancelOrUnfriend,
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
