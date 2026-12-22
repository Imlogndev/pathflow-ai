import { useCallback, useEffect, useState } from 'react';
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
  loadFriendsList,
  OnlinePresencePeer,
  subscribeGlobalPresence,
} from '../services/friendsService';
import { fetchCloudAnnouncement } from '../services/cloudService';
import { loadLocalAnnouncement, shouldSubscribePresence } from '../utils/accounts';
import { syncNativeBlockReminders, syncNativeStatusBar } from '../utils/nativeBridge';

export function usePresenceAndTheme(params: {
  activeAccount: UserAccount | null;
  data: AppData | null;
  setData: React.Dispatch<React.SetStateAction<AppData | null>>;
  isCloud: boolean;
  showToast: (text: string, type?: 'success' | 'error') => void;
}) {
  const { activeAccount, data, setData, isCloud, showToast } = params;

  const [activeTheme, setActiveTheme] = useState<AppThemeDefinition>(() =>
    resolveThemeById(getSavedActiveThemeId())
  );
  const [pinnedThemeIds, setPinnedThemeIds] = useState<string[]>(() => loadPinnedThemeIds());
  const [friends, setFriends] = useState<FriendConnection[]>([]);
  const [onlinePeers, setOnlinePeers] = useState<OnlinePresencePeer[]>([]);
  const [activeStudyRoom, setActiveStudyRoom] = useState<{
    roomCode: string;
    roomName: string;
  } | null>(null);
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

  // Sync Friends list & subscribe to global presence (scoped to stable account primitives)
  useEffect(() => {
    if (!activeAccount) {
      setFriends([]);
      setOnlinePeers([]);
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
      return;
    }

    return subscribeGlobalPresence(activeAccount, activeStudyRoom, setOnlinePeers);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAccount?.id, activeAccount?.username, activeStudyRoom?.roomCode, activeStudyRoom?.roomName]);

  // Schedule upcoming Native Android/iOS local block reminders
  useEffect(() => {
    if (!data?.timelineBlocks) return;
    void syncNativeBlockReminders(data.timelineBlocks);
  }, [data?.timelineBlocks]);

  const handleSelectAppTheme = useCallback(
    (nextTheme: AppThemeDefinition) => {
      const darkFlipped = nextTheme.isDark !== activeTheme.isDark;
      setActiveTheme(nextTheme);
      persistActiveThemeId(nextTheme.id);
      recordThemeUsage(nextTheme.id);
      applyAppThemeToDocument(nextTheme);
      if (darkFlipped) {
        setData((prev) => (prev ? { ...prev, theme: nextTheme.isDark ? 'dark' : 'light' } : prev));
      }
    },
    [activeTheme.isDark, setData]
  );

  const handleToggleTheme = useCallback(() => {
    const next = activeTheme.isDark
      ? BUILT_IN_THEMES.find((t) => t.id === 'scrapbook') ?? BUILT_IN_THEMES[0]
      : BUILT_IN_THEMES.find((t) => t.id === 'midnight') ?? BUILT_IN_THEMES[8];
    handleSelectAppTheme(next);
  }, [activeTheme.isDark, handleSelectAppTheme]);

  return {
    activeTheme,
    pinnedThemeIds,
    setPinnedThemeIds,
    friends,
    setFriends,
    onlinePeers,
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
