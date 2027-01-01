import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  Menu,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Megaphone,
  X,
  LayoutDashboard,
  CalendarClock,
  RotateCcw,
  GraduationCap,
  UserCog,
  Plus,
} from 'lucide-react';
import {
  AiSettings,
  AppData,
  FixedWeeklyEvent,
  LessonItem,
  LessonResource,
  NavTab,
  RewardItem,
  Roadmap,
  StudyPack,
  StudyProtocolId,
  TermScheduleConfig,
  TimelineBlock,
  UserAccount,
  UserLifestyleProfile,
} from './types';
import {
  getAccounts,
  getActiveSessionAccount,
  loadAccountWorkspace,
  setActiveSession,
  updateLocalAccountMeta,
} from './utils/accounts';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import {
  collectLocalExtrasForCloud,
  deleteCurrentCloudAccount,
  fetchActiveCloudSession,
  hydrateSyncedExtrasToLocal,
  signOutCloudAccount,
  syncCloudPublicProfile,
  updateAccountPassword,
  updateCloudUsername,
} from './services/cloudService';
import { validateUsername } from './utils/usernameValidation';
import { exportAppDataToJson } from './utils/storage';
import {
  feedCompanionPet,
  grantDailyFreeMeal,
  normalizeCompanionPetSettings,
} from './data/petQuotes';
import { getEffectiveGardenUnlocks } from './utils/focusGarden';
import {
  decideDirtyBootAction,
  loadCloudDirtyFlag,
  loadCloudLastSyncedAt,
  saveCloudDirtyFlag,
  saveConflictBackup,
} from './utils/cloudConflictBackup';
import {
  CLOUD_BOOT_SLOW_HINT_MS,
  CLOUD_BOOT_TIMEOUT_MS,
  hasPotentialCloudSession,
  loadCachedCloudFallback,
  saveLastCloudAccount,
} from './utils/cloudBoot';
import { shouldUseCloudSync } from './utils/accounts';
import {
  isFreeformCreatorUnlocked,
  unlockFreeformCreatorWithPoints,
} from './utils/freeformTree';
import {
  generateBalancedWeekSchedule,
  generateTermScheduleRange,
  insertHangoutAndReschedule,
} from './utils/scheduler';
import {
  addDays,
  createId,
  formatShortDateVi,
  getTodayKey,
  getWeekDates,
  sortTimelineBlocks,
} from './utils/date';
import { exportBlocksToIcs } from './utils/calendarExport';
import {
  FREE_MAX_ROADMAPS,
  incrementLocalAiUsage,
  isAccountPro,
  isAdminOrTesterAccount,
} from './utils/planLimits';
import {
  awardPoints,
  calculateBlockPoints,
  ensureRewardsState,
  redeemReward,
} from './utils/rewards';
import {
  clearSharedRoadmapFromUrl,
  extractSharedRoadmapFromWindow,
} from './utils/roadmapShare';
import { computeNextSrsState, SrsRating } from './utils/srs';
import {
  captureReferralFromUrl,
  getPendingReferralCode,
  hasUserClaimedReferral,
  validateAndClaimReferral,
} from './utils/referral';
import {
  IslandPetId,
  TreeSpeciesId,
  unlockGardenSpecies,
  unlockIslandPet,
} from './utils/focusGarden';
import { extractFocusPodCodeFromWindow } from './utils/focusPod';
import {
  COMMUNITY_ROADMAP_TEMPLATES,
  instantiateCommunityTemplate,
} from './data/communityTemplates';
import {
  applyTemplateToGuestWorkspace,
  buildGuestWorkspaceFromWizard,
  clearGuestSession,
  isGuestAccount,
  loadGuestSession,
  saveGuestSession,
} from './utils/guestMode';
import {
  clearSharedStudyPackFromUrl,
  extractSharedStudyPackFromWindow,
  extractSharedStudyPackTokenFromWindow,
  fetchSharedStudyPackByToken,
} from './utils/studyPackShare';
import {
  loadStudyPacks,
  saveStudyPacks,
} from './services/studyStudioService';
import {
  trackAppOpenAndRetention,
  trackFunnelEvent,
  trackFunnelOnce,
} from './utils/analytics';
import { launchCelebrationConfetti } from './utils/confetti';
import { getLegalSlugFromPath, LegalPageSlug } from './utils/legalRoutes';
import {
  buildPublicProfilePayload,
  convertPublicRoadmapToWorkspaceRoadmap,
  extractPublicProfileUsername,
  PublicRoadmapItem,
  saveLocalPublicProfile,
} from './utils/publicProfile';
import { loadFocusGarden } from './utils/focusGarden';
import { loadCustomTreeConfig } from './utils/treeCustomizer';
import {
  clearPendingIslandInvite,
  extractIslandInviteFromWindow,
  joinDuoIslandCloud,
} from './utils/duoIsland';
import {
  buyStreakFreezeShield,
  loadStreakFreezeState,
  saveStreakFreezeState,
} from './utils/streakFreeze';
import { useToast } from './hooks/useToast';
import {
  loadRoomNotes,
  removeRoomNote,
  saveAllRoomNotes,
} from './services/focusRoomsService';
import { addFriendConnection } from './services/friendsService';
import {
  buildNotificationItems,
  loadReadNotificationIds,
  markAllNotificationsRead,
  NotificationAction,
  saveReadNotificationIds,
} from './utils/notificationCenter';
import {
  isWelcomeSpotlightDismissed,
  markWelcomeSpotlightDismissed,
} from './components/WelcomeSpotlightModal';
import type { ProfileTabId } from './utils/avatarUpload';
import { useCloudWorkspaceSync } from './hooks/useCloudWorkspaceSync';
import { CloudConflictModal } from './components/CloudConflictModal';
import { GuestCarryoverModal } from './components/GuestCarryoverModal';
import {
  clearGuestCarryoverPending,
  isGuestCarryoverPending,
  isWorkspaceTrulyEmpty,
  markGuestCarryoverPending,
  mergeGuestIntoCloudWorkspace,
} from './utils/guestCarryover';
import { usePresenceAndTheme } from './hooks/usePresenceAndTheme';
import { useTravelingPill } from './hooks/useTravelingPill';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { TopRightAccountBar } from './components/TopRightAccountBar';
import { AmbientEffectOverlay } from './components/AmbientEffectOverlay';
import { PathFlowLogo } from './components/PathFlowLogo';
import { countOnlineFriends } from './utils/presenceStatus';
import {
  markDailyAllDoneConfettiFired,
  shouldTriggerDailyAllDoneConfetti,
} from './utils/motionEffects';
import { OverviewView } from './components/OverviewView';
import { BlockModal, BlockModalDraft } from './components/BlockModal';
import { Modal } from './components/Modal';
import type { ImportScheduleScope } from './components/SmartImportView';

const LandingPage = lazy(() =>
  import('./components/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LegalPagesView = lazy(() =>
  import('./components/LegalPagesView').then((m) => ({ default: m.LegalPagesView }))
);
const PublicProfileView = lazy(() =>
  import('./components/PublicProfileView').then((m) => ({ default: m.PublicProfileView }))
);
const SharedStudyPackView = lazy(() =>
  import('./components/SharedStudyPackView').then((m) => ({ default: m.SharedStudyPackView }))
);
const GuestWizardModal = lazy(() =>
  import('./components/GuestWizardModal').then((m) => ({ default: m.GuestWizardModal }))
);
const CommandPaletteModal = lazy(() =>
  import('./components/CommandPaletteModal').then((m) => ({
    default: m.CommandPaletteModal,
  }))
);
const FocusSanctuaryModal = lazy(() =>
  import('./components/FocusSanctuaryModal').then((m) => ({
    default: m.FocusSanctuaryModal,
  }))
);
const VoiceReplannerModal = lazy(() =>
  import('./components/VoiceReplannerModal').then((m) => ({
    default: m.VoiceReplannerModal,
  }))
);
const BatchCourseModal = lazy(() =>
  import('./components/BatchCourseModal').then((m) => ({ default: m.BatchCourseModal }))
);

const RoadmapView = lazy(() =>
  import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView }))
);
const StudyStudioView = lazy(() =>
  import('./components/StudyStudioView').then((m) => ({ default: m.StudyStudioView }))
);
const FocusRoomHubView = lazy(() =>
  import('./components/FocusRoomHubView').then((m) => ({ default: m.FocusRoomHubView }))
);
const TreeCustomizerStudio = lazy(() =>
  import('./components/TreeCustomizerStudio').then((m) => ({ default: m.TreeCustomizerStudio }))
);
const ThemeStudioModal = lazy(() =>
  import('./components/ThemeStudioModal').then((m) => ({ default: m.ThemeStudioModal }))
);
const FriendsModal = lazy(() =>
  import('./components/FriendsModal').then((m) => ({ default: m.FriendsModal }))
);
const TimelineView = lazy(() =>
  import('./components/TimelineView').then((m) => ({ default: m.TimelineView }))
);
const SmartImportView = lazy(() =>
  import('./components/SmartImportView').then((m) => ({ default: m.SmartImportView }))
);
const LibraryView = lazy(() =>
  import('./components/LibraryView').then((m) => ({ default: m.LibraryView }))
);
const RewardsView = lazy(() =>
  import('./components/RewardsView').then((m) => ({ default: m.RewardsView }))
);
const AiAdvisorView = lazy(() =>
  import('./components/AiAdvisorView').then((m) => ({ default: m.AiAdvisorView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const AdminView = lazy(() =>
  import('./components/AdminView').then((m) => ({ default: m.AdminView }))
);
const HangoutModal = lazy(() =>
  import('./components/HangoutModal').then((m) => ({ default: m.HangoutModal }))
);
const TermPlannerModal = lazy(() =>
  import('./components/TermPlannerModal').then((m) => ({ default: m.TermPlannerModal }))
);
const UpgradeModal = lazy(() =>
  import('./components/UpgradeModal').then((m) => ({ default: m.UpgradeModal }))
);
const FeedbackModal = lazy(() =>
  import('./components/FeedbackModal').then((m) => ({ default: m.FeedbackModal }))
);
const WelcomeSpotlightModal = lazy(() =>
  import('./components/WelcomeSpotlightModal').then((m) => ({
    default: m.WelcomeSpotlightModal,
  }))
);
const WeeklyWrappedModal = lazy(() =>
  import('./components/WeeklyWrappedModal').then((m) => ({
    default: m.WeeklyWrappedModal,
  }))
);
const StudyNowModal = lazy(() =>
  import('./components/StudyNowModal').then((m) => ({ default: m.StudyNowModal }))
);
const SrsReviewModal = lazy(() =>
  import('./components/SrsReviewModal').then((m) => ({ default: m.SrsReviewModal }))
);
const FreeSlotModal = lazy(() =>
  import('./components/FreeSlotModal').then((m) => ({ default: m.FreeSlotModal }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

  // Guest carryover helpers moved to src/utils/guestCarryover.ts

function buildManualIntervalsByDate(
  blocks: TimelineBlock[],
  weekSet: Set<string>
): Record<string, { start: number; end: number }[]> {
  const map: Record<string, { start: number; end: number }[]> = {};
  for (const b of blocks) {
    if (!weekSet.has(b.date) || b.isAutoGenerated) continue;
    if (!map[b.date]) map[b.date] = [];
    map[b.date].push({ start: b.startMinute, end: b.startMinute + b.durationMinutes });
  }
  return map;
}

export function App() {
  const isCloud = isSupabaseConfigured;
  const initialPotentialCloud = isCloud && hasPotentialCloudSession();
  const initialLocalSession = useRef<{ account: UserAccount; data: AppData } | null>(null);
  if (initialLocalSession.current === null) {
    const hasLandingHash =
      typeof window !== 'undefined' && Boolean(window.location.hash?.trim());
    if (!isCloud) {
      const acc = getActiveSessionAccount();
      if (acc) {
        initialLocalSession.current = { account: acc, data: loadAccountWorkspace(acc) };
      } else if (!hasLandingHash) {
        const existingGuest = loadGuestSession();
        if (existingGuest) {
          initialLocalSession.current = existingGuest;
        }
      }
    } else if (!initialPotentialCloud && !hasLandingHash) {
      const existingGuest = loadGuestSession();
      if (existingGuest) {
        initialLocalSession.current = existingGuest;
      }
    }
  }
  const [accounts, setAccounts] = useState<UserAccount[]>(() =>
    isCloud ? [] : getAccounts()
  );
  const [activeAccount, setActiveAccount] = useState<UserAccount | null>(
    () => initialLocalSession.current?.account ?? null
  );
  const [data, setData] = useState<AppData | null>(
    () => initialLocalSession.current?.data ?? null
  );
  const [bootingCloud, setBootingCloud] = useState<boolean>(initialPotentialCloud);
  const [bootSlowHint, setBootSlowHint] = useState<boolean>(false);
  const [bootAttempt, setBootAttempt] = useState<number>(0);
  const [guestBannerDismissed, setGuestBannerDismissed] = useState<boolean>(false);
  const [mobileQuickMenuOpen, setMobileQuickMenuOpen] = useState<boolean>(false);
  const [smartReplanUndoSnapshot, setSmartReplanUndoSnapshot] = useState<TimelineBlock[] | null>(
    null
  );
  const [examScheduleUndoSnapshot, setExamScheduleUndoSnapshot] = useState<TimelineBlock[] | null>(
    null
  );
  const [profileTabRequest, setProfileTabRequest] = useState<{
    tab: ProfileTabId;
    nonce: number;
  } | null>(null);
  const { toast, showToast, dismissToast } = useToast();

  const handleApplySmartReplan = (nextBlocks: TimelineBlock[], movedCount: number) => {
    if (!data) return;
    const snapshot = data.timelineBlocks;
    setSmartReplanUndoSnapshot(snapshot);
    setData((prev) => (prev ? { ...prev, timelineBlocks: nextBlocks } : prev));
    showToast(
      `⚡ Đã xếp lại hôm nay: dời gọn ${movedCount} việc vào khung giờ trống!`,
      'success',
      {
        undoLabel: 'Hoàn tác',
        durationMs: 6000,
        undoAction: () => {
          setData((prev) => (prev ? { ...prev, timelineBlocks: snapshot } : prev));
          setSmartReplanUndoSnapshot(null);
        },
      }
    );
  };

  const handleUndoSmartReplan = () => {
    if (!smartReplanUndoSnapshot) return;
    const snapshot = smartReplanUndoSnapshot;
    setData((prev) => (prev ? { ...prev, timelineBlocks: snapshot } : prev));
    setSmartReplanUndoSnapshot(null);
    showToast('Đã hoàn tác lịch về nguyên trạng.');
  };
  const {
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
  } = useCloudWorkspaceSync({
    activeAccount,
    data,
    isCloud,
    onOnlineSynced: () =>
      showToast('Đã có mạng trở lại — tự đồng bộ dữ liệu lên Cloud thành công!'),
    onApplyRemoteData: (remoteData, remoteAccount) => {
      setActiveAccount(remoteAccount);
      setData(remoteData);
      setSelectedRoadmapId(remoteData.roadmaps[0]?.id ?? null);
    },
    onConflictResolved: (msg) => showToast(msg),
  });

  const [initialPodCode, setInitialPodCode] = useState<string | null>(() =>
    extractFocusPodCodeFromWindow()
  );
  const [activeTab, setActiveTab] = useState<NavTab>(() =>
    extractFocusPodCodeFromWindow() ? 'focus-rooms' : 'overview'
  );
  const mainScrollRef = useRef<HTMLElement | null>(null);

  // Reset scroll position to top whenever switching primary workspace tabs
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [activeTab]);
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(
    () => initialLocalSession.current?.data.roadmaps[0]?.id ?? null
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Track dates where 100%-day confetti already fired (must stay before early returns per Rules of Hooks!)
  const celebratedAllDoneDaysRef = useRef<Set<string>>(new Set());

  const [blockDraft, setBlockDraft] = useState<BlockModalDraft | null>(null);
  const [hangoutModalOpen, setHangoutModalOpen] = useState(false);
  const [termPlannerOpen, setTermPlannerOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [inAppWizardOpen, setInAppWizardOpen] = useState(false);
  const [welcomeDismissTick, setWelcomeDismissTick] = useState(0);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(() => new Set());
  const [wrappedModalOpen, setWrappedModalOpen] = useState(false);
  const [srsReviewOpen, setSrsReviewOpen] = useState(false);
  const [batchCourseOpen, setBatchCourseOpen] = useState(false);
  const [incomingReferralCode, setIncomingReferralCode] = useState<string | null>(() =>
    captureReferralFromUrl()
  );
  const [authGateView, setAuthGateView] = useState<'landing' | 'auth'>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [guestWizardOpen, setGuestWizardOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [sanctuaryTarget, setSanctuaryTarget] = useState<{
    open: boolean;
    taskTitle?: string;
    minutes?: number;
    species?: TreeSpeciesId;
    useCustomTreeArtwork?: boolean;
  }>({ open: false });
  const [scrollToGardenToken, setScrollToGardenToken] = useState(0);
  const [gardenInitialTab, setGardenInitialTab] = useState<'personal' | 'duo'>('personal');

  // Auto-join Duo Island when user opens an invite link /?island=ISLAND-XXXXXX
  useEffect(() => {
    if (!activeAccount) return;
    const pendingCode = extractIslandInviteFromWindow();
    if (!pendingCode) return;
    clearPendingIslandInvite();
    void joinDuoIslandCloud(pendingCode, {
      id: activeAccount.id,
      name: activeAccount.displayName,
    }).then((res) => {
      if (res.ok && res.island) {
        setGardenInitialTab('duo');
        setActiveTab('tree-studio');
        setScrollToGardenToken((t) => t + 1);
        showToast(`💞 Đã tham gia Đảo Chung "${res.island.name}"!`);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAccount?.id]);
  const [voiceReplannerOpen, setVoiceReplannerOpen] = useState(false);
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);
  const activeMobileNavKey =
    activeTab === 'overview'
      ? 'overview'
      : activeTab === 'timeline'
      ? 'timeline'
      : ['study-studio', 'roadmaps', 'library', 'ai-coach', 'import'].includes(activeTab)
      ? 'study-studio'
      : 'profile';
  const {
    containerRef: mobileBottomNavRef,
    setItemRef: setMobileBottomNavItemRef,
    pillRect: mobileNavPillRect,
  } = useTravelingPill<HTMLElement>(activeMobileNavKey, activeAccount?.id ?? null);
  const [legalPage, setLegalPage] = useState<LegalPageSlug | null>(() =>
    typeof window !== 'undefined' ? getLegalSlugFromPath(window.location.pathname) : null
  );
  const [publicProfileHandle, setPublicProfileHandle] = useState<string | null>(() =>
    typeof window !== 'undefined' ? extractPublicProfileUsername(window.location.pathname) : null
  );
  const guestCarryoverDataRef = useRef<AppData | null>(null);
  const petFeedLockRef = useRef(false);
  const [pendingGuestCarryover, setPendingGuestCarryover] = useState<AppData | null>(null);
  const activeAccountIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeAccountIdRef.current = activeAccount?.id ?? null;
  }, [activeAccount]);
  const [passwordRecoveryOpen, setPasswordRecoveryOpen] = useState(false);
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');
  const [savingRecoveryPass, setSavingRecoveryPass] = useState(false);
  const [initialFriendFreeSlot] = useState<string | undefined>(() => {
    if (typeof window === 'undefined') return undefined;
    const raw = new URLSearchParams(window.location.search).get('free_slot');
    return raw || undefined;
  });
  const [freeSlotOpen, setFreeSlotOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(new URLSearchParams(window.location.search).get('free_slot'));
  });
  const [globalStudyTarget, setGlobalStudyTarget] = useState<{
    roadmapId: string;
    milestoneId: string;
    lessonId: string;
  } | null>(null);
  const [pendingSharedRoadmap, setPendingSharedRoadmap] = useState<{
    roadmap: Roadmap;
    sharedBy?: string;
  } | null>(() => extractSharedRoadmapFromWindow());
  const [pendingSharedStudyPack, setPendingSharedStudyPack] = useState<{
    pack: StudyPack;
    sharedBy: string;
  } | null>(() => extractSharedStudyPackFromWindow());
  const [sharedPackToken, setSharedPackToken] = useState<string | null>(() =>
    extractSharedStudyPackTokenFromWindow()
  );
  const [directSharedPackState, setDirectSharedPackState] = useState<{
    loading: boolean;
    notFound: boolean;
    pack: StudyPack | null;
    sharedBy: string;
    shareKey: string;
    isLegacyBase64: boolean;
  } | null>(() => {
    const token = extractSharedStudyPackTokenFromWindow();
    if (token) {
      return {
        loading: true,
        notFound: false,
        pack: null,
        sharedBy: 'Bạn cùng lớp',
        shareKey: token,
        isLegacyBase64: false,
      };
    }
    const legacy = extractSharedStudyPackFromWindow();
    if (legacy) {
      return {
        loading: false,
        notFound: false,
        pack: legacy.pack,
        sharedBy: legacy.sharedBy,
        shareKey: `legacy_${legacy.pack.title.slice(0, 24)}`,
        isLegacyBase64: true,
      };
    }
    return null;
  });

  useEffect(() => {
    if (!sharedPackToken) return;
    let cancelled = false;
    void fetchSharedStudyPackByToken(sharedPackToken).then((res) => {
      if (cancelled) return;
      if (!res) {
        setDirectSharedPackState({
          loading: false,
          notFound: true,
          pack: null,
          sharedBy: 'Bạn cùng lớp',
          shareKey: sharedPackToken,
          isLegacyBase64: false,
        });
      } else {
        setDirectSharedPackState({
          loading: false,
          notFound: false,
          pack: res.pack,
          sharedBy: res.sharedBy,
          shareKey: sharedPackToken,
          isLegacyBase64: false,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [sharedPackToken]);
  const [importedStudyPackId, setImportedStudyPackId] = useState<string | null>(null);
  const [pwaPromptEvent, setPwaPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  const {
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
    setActiveStudyRoom,
    announcement,
    setAnnouncement,
    dismissedAnnAt,
    setDismissedAnnAt,
    handleSelectAppTheme,
    handleToggleTheme,
  } = usePresenceAndTheme({
    activeAccount,
    data,
    setData,
    isCloud,
    showToast,
    onOpenBlockFromNotification: (blockId) => {
      setActiveTab('timeline');
      setData((current) => {
        if (!current) return current;
        const target = current.timelineBlocks.find((b) => b.id === blockId);
        if (target) {
          setSelectedDate(target.date);
          setBlockDraft(target);
        }
        return current;
      });
    },
    onOpenSrsFromNotification: () => {
      setSrsReviewOpen(true);
    },
  });

  // Sync read notification IDs per account
  useEffect(() => {
    if (!activeAccount?.id) {
      setReadNotifIds(new Set());
      return;
    }
    setReadNotifIds(loadReadNotificationIds(activeAccount.id));
  }, [activeAccount?.id]);

  // Track app_opened + D1/D7 anonymous retention milestones once per session
  useEffect(() => {
    trackAppOpenAndRetention();
  }, []);

  // Track landing page views & listen to browser back/forward for legal pages + Ctrl+K (only when signed in)
  useEffect(() => {
    const onPopState = () => {
      setLegalPage(getLegalSlugFromPath(window.location.pathname));
      setPublicProfileHandle(extractPublicProfileUsername(window.location.pathname));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeAccount) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeAccount]);

  useEffect(() => {
    if (!activeAccount && !legalPage && authGateView === 'landing') {
      trackFunnelEvent('landing_view');
    }
  }, [activeAccount, legalPage, authGateView]);

  const navigateLegalPage = (slug: LegalPageSlug | null) => {
    setLegalPage(slug);
    if (typeof window !== 'undefined') {
      const targetPath = slug ? `/${slug}` : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  // Capture PWA install prompt when supported
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setPwaPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const finishBootWithFallback = useCallback(() => {
    if (!activeAccountIdRef.current) {
      if (hasPotentialCloudSession()) {
        const cached = loadCachedCloudFallback();
        if (cached) {
          activeAccountIdRef.current = cached.account.id;
          setCloudUpdatedAt(cached.lastSyncedAt, cached.account.id);
          skipNextCloudSaveRef.current = true;
          setActiveAccount(cached.account);
          setData(cached.data);
          setSelectedRoadmapId(cached.data.roadmaps[0]?.id ?? null);
          showToast(
            'Kết nối Cloud chậm — đang mở bản lưu gần nhất trên máy. Hệ thống sẽ tự đồng bộ khi mạng ổn.'
          );
          setBootingCloud(false);
          setBootSlowHint(false);
          return;
        }
      }
      const hasLandingHash =
        typeof window !== 'undefined' && Boolean(window.location.hash?.trim());
      const existingGuest = hasLandingHash ? null : loadGuestSession();
      if (existingGuest) {
        setActiveAccount(existingGuest.account);
        setData(existingGuest.data);
        setSelectedRoadmapId(existingGuest.data.roadmaps[0]?.id ?? null);
      }
    }
    setBootingCloud(false);
    setBootSlowHint(false);
  }, [setCloudUpdatedAt, showToast]);

  // Boot Supabase cloud session if configured (including OAuth redirect guest carryover)
  useEffect(() => {
    if (!isCloud || !supabase) return;
    let mounted = true;
    let settled = false;
    const needsBootCheck = hasPotentialCloudSession();

    const applyCloudSessionWithCarryover = (res: {
      account: UserAccount;
      data: AppData;
      updatedAt?: string | null;
    }) => {
      // Never overwrite an already-authenticated session (e.g. from late SIGNED_IN listener)
      if (activeAccountIdRef.current === res.account.id) return;
      saveLastCloudAccount(res.account);
      let ws = res.data;
      let carried = false;
      const guestSource =
        guestCarryoverDataRef.current ??
        (isGuestCarryoverPending() ? loadGuestSession()?.data ?? null : null);

      if (
        guestSource &&
        (guestSource.timelineBlocks.length > 0 || guestSource.roadmaps.length > 0)
      ) {
        if (isWorkspaceTrulyEmpty(ws)) {
          ws = mergeGuestIntoCloudWorkspace(ws, guestSource);
          guestCarryoverDataRef.current = null;
          clearGuestCarryoverPending();
          clearGuestSession();
          carried = true;
        } else {
          // Cloud already has data -> NEVER overwrite silently and NEVER write yet; ask user!
          setPendingGuestCarryover(guestSource);
        }
      }
      // Protect unsaved offline/F5 edits that persisted across tab close / reload!
      if (!carried && loadCloudDirtyFlag(res.account.id)) {
        const localSaved = loadAccountWorkspace(res.account);
        const persistedLastSyncedAt = loadCloudLastSyncedAt(res.account.id);
        const decision = decideDirtyBootAction({
          localData: localSaved,
          remoteData: ws,
          persistedLastSyncedAt,
          remoteUpdatedAt: res.updatedAt ?? null,
        });

        if (decision === 'auto_push_local') {
          // Cloud has NOT changed since last sync -> auto-push local edits safely (optimistic lock), no popup!
          activeAccountIdRef.current = res.account.id;
          setCloudUpdatedAt(res.updatedAt ?? null, res.account.id);
          skipNextCloudSaveRef.current = false;
          setActiveAccount(res.account);
          setData(localSaved);
          setSelectedRoadmapId(localSaved.roadmaps[0]?.id ?? null);
          return;
        }

        if (decision === 'ask_conflict') {
          // Cloud ALSO changed OR persisted lastSyncedAt is missing -> MUST ask user, never auto-overwrite!
          activeAccountIdRef.current = res.account.id;
          setCloudUpdatedAt(res.updatedAt ?? null);
          skipNextCloudSaveRef.current = true;
          setActiveAccount(res.account);
          setData(localSaved);
          setSelectedRoadmapId(localSaved.roadmaps[0]?.id ?? null);
          openExternalConflict({
            localData: localSaved,
            remoteData: ws,
            remoteAccount: res.account,
            remoteUpdatedAt: res.updatedAt ?? null,
            detectedAt: new Date().toISOString(),
          });
          return;
        }

        saveCloudDirtyFlag(res.account.id, false);
      }
      activeAccountIdRef.current = res.account.id;
      setCloudUpdatedAt(res.updatedAt ?? null, res.account.id);
      skipNextCloudSaveRef.current = !carried;
      setActiveAccount(res.account);
      setData(ws);
      setSelectedRoadmapId(ws.roadmaps[0]?.id ?? null);
      if (carried) {
        setActiveTab('timeline');
        showToast(`Đã lưu lịch Trải nghiệm vào tài khoản ${res.account.displayName}!`);
      }
    };

    const slowTimer = needsBootCheck
      ? window.setTimeout(() => {
          if (mounted && !settled) setBootSlowHint(true);
        }, CLOUD_BOOT_SLOW_HINT_MS)
      : null;

    const safetyTimer = needsBootCheck
      ? window.setTimeout(() => {
          if (mounted && !settled) {
            settled = true;
            finishBootWithFallback();
          }
        }, CLOUD_BOOT_TIMEOUT_MS + 500)
      : null;

    if (needsBootCheck) {
      fetchActiveCloudSession()
        .then((res) => {
          if (!mounted || settled) return;
          settled = true;
          if (res) {
            applyCloudSessionWithCarryover(res);
            setBootingCloud(false);
            setBootSlowHint(false);
            return;
          }
          finishBootWithFallback();
        })
        .catch(() => {
          if (!mounted || settled) return;
          settled = true;
          finishBootWithFallback();
        });
    } else {
      settled = true;
      setBootingCloud(false);
      setBootSlowHint(false);
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        saveLastCloudAccount(null);
        setActiveAccount((cur) => (cur && isGuestAccount(cur) ? cur : null));
        setData((cur) =>
          activeAccountIdRef.current &&
          isGuestAccount({ id: activeAccountIdRef.current } as UserAccount)
            ? cur
            : null
        );
      } else if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryOpen(true);
      } else if (event === 'SIGNED_IN') {
        // Defer slightly so explicit AuthScreen signUp/signIn callback runs first without double-creating workspace
        setTimeout(() => {
          if (!mounted) return;
          setActiveAccount((cur) => {
            if (cur) return cur;
            void fetchActiveCloudSession().then((res) => {
              if (mounted && res) applyCloudSessionWithCarryover(res);
            });
            return cur;
          });
        }, 350);
      }
    });

    return () => {
      mounted = false;
      if (slowTimer !== null) window.clearTimeout(slowTimer);
      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCloud, bootAttempt]);

  const handleAuthenticated = (
    account: UserAccount,
    cloudData?: AppData,
    cloudUpdatedAt?: string | null
  ) => {
    let nextAccount = account;
    let nextWs: AppData =
      isCloud && cloudData ? cloudData : loadAccountWorkspace(account);

    // Carry over Guest workspace safely: auto-apply ONLY if Cloud is truly empty; otherwise ask user without writing to Cloud yet
    let carriedGuest = false;
    const guestSource =
      guestCarryoverDataRef.current ??
      (isGuestCarryoverPending() ? loadGuestSession()?.data ?? null : null);

    if (
      guestSource &&
      (guestSource.timelineBlocks.length > 0 || guestSource.roadmaps.length > 0)
    ) {
      if (isWorkspaceTrulyEmpty(nextWs)) {
        nextWs = mergeGuestIntoCloudWorkspace(nextWs, guestSource);
        guestCarryoverDataRef.current = null;
        clearGuestCarryoverPending();
        clearGuestSession();
        carriedGuest = true;
      } else {
        setPendingGuestCarryover(guestSource);
      }
    }

    // Auto-clone preselected community template if user clicked one on Landing Page
    if (pendingTemplateId) {
      const tpl = COMMUNITY_ROADMAP_TEMPLATES.find((t) => t.id === pendingTemplateId);
      if (tpl) {
        const cloned = instantiateCommunityTemplate(tpl);
        nextWs = { ...nextWs, roadmaps: [cloned, ...nextWs.roadmaps] };
      }
      setPendingTemplateId(null);
    }

    // Auto-claim pending referral bonus (+7 days Pro + 200 pts) on fresh login/register
    const pendingRef = getPendingReferralCode();
    let refBonusMsg = '';
    if (pendingRef && !hasUserClaimedReferral(account.id)) {
      const claim = validateAndClaimReferral(
        account.id,
        account.username,
        pendingRef,
        account.planExpiresAt
      );
      if (claim.ok) {
        nextAccount = {
          ...nextAccount,
          planTier: 'pro',
          planExpiresAt: claim.nextPlanExpiresAt,
        };
        const aw = awardPoints(
          nextWs.rewards,
          claim.bonusPoints,
          `Quà giới thiệu từ mã ${claim.code} (+7 ngày Pro)`
        );
        nextWs = { ...nextWs, rewards: aw.nextState };
        setIncomingReferralCode(null);
        refBonusMsg = ` Đã tặng +${claim.bonusPoints}đ & 7 ngày PathFlow Pro từ mã ${claim.code}!`;
      }
    }

    trackFunnelEvent('auth_signup');

    if (isCloud) {
      if (!isGuestAccount(nextAccount)) {
        saveLastCloudAccount(nextAccount);
      }
      activeAccountIdRef.current = nextAccount.id;
      setCloudUpdatedAt(cloudUpdatedAt ?? null, nextAccount.id);
      skipNextCloudSaveRef.current = !refBonusMsg && !pendingTemplateId && !carriedGuest;
      setActiveAccount(nextAccount);
      setData(nextWs);
      setSelectedRoadmapId(nextWs.roadmaps[0]?.id ?? null);
      setSyncStatus('saved');
    } else {
      setAccounts(getAccounts());
      setActiveAccount(nextAccount);
      setData(nextWs);
      setSelectedRoadmapId(nextWs.roadmaps[0]?.id ?? null);
    }
    setActiveTab(carriedGuest ? 'timeline' : pendingTemplateId ? 'roadmaps' : 'overview');
    setSelectedDate(getTodayKey());
    showToast(
      carriedGuest
        ? `Đã lưu toàn bộ lịch Trải nghiệm vào tài khoản ${nextAccount.displayName}!${refBonusMsg}`
        : `Chào mừng ${nextAccount.displayName}!${refBonusMsg}`
    );
  };

  const handleLogout = async () => {
    await flushAndResetBeforeLogout();
    if (isGuestAccount(activeAccount)) {
      clearGuestSession();
      setActiveAccount(null);
      setData(null);
      setAuthGateView('landing');
      return;
    }
    if (isCloud) {
      saveLastCloudAccount(null);
      await signOutCloudAccount();
    } else {
      setActiveSession(null);
      setAccounts(getAccounts());
    }
    setActiveAccount(null);
    setData(null);
    setAuthGateView('auth');
    setAuthInitialMode('login');
  };

  const handleDeleteCurrentAccount = async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!activeAccount) {
      return { ok: false, message: 'Chưa có tài khoản đang đăng nhập.' };
    }
    if (isGuestAccount(activeAccount)) {
      clearGuestSession();
      setActiveAccount(null);
      setData(null);
      return { ok: true, message: 'Đã xóa sạch dữ liệu chế độ Trải nghiệm cục bộ.' };
    }
    if (isCloud) {
      const res = await deleteCurrentCloudAccount();
      if (res.ok) {
        setActiveAccount(null);
        setData(null);
      }
      return res;
    }
    setActiveSession(null);
    setActiveAccount(null);
    setData(null);
    return { ok: true, message: 'Đã đăng xuất và xóa phiên cục bộ.' };
  };

  const navigatePublicProfile = (username: string | null) => {
    setPublicProfileHandle(username);
    if (typeof window !== 'undefined') {
      const nextUrl = username ? `/@${encodeURIComponent(username)}` : '/';
      window.history.pushState({}, '', nextUrl);
    }
  };

  const handleClonePublicRoadmap = (item: PublicRoadmapItem, authorName: string) => {
    const cloned = convertPublicRoadmapToWorkspaceRoadmap(item);
    navigatePublicProfile(null);
    if (activeAccount && data) {
      setData((prev) =>
        prev ? { ...prev, roadmaps: [cloned, ...prev.roadmaps] } : prev
      );
      setSelectedRoadmapId(cloned.id);
      setActiveTab('roadmaps');
      showToast(`Đã sao chép lộ trình "${cloned.title}" từ ${authorName} vào tài khoản!`);
      return;
    }
    // Frictionless 1-tap Guest Mode entry with the cloned roadmap ready immediately!
    const created = buildGuestWorkspaceFromWizard({
      displayName: 'Bạn mới',
      userMode: 'student',
      chronotype: 'day-balanced',
      busyPreset: 'morning-classes',
    });
    const nextData: AppData = {
      ...created.data,
      roadmaps: [cloned, ...created.data.roadmaps],
    };
    saveGuestSession(created.account, nextData);
    setActiveAccount(created.account);
    setData(nextData);
    setSelectedRoadmapId(cloned.id);
    setActiveTab('roadmaps');
    showToast(`Đã sao chép lộ trình "${cloned.title}" từ ${authorName} — trải nghiệm ngay!`);
  };

  if (publicProfileHandle) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#070B14]">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
          </div>
        }
      >
        <PublicProfileView
          username={publicProfileHandle}
          onBackHome={() => navigatePublicProfile(null)}
          onCloneRoadmap={handleClonePublicRoadmap}
        />
      </Suspense>
    );
  }

  if (legalPage) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
          </div>
        }
      >
        <LegalPagesView
          page={legalPage}
          activeAccount={activeAccount}
          onNavigateLegal={(slug) => navigateLegalPage(slug)}
          onBackHome={() => navigateLegalPage(null)}
          onDeleteAccountConfirmed={handleDeleteCurrentAccount}
          onWipeLocalGuestData={() => {
            clearGuestSession();
            if (isGuestAccount(activeAccount)) {
              setActiveAccount(null);
              setData(null);
            }
          }}
        />
      </Suspense>
    );
  }

  if (directSharedPackState) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
          </div>
        }
      >
        <SharedStudyPackView
          pack={directSharedPackState.pack}
          sharedBy={directSharedPackState.sharedBy}
          shareKey={directSharedPackState.shareKey}
          isLegacyBase64={directSharedPackState.isLegacyBase64}
          loading={directSharedPackState.loading}
          notFound={directSharedPackState.notFound}
          onSaveToWorkspace={(packToSave) => {
            if (activeAccount && data) {
              const curPacks = loadStudyPacks(activeAccount.id);
              saveStudyPacks(activeAccount.id, [packToSave, ...curPacks]);
              setImportedStudyPackId(packToSave.id);
              setActiveTab('study-studio');
              showToast(`Đã lưu Bộ Ôn Thi "${packToSave.title}" vào Phòng Ôn Thi!`);
            } else {
              const existingGuest = loadGuestSession();
              const guestSession =
                existingGuest ??
                buildGuestWorkspaceFromWizard({
                  userMode: 'student',
                  chronotype: 'day-balanced',
                  busyPreset: 'morning-classes',
                  customGoalTitle: packToSave.title,
                });
              saveGuestSession(guestSession.account, guestSession.data);
              const curPacks = loadStudyPacks(guestSession.account.id);
              saveStudyPacks(guestSession.account.id, [packToSave, ...curPacks]);
              setImportedStudyPackId(packToSave.id);
              setActiveAccount(guestSession.account);
              setData(guestSession.data);
              setActiveTab('study-studio');
              showToast(`Đã lưu "${packToSave.title}" vào Chế độ Khách — học & ôn ngay!`);
            }
            setDirectSharedPackState(null);
            setSharedPackToken(null);
            setPendingSharedStudyPack(null);
            clearSharedStudyPackFromUrl();
          }}
          onExit={() => {
            setDirectSharedPackState(null);
            setSharedPackToken(null);
            setPendingSharedStudyPack(null);
            clearSharedStudyPackFromUrl();
          }}
        />
      </Suspense>
    );
  }

  if (bootingCloud) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-300 px-4">
        <div className="flex flex-col items-center gap-3 text-center max-w-sm">
          <div className="flex items-center gap-2.5 text-sm font-medium">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
            <span>Đang đồng bộ không gian làm việc từ Cloud...</span>
          </div>
          {bootSlowHint && (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Kết nối Cloud đang phản hồi chậm hơn bình thường…
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBootSlowHint(false);
                    setBootAttempt((n) => n + 1);
                  }}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  Thử kết nối lại
                </button>
                <button
                  type="button"
                  onClick={finishBootWithFallback}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors"
                >
                  Mở bản trên máy / Tiếp tục
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!activeAccount || !data) {
    if (authGateView === 'landing') {
      return (
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-white dark:bg-zinc-950">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
            </div>
          }
        >
          {/* Viral 1-Link Classmate Study Pack Import Strip (zero-friction Guest launch!) */}
          {pendingSharedStudyPack && (
            <div className="sticky top-0 z-50 px-4 py-3 bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 text-white text-xs flex flex-col sm:flex-row sm:items-center justify-center gap-2.5 shadow-md">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  <strong>{pendingSharedStudyPack.sharedBy}</strong> vừa chia sẻ Bộ Ôn Thi:{' '}
                  <strong>{pendingSharedStudyPack.pack.title}</strong> (
                  {pendingSharedStudyPack.pack.mcqs.length} câu thi thử ·{' '}
                  {pendingSharedStudyPack.pack.flashcards.length} Flashcard SM-2)
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const existing = loadGuestSession();
                    const session =
                      existing ??
                      buildGuestWorkspaceFromWizard({
                        displayName: 'Sinh viên mới',
                        userMode: 'student',
                        chronotype: 'day-balanced',
                        busyPreset: 'morning-classes',
                      });
                    saveGuestSession(session.account, session.data);
                    const curPacks = loadStudyPacks(session.account.id);
                    const nextPacks = [pendingSharedStudyPack.pack, ...curPacks];
                    saveStudyPacks(session.account.id, nextPacks);
                    setActiveAccount(session.account);
                    setData(session.data);
                    setSelectedRoadmapId(session.data.roadmaps[0]?.id ?? null);
                    setImportedStudyPackId(pendingSharedStudyPack.pack.id);
                    setActiveTab('study-studio');
                    setPendingSharedStudyPack(null);
                    clearSharedStudyPackFromUrl();
                    showToast(
                      `Đã nhận Bộ Ôn Thi "${pendingSharedStudyPack.pack.title}"! Bắt đầu ôn và làm đề thi thử ngay nhé.`
                    );
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-xs shadow-xs"
                >
                  Nhận bộ ôn thi &amp; Làm đề ngay (Miễn phí) →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingSharedStudyPack(null);
                    clearSharedStudyPackFromUrl();
                  }}
                  className="p-1 rounded hover:bg-white/15"
                  aria-label="Đóng"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          <LandingPage
            incomingReferralCode={incomingReferralCode}
            onOpenLegalPage={(slug) => navigateLegalPage(slug)}
            onOpenFeedback={() => setFeedbackModalOpen(true)}
            onStartGuestWizard={() => {
              const existingGuest = loadGuestSession();
              if (existingGuest) {
                setActiveAccount(existingGuest.account);
                setData(existingGuest.data);
                setSelectedRoadmapId(existingGuest.data.roadmaps[0]?.id ?? null);
                setActiveTab('timeline');
                showToast('Đã mở lại không gian Trải nghiệm trên máy của bạn!');
                return;
              }
              trackFunnelEvent('wizard_start');
              setGuestWizardOpen(true);
            }}
            onOpenAuth={(mode, preselectTplId) => {
              if (preselectTplId) setPendingTemplateId(preselectTplId);
              if (typeof window !== 'undefined') {
                if (window.location.hash) window.history.replaceState({}, '', '/');
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
              setAuthInitialMode(mode);
              setAuthGateView('auth');
            }}
          />
          {guestWizardOpen && (
            <GuestWizardModal
              open={guestWizardOpen}
              onClose={() => setGuestWizardOpen(false)}
              onCompleteGuest={(guestAcc, guestData, summaryText) => {
                trackFunnelEvent('wizard_complete');
                trackFunnelOnce('schedule_created', { source: 'wizard' });
                setActiveAccount(guestAcc);
                setData(guestData);
                setSelectedRoadmapId(guestData.roadmaps[0]?.id ?? null);
                setActiveTab('timeline');
                setSelectedDate(getTodayKey());
                showToast(summaryText);
              }}
            />
          )}
          {feedbackModalOpen && (
            <FeedbackModal
              open={feedbackModalOpen}
              onClose={() => setFeedbackModalOpen(false)}
              pageTab="landing"
              onSubmitted={() => showToast('Cảm ơn bạn đã gửi góp ý cho PathFlow!')}
            />
          )}
        </Suspense>
      );
    }
    const pendingTemplateObj = pendingTemplateId
      ? COMMUNITY_ROADMAP_TEMPLATES.find((t) => t.id === pendingTemplateId) ?? null
      : null;

    return (
      <AuthScreen
        accounts={accounts}
        initialMode={authInitialMode}
        incomingReferralCode={incomingReferralCode}
        pendingTemplateTitle={pendingTemplateObj?.title ?? null}
        onTryTemplateAsGuest={
          pendingTemplateObj
            ? () => {
                const existingGuest = loadGuestSession();
                if (existingGuest) {
                  const nextData = applyTemplateToGuestWorkspace(
                    existingGuest.data,
                    pendingTemplateObj.id
                  );
                  saveGuestSession(existingGuest.account, nextData);
                  setActiveAccount(existingGuest.account);
                  setData(nextData);
                  setSelectedRoadmapId(nextData.roadmaps[0]?.id ?? null);
                } else {
                  const built = buildGuestWorkspaceFromWizard({
                    displayName: 'Bạn mới',
                    userMode: 'student',
                    chronotype: 'day-balanced',
                    busyPreset: 'morning-classes',
                    templateId: pendingTemplateObj.id,
                  });
                  saveGuestSession(built.account, built.data);
                  setActiveAccount(built.account);
                  setData(built.data);
                  setSelectedRoadmapId(built.data.roadmaps[0]?.id ?? null);
                }
                setPendingTemplateId(null);
                setActiveTab('roadmaps');
                showToast(
                  `Đã thêm mẫu "${pendingTemplateObj.title}" vào Chế độ Khách (giữ nguyên lịch hiện có).`
                );
              }
            : undefined
        }
        onBackToLanding={() => {
          guestCarryoverDataRef.current = null;
          clearGuestCarryoverPending();
          setAuthGateView('landing');
        }}
        onOpenLegalPage={(slug) => navigateLegalPage(slug)}
        onEnterGuestMode={() => {
          guestCarryoverDataRef.current = null;
          clearGuestCarryoverPending();
          const existingGuest = loadGuestSession();
          if (existingGuest) {
            setActiveAccount(existingGuest.account);
            setData(existingGuest.data);
            setSelectedRoadmapId(existingGuest.data.roadmaps[0]?.id ?? null);
            setActiveTab('timeline');
            showToast('Đã mở lại không gian Trải nghiệm trên máy của bạn!');
            return;
          }
          const built = buildGuestWorkspaceFromWizard({
            displayName: 'Bạn mới',
            userMode: 'student',
            chronotype: 'day-balanced',
            busyPreset: 'morning-classes',
          });
          saveGuestSession(built.account, built.data);
          setActiveAccount(built.account);
          setData(built.data);
          setSelectedRoadmapId(built.data.roadmaps[0]?.id ?? null);
          setActiveTab('overview');
          showToast('Đã vào Chế độ Khách — bạn có thể trải nghiệm ngay không cần tài khoản!');
        }}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  // Helper: find free slot for scheduling a lesson
  const findNextAvailableSlot = (date: string, duration: number): number => {
    const sameDay = data.timelineBlocks
      .filter((b) => b.date === date)
      .sort((a, b) => a.startMinute - b.startMinute);

    let candidate = 14 * 60;
    for (const block of sameDay) {
      const blockEnd = block.startMinute + block.durationMinutes;
      if (candidate + duration <= block.startMinute) {
        return candidate;
      }
      if (candidate < blockEnd) {
        candidate = blockEnd;
      }
    }
    return Math.min(21 * 60 + 30, candidate);
  };

  // --- Backup & Garden Unlocks ---
  const handleUnlockGardenItem = (
    kind: 'species' | 'pet',
    itemId: TreeSpeciesId | IslandPetId,
    costPoints: number,
    label: string
  ) => {
    if (!activeAccount || !data) return;
    const curRewards = ensureRewardsState(data.rewards);
    if (curRewards.points < costPoints) {
      showToast(`Bạn cần thêm ${costPoints - curRewards.points} điểm thưởng để mở khóa ${label}.`, 'error');
      return;
    }
    if (kind === 'species') {
      unlockGardenSpecies(activeAccount.id, itemId as TreeSpeciesId);
    } else {
      unlockIslandPet(activeAccount.id, itemId as IslandPetId);
    }
    setData((prev) => {
      if (!prev) return prev;
      const rw = ensureRewardsState(prev.rewards);
      return {
        ...prev,
        rewards: {
          ...rw,
          points: Math.max(0, rw.points - costPoints),
          history: [
            {
              id: createId('red'),
              type: 'redeem' as const,
              title: `Mở khóa Đảo Năng Lượng: ${label}`,
              points: -costPoints,
              createdAt: new Date().toISOString(),
            },
            ...rw.history,
          ].slice(0, 40),
        },
      };
    });
    launchCelebrationConfetti();
    showToast(`Đã mở khóa ${label} cho Đảo Năng Lượng của bạn! (-${costPoints}đ)`);
  };

  const handleExportJson = () => {
    const localExtras = collectLocalExtrasForCloud(activeAccount.id);
    exportAppDataToJson(data, activeAccount.username, localExtras);
    showToast('Đã tải file sao lưu JSON xuống máy (gồm lịch, lộ trình, Đảo Cây & Thú đồng hành).');
  };

  const handleRestoreBackupData = (nextData: AppData) => {
    saveConflictBackup(activeAccount.id, {
      replacedSource: 'local',
      reason: 'before-json-restore',
      remoteUpdatedAt: null,
      data,
    });
    if (nextData.syncedExtras) {
      hydrateSyncedExtrasToLocal(activeAccount.id, nextData.syncedExtras);
    }
    setData(nextData);
    setSelectedRoadmapId(nextData.roadmaps[0]?.id ?? null);
    showToast(
      'Đã khôi phục dữ liệu từ file sao lưu (bản sao dữ liệu cũ đã được lưu dự phòng trên máy).'
    );
  };

  const handleFeedCompanionPet = (): { ok: boolean; message: string } => {
    if (petFeedLockRef.current) {
      return { ok: false, message: 'Đang cho thú ăn, vui lòng chờ chút nhé.' };
    }
    petFeedLockRef.current = true;
    try {
      const todayKey = getTodayKey();
      const unlockedPets = getEffectiveGardenUnlocks(activeAccount.id, isFullUnlocked).unlockedPets;
      const curPet = normalizeCompanionPetSettings(data.profile.companionPet, unlockedPets);
      const outcome = feedCompanionPet(curPet, data.rewards, todayKey);
      if (!outcome.ok) {
        const msg =
          outcome.reason === 'daily_limit'
            ? `${curPet.customName} đã ăn đủ 3 bữa hôm nay rồi, hẹn mai nhé!`
            : `Cần ${outcome.neededPoints} điểm Focus để mua thêm phần ăn (bạn đang có ${outcome.currentPoints}đ). Hoàn thành 1 việc hoặc phiên Focus để nhận 1 phần ăn miễn phí hôm nay nhé!`;
        return { ok: false, message: msg };
      }

      // Atomic state update prevents double-spend even under rapid clicks
      setData((prev) => {
        if (!prev) return prev;
        const latestPet = normalizeCompanionPetSettings(prev.profile.companionPet, unlockedPets);
        const atomicOutcome = feedCompanionPet(latestPet, prev.rewards, todayKey);
        if (!atomicOutcome.ok) return prev;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            companionPet: atomicOutcome.nextSettings,
          },
          rewards: atomicOutcome.nextRewards,
        };
      });

      const msg = outcome.leveledUp
        ? `🎉 ${curPet.customName} vừa lớn lên Cấp ${outcome.newStage.stage} (${outcome.newStage.label})!`
        : outcome.usedFreeMeal
        ? `🍖 Đã cho ${curPet.customName} ăn phần miễn phí hôm nay!`
        : `🍖 Đã cho ${curPet.customName} ăn (-${outcome.pointsSpent}đ)!`;
      if (outcome.leveledUp) {
        launchCelebrationConfetti();
      }
      return { ok: true, message: msg };
    } finally {
      window.setTimeout(() => {
        petFeedLockRef.current = false;
      }, 350);
    }
  };

  // --- Auto-generate Balanced Week (preserving manual blocks) ---
  const handleAutoGenerateWeek = (forceMonthlyEvent: boolean) => {
    trackFunnelEvent('auto_schedule');
    trackFunnelOnce('schedule_created', { source: 'auto' });
    const snapshotBlocks = data.timelineBlocks;
    const weekDates = getWeekDates(selectedDate);
    const weekSet = new Set(weekDates);

    const existingFixedIntervalsByDate = buildManualIntervalsByDate(data.timelineBlocks, weekSet);

    const result = generateBalancedWeekSchedule(
      data.profile,
      data.roadmaps,
      selectedDate,
      {
        forceIncludeMonthlyEvent: forceMonthlyEvent,
        existingFixedIntervalsByDate,
        historyBlocks: data.timelineBlocks,
      }
    );

    setData((prev) => {
      if (!prev) return prev;
      const otherOrManual = prev.timelineBlocks.filter(
        (b) => !weekSet.has(b.date) || !b.isAutoGenerated
      );
      return {
        ...prev,
        timelineBlocks: [...otherOrManual, ...result.blocks].sort(
          (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
        ),
      };
    });

    const eventNote =
      result.summary.monthlyEventsTriggered.length > 0
        ? ` · Đã khóa sự kiện: ${result.summary.monthlyEventsTriggered[0]}`
        : '';
    const srsNote =
      result.summary.spacedReviewCount > 0
        ? `, ${result.summary.spacedReviewCount} phiên ôn Spaced +24h`
        : '';

    showToast(
      `Đã xếp lịch khoa học tuần này (${result.summary.classesCount} lịch cố định, ${result.summary.shiftsCount} ca làm, ${result.summary.studyBlocksCount} phiên tự học${srsNote}${eventNote}).`,
      'success',
      {
        undoLabel: 'Hoàn tác',
        undoAction: () => {
          setData((prev) => (prev ? { ...prev, timelineBlocks: snapshotBlocks } : prev));
        },
      }
    );
    setActiveTab('timeline');
  };

  // --- Full-Term Science-Optimized Planner (Today -> End of Term) ---
  const handleConfirmTermPlan = (payload: {
    termConfig: TermScheduleConfig;
    studyMethod: StudyProtocolId;
    enableSpacedRepetition: boolean;
    generateFullTerm: boolean;
    fromDate: string;
  }) => {
    const snapshotProfile = data.profile;
    const snapshotBlocks = data.timelineBlocks;
    const nextProfile: UserLifestyleProfile = {
      ...data.profile,
      termConfig: payload.termConfig,
      studyMethod: payload.studyMethod,
      enableSpacedRepetition: payload.enableSpacedRepetition,
    };

    if (payload.generateFullTerm && payload.termConfig.termEndDate) {
      const termResult = generateTermScheduleRange(
        nextProfile,
        data.roadmaps,
        data.timelineBlocks,
        payload.fromDate,
        payload.termConfig.termEndDate
      );
      setData((prev) =>
        prev
          ? {
              ...prev,
              profile: nextProfile,
              timelineBlocks: termResult.nextBlocks,
            }
          : prev
      );
      setTermPlannerOpen(false);
      setSelectedDate(payload.fromDate);
      setActiveTab('timeline');
      const preNote =
        termResult.summary.preTermWeeks > 0
          ? `${termResult.summary.preTermWeeks} tuần chạy đà + `
          : '';
      showToast(
        `Đã xếp xong ${termResult.summary.totalWeeks} tuần từ hôm nay → ${formatShortDateVi(
          payload.termConfig.termEndDate
        )} (${preNote}${termResult.summary.activeTermWeeks} tuần chính khóa, ${termResult.summary.examSprintWeeks} tuần ôn thi, ${termResult.summary.spacedReviewCount} phiên Spaced +24h)!`,
        'success',
        {
          undoLabel: 'Hoàn tác',
          undoAction: () => {
            setData((prev) =>
              prev
                ? { ...prev, profile: snapshotProfile, timelineBlocks: snapshotBlocks }
                : prev
            );
          },
        }
      );
    } else {
      const targetWeekDate = payload.termConfig.termStartDate || selectedDate;
      const weekSet = new Set(getWeekDates(targetWeekDate));
      const weekRes = generateBalancedWeekSchedule(
        nextProfile,
        data.roadmaps,
        targetWeekDate,
        {
          existingFixedIntervalsByDate: buildManualIntervalsByDate(data.timelineBlocks, weekSet),
          historyBlocks: data.timelineBlocks,
        }
      );
      setData((prev) => {
        if (!prev) return prev;
        const otherOrManual = prev.timelineBlocks.filter(
          (b) => !weekSet.has(b.date) || !b.isAutoGenerated
        );
        return {
          ...prev,
          profile: nextProfile,
          timelineBlocks: sortTimelineBlocks([...otherOrManual, ...weekRes.blocks]),
        };
      });
      setTermPlannerOpen(false);
      setSelectedDate(targetWeekDate);
      setActiveTab('timeline');
      showToast('Đã lưu phương pháp học khoa học & xếp lịch tuần thành công!', 'success', {
        undoLabel: 'Hoàn tác',
        undoAction: () => {
          setData((prev) =>
            prev
              ? { ...prev, profile: snapshotProfile, timelineBlocks: snapshotBlocks }
              : prev
          );
        },
      });
    }
  };

  // --- Roadmap handlers ---
  const handleCreateRoadmap = (roadmap: Roadmap) => {
    if (!isAccountPro(activeAccount, data.rewards) && data.roadmaps.length >= FREE_MAX_ROADMAPS) {
      showToast(
        `Gói Free tối đa ${FREE_MAX_ROADMAPS} lộ trình. Nâng cấp PathFlow Pro để tạo không giới hạn!`,
        'error'
      );
      setUpgradeModalOpen(true);
      return;
    }
    setData((prev) =>
      prev ? { ...prev, roadmaps: [roadmap, ...prev.roadmaps] } : prev
    );
    setSelectedRoadmapId(roadmap.id);
    showToast(`Đã tạo lộ trình "${roadmap.title}".`);
  };

  const handleUpdateRoadmap = (updated: Roadmap) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            roadmaps: prev.roadmaps.map((r) => (r.id === updated.id ? updated : r)),
          }
        : prev
    );
  };

  const handleDeleteRoadmap = (roadmapId: string) => {
    const nextRoadmaps = data.roadmaps.filter((r) => r.id !== roadmapId);
    setData((prev) =>
      prev ? { ...prev, roadmaps: prev.roadmaps.filter((r) => r.id !== roadmapId) } : prev
    );
    if (selectedRoadmapId === roadmapId) {
      setSelectedRoadmapId(nextRoadmaps[0]?.id ?? null);
    }
    showToast('Đã xoá lộ trình học.');
  };

  const handleToggleLessonComplete = (
    roadmapId: string,
    milestoneId: string,
    lessonId: string
  ) => {
    // Pre-compute points toast outside async React 19 state updater so toast always fires!
    let earnedMsg = '';
    const targetRm = data.roadmaps.find((rm) => rm.id === roadmapId);
    const targetMs = targetRm?.milestones.find((ms) => ms.id === milestoneId);
    const targetLs = targetMs?.lessons.find((l) => l.id === lessonId);
    if (targetRm && targetMs && targetLs && !targetLs.completed) {
      const willCompleteMs = targetMs.lessons.every((l) => (l.id === lessonId ? true : l.completed));
      const willCompleteRm = targetRm.milestones.every((ms) =>
        ms.lessons.length > 0 &&
        ms.lessons.every((l) => (ms.id === milestoneId && l.id === lessonId ? true : l.completed))
      );
      let totalPts = 50;
      let reason = `Hoàn thành bài học: ${targetLs.title}`;
      if (willCompleteMs) {
        totalPts += 150;
        reason += ' (+150đ xong Giai đoạn!)';
      }
      if (willCompleteRm) {
        totalPts += 500;
        reason += ' (+500đ chinh phục trọn Lộ trình!)';
      }
      const previewAw = awardPoints(data.rewards, totalPts, reason);
      earnedMsg = `+${totalPts + previewAw.streakBonus} điểm thưởng! ${reason}`;
    }

    setData((prev) => {
      if (!prev) return prev;
      let nextCompleted = false;
      let lessonTitle = '';
      let milestoneCompletedNow = false;
      let roadmapCompletedNow = false;

      const roadmaps = prev.roadmaps.map((rm) => {
        if (rm.id !== roadmapId) return rm;
        const wasRoadmapDone =
          rm.milestones.length > 0 &&
          rm.milestones.every((m) => m.lessons.length > 0 && m.lessons.every((l) => l.completed));

        const nextMilestones = rm.milestones.map((ms) => {
          if (ms.id !== milestoneId) return ms;
          const wasMsDone = ms.lessons.length > 0 && ms.lessons.every((l) => l.completed);
          const nextLessons = ms.lessons.map((l) => {
            if (l.id !== lessonId) return l;
            nextCompleted = !l.completed;
            lessonTitle = l.title;
            return {
              ...l,
              completed: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : undefined,
            };
          });
          const isMsDoneNow = nextLessons.length > 0 && nextLessons.every((l) => l.completed);
          if (!wasMsDone && isMsDoneNow) milestoneCompletedNow = true;
          return { ...ms, lessons: nextLessons };
        });

        const isRoadmapDoneNow =
          nextMilestones.length > 0 &&
          nextMilestones.every((m) => m.lessons.length > 0 && m.lessons.every((l) => l.completed));
        if (!wasRoadmapDone && isRoadmapDoneNow) roadmapCompletedNow = true;

        return { ...rm, milestones: nextMilestones };
      });

      const timelineBlocks = prev.timelineBlocks.map((b) =>
        b.linkedLessonId === lessonId ? { ...b, completed: nextCompleted } : b
      );

      let rewards = prev.rewards;
      if (nextCompleted) {
        let totalPts = 50;
        let reason = `Hoàn thành bài học: ${lessonTitle}`;
        if (milestoneCompletedNow) {
          totalPts += 150;
          reason += ' (+150đ xong Giai đoạn!)';
        }
        if (roadmapCompletedNow) {
          totalPts += 500;
          reason += ' (+500đ chinh phục trọn Lộ trình!)';
        }
        const aw = awardPoints(rewards, totalPts, reason);
        rewards = aw.nextState;
      }

      return { ...prev, roadmaps, timelineBlocks, rewards };
    });
    if (earnedMsg) showToast(earnedMsg);
  };

  // --- Timeline handlers ---
  const handleToggleBlockComplete = (blockId: string) => {
    const existingTarget = data.timelineBlocks.find((b) => b.id === blockId);
    let earnedMsg = '';
    let shouldFireAllDoneConfetti = false;
    let targetDateKey = '';

    if (existingTarget && !existingTarget.completed) {
      targetDateKey = existingTarget.date;
      trackFunnelOnce('first_task_completed', { source: 'timeline' });
      const pts = calculateBlockPoints(existingTarget);
      const previewAw = awardPoints(data.rewards, pts, `Hoàn thành: ${existingTarget.title}`);
      earnedMsg = `+${pts + previewAw.streakBonus} điểm thưởng khi hoàn thành "${existingTarget.title}"!`;

      // Check 100% daily completion transition (anti-repeat guard)
      const sameDayBlocks = data.timelineBlocks.filter((b) => b.date === existingTarget.date);
      const wasAllDoneBefore =
        sameDayBlocks.length > 0 && sameDayBlocks.every((b) => b.completed);
      const isAllDoneNow =
        sameDayBlocks.length > 0 &&
        sameDayBlocks.every((b) => (b.id === blockId ? true : b.completed));
      shouldFireAllDoneConfetti = shouldTriggerDailyAllDoneConfetti({
        dateKey: existingTarget.date,
        wasAllDoneBefore,
        isAllDoneNow,
        totalTasksForDay: sameDayBlocks.length,
        celebratedDates: celebratedAllDoneDaysRef.current,
      });

      // Notify companion pet + task UI micro-delight bounce
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('pathflow:task-completed', {
            detail: { blockId, dateKey: existingTarget.date, allDone: isAllDoneNow },
          })
        );
      }
    }

    setData((prev) => {
      if (!prev) return prev;
      const target = prev.timelineBlocks.find((b) => b.id === blockId);
      if (!target) return prev;
      const nextCompleted = !target.completed;

      const timelineBlocks = prev.timelineBlocks.map((b) =>
        b.id === blockId ? { ...b, completed: nextCompleted } : b
      );

      let roadmaps = prev.roadmaps;
      if (target.linkedRoadmapId && target.linkedMilestoneId && target.linkedLessonId) {
        roadmaps = prev.roadmaps.map((rm) => {
          if (rm.id !== target.linkedRoadmapId) return rm;
          return {
            ...rm,
            milestones: rm.milestones.map((ms) => {
              if (ms.id !== target.linkedMilestoneId) return ms;
              return {
                ...ms,
                lessons: ms.lessons.map((l) =>
                  l.id === target.linkedLessonId
                    ? {
                        ...l,
                        completed: nextCompleted,
                        completedAt: nextCompleted ? new Date().toISOString() : undefined,
                      }
                    : l
                ),
              };
            }),
          };
        });
      }

      let rewards = prev.rewards;
      let nextProfile = prev.profile;
      if (nextCompleted) {
        const pts = calculateBlockPoints(target);
        const aw = awardPoints(rewards, pts, `Hoàn thành: ${target.title}`);
        rewards = aw.nextState;
        const unlockedPets = getEffectiveGardenUnlocks(activeAccount.id, isFullUnlocked).unlockedPets;
        const curPet = normalizeCompanionPetSettings(prev.profile.companionPet, unlockedPets);
        const mealRes = grantDailyFreeMeal(curPet, getTodayKey());
        if (mealRes.newlyGranted) {
          nextProfile = { ...prev.profile, companionPet: mealRes.nextSettings };
        }
      }

      return { ...prev, profile: nextProfile, timelineBlocks, roadmaps, rewards };
    });
    if (shouldFireAllDoneConfetti && targetDateKey) {
      markDailyAllDoneConfettiFired(targetDateKey, celebratedAllDoneDaysRef.current);
      launchCelebrationConfetti({ durationMs: 1200, particleCount: 52 });
      showToast('🎉 Hoàn thành 100% việc hôm nay! Bạn giữ nhịp quá đỉnh!');
    } else if (earnedMsg) {
      showToast(earnedMsg);
    }
  };

  const handleSaveBlock = (block: TimelineBlock, isNew: boolean) => {
    if (isNew) {
      trackFunnelOnce('schedule_created', { source: 'manual' });
    }
    const prevBlocksSnapshot = data.timelineBlocks;
    setData((prev) =>
      prev
        ? {
            ...prev,
            timelineBlocks: isNew
              ? [...prev.timelineBlocks, block]
              : prev.timelineBlocks.map((b) => (b.id === block.id ? block : b)),
          }
        : prev
    );
    setSelectedDate(block.date);
    if (isNew) {
      showToast('Đã thêm khung giờ vào Timeline.');
    } else {
      showToast('Đã cập nhật khung giờ.', 'success', {
        undoLabel: 'Hoàn tác',
        durationMs: 6000,
        undoAction: () => {
          setData((prev) => (prev ? { ...prev, timelineBlocks: prevBlocksSnapshot } : prev));
        },
      });
    }
  };

  const handleUpdateBlockDirect = (block: TimelineBlock) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            timelineBlocks: prev.timelineBlocks.map((b) =>
              b.id === block.id ? block : b
            ),
          }
        : prev
    );
  };

  const handleDeleteBlock = (blockId: string) => {
    const deleted = data.timelineBlocks.find((b) => b.id === blockId);
    setData((prev) =>
      prev
        ? {
            ...prev,
            timelineBlocks: prev.timelineBlocks.filter((b) => b.id !== blockId),
          }
        : prev
    );
    if (deleted) {
      showToast(`Đã xoá "${deleted.title}".`, 'success', {
        undoLabel: 'Hoàn tác',
        undoAction: () => {
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  timelineBlocks: [...prev.timelineBlocks, deleted].sort(
                    (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
                  ),
                }
              : prev
          );
        },
      });
    } else {
      showToast('Đã xoá khung giờ.');
    }
  };

  const handleDuplicateBlockTomorrow = (block: TimelineBlock) => {
    const tomorrow = addDays(block.date, 1);
    const cloned: TimelineBlock = {
      ...block,
      id: createId('tb'),
      date: tomorrow,
      completed: false,
    };
    setData((prev) =>
      prev ? { ...prev, timelineBlocks: [...prev.timelineBlocks, cloned] } : prev
    );
    showToast('Đã nhân bản khung giờ sang ngày hôm sau.');
  };

  const handleConfirmHangout = (payload: {
    date: string;
    title: string;
    description?: string;
    startMinute: number;
    durationMinutes: number;
  }) => {
    const result = insertHangoutAndReschedule(data.timelineBlocks, payload);
    setData((prev) =>
      prev ? { ...prev, timelineBlocks: result.nextBlocks } : prev
    );
    setSelectedDate(payload.date);
    setHangoutModalOpen(false);
    if (result.movedBlocks.length > 0) {
      showToast(
        `Đã chốt kèo "${payload.title}"! ${result.movedBlocks.length} việc linh hoạt bị trùng đã tự dời gọn sang ngày hôm sau — đi chơi thoải mái nhé!`
      );
    } else {
      showToast(`Đã chốt kèo "${payload.title}" vào lịch! Đi chơi vui vẻ nhé!`);
    }
  };

  const handleScheduleLesson = (
    roadmap: Roadmap,
    milestoneId: string,
    lesson: LessonItem,
    date: string = getTodayKey()
  ) => {
    const duration = Math.max(15, Math.min(240, lesson.estimatedMinutes || 60));
    const startMinute = findNextAvailableSlot(date, duration);
    setBlockDraft({
      date,
      title: lesson.title,
      description: lesson.notes
        ? `${lesson.notes} (Lộ trình: ${roadmap.title})`
        : `Gắn từ lộ trình "${roadmap.title}"`,
      startMinute,
      durationMinutes: duration,
      category: 'study',
      priority: lesson.priority,
      completed: lesson.completed,
      linkedRoadmapId: roadmap.id,
      linkedMilestoneId: milestoneId,
      linkedLessonId: lesson.id,
    });
  };

  // --- AI & Profile handlers ---
  const handleUpdateAiSettings = (aiSettings: AiSettings) => {
    setData((prev) => (prev ? { ...prev, aiSettings } : prev));
  };

  const handleAppendAiMessages = (
    userText: string,
    assistantText: string,
    engine: 'gemini' | 'offline'
  ) => {
    const now = new Date().toISOString();
    setData((prev) =>
      prev
        ? {
            ...prev,
            aiMessages: [
              ...prev.aiMessages,
              { id: createId('msg'), role: 'user', content: userText, createdAt: now },
              {
                id: createId('msg'),
                role: 'assistant',
                content: assistantText,
                createdAt: now,
                engine,
              },
            ],
          }
        : prev
    );
  };

  const handleClearAiChat = () => {
    setData((prev) =>
      prev ? { ...prev, aiMessages: prev.aiMessages.slice(0, 1) } : prev
    );
  };

  const handleUpdateProfile = (profile: UserLifestyleProfile) => {
    setData((prev) => (prev ? { ...prev, profile } : prev));
  };

  const handleUpdateAccount = (patch: Partial<UserAccount>) => {
    if (!activeAccount) return;
    const next = { ...activeAccount, ...patch };
    setActiveAccount(next);
    if ('avatarUrl' in patch) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              profile: {
                ...prev.profile,
                avatarUrl: patch.avatarUrl,
              },
            }
          : prev
      );
    }
    if (!isCloud) {
      updateLocalAccountMeta(next);
      setAccounts(getAccounts());
    }
  };

  const handleChangeUsername = async (
    newUsername: string
  ): Promise<{ ok: boolean; username?: string; error?: string }> => {
    if (!activeAccount || isGuestAccount(activeAccount)) {
      return { ok: false, error: 'Đăng nhập để đặt tên @ riêng.' };
    }

    const checked = validateUsername(newUsername);
    if (!checked.ok) {
      return { ok: false, error: checked.error };
    }

    const oldUsername = activeAccount.username;
    let resolvedUsername = checked.username;

    if (shouldUseCloudSync(isCloud, activeAccount)) {
      const res = await updateCloudUsername(checked.username);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      resolvedUsername = res.username;
      if (res.updatedAt) {
        // Align optimistic-lock baseline with RPC's updated_at so next edit never triggers a false conflict
        setCloudUpdatedAt(res.updatedAt, activeAccount.id);
        skipNextCloudSaveRef.current = true;
      }
    } else {
      const existing = getAccounts().find(
        (acc) =>
          acc.id !== activeAccount.id &&
          acc.username.trim().toLowerCase() === checked.username
      );
      if (existing) {
        return { ok: false, error: 'Tên @ này đã có người sử dụng. Vui lòng chọn tên khác.' };
      }
    }

    const nextAccount: UserAccount = { ...activeAccount, username: resolvedUsername };
    setActiveAccount(nextAccount);
    if (!isCloud) {
      updateLocalAccountMeta(nextAccount);
      setAccounts(getAccounts());
    }

    // Keep local Link-in-Bio cache aligned with the new @username (remove stale old handle key)
    if (data) {
      if (oldUsername.toLowerCase() !== resolvedUsername.toLowerCase()) {
        saveLocalPublicProfile(oldUsername, null);
      }
      const snap = buildPublicProfilePayload(
        nextAccount,
        data,
        loadFocusGarden(nextAccount.id),
        loadCustomTreeConfig(nextAccount.id)
      );
      saveLocalPublicProfile(resolvedUsername, snap);
    }

    showToast(`Đã đổi tên @ thành @${resolvedUsername}!`);
    return { ok: true, username: resolvedUsername };
  };

  // --- Apply Smart Import (Image / Text / .ics / .csv / External AI JSON + Term Date Range) ---
  const handleApplySmartImport = (
    bundle: {
      roadmap?: Roadmap;
      fixedEvents: FixedWeeklyEvent[];
      timelineBlocks: TimelineBlock[];
      termStartDate?: string;
      termEndDate?: string;
      termName?: string;
    },
    scope: ImportScheduleScope
  ) => {
    const todayKey = getTodayKey();
    const nextRoadmaps = bundle.roadmap
      ? [bundle.roadmap, ...data.roadmaps]
      : data.roadmaps;
    const mergedExistingBlocks =
      bundle.timelineBlocks.length > 0
        ? [...data.timelineBlocks, ...bundle.timelineBlocks]
        : data.timelineBlocks;

    const mergedTermConfig: TermScheduleConfig | undefined =
      bundle.termStartDate || bundle.termEndDate
        ? {
            termName:
              bundle.termName ||
              data.profile.termConfig?.termName ||
              'Học kỳ mới',
            termStartDate:
              bundle.termStartDate || data.profile.termConfig?.termStartDate,
            termEndDate:
              bundle.termEndDate ||
              data.profile.termConfig?.termEndDate ||
              (bundle.termStartDate ? addDays(bundle.termStartDate, 112) : undefined),
          }
        : data.profile.termConfig;

    const nextProfile: UserLifestyleProfile = {
      ...data.profile,
      termConfig: mergedTermConfig,
      fixedWeeklyEvents: [
        ...data.profile.fixedWeeklyEvents,
        ...bundle.fixedEvents,
      ],
    };

    if (scope === 'full-term') {
      const endDate =
        mergedTermConfig?.termEndDate ||
        addDays(mergedTermConfig?.termStartDate || todayKey, 112);
      const termResult = generateTermScheduleRange(
        nextProfile,
        nextRoadmaps,
        mergedExistingBlocks,
        todayKey,
        endDate
      );
      setData((prev) =>
        prev
          ? {
              ...prev,
              profile: nextProfile,
              roadmaps: nextRoadmaps,
              timelineBlocks: termResult.nextBlocks,
            }
          : prev
      );
      if (bundle.roadmap) setSelectedRoadmapId(bundle.roadmap.id);
      setSelectedDate(todayKey);
      setActiveTab('timeline');
      const startNote = mergedTermConfig?.termStartDate
        ? ` (tiết học cố định tự khóa từ ${formatShortDateVi(
            mergedTermConfig.termStartDate
          )})`
        : '';
      showToast(
        `Đã nhập dữ liệu & xếp toàn bộ ${termResult.summary.totalWeeks} tuần từ hôm nay → ${formatShortDateVi(
          endDate
        )}${startNote}!`
      );
    } else if (scope === 'week') {
      const targetDate = mergedTermConfig?.termStartDate || selectedDate;
      const weekDates = getWeekDates(targetDate);
      const weekSet = new Set(weekDates);
      const result = generateBalancedWeekSchedule(
        nextProfile,
        nextRoadmaps,
        targetDate,
        {
          existingFixedIntervalsByDate: buildManualIntervalsByDate(mergedExistingBlocks, weekSet),
          historyBlocks: mergedExistingBlocks,
        }
      );
      setData((prev) => {
        if (!prev) return prev;
        const otherOrManual = mergedExistingBlocks.filter(
          (b) => !weekSet.has(b.date) || !b.isAutoGenerated
        );
        return {
          ...prev,
          profile: nextProfile,
          roadmaps: nextRoadmaps,
          timelineBlocks: sortTimelineBlocks([...otherOrManual, ...result.blocks]),
        };
      });
      if (bundle.roadmap) setSelectedRoadmapId(bundle.roadmap.id);
      setSelectedDate(targetDate);
      setActiveTab('timeline');
      showToast(
        `Đã nhập dữ liệu & tự lập lịch tuần ${formatShortDateVi(targetDate)} thành công!`
      );
    } else {
      setData((prev) =>
        prev
          ? {
              ...prev,
              profile: nextProfile,
              roadmaps: nextRoadmaps,
              timelineBlocks: mergedExistingBlocks.sort(
                (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
              ),
            }
          : prev
      );
      if (bundle.timelineBlocks.length > 0) {
        setSelectedDate(bundle.timelineBlocks[0].date);
        setActiveTab('timeline');
      } else if (bundle.roadmap) {
        setSelectedRoadmapId(bundle.roadmap.id);
        setActiveTab('roadmaps');
      } else {
        setActiveTab('profile');
      }
      showToast('Đã đẩy dữ liệu nhập từ bên ngoài vào tài khoản của bạn!');
    }
  };

  // --- Rewards & Points handlers ---
  const handleRedeemReward = (reward: RewardItem, addToTimelineToday: boolean) => {
    const res = redeemReward(data.rewards, reward);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    const todayKey = getTodayKey();
    let extraBlock: TimelineBlock | null = null;
    if (addToTimelineToday && reward.durationMinutes) {
      const startMinute = findNextAvailableSlot(todayKey, reward.durationMinutes);
      extraBlock = {
        id: createId('tb'),
        date: todayKey,
        title: `${reward.emoji} Đổi thưởng: ${reward.title}`,
        description: 'Phần thưởng xứng đáng sau khi hoàn thành mục tiêu — tận hưởng trọn vẹn nhé!',
        startMinute,
        durationMinutes: reward.durationMinutes,
        category: reward.category === 'rest' ? 'break' : 'social',
        priority: 'medium',
        completed: false,
        isAutoGenerated: false,
      };
    }

    setData((prev) =>
      prev
        ? {
            ...prev,
            rewards: res.nextState,
            timelineBlocks: extraBlock
              ? [...prev.timelineBlocks, extraBlock].sort(
                  (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
                )
              : prev.timelineBlocks,
          }
        : prev
    );

    showToast(
      extraBlock
        ? `Chúc mừng! Đã đổi "${reward.title}" (-${reward.costPoints}đ) và xếp lịch tận hưởng ngay hôm nay!`
        : `Chúc mừng! Bạn đã đổi thưởng "${reward.title}" (-${reward.costPoints}đ)!`
    );
  };

  const handleAddCustomReward = (reward: RewardItem) => {
    setData((prev) => {
      if (!prev) return prev;
      const st = ensureRewardsState(prev.rewards);
      return {
        ...prev,
        rewards: {
          ...st,
          catalog: [reward, ...st.catalog],
        },
      };
    });
    showToast(`Đã thêm phần thưởng "${reward.title}" vào kho của bạn!`);
  };

  const handleDeleteReward = (rewardId: string) => {
    setData((prev) => {
      if (!prev) return prev;
      const st = ensureRewardsState(prev.rewards);
      return {
        ...prev,
        rewards: {
          ...st,
          catalog: st.catalog.filter((r) => r.id !== rewardId),
        },
      };
    });
    showToast('Đã xoá phần thưởng khỏi danh sách.');
  };

  // --- Cross-App Lesson Update, Library Resource Sync & Quiz Rewards ---
  const handleUpdateLessonDirect = (
    roadmapId: string,
    milestoneId: string,
    updatedLesson: LessonItem
  ) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        roadmaps: prev.roadmaps.map((rm) =>
          rm.id !== roadmapId
            ? rm
            : {
                ...rm,
                milestones: rm.milestones.map((ms) =>
                  ms.id !== milestoneId
                    ? ms
                    : {
                        ...ms,
                        lessons: ms.lessons.map((l) =>
                          l.id === updatedLesson.id ? updatedLesson : l
                        ),
                      }
                ),
              }
        ),
      };
    });
  };

  const handleAddResourceToLesson = (
    roadmapId: string,
    milestoneId: string,
    lessonId: string,
    resource: LessonResource
  ) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        roadmaps: prev.roadmaps.map((rm) =>
          rm.id !== roadmapId
            ? rm
            : {
                ...rm,
                milestones: rm.milestones.map((ms) =>
                  ms.id !== milestoneId
                    ? ms
                    : {
                        ...ms,
                        lessons: ms.lessons.map((l) =>
                          l.id !== lessonId
                            ? l
                            : {
                                ...l,
                                resourceUrl: l.resourceUrl || resource.url,
                                resources: [...(l.resources ?? []), resource],
                              }
                        ),
                      }
                ),
              }
        ),
      };
    });
  };

  const handleQuizCompleted = (
    correct: number,
    total: number,
    lessonTitle: string
  ) => {
    const earned = Math.max(10, correct * 10 + (correct === total ? 20 : 0));
    setData((prev) => {
      if (!prev) return prev;
      const aw = awardPoints(
        prev.rewards,
        earned,
        `Hoàn thành Quiz (${correct}/${total} đúng): ${lessonTitle}`
      );
      return { ...prev, rewards: aw.nextState };
    });
    showToast(
      `Bạn đúng ${correct}/${total} câu — nhận ngay +${earned} điểm thưởng!`
    );
    if (correct > 0) launchCelebrationConfetti();
  };

  const handleFocusSessionCompleted = (
    minutes: number,
    lessonTitle: string,
    overridePoints?: number
  ) => {
    trackFunnelEvent('focus_complete');
    const earned =
      typeof overridePoints === 'number' && overridePoints > 0
        ? Math.round(overridePoints)
        : Math.max(15, Math.round(minutes * 1.2));
    setData((prev) => {
      if (!prev) return prev;
      const aw = awardPoints(
        prev.rewards,
        earned,
        `Hoàn thành phiên Focus ${minutes} phút: ${lessonTitle}`
      );
      const unlockedPets = getEffectiveGardenUnlocks(activeAccount.id, isFullUnlocked).unlockedPets;
      const curPet = normalizeCompanionPetSettings(prev.profile.companionPet, unlockedPets);
      const mealRes = grantDailyFreeMeal(curPet, getTodayKey());
      const nextProfile = mealRes.newlyGranted
        ? { ...prev.profile, companionPet: mealRes.nextSettings }
        : prev.profile;
      const syncedExtras = collectLocalExtrasForCloud(activeAccount.id) ?? prev.syncedExtras;
      return { ...prev, profile: nextProfile, rewards: aw.nextState, syncedExtras };
    });
    showToast(
      `Hoàn thành phiên Focus ${minutes} phút "${lessonTitle}" — nhận +${earned} điểm thưởng!`
    );
  };

  const handleRateSrsCard = (
    roadmapId: string,
    milestoneId: string,
    lessonId: string,
    cardId: string,
    rating: SrsRating
  ) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        roadmaps: prev.roadmaps.map((rm) =>
          rm.id !== roadmapId
            ? rm
            : {
                ...rm,
                milestones: rm.milestones.map((ms) =>
                  ms.id !== milestoneId
                    ? ms
                    : {
                        ...ms,
                        lessons: ms.lessons.map((l) =>
                          l.id !== lessonId
                            ? l
                            : {
                                ...l,
                                recallCards: (l.recallCards ?? []).map((c) =>
                                  c.id !== cardId
                                    ? c
                                    : { ...c, srs: computeNextSrsState(c.srs, rating) }
                                ),
                              }
                        ),
                      }
                ),
              }
        ),
      };
    });
  };

  const handleFinishSrsSession = (reviewedCount: number) => {
    const pts = reviewedCount * 5 + 20;
    setData((prev) => {
      if (!prev) return prev;
      const aw = awardPoints(
        prev.rewards,
        pts,
        `Hoàn thành phiên Ôn tập SM-2 (${reviewedCount} thẻ Flashcard)`
      );
      return { ...prev, rewards: aw.nextState };
    });
    showToast(`Tuyệt vời! Bạn vừa ôn ${reviewedCount} thẻ SM-2 và nhận +${pts} điểm thưởng!`);
    launchCelebrationConfetti();
  };

  const handleBookCommonSlot = (payload: {
    date: string;
    title: string;
    startMinute: number;
    durationMinutes: number;
  }) => {
    const block: TimelineBlock = {
      id: createId('tb'),
      date: payload.date,
      title: payload.title,
      description: 'Khung giờ rảnh chung được PathFlow tìm và chốt tự động.',
      startMinute: payload.startMinute,
      durationMinutes: payload.durationMinutes,
      category: 'social',
      priority: 'medium',
      completed: false,
      isAutoGenerated: false,
    };
    setData((prev) =>
      prev
        ? {
            ...prev,
            timelineBlocks: [...prev.timelineBlocks, block].sort(
              (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute
            ),
          }
        : prev
    );
    setSelectedDate(payload.date);
    setActiveTab('timeline');
    showToast(`Đã chốt "${payload.title}" vào ngày ${formatShortDateVi(payload.date)}!`);
  };

  const handleInstallPwa = async () => {
    if (!pwaPromptEvent) return;
    await pwaPromptEvent.prompt();
    const choice = await pwaPromptEvent.userChoice;
    if (choice.outcome === 'accepted') {
      showToast('Đã cài đặt ứng dụng PathFlow AI lên thiết bị của bạn!');
      setPwaPromptEvent(null);
    }
  };

  const handleAiUsed = () => {
    setData((prev) => (prev ? incrementLocalAiUsage(prev) : prev));
  };

  const handleExportCalendarIcs = () => {
    const todayKey = getTodayKey();
    const upcomingOrWeek = data.timelineBlocks.filter((b) => b.date >= todayKey);
    const toExport =
      upcomingOrWeek.length > 0
        ? upcomingOrWeek
        : data.timelineBlocks.filter((b) =>
            new Set(getWeekDates(selectedDate)).has(b.date)
          );
    if (toExport.length === 0) {
      showToast('Chưa có khung giờ nào trên Timeline để xuất lịch .ics.', 'error');
      return;
    }
    const count = exportBlocksToIcs(
      toExport,
      `PathFlow · ${activeAccount.displayName}`,
      `pathflow-${activeAccount.username}-${todayKey}.ics`
    );
    showToast(
      `Đã xuất ${count} khung giờ sang file .ics (kèm nhắc trước 15 phút). Mở file để nhập vào Google / Apple Calendar!`
    );
  };

  const handleCloneSharedRoadmap = () => {
    if (!pendingSharedRoadmap) return;
    handleCreateRoadmap(pendingSharedRoadmap.roadmap);
    setActiveTab('roadmaps');
    setPendingSharedRoadmap(null);
    clearSharedRoadmapFromUrl();
    showToast(
      `Đã nhân bản lộ trình "${pendingSharedRoadmap.roadmap.title}" vào tài khoản của bạn!`
    );
  };

  const handleImportSharedStudyPackInWorkspace = () => {
    if (!pendingSharedStudyPack || !activeAccount) return;
    const curPacks = loadStudyPacks(activeAccount.id);
    saveStudyPacks(activeAccount.id, [pendingSharedStudyPack.pack, ...curPacks]);
    setImportedStudyPackId(pendingSharedStudyPack.pack.id);
    setActiveTab('study-studio');
    setPendingSharedStudyPack(null);
    clearSharedStudyPackFromUrl();
    showToast(
      `Đã lưu Bộ Ôn Thi "${pendingSharedStudyPack.pack.title}" vào Phòng Ôn Thi AI!`
    );
  };

  const handleSaveStudyPackToRoadmap = (pack: StudyPack) => {
    const now = new Date().toISOString();
    const newRoadmap: Roadmap = {
      id: createId('rm'),
      title: pack.title,
      category: pack.subjectTag || 'Ôn thi đại học',
      description: `Khởi tạo từ Phòng Ôn Thi AI (${pack.sourceName})${
        pack.examDate ? ` · Ngày thi dự kiến: ${pack.examDate}` : ''
      }`,
      color: 'indigo',
      difficulty: 'hard',
      targetDate: pack.examDate,
      createdAt: now,
      milestones: [
        {
          id: createId('ms'),
          title: 'Trọng tâm ôn thi & Đề luyện tập',
          lessons: [
            {
              id: createId('ls'),
              title: `${pack.title} — Tóm tắt, ${pack.flashcards.length} Flashcard SM-2 & ${pack.mcqs.length} câu thi thử`,
              estimatedMinutes: 60,
              priority: 'high',
              completed: false,
              notes: pack.summaryBullets.map((b, i) => `${i + 1}. ${b}`).join('\n'),
              recallCards: pack.flashcards,
              practiceSet: {
                id: createId('exset'),
                title: `Đề thi thử: ${pack.title}`,
                generatedAt: now,
                mcqs: pack.mcqs,
                written: [],
              },
              resources: [],
            },
          ],
        },
      ],
    };
    handleCreateRoadmap(newRoadmap);
    showToast(
      `Đã lưu "${pack.title}" kèm ${pack.flashcards.length} thẻ SM-2 vào Lộ trình của bạn!`
    );
  };

  const isFullUnlocked =
    isAdminOrTesterAccount(activeAccount, data.rewards) ||
    Boolean(data.rewards?.unlockedAllGarden);
  const onlineFriendsCount = countOnlineFriends(
    friends,
    onlinePeers,
    isGuestAccount(activeAccount)
  );
  const rewardsSnapshot = ensureRewardsState(data.rewards);
  const handleGuestSignInPrompt = () => {
    guestCarryoverDataRef.current = data;
    markGuestCarryoverPending();
    setActiveAccount(null);
    setData(null);
    setAuthInitialMode('login');
    setAuthGateView('auth');
  };
  const handleOpenBackupFromMenu = () => {
    setProfileTabRequest({ tab: 'backup', nonce: Date.now() });
    setActiveTab('profile');
    setTimeout(() => {
      const el = document.querySelector('[data-testid="data-backup-section"]');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  };

  return (
    <div className="pf-workspace-shell min-h-screen w-full max-w-full overflow-x-clip flex bg-zinc-50/40 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <AmbientEffectOverlay mode={ambientOverlayMode} />
      <Sidebar
        account={activeAccount}
        appData={data}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        roadmaps={data.roadmaps}
        selectedRoadmapId={selectedRoadmapId}
        onSelectRoadmap={setSelectedRoadmapId}
        theme={data.theme}
        activeTheme={activeTheme}
        pinnedThemeIds={pinnedThemeIds}
        onSelectTheme={handleSelectAppTheme}
        onOpenThemeStudio={() => setThemeStudioOpen(true)}
        onOpenFriends={() => setFriendsModalOpen(true)}
        onlineFriendsCount={onlineFriendsCount}
        totalFriendsCount={friends.length}
        onToggleTheme={handleToggleTheme}
        onLogout={handleLogout}
        onGuestSignIn={() => {
          guestCarryoverDataRef.current = data;
          markGuestCarryoverPending();
          setActiveAccount(null);
          setData(null);
          setAuthInitialMode('login');
          setAuthGateView('auth');
        }}
        onOpenUpgrade={() => setUpgradeModalOpen(true)}
        canInstallPwa={Boolean(pwaPromptEvent)}
        onInstallPwa={handleInstallPwa}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        syncMode={shouldUseCloudSync(isCloud, activeAccount) ? 'cloud' : 'local'}
        syncStatus={syncStatus}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Unified sticky topbar (Mobile + Desktop) — no transform so Avatar Menu right-0 never clips */}
        <header className="pf-app-topbar pf-liquid-glass sticky top-0 z-30 pf-safe-top w-full max-w-full min-h-14 px-2 sm:px-5 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-1 sm:gap-2">
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="pf-topbar-btn pf-pressable lg:hidden min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100/80 dark:hover:bg-zinc-800"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden flex items-center gap-1.5 shrink-0">
              <PathFlowLogo size={24} />
              <span className="text-[13px] font-bold whitespace-nowrap tracking-tight">PathFlow</span>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {activeTab === 'overview'
                  ? 'Hôm nay'
                  : activeTab === 'timeline'
                  ? 'Lịch'
                  : activeTab === 'study-studio'
                  ? 'Ôn tập'
                  : activeTab === 'profile'
                  ? 'Tôi'
                  : activeTab === 'focus-rooms'
                  ? 'Focus Room'
                  : activeTab === 'tree-studio'
                  ? 'Đảo Cây'
                  : activeTab === 'roadmaps'
                  ? 'Lộ trình'
                  : activeTab === 'ai-coach'
                  ? 'AI Cố vấn'
                  : activeTab === 'import'
                  ? 'Quét TKB'
                  : activeTab === 'library'
                  ? 'Kho mẫu'
                  : activeTab === 'rewards'
                  ? 'Thưởng'
                  : 'Quản trị Admin'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Single "+" button on mobile opening quick-action menu */}
            <div className="relative lg:hidden shrink-0">
              <button
                type="button"
                onClick={() => setMobileQuickMenuOpen((v) => !v)}
                aria-expanded={mobileQuickMenuOpen}
                aria-haspopup="menu"
                aria-label="Mở menu tác vụ nhanh"
                data-testid="mobile-quick-add-btn"
                className="min-w-[44px] min-h-[44px] rounded-xl border border-zinc-300 dark:border-zinc-700 !bg-zinc-900 !text-white dark:!bg-zinc-100 dark:!text-zinc-900 flex items-center justify-center shadow-xs"
              >
                <Plus className="w-4 h-4" />
              </button>

              {mobileQuickMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setMobileQuickMenuOpen(false)}
                  />
                  <div className="pf-modal-enter absolute right-0 mt-2 w-56 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl p-1.5 z-40 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileQuickMenuOpen(false);
                        setCommandPaletteOpen(true);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between"
                    >
                      <span>Thêm nhanh / Lệnh nhanh</span>
                      <span className="text-[10px] font-mono text-zinc-400">Ctrl+K</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileQuickMenuOpen(false);
                        setActiveTab('import');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      Nhập lịch / Quét TKB (AI)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileQuickMenuOpen(false);
                        setActiveTab('ai-coach');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                    >
                      AI Cố vấn học tập
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Top-Right Friends Button + Avatar Menu (with 4 Presence Statuses) */}
            <TopRightAccountBar
              account={activeAccount}
              streakDays={rewardsSnapshot.streakDays}
              presenceStatus={presenceStatus}
              onChangePresenceStatus={handleChangePresenceStatus}
              onlineFriendsCount={onlineFriendsCount}
              totalFriendsCount={friends.length}
              activeTheme={activeTheme}
              syncMode={shouldUseCloudSync(isCloud, activeAccount) ? 'cloud' : 'local'}
              syncStatus={syncStatus}
              onOpenFriends={() => setFriendsModalOpen(true)}
              onOpenStreak={() => setActiveTab('rewards')}
              onOpenProfile={() => {
                setProfileTabRequest({ tab: 'profile', nonce: Date.now() });
                setActiveTab('profile');
              }}
              onOpenThemeStudio={() => setThemeStudioOpen(true)}
              onToggleThemeMode={handleToggleTheme}
              onOpenBackup={handleOpenBackupFromMenu}
              onOpenFeedback={() => setFeedbackModalOpen(true)}
              notifications={buildNotificationItems({
                incomingRequests: incomingFriendRequests,
                announcement,
                blocks: data.timelineBlocks,
                roadmaps: data.roadmaps,
                readIds: readNotifIds,
              })}
              onMarkAllNotificationsRead={() => {
                const currentItems = buildNotificationItems({
                  incomingRequests: incomingFriendRequests,
                  announcement,
                  blocks: data.timelineBlocks,
                  roadmaps: data.roadmaps,
                  readIds: readNotifIds,
                });
                setReadNotifIds(markAllNotificationsRead(activeAccount.id, currentItems));
              }}
              onMarkNotificationRead={(notifId) => {
                const next = new Set(readNotifIds);
                next.add(notifId);
                saveReadNotificationIds(activeAccount.id, next);
                setReadNotifIds(next);
              }}
              onNotificationAction={(action: NotificationAction) => {
                if (action.type === 'open_timeline') {
                  setActiveTab('timeline');
                  if (action.blockId) {
                    const target = data.timelineBlocks.find((b) => b.id === action.blockId);
                    if (target) setSelectedDate(target.date);
                  }
                } else if (action.type === 'open_focus') {
                  setSanctuaryTarget({
                    open: true,
                    taskTitle: action.title,
                    minutes: action.durationMinutes,
                  });
                } else if (action.type === 'open_roadmaps') {
                  if (action.roadmapId) setSelectedRoadmapId(action.roadmapId);
                  setActiveTab('roadmaps');
                } else if (action.type === 'open_srs') {
                  setSrsReviewOpen(true);
                } else if (action.type === 'open_friends') {
                  setFriendsModalOpen(true);
                }
              }}
              onAcceptFriendRequest={handleAcceptFriendRequest}
              onDeclineFriendRequest={handleDeclineFriendRequest}
              onRefreshNotifications={() => void refreshFriendGraph()}
              onGuestSignIn={handleGuestSignInPrompt}
              onLogout={handleLogout}
            />
          </div>
        </header>

        {/* Guest Sandbox Mode Conversion Banner — compact 1-line & dismissible on mobile */}
        {isGuestAccount(activeAccount) && !guestBannerDismissed && (
          <div className="px-3 sm:px-5 py-1.5 bg-indigo-600 text-white text-xs flex items-center justify-between gap-2 border-b border-indigo-500">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">Đang dùng thử cục bộ</span>
                <span className="hidden sm:inline">
                  Đang dùng thử ở <strong>Chế độ Trải nghiệm (lưu trên máy)</strong> — Đăng ký miễn phí để đồng bộ điện thoại.
                </span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  guestCarryoverDataRef.current = data;
                  markGuestCarryoverPending();
                  setActiveAccount(null);
                  setData(null);
                  setAuthInitialMode('register');
                  setAuthGateView('auth');
                }}
                className="px-3 py-1.5 min-h-[44px] sm:min-h-0 inline-flex items-center rounded-lg bg-white text-indigo-700 hover:bg-indigo-50 font-semibold text-[11px] whitespace-nowrap transition-colors"
              >
                Lưu Cloud →
              </button>
              <button
                type="button"
                onClick={() => setGuestBannerDismissed(true)}
                aria-label="Đóng thông báo chế độ khách"
                className="p-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center rounded-md text-indigo-100 hover:text-white hover:bg-white/15 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Global Admin Broadcast Announcement Banner */}
        {announcement?.active &&
          announcement.message.trim() &&
          dismissedAnnAt !== announcement.updatedAt && (
            <div
              className={`px-4 sm:px-6 py-2.5 text-xs flex items-center justify-between gap-3 border-b ${
                announcement.level === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200'
                  : announcement.level === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                  : 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Megaphone className="w-3.5 h-3.5 shrink-0" />
                <span className="font-medium truncate">{announcement.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setDismissedAnnAt(announcement.updatedAt)}
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                aria-label="Ẩn thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

        {/* Shared Classmate Study Pack One-Click Import Banner */}
        {pendingSharedStudyPack && (
          <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-indigo-600 to-emerald-600 text-white text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-indigo-500">
            <div className="flex items-center gap-2 min-w-0">
              <GraduationCap className="w-4 h-4 shrink-0 text-amber-300" />
              <span className="truncate">
                <strong>{pendingSharedStudyPack.sharedBy}</strong> chia sẻ Bộ Ôn Thi:{' '}
                <strong>{pendingSharedStudyPack.pack.title}</strong> (
                {pendingSharedStudyPack.pack.mcqs.length} câu thi thử ·{' '}
                {pendingSharedStudyPack.pack.flashcards.length} Flashcard SM-2)
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleImportSharedStudyPackInWorkspace}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-white text-indigo-700 hover:bg-indigo-50 transition-colors"
              >
                Nhận vào Phòng Ôn Thi AI
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingSharedStudyPack(null);
                  clearSharedStudyPackFromUrl();
                }}
                className="p-1 rounded hover:bg-white/15"
                aria-label="Đóng"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Shared Public Roadmap One-Click Clone Banner */}
        {pendingSharedRoadmap && (
          <div className="px-4 sm:px-6 py-3 bg-indigo-600 text-white text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-indigo-500">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 shrink-0 text-amber-300" />
              <span className="truncate">
                {pendingSharedRoadmap.sharedBy ? (
                  <>
                    <strong>{pendingSharedRoadmap.sharedBy}</strong> chia sẻ cho bạn lộ trình:{' '}
                  </>
                ) : (
                  'Bạn đang mở lộ trình được chia sẻ: '
                )}
                <strong>{pendingSharedRoadmap.roadmap.title}</strong> (
                {pendingSharedRoadmap.roadmap.milestones.reduce(
                  (s, m) => s + m.lessons.length,
                  0
                )}{' '}
                bài học)
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCloneSharedRoadmap}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-white text-indigo-700 hover:bg-indigo-50 transition-colors"
              >
                Nhân bản vào tài khoản tôi
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingSharedRoadmap(null);
                  clearSharedRoadmapFromUrl();
                }}
                className="p-1 rounded hover:bg-white/15"
                aria-label="Đóng"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main workspace content */}
        <main ref={mainScrollRef} className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <div key={activeTab} className="pf-view-enter">
          <Suspense
            fallback={
              <div className="py-20 flex items-center justify-center gap-2 text-xs text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                <span>Đang tải giao diện...</span>
              </div>
            }
          >
          {activeTab === 'overview' && (
            <OverviewView
              account={activeAccount}
              profile={data.profile}
              roadmaps={data.roadmaps}
              timelineBlocks={data.timelineBlocks}
              onToggleBlockComplete={handleToggleBlockComplete}
              onNavigateTab={setActiveTab}
              onOpenRoadmap={(id) => {
                setSelectedRoadmapId(id);
                setActiveTab('roadmaps');
              }}
              onQuickScheduleLesson={(rm, msId, ls) =>
                handleScheduleLesson(rm, msId, ls, getTodayKey())
              }
              onOpenSrsReview={() => setSrsReviewOpen(true)}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
              onRebalanceWeek={() => handleAutoGenerateWeek(false)}
              onOpenSanctuary={(taskTitle, minutes) =>
                setSanctuaryTarget({ open: true, taskTitle, minutes })
              }
              onFocusSessionCompleted={handleFocusSessionCompleted}
              onApplySmartReplan={handleApplySmartReplan}
              canUndoSmartReplan={Boolean(smartReplanUndoSnapshot)}
              onUndoSmartReplan={handleUndoSmartReplan}
              onOpenVoiceReplanner={() => setVoiceReplannerOpen(true)}
              onOpenThemeStudio={() => setThemeStudioOpen(true)}
              onOpenFriends={() => setFriendsModalOpen(true)}
              onOpenDuoIsland={() => {
                setGardenInitialTab('duo');
                setActiveTab('tree-studio');
                setScrollToGardenToken((t) => t + 1);
              }}
              onlineFriendsCount={onlineFriendsCount}
              totalFriendsCount={friends.length}
              fullUnlockGarden={isFullUnlocked}
              activeMascot={activeTheme.mascot}
              availablePoints={ensureRewardsState(data.rewards).points}
              onUpdateCompanionPet={(nextPet) =>
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        profile: {
                          ...prev.profile,
                          companionPet: nextPet,
                        },
                      }
                    : prev
                )
              }
              onFeedCompanionPet={handleFeedCompanionPet}
              onOpenQuickWizard={() => setInAppWizardOpen(true)}
              onOpenAddBlock={() =>
                setBlockDraft({
                  date: getTodayKey(),
                  title: '',
                  category: 'study',
                  startMinute: Math.min(22 * 60, Math.max(8 * 60, new Date().getHours() * 60 + 30)),
                  durationMinutes: 45,
                  priority: 'medium',
                })
              }
            />
          )}

          {activeTab === 'focus-rooms' && (
            <FocusRoomHubView
              key={activeAccount.id}
              account={activeAccount}
              todayBlocks={data.timelineBlocks.filter((b) => b.date === getTodayKey())}
              roadmaps={data.roadmaps}
              friends={friends}
              initialRoomCode={initialPodCode}
              onlinePeers={onlinePeers}
              onlineFriendsCount={onlineFriendsCount}
              presenceStatus={presenceStatus}
              onChangePresenceStatus={handleChangePresenceStatus}
              companionPet={data.profile.companionPet}
              fullUnlock={isFullUnlocked}
              onConsumedInitialRoom={() => setInitialPodCode(null)}
              onSessionCompleted={(mins, roomName, earnedPoints) =>
                handleFocusSessionCompleted(mins, `Focus Room: ${roomName}`, earnedPoints)
              }
              onToggleLessonComplete={handleToggleLessonComplete}
              onToggleBlockComplete={handleToggleBlockComplete}
              onQuickAddFriend={(peer) => {
                if (shouldUseCloudSync(isCloud, activeAccount)) {
                  void handleSendFriendRequest(peer.username).then((res) => {
                    if (!res.ok) {
                      showToast(res.error || 'Không gửi được lời mời kết bạn.', 'error');
                      return;
                    }
                    showToast(
                      `Đã gửi lời mời kết bạn tới ${peer.displayName} (@${res.peerUsername})!`
                    );
                  });
                  return;
                }
                const res = addFriendConnection(
                  activeAccount.id,
                  activeAccount.username,
                  peer.username,
                  peer.displayName,
                  peer.avatarColor || 'indigo',
                  peer.avatarUrl
                );
                if (!res.ok) {
                  showToast(res.error, 'error');
                  return;
                }
                setFriends(res.friends);
                showToast(`Đã kết bạn với ${res.added.displayName} (@${res.added.username})!`);
              }}
              onSyncRoomNotes={(nextNotes) => {
                saveAllRoomNotes(activeAccount.id, nextNotes);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        syncedExtras: {
                          ...(prev.syncedExtras ?? {}),
                          roomNotes: nextNotes,
                        },
                      }
                    : prev
                );
              }}
              onOpenTreeStudio={() => setActiveTab('tree-studio')}
              onOpenSoloSanctuary={() =>
                setSanctuaryTarget({
                  open: true,
                  taskTitle: 'Phòng Focus Cá Nhân (Trồng cây & Ghi chú)',
                  minutes: 50,
                })
              }
              onOpenFriends={() => setFriendsModalOpen(true)}
              onActiveRoomChange={setActiveStudyRoom}
              onNotify={showToast}
            />
          )}

          {activeTab === 'tree-studio' && (
            <TreeCustomizerStudio
              key={activeAccount.id}
              userId={activeAccount.id}
              displayName={activeAccount.displayName}
              isPro={isAccountPro(activeAccount)}
              fullUnlock={isFullUnlocked}
              scrollToGardenToken={scrollToGardenToken}
              initialGardenTab={gardenInitialTab}
              freeformUnlocked={isFreeformCreatorUnlocked(
                data.rewards,
                isAccountPro(activeAccount),
                isFullUnlocked
              )}
              availablePoints={ensureRewardsState(data.rewards).points}
              onUnlockFreeform={() => {
                const res = unlockFreeformCreatorWithPoints(data.rewards);
                if (!res.ok) {
                  showToast(res.error || 'Chưa đủ điểm thưởng để mở khóa.', 'error');
                  return;
                }
                setData((prev) => (prev ? { ...prev, rewards: res.nextState } : prev));
                showToast('🎉 Đã mở khóa Xưởng Sáng Tạo Cây Độc Bản! (-200 điểm)');
              }}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
              onLaunchFocusWithTree={(treeName, speciesId) => {
                setSanctuaryTarget({
                  open: true,
                  taskTitle: `Tập trung cùng ${treeName}`,
                  minutes: isFullUnlocked ? 50 : 90,
                  species: speciesId,
                  useCustomTreeArtwork: true,
                });
              }}
              onReturnToFocusRoom={() => setActiveTab('focus-rooms')}
              onNotify={showToast}
            />
          )}

          {activeTab === 'study-studio' && (
            <StudyStudioView
              account={activeAccount}
              profile={data.profile}
              timelineBlocks={data.timelineBlocks}
              onAddExamBlocks={(blocks) => {
                setData((prev) =>
                  prev
                    ? { ...prev, timelineBlocks: [...prev.timelineBlocks, ...blocks] }
                    : prev
                );
              }}
              onApplyExamSchedule={(nextBlocks, addedCount, packTitle) => {
                const snapshot = data.timelineBlocks;
                setExamScheduleUndoSnapshot(snapshot);
                setData((prev) => (prev ? { ...prev, timelineBlocks: nextBlocks } : prev));
                showToast(
                  `📅 Đã xếp ${addedCount} buổi ôn "${packTitle}" lên Timeline (chống trùng, đúng trần phút/ngày)!`,
                  'success',
                  {
                    undoLabel: 'Hoàn tác',
                    durationMs: 6000,
                    undoAction: () => {
                      setData((prev) => (prev ? { ...prev, timelineBlocks: snapshot } : prev));
                      setExamScheduleUndoSnapshot(null);
                    },
                  }
                );
              }}
              canUndoExamSchedule={Boolean(examScheduleUndoSnapshot)}
              onUndoExamSchedule={() => {
                if (!examScheduleUndoSnapshot) return;
                const snapshot = examScheduleUndoSnapshot;
                setData((prev) => (prev ? { ...prev, timelineBlocks: snapshot } : prev));
                setExamScheduleUndoSnapshot(null);
                showToast('Đã hoàn tác lịch ôn thi về nguyên trạng.');
              }}
              onSavePackToRoadmap={handleSaveStudyPackToRoadmap}
              onAiUsed={handleAiUsed}
              onAwardQuizXp={(pts, reason) => {
                setData((prev) => {
                  if (!prev) return prev;
                  const aw = awardPoints(prev.rewards, pts, reason);
                  return { ...prev, rewards: aw.nextState };
                });
                showToast(`+${pts} điểm thưởng! ${reason}`);
              }}
              onOpenSmartImport={() => setActiveTab('import')}
              onRequestSignIn={() => {
                guestCarryoverDataRef.current = data;
                markGuestCarryoverPending();
                setActiveAccount(null);
                setData(null);
                setAuthInitialMode('login');
                setAuthGateView('auth');
              }}
              onNotify={showToast}
              incomingImportedPackId={importedStudyPackId}
            />
          )}

          {activeTab === 'roadmaps' && (
            <RoadmapView
              userId={activeAccount.id}
              account={activeAccount}
              appData={data}
              roadmaps={data.roadmaps}
              selectedRoadmapId={selectedRoadmapId}
              onSelectRoadmap={setSelectedRoadmapId}
              onCreateRoadmap={handleCreateRoadmap}
              onUpdateRoadmap={handleUpdateRoadmap}
              onDeleteRoadmap={handleDeleteRoadmap}
              onToggleLessonComplete={handleToggleLessonComplete}
              onScheduleLesson={(rm, msId, ls) =>
                handleScheduleLesson(rm, msId, ls, selectedDate)
              }
              onGoToSmartImport={() => setActiveTab('import')}
              onOpenBatchCourse={() => setBatchCourseOpen(true)}
              onAiUsed={handleAiUsed}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
              onQuizCompleted={handleQuizCompleted}
              onFocusSessionCompleted={handleFocusSessionCompleted}
              onNotify={showToast}
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              roadmaps={data.roadmaps}
              roomNotes={data.syncedExtras?.roomNotes ?? loadRoomNotes(activeAccount.id)}
              onDeleteRoomNote={(noteId) => {
                const next = removeRoomNote(activeAccount.id, noteId);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        syncedExtras: {
                          ...(prev.syncedExtras ?? {}),
                          roomNotes: next,
                        },
                      }
                    : prev
                );
                showToast('Đã xóa ghi chú phòng học.');
              }}
              onOpenStudyLesson={(roadmapId, milestoneId, lessonId) =>
                setGlobalStudyTarget({ roadmapId, milestoneId, lessonId })
              }
              onScheduleLesson={(rm, msId, ls) =>
                handleScheduleLesson(rm, msId, ls, selectedDate)
              }
              onOpenRoadmap={(id) => {
                setSelectedRoadmapId(id);
                setActiveTab('roadmaps');
              }}
              onAddResourceToLesson={handleAddResourceToLesson}
              onCloneTemplateRoadmap={(rm) => {
                handleCreateRoadmap(rm);
                setSelectedRoadmapId(rm.id);
                setActiveTab('roadmaps');
              }}
              onOpenSrsReview={() => setSrsReviewOpen(true)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'import' && (
            <SmartImportView
              account={activeAccount}
              data={data}
              onApplyImport={handleApplySmartImport}
              onGoToAiSettings={() => setActiveTab('ai-coach')}
              onNotify={showToast}
            />
          )}

          {activeTab === 'rewards' && (
            <RewardsView
              account={activeAccount}
              rewards={data.rewards}
              onRedeemReward={handleRedeemReward}
              onAddCustomReward={handleAddCustomReward}
              onDeleteReward={handleDeleteReward}
              fullUnlock={isFullUnlocked}
              onUnlockGardenItem={handleUnlockGardenItem}
              onBuyStreakFreeze={() => {
                let outcome: { ok: boolean; error?: string } = { ok: false };
                setData((prev) => {
                  if (!prev) return prev;
                  const curFreeze = loadStreakFreezeState(activeAccount.id);
                  const res = buyStreakFreezeShield(prev.rewards, curFreeze);
                  outcome = { ok: res.ok, error: res.error };
                  if (!res.ok) return prev;
                  saveStreakFreezeState(activeAccount.id, res.nextFreeze);
                  return { ...prev, rewards: res.nextRewards };
                });
                if (!outcome.ok) {
                  showToast(outcome.error || 'Chưa đủ điểm để đổi Khiên Giữ Chuỗi.', 'error');
                } else {
                  showToast('🛡️ Đã đổi thành công +1 Khiên Giữ Chuỗi (-120đ)!');
                }
              }}
              onClaimReferralCode={(code) => {
                const res = validateAndClaimReferral(
                  activeAccount.id,
                  activeAccount.username,
                  code,
                  activeAccount.planExpiresAt
                );
                if (!res.ok) {
                  showToast(res.error, 'error');
                  return;
                }
                // Security: never grant Pro tier from client-side referral validation
                setData((prev) => {
                  if (!prev) return prev;
                  const aw = awardPoints(
                    prev.rewards,
                    res.bonusPoints,
                    `Nhận thưởng giới thiệu từ mã ${res.code}`
                  );
                  return { ...prev, rewards: aw.nextState };
                });
                setIncomingReferralCode(null);
                showToast(
                  `Chúc mừng! Bạn vừa nhận +${res.bonusPoints} điểm thưởng từ mã giới thiệu ${res.code}!`
                );
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'timeline' && (
            <TimelineView
              selectedDate={selectedDate}
              onChangeDate={setSelectedDate}
              profile={data.profile}
              blocks={data.timelineBlocks}
              roadmaps={data.roadmaps}
              onCreateBlockAt={(date, startMinute) =>
                setBlockDraft({
                  date,
                  title: '',
                  startMinute,
                  durationMinutes: 60,
                  category: 'study',
                  priority: 'medium',
                })
              }
              onEditBlock={(block) => setBlockDraft(block)}
              onUpdateBlock={handleUpdateBlockDirect}
              onToggleBlockComplete={handleToggleBlockComplete}
              onDuplicateBlockTomorrow={handleDuplicateBlockTomorrow}
              onQuickShiftBlockTomorrow={(blk) => {
                const prevDate = blk.date;
                const nextDate = addDays(blk.date, 1);
                handleUpdateBlockDirect({ ...blk, date: nextDate });
                showToast(`Đã đẩy "${blk.title}" sang ngày mai.`, 'success', {
                  undoLabel: 'Hoàn tác',
                  durationMs: 5000,
                  undoAction: () => {
                    handleUpdateBlockDirect({ ...blk, date: prevDate });
                  },
                });
              }}
              onDeleteBlock={handleDeleteBlock}
              onScheduleLessonToDate={handleScheduleLesson}
              onAutoGenerateWeek={handleAutoGenerateWeek}
              onOpenTermPlanner={() => setTermPlannerOpen(true)}
              onExportCalendarIcs={handleExportCalendarIcs}
              onOpenWeeklyWrapped={() => setWrappedModalOpen(true)}
              onOpenFreeSlotMatcher={() => setFreeSlotOpen(true)}
              onOpenFocusPod={() => setActiveTab('focus-rooms')}
              onOpenSanctuary={(taskTitle, minutes) =>
                setSanctuaryTarget({ open: true, taskTitle, minutes })
              }
              onApplySmartReplan={handleApplySmartReplan}
              canUndoSmartReplan={Boolean(smartReplanUndoSnapshot)}
              onUndoSmartReplan={handleUndoSmartReplan}
              onOpenVoiceReplanner={() => setVoiceReplannerOpen(true)}
              onOpenSrsReview={() => setSrsReviewOpen(true)}
              onOpenStudyLesson={(roadmapId, milestoneId, lessonId) =>
                setGlobalStudyTarget({ roadmapId, milestoneId, lessonId })
              }
              hasMonthlyEvents={data.profile.monthlyEvents.some((m) => m.enabled)}
              onOpenHangoutModal={() => setHangoutModalOpen(true)}
            />
          )}

          {activeTab === 'ai-coach' && (
            <AiAdvisorView
              account={activeAccount}
              data={data}
              selectedDate={selectedDate}
              onUpdateAiSettings={handleUpdateAiSettings}
              onAppendMessages={handleAppendAiMessages}
              onClearChat={handleClearAiChat}
              onAutoGenerateWeek={handleAutoGenerateWeek}
              onOpenTermPlanner={() => setTermPlannerOpen(true)}
              onUpdateStudyMethod={(method) => {
                handleUpdateProfile({ ...data.profile, studyMethod: method });
                showToast('Đã áp dụng phương pháp học khoa học mới cho hồ sơ!');
              }}
              onAddGeneratedRoadmap={(rm) => {
                handleCreateRoadmap(rm);
                setActiveTab('roadmaps');
              }}
              onAiUsed={handleAiUsed}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              account={activeAccount}
              appData={data}
              profile={data.profile}
              roadmaps={data.roadmaps}
              timelineBlocks={data.timelineBlocks}
              requestedTab={profileTabRequest}
              onUpdateAccount={handleUpdateAccount}
              onChangeUsername={handleChangeUsername}
              onUpdateProfile={handleUpdateProfile}
              onAutoGenerateWeek={handleAutoGenerateWeek}
              onExportJson={handleExportJson}
              onRestoreData={handleRestoreBackupData}
              onExportCalendarIcs={handleExportCalendarIcs}
              onGoToSmartImport={() => setActiveTab('import')}
              onOpenLegalPage={(slug) => navigateLegalPage(slug)}
              onOpenFeedback={() => setFeedbackModalOpen(true)}
              onOpenPublicProfile={(handle) => navigatePublicProfile(handle)}
              onSyncPublicProfile={(nextProfile) => {
                const nextData = { ...data, profile: nextProfile };
                const snap = buildPublicProfilePayload(
                  activeAccount,
                  nextData,
                  loadFocusGarden(activeAccount.id),
                  loadCustomTreeConfig(activeAccount.id)
                );
                saveLocalPublicProfile(activeAccount.username, snap);
                if (shouldUseCloudSync(isCloud, activeAccount)) {
                  void syncCloudPublicProfile(activeAccount.id, activeAccount.username, snap);
                }
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'admin' && activeAccount.role === 'admin' && (
            <AdminView
              currentAccount={activeAccount}
              announcement={announcement}
              onAnnouncementUpdated={(ann) => {
                setAnnouncement(ann);
                setDismissedAnnAt('');
              }}
              onSelfGrantPoints={(deltaPts, unlockAll, testerFlag) => {
                setData((prev) => {
                  if (!prev) return prev;
                  const rw = ensureRewardsState(prev.rewards);
                  return {
                    ...prev,
                    rewards: {
                      ...rw,
                      points: Math.max(0, rw.points + deltaPts),
                      totalEarned:
                        deltaPts > 0 ? rw.totalEarned + deltaPts : rw.totalEarned,
                      unlockedAllGarden:
                        unlockAll !== undefined ? unlockAll : rw.unlockedAllGarden,
                      isTester: testerFlag !== undefined ? testerFlag : rw.isTester,
                    },
                  };
                });
              }}
              onNotify={showToast}
            />
          )}
          </Suspense>
          </div>
        </main>

        {/* Mobile Bottom Navigation Bar — Clean 4-item Navigation with Traveling Glass Pill */}
        <nav
          ref={mobileBottomNavRef}
          aria-label="Điều hướng nhanh"
          className="pf-bottom-nav pf-liquid-glass lg:hidden fixed bottom-0 inset-x-0 z-30 pf-safe-bottom border-t border-zinc-200/80 dark:border-zinc-800/80 px-2 py-1 grid grid-cols-4 gap-1"
        >
          {mobileNavPillRect.ready && (
            <span
              aria-hidden="true"
              data-testid="mobile-nav-traveling-pill"
              className={`pf-traveling-pill pf-traveling-pill-nav rounded-xl ${
                mobileNavPillRect.animated ? 'pf-traveling-pill-animated' : ''
              }`}
              style={{
                width: `${mobileNavPillRect.width}px`,
                height: `${mobileNavPillRect.height}px`,
                transform: `translate3d(${mobileNavPillRect.x}px, ${mobileNavPillRect.y}px, 0)`,
              }}
            />
          )}
          {(
            [
              {
                id: 'overview' as const,
                label: 'Hôm nay',
                icon: LayoutDashboard,
                matches: ['overview'],
              },
              {
                id: 'timeline' as const,
                label: 'Lịch',
                icon: CalendarClock,
                matches: ['timeline'],
              },
              {
                id: 'study-studio' as const,
                label: 'Ôn tập',
                icon: GraduationCap,
                matches: ['study-studio', 'roadmaps', 'library', 'ai-coach', 'import'],
              },
              {
                id: 'profile' as const,
                label: 'Tôi',
                icon: UserCog,
                matches: ['profile', 'rewards', 'tree-studio', 'focus-rooms', 'admin'],
              },
            ]
          ).map((item) => {
            const Icon = item.icon;
            const active = item.matches.includes(activeTab);
            return (
              <button
                key={item.id}
                ref={setMobileBottomNavItemRef(item.id)}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`relative z-10 pf-pressable min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-semibold ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Shared Block Create / Edit Modal */}
      <BlockModal
        open={blockDraft !== null}
        draft={blockDraft}
        onClose={() => setBlockDraft(null)}
        onSave={handleSaveBlock}
        onDelete={handleDeleteBlock}
      />

      {/* Lazy-Loaded Feature Modals (fetched on demand) */}
      <Suspense fallback={null}>
        {hangoutModalOpen && (
          <HangoutModal
            open={hangoutModalOpen}
            defaultDate={selectedDate}
            allBlocks={data.timelineBlocks}
            onClose={() => setHangoutModalOpen(false)}
            onConfirm={handleConfirmHangout}
          />
        )}

        {termPlannerOpen && (
          <TermPlannerModal
            open={termPlannerOpen}
            profile={data.profile}
            onClose={() => setTermPlannerOpen(false)}
            onConfirm={handleConfirmTermPlan}
          />
        )}

        {upgradeModalOpen && (
          <UpgradeModal
            open={upgradeModalOpen}
            onClose={() => setUpgradeModalOpen(false)}
            account={activeAccount}
            onNotify={showToast}
          />
        )}

        {srsReviewOpen && (
          <SrsReviewModal
            open={srsReviewOpen}
            onClose={() => setSrsReviewOpen(false)}
            roadmaps={data.roadmaps}
            onRateCard={handleRateSrsCard}
            onFinishSession={handleFinishSrsSession}
          />
        )}

        {freeSlotOpen && (
          <FreeSlotModal
            open={freeSlotOpen}
            onClose={() => setFreeSlotOpen(false)}
            account={activeAccount}
            blocks={data.timelineBlocks}
            selectedDate={selectedDate}
            initialFriendCode={initialFriendFreeSlot}
            onBookCommonSlot={handleBookCommonSlot}
            onNotify={showToast}
          />
        )}

        {wrappedModalOpen && (
          <WeeklyWrappedModal
            open={wrappedModalOpen}
            onClose={() => setWrappedModalOpen(false)}
            account={activeAccount}
            profile={data.profile}
            blocks={data.timelineBlocks}
            roadmaps={data.roadmaps}
            selectedDate={selectedDate}
            onNotify={showToast}
          />
        )}

        {commandPaletteOpen && (
          <CommandPaletteModal
            open={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            selectedDate={selectedDate}
            roadmaps={data.roadmaps}
            theme={data.theme}
            onQuickCreateBlock={(blk) => {
              trackFunnelEvent('quick_command');
              handleSaveBlock(blk, true);
              setActiveTab('timeline');
            }}
            onNavigateTab={setActiveTab}
            onOpenRoadmap={(rmId) => {
              setSelectedRoadmapId(rmId);
              setActiveTab('roadmaps');
            }}
            onTriggerAutoWeek={() => handleAutoGenerateWeek(false)}
            onOpenHangout={() => setHangoutModalOpen(true)}
            onOpenFocusPod={() => setActiveTab('focus-rooms')}
            onOpenSrsReview={() => setSrsReviewOpen(true)}
            onOpenBatchCourse={() => setBatchCourseOpen(true)}
            onToggleTheme={handleToggleTheme}
          />
        )}

        {sanctuaryTarget.open && (
          <FocusSanctuaryModal
            key={activeAccount.id}
            open={sanctuaryTarget.open}
            onClose={() => setSanctuaryTarget({ open: false })}
            userId={activeAccount.id}
            userDisplayName={activeAccount.displayName}
            todayBlocks={data.timelineBlocks.filter((b) => b.date === getTodayKey())}
            availablePoints={ensureRewardsState(data.rewards).points}
            fullUnlock={isFullUnlocked}
            initialTaskTitle={sanctuaryTarget.taskTitle}
            initialMinutes={sanctuaryTarget.minutes}
            initialSpecies={sanctuaryTarget.species}
            useCustomTreeArtwork={sanctuaryTarget.useCustomTreeArtwork}
            onSessionCompleted={(mins, title) =>
              handleFocusSessionCompleted(mins, title)
            }
            onUnlockSpecies={(spId, cost, label) =>
              handleUnlockGardenItem('species', spId, cost, label)
            }
            onOpenFocusPod={() => setActiveTab('focus-rooms')}
            onOpenGarden={() => {
              setSanctuaryTarget({ open: false });
              setActiveTab('tree-studio');
              setScrollToGardenToken((t) => t + 1);
            }}
            onNotify={showToast}
          />
        )}

        {voiceReplannerOpen && (
          <VoiceReplannerModal
            open={voiceReplannerOpen}
            onClose={() => setVoiceReplannerOpen(false)}
            selectedDate={selectedDate}
            allBlocks={data.timelineBlocks}
            onApplyReplan={(nextBlocks, summary) => {
              const snapshot = data.timelineBlocks;
              setData((prev) =>
                prev ? { ...prev, timelineBlocks: nextBlocks } : prev
              );
              setActiveTab('timeline');
              showToast(summary, 'success', {
                undoLabel: 'Hoàn tác',
                undoAction: () => {
                  setData((prev) =>
                    prev ? { ...prev, timelineBlocks: snapshot } : prev
                  );
                },
              });
            }}
          />
        )}

        {themeStudioOpen && (
          <ThemeStudioModal
            open={themeStudioOpen}
            onClose={() => setThemeStudioOpen(false)}
            activeThemeId={activeTheme.id}
            onSelectTheme={handleSelectAppTheme}
            ambientOverlayMode={ambientOverlayMode}
            onChangeAmbientOverlayMode={handleChangeAmbientOverlayMode}
            liquidGlassSettings={liquidGlassSettings}
            onChangeLiquidGlassSettings={handleChangeLiquidGlassSettings}
            onPinnedThemesChanged={setPinnedThemeIds}
            onNotify={showToast}
          />
        )}

        {friendsModalOpen && (
          <FriendsModal
            open={friendsModalOpen}
            onClose={() => setFriendsModalOpen(false)}
            account={activeAccount}
            isCloudMode={shouldUseCloudSync(isCloud, activeAccount)}
            friends={friends}
            incomingRequests={incomingFriendRequests}
            outgoingRequests={outgoingFriendRequests}
            onlinePeers={onlinePeers}
            onFriendsChanged={setFriends}
            onSendFriendRequest={handleSendFriendRequest}
            onAcceptFriendRequest={handleAcceptFriendRequest}
            onDeclineFriendRequest={handleDeclineFriendRequest}
            onCancelOrUnfriend={handleCancelOrUnfriend}
            onJoinFriendRoom={(roomCode) => {
              setInitialPodCode(roomCode);
              setActiveTab('focus-rooms');
            }}
            onOpenDuoIsland={() => {
              setGardenInitialTab('duo');
              setActiveTab('tree-studio');
              setScrollToGardenToken((t) => t + 1);
            }}
            onNotify={showToast}
          />
        )}

        {/* First-time Clean Start Spotlight for brand-new Cloud accounts (never for Guest or users with schedules) */}
        {!isGuestAccount(activeAccount) &&
          isCloud &&
          !pendingGuestCarryover &&
          data.roadmaps.length === 0 &&
          data.timelineBlocks.length === 0 &&
          welcomeDismissTick >= 0 &&
          !isWelcomeSpotlightDismissed(activeAccount.id) && (
            <WelcomeSpotlightModal
              open
              displayName={activeAccount.displayName}
              onClose={() => {
                markWelcomeSpotlightDismissed(activeAccount.id);
                setWelcomeDismissTick((v) => v + 1);
              }}
              onScanImport={() => setActiveTab('import')}
              onQuickWizard={() => setInAppWizardOpen(true)}
              onAddManualTask={() =>
                setBlockDraft({
                  date: getTodayKey(),
                  title: '',
                  category: 'study',
                  startMinute: Math.min(22 * 60, Math.max(8 * 60, new Date().getHours() * 60 + 30)),
                  durationMinutes: 45,
                  priority: 'medium',
                })
              }
              onExploreRooms={() => setActiveTab('focus-rooms')}
            />
          )}

        {inAppWizardOpen && (
          <GuestWizardModal
            open={inAppWizardOpen}
            onClose={() => setInAppWizardOpen(false)}
            targetAccount={activeAccount}
            targetData={data}
            onCompleteGuest={(_acc, nextData, summaryText) => {
              trackFunnelEvent('wizard_complete');
              trackFunnelOnce('schedule_created', { source: 'wizard' });
              setData(nextData);
              setSelectedRoadmapId(nextData.roadmaps[0]?.id ?? null);
              setActiveTab('timeline');
              setSelectedDate(getTodayKey());
              showToast(summaryText);
            }}
          />
        )}

        {batchCourseOpen && (
          <BatchCourseModal
            open={batchCourseOpen}
            onClose={() => setBatchCourseOpen(false)}
            onCreateRoadmapFromBatch={(roadmap, autoScheduleWeek) => {
              if (!isAccountPro(activeAccount, data.rewards) && data.roadmaps.length >= FREE_MAX_ROADMAPS) {
                showToast(
                  `Gói Free tối đa ${FREE_MAX_ROADMAPS} lộ trình. Nâng cấp PathFlow Pro để tạo không giới hạn!`,
                  'error'
                );
                setUpgradeModalOpen(true);
                return;
              }
              const nextRoadmaps = [roadmap, ...data.roadmaps];
              if (autoScheduleWeek) {
                const weekDates = getWeekDates(selectedDate);
                const weekSet = new Set(weekDates);
                const res = generateBalancedWeekSchedule(
                  data.profile,
                  nextRoadmaps,
                  selectedDate,
                  {
                    existingFixedIntervalsByDate: buildManualIntervalsByDate(data.timelineBlocks, weekSet),
                    historyBlocks: data.timelineBlocks,
                  }
                );
                setData((prev) => {
                  if (!prev) return prev;
                  const kept = prev.timelineBlocks.filter(
                    (b) => !weekSet.has(b.date) || !b.isAutoGenerated
                  );
                  return {
                    ...prev,
                    roadmaps: nextRoadmaps,
                    timelineBlocks: sortTimelineBlocks([...kept, ...res.blocks]),
                  };
                });
                setSelectedRoadmapId(roadmap.id);
                setActiveTab('timeline');
              } else {
                handleCreateRoadmap(roadmap);
                setActiveTab('roadmaps');
              }
            }}
            onNotify={showToast}
          />
        )}

        {/* Password Recovery Modal (uses accessible Modal with Escape & ARIA dialog) */}
        <Modal
          open={passwordRecoveryOpen}
          title="Đặt mật khẩu mới"
          subtitle="Nhập mật khẩu mới (tối thiểu 6 ký tự) cho tài khoản PathFlow của bạn."
          onClose={() => setPasswordRecoveryOpen(false)}
          maxWidthClass="max-w-md"
        >
          <div className="space-y-4">
            <input
              type="password"
              minLength={6}
              value={newRecoveryPassword}
              onChange={(e) => setNewRecoveryPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới..."
              aria-label="Mật khẩu mới"
              className="w-full px-3.5 py-2.5 rounded-xl text-base sm:text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasswordRecoveryOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={savingRecoveryPass || newRecoveryPassword.length < 6}
                onClick={async () => {
                  setSavingRecoveryPass(true);
                  const r = await updateAccountPassword(newRecoveryPassword);
                  setSavingRecoveryPass(false);
                  if (!r.ok) {
                    showToast(r.error, 'error');
                    return;
                  }
                  setPasswordRecoveryOpen(false);
                  setNewRecoveryPassword('');
                  showToast('Đã cập nhật mật khẩu mới thành công!');
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Lưu mật khẩu mới
              </button>
            </div>
          </div>
        </Modal>

        {/* Global Cross-App Study Room Modal (Opened directly from Timeline & Knowledge Library) */}
        {(() => {
          const targetRm = globalStudyTarget
            ? data.roadmaps.find((r) => r.id === globalStudyTarget.roadmapId) ?? null
            : null;
          const targetMs =
            targetRm && globalStudyTarget
              ? targetRm.milestones.find((m) => m.id === globalStudyTarget.milestoneId) ?? null
              : null;
          const targetLs =
            targetMs && globalStudyTarget
              ? targetMs.lessons.find((l) => l.id === globalStudyTarget.lessonId) ?? null
              : null;
          if (!globalStudyTarget || !targetRm || !targetMs || !targetLs) return null;
          return (
            <StudyNowModal
              open
              userId={activeAccount.id}
              account={activeAccount}
              appData={data}
              roadmap={targetRm}
              milestoneId={targetMs.id}
              lesson={targetLs}
              onClose={() => setGlobalStudyTarget(null)}
              onUpdateLesson={handleUpdateLessonDirect}
              onToggleComplete={handleToggleLessonComplete}
              onAiUsed={handleAiUsed}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
              onQuizCompleted={handleQuizCompleted}
              onFocusSessionCompleted={handleFocusSessionCompleted}
            />
          );
        })()}
      </Suspense>

      <GuestCarryoverModal
        cloudData={data}
        guestData={pendingGuestCarryover}
        onMerge={() => {
          if (!pendingGuestCarryover) return;
          saveConflictBackup(activeAccount.id, {
            replacedSource: 'local',
            reason: 'before-guest-merge',
            remoteUpdatedAt: null,
            data,
          });
          const merged = mergeGuestIntoCloudWorkspace(data, pendingGuestCarryover);
          guestCarryoverDataRef.current = null;
          clearGuestCarryoverPending();
          clearGuestSession();
          setPendingGuestCarryover(null);
          setData(merged);
          setActiveTab('timeline');
          showToast('Đã gộp lịch Khách vào tài khoản Cloud (giữ nguyên toàn bộ lịch cũ).');
        }}
        onSkip={() => {
          if (!pendingGuestCarryover) return;
          saveConflictBackup(activeAccount.id, {
            replacedSource: 'local',
            reason: 'guest-carryover-skipped',
            remoteUpdatedAt: null,
            data: pendingGuestCarryover,
          });
          guestCarryoverDataRef.current = null;
          clearGuestCarryoverPending();
          clearGuestSession();
          setPendingGuestCarryover(null);
          showToast(
            'Đã giữ nguyên lịch Cloud. Bản sao lịch Khách đã được lưu trong Tôi → Sao lưu dữ liệu.'
          );
        }}
        onLater={() => {
          setPendingGuestCarryover(null);
          showToast('Đã để sau — lịch Khách vẫn được giữ nguyên trên máy.');
        }}
      />

      <CloudConflictModal
        conflict={conflictState}
        resolving={resolvingConflict}
        onUseRemote={resolveConflictUseRemote}
        onKeepLocal={() => void resolveConflictKeepLocal()}
      />

      {feedbackModalOpen && (
        <Suspense fallback={null}>
          <FeedbackModal
            open={feedbackModalOpen}
            onClose={() => setFeedbackModalOpen(false)}
            pageTab={activeTab}
            onSubmitted={() => showToast('Cảm ơn bạn đã gửi góp ý cho PathFlow!')}
          />
        </Suspense>
      )}

      {/* Toast Notification with Optional Undo & ARIA live status (top-right on Mobile so it NEVER covers bottom FAB or Thẻ tiếp) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="app-toast"
          className={`fixed ${
            sanctuaryTarget.open
              ? 'top-16 right-4 lg:right-5'
              : 'top-[calc(3.75rem+env(safe-area-inset-top,0px))] lg:top-auto lg:bottom-5 right-3 sm:right-4 lg:right-5 left-3 sm:left-auto'
          } z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg text-xs font-medium text-zinc-800 dark:text-zinc-100 max-w-md`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          )}
          <span className="flex-1">{toast.text}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                dismissToast();
              }}
              className="shrink-0 min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 px-3 py-2 lg:px-2.5 lg:py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 font-semibold transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              {toast.undoLabel || 'Hoàn tác'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
