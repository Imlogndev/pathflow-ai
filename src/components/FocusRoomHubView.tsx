import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Hash,
  Lock,
  LogIn,
  Plus,
  Sparkles,
  Trees,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AccentColor,
  CompanionPetSettings,
  FocusRoomNote,
  Roadmap,
  TimelineBlock,
  UserAccount,
} from '../types';
import {
  buildFocusPodInviteUrl,
  calculateSharedFocusPoints,
  clearPendingFocusPodCode,
  countRealUsersInRoom,
  parseFocusPodInput,
} from '../utils/focusPod';
import { shouldSubscribePresence } from '../utils/accounts';
import type { FriendConnection, OnlinePresencePeer } from '../services/friendsService';
import { AmbientSoundEngine } from '../utils/ambientAudio';
import {
  getEffectiveGardenUnlocks,
  type IslandPetId,
  pickBestAvailableSpecies,
  plantGardenTree,
} from '../utils/focusGarden';
import {
  getPetGrowthStage,
  normalizeCompanionPetSettings,
  type PetGrowthStage,
} from '../data/petQuotes';
import { StudyRoomBackdropSvg } from './StudyRoomBackdropSvg';
import {
  computeActiveRoomVisibleCount,
  getSharedRoomClockState,
  getStudyRoomVibe,
  STUDY_ROOMS_247,
} from '../utils/studyRooms247';
import {
  createFocusRoom,
  fetchFocusRoomByCode,
  fetchLobbyFocusRooms,
  type FocusRoomRecord,
  OFFICIAL_FOCUS_ROOMS_DEFAULT,
} from '../services/focusRoomsService';
import {
  claimFocusSessionOnce,
  clearActiveFocusSession,
  createFocusSessionId,
  restoreActiveFocusSession,
  saveActiveFocusSession,
} from '../utils/focusSessionPersistence';
import {
  FocusRoomLiveStage,
  type FloatingCheerBubble,
  type LiveRoomParticipantCard,
} from './FocusRoomLiveStage';
import {
  type AttachedSessionGoal,
  FocusRoomSidePanel,
  type RoomChatMessage,
} from './FocusRoomSidePanel';
import { CreateFocusRoomModal } from './CreateFocusRoomModal';
import { notifyFocusCompleteBrowser, playFocusCompleteChime } from '../utils/sound';
import { plantOnAllUserDuoIslands } from '../utils/duoIsland';
import { launchCelebrationConfetti } from '../utils/confetti';
import { prefersReducedMotion } from '../utils/motionEffects';
import { isValidAvatarDataUrl } from '../utils/avatarUpload';
import { supabase } from '../services/supabaseClient';
import type { UserPresenceStatus } from '../utils/presenceStatus';

export const FEATURED_FOCUS_ROOMS = STUDY_ROOMS_247;

interface FocusRoomHubViewProps {
  account: UserAccount;
  todayBlocks: TimelineBlock[];
  roadmaps?: Roadmap[];
  friends?: FriendConnection[];
  initialRoomCode?: string | null;
  onlinePeers?: OnlinePresencePeer[];
  onlineFriendsCount?: number;
  presenceStatus?: UserPresenceStatus;
  onChangePresenceStatus?: (next: UserPresenceStatus) => void;
  companionPet?: CompanionPetSettings;
  fullUnlock?: boolean;
  onConsumedInitialRoom?: () => void;
  onSessionCompleted: (minutes: number, roomName: string, earnedPoints?: number) => void;
  onToggleLessonComplete?: (roadmapId: string, milestoneId: string, lessonId: string) => void;
  onToggleBlockComplete?: (blockId: string) => void;
  onQuickAddFriend?: (peer: {
    username: string;
    displayName: string;
    avatarColor?: AccentColor;
    avatarUrl?: string;
  }) => void;
  onSyncRoomNotes?: (notes: FocusRoomNote[]) => void;
  onOpenTreeStudio: () => void;
  onOpenSoloSanctuary?: () => void;
  onOpenFriends?: () => void;
  onActiveRoomChange?: (room: { roomCode: string; roomName: string } | null) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

function isValidPetId(raw: unknown): raw is IslandPetId {
  return raw === 'lofi-cat' || raw === 'matcha-fox' || raw === 'night-owl';
}

function isValidPetStage(raw: unknown): raw is PetGrowthStage {
  return raw === 1 || raw === 2 || raw === 3;
}

export const FocusRoomHubView: React.FC<FocusRoomHubViewProps> = ({
  account,
  todayBlocks,
  roadmaps = [],
  friends = [],
  initialRoomCode,
  onlinePeers = [],
  onlineFriendsCount = 0,
  presenceStatus = 'online',
  onChangePresenceStatus,
  companionPet,
  fullUnlock = false,
  onConsumedInitialRoom,
  onSessionCompleted,
  onToggleLessonComplete,
  onToggleBlockComplete,
  onQuickAddFriend,
  onSyncRoomNotes,
  onOpenTreeStudio,
  onOpenSoloSanctuary,
  onOpenFriends,
  onActiveRoomChange,
  onNotify,
}) => {
  const isGuestView = !shouldSubscribePresence(account);
  const presenceStatusRef = useRef<UserPresenceStatus>(presenceStatus);
  presenceStatusRef.current = presenceStatus;

  const unlockedPets = useMemo(
    () => getEffectiveGardenUnlocks(account.id, fullUnlock).unlockedPets,
    [account.id, fullUnlock]
  );
  const myPetSettings = useMemo(
    () => normalizeCompanionPetSettings(companionPet, unlockedPets),
    [companionPet, unlockedPets]
  );
  const myPetGrowth = useMemo(
    () => getPetGrowthStage(myPetSettings.feedCount ?? 0),
    [myPetSettings.feedCount]
  );

  // Lobby rooms (Official Admin rooms + Public User rooms)
  const [rooms, setRooms] = useState<FocusRoomRecord[]>(OFFICIAL_FOCUS_ROOMS_DEFAULT);
  const [lobbyFilter, setLobbyFilter] = useState<'all' | 'official' | 'community'>('all');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);

  // Active room state
  const [activeRoom, setActiveRoom] = useState<FocusRoomRecord | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Audio state: ALWAYS OFF by default on entering a room
  const [audioOn, setAudioOn] = useState(false);
  const [secondaryAudioOn, setSecondaryAudioOn] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0.55);
  const audioEngineRef = useRef<AmbientSoundEngine | null>(null);

  // Realtime room state (Supabase Presence + Broadcast chat & cheers)
  const [liveMembers, setLiveMembers] = useState<LiveRoomParticipantCard[]>([]);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [chatMessages, setChatMessages] = useState<RoomChatMessage[]>([]);
  const [floatingCheers, setFloatingCheers] = useState<FloatingCheerBubble[]>([]);
  const [lastStaticCheer, setLastStaticCheer] = useState<{ emoji: string; from: string } | null>(
    null
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Attached Roadmap / Timeline goal + Self LiveKit media flags
  const [attachedGoal, setAttachedGoal] = useState<AttachedSessionGoal | null>(() => {
    const firstPending = todayBlocks.find((b) => !b.completed);
    return firstPending
      ? {
          kind: 'timeline-block',
          id: firstPending.id,
          title: firstPending.title,
          completed: firstPending.completed,
        }
      : null;
  });
  const [selfMediaState, setSelfMediaState] = useState({
    mediaActive: false,
    camOn: false,
    micOn: false,
  });

  // F5-resilient focus reward session tracking via focusSessionPersistence.ts
  const sessionKeyId = `${account.id}_room247`;
  const [focusedSeconds, setFocusedSeconds] = useState(0);
  const sessionIdRef = useRef<string>(createFocusSessionId());
  const sessionStartRef = useRef<number | null>(null);
  const accumulatedSecRef = useRef<number>(0);

  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  // Load lobby rooms from Supabase (gracefully falls back to official defaults)
  useEffect(() => {
    let mounted = true;
    void fetchLobbyFocusRooms().then((list) => {
      if (mounted && list.length > 0) setRooms(list);
    });
    return () => {
      mounted = false;
    };
  }, [account.id]);

  // 1-second UTC wall-clock heartbeat
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const id = window.setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Notify parent global presence when entering/leaving room
  useEffect(() => {
    onActiveRoomChange?.(
      activeRoom ? { roomCode: activeRoom.code, roomName: activeRoom.name } : null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoom?.code, activeRoom?.name]);

  // Clean up Web Audio engine on unmount
  useEffect(() => {
    return () => {
      audioEngineRef.current?.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  const stopAllAudio = () => {
    audioEngineRef.current?.stopAll();
    setAudioOn(false);
    setSecondaryAudioOn(false);
  };

  const enterRoom = (room: FocusRoomRecord) => {
    stopAllAudio();
    setFloatingCheers([]);
    setLastStaticCheer(null);
    setChatMessages([]);
    setLiveMembers([]);
    setSelfMediaState({ mediaActive: false, camOn: false, micOn: false });

    // Restore persisted room focus progress if reloading the same room!
    const restored = restoreActiveFocusSession(sessionKeyId);
    if (restored && restored.taskTitle === `ROOM:${room.code}`) {
      sessionIdRef.current = restored.sessionId;
      accumulatedSecRef.current = restored.elapsedSeconds;
      sessionStartRef.current = Date.now();
      setFocusedSeconds(restored.elapsedSeconds);
    } else {
      const sid = createFocusSessionId();
      const now = Date.now();
      sessionIdRef.current = sid;
      accumulatedSecRef.current = 0;
      sessionStartRef.current = now;
      setFocusedSeconds(0);
      saveActiveFocusSession(sessionKeyId, {
        sessionId: sid,
        taskTitle: `ROOM:${room.code}`,
        totalMinutes: room.focusMinutes,
        species: 'sprout',
        useCustomTreeArtwork: false,
        running: true,
        startedAtMs: now,
        accumulatedSec: 0,
        savedAtMs: now,
      });
    }

    setActiveRoom(room);
  };

  const leaveRoom = () => {
    stopAllAudio();
    clearActiveFocusSession(sessionKeyId);
    sessionStartRef.current = null;
    accumulatedSecRef.current = 0;
    setFocusedSeconds(0);
    setActiveRoom(null);
    setLiveMembers([]);
    setChatMessages([]);
    setFloatingCheers([]);
    setLastStaticCheer(null);
  };

  // Auto-open room when arriving from ?pod=... invite link
  useEffect(() => {
    if (!initialRoomCode) return;
    let active = true;
    const openByCode = async () => {
      const found = await fetchFocusRoomByCode(initialRoomCode);
      if (!active) return;
      enterRoom(found ?? OFFICIAL_FOCUS_ROOMS_DEFAULT[0]);
      clearPendingFocusPodCode();
      onConsumedInitialRoom?.();
    };
    void openByCode();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomCode]);

  const activeVibe = useMemo(
    () => (activeRoom ? getStudyRoomVibe(activeRoom.vibeId) : null),
    [activeRoom]
  );

  // Sync procedural Web Audio ONLY when user taps speaker button
  useEffect(() => {
    if (!activeRoom || !activeVibe || !audioOn) {
      audioEngineRef.current?.stopAll();
      return;
    }
    if (!audioEngineRef.current) {
      audioEngineRef.current = new AmbientSoundEngine();
    }
    const engine = audioEngineRef.current;
    engine.stopAll();
    engine.setChannelVolume(activeVibe.primaryAudio, audioVolume);
    if (secondaryAudioOn && activeVibe.secondaryAudio) {
      engine.setChannelVolume(activeVibe.secondaryAudio, Math.min(1, audioVolume * 0.75));
    }
  }, [activeRoom, activeVibe, audioOn, secondaryAudioOn, audioVolume]);

  const spawnCheerBubble = (emoji: string, from: string) => {
    if (prefersReducedMotion()) {
      setLastStaticCheer({ emoji, from });
      window.setTimeout(() => {
        setLastStaticCheer((cur) => (cur?.emoji === emoji && cur?.from === from ? null : cur));
      }, 2400);
      return;
    }
    const id = `cheer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const leftPct = 14 + Math.floor(Math.random() * 72);
    setFloatingCheers((prev) => [...prev.slice(-7), { id, emoji, from, leftPct }]);
    window.setTimeout(() => {
      setFloatingCheers((prev) => prev.filter((item) => item.id !== id));
    }, 2200);
  };

  const buildSelfPresencePayload = () => ({
    id: account.id,
    name: account.displayName,
    username: account.username,
    avatarColor: account.avatarColor,
    avatarUrl: isValidAvatarDataUrl(account.avatarUrl) ? account.avatarUrl : undefined,
    petId: myPetSettings.petId,
    petStage: myPetGrowth.stage,
    mediaActive: selfMediaState.mediaActive,
    camOn: selfMediaState.camOn,
    micOn: selfMediaState.micOn,
    goalTitle: attachedGoal?.title || '',
    joinedAt: new Date().toISOString(),
  });

  // Realtime Presence + Broadcast Chat & Emoji Cheers (Layer 1 — 0 LiveKit minutes!)
  useEffect(() => {
    if (!activeRoom) return;

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`pathflow_room247_${activeRoom.code}`);
      bc.onmessage = (e) => {
        if (e.data?.type === 'emoji_cheer' && typeof e.data.emoji === 'string') {
          spawnCheerBubble(e.data.emoji, String(e.data.from || 'Bạn học'));
        } else if (e.data?.type === 'room_chat' && e.data.msg) {
          const incoming = e.data.msg as RoomChatMessage;
          setChatMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev.slice(-79), incoming]
          );
        }
      };
      bcRef.current = bc;
    }

    if (supabase && !isGuestView) {
      const ch = supabase.channel(`focus-pod-${activeRoom.code}`, {
        config: {
          broadcast: { self: false },
          presence: { key: account.id },
        },
      });

      ch.on('broadcast', { event: 'emoji_cheer' }, ({ payload }) => {
        if (payload && typeof payload.emoji === 'string') {
          spawnCheerBubble(payload.emoji, String(payload.from || 'Bạn học'));
        }
      });

      ch.on('broadcast', { event: 'room_chat' }, ({ payload }) => {
        if (payload && typeof payload.text === 'string' && typeof payload.id === 'string') {
          const incoming: RoomChatMessage = {
            id: String(payload.id),
            senderId: String(payload.senderId || ''),
            senderName: String(payload.senderName || 'Bạn học'),
            text: String(payload.text).slice(0, 240),
            at: String(payload.at || new Date().toISOString()),
          };
          setChatMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev.slice(-79), incoming]
          );
        }
      });

      ch.on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState();
        const nextMembers: LiveRoomParticipantCard[] = [];
        for (const list of Object.values(state)) {
          const entry = Array.isArray(list) ? (list[0] as Record<string, unknown>) : null;
          if (entry && typeof entry.id === 'string' && typeof entry.name === 'string') {
            nextMembers.push({
              id: entry.id,
              name: entry.name,
              username: typeof entry.username === 'string' ? entry.username : undefined,
              avatarColor: (entry.avatarColor as AccentColor) || 'indigo',
              avatarUrl: isValidAvatarDataUrl(entry.avatarUrl) ? entry.avatarUrl : undefined,
              petId: isValidPetId(entry.petId) ? entry.petId : 'lofi-cat',
              petStage: isValidPetStage(entry.petStage) ? entry.petStage : 1,
              mediaActive: Boolean(entry.mediaActive),
              camOn: Boolean(entry.camOn),
              micOn: Boolean(entry.micOn),
              goalTitle: typeof entry.goalTitle === 'string' ? entry.goalTitle : undefined,
              isSelf: entry.id === account.id,
            });
          }
        }
        setLiveMembers(nextMembers);
      });

      ch.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeConnected(true);
          if (presenceStatusRef.current !== 'invisible') {
            try {
              await ch.track(buildSelfPresencePayload());
            } catch {
              // ignore
            }
          }
        }
      });

      channelRef.current = ch;
    }

    return () => {
      bcRef.current?.close();
      bcRef.current = null;
      if (channelRef.current && supabase) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      setRealtimeConnected(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoom?.code, account.id, account.displayName, isGuestView]);

  // Re-track presence whenever invisible status, Cam/Mic state, or attached goal changes
  useEffect(() => {
    const ch = channelRef.current;
    if (!ch || !activeRoom || !realtimeConnected || isGuestView) return;
    if (presenceStatus === 'invisible') {
      void ch.untrack().catch(() => {});
    } else {
      void ch.track(buildSelfPresencePayload()).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    presenceStatus,
    realtimeConnected,
    activeRoom?.code,
    isGuestView,
    selfMediaState.mediaActive,
    selfMediaState.camOn,
    selfMediaState.micOn,
    attachedGoal?.title,
  ]);

  const activeClock = useMemo(
    () => (activeRoom ? getSharedRoomClockState(activeRoom, nowMs) : null),
    [activeRoom, nowMs]
  );

  // Track real F5-resilient focused seconds & credit Focus points + Plant Garden Tree on milestone!
  useEffect(() => {
    if (!activeRoom || !activeClock) return;
    const totalTargetSec = Math.max(300, activeRoom.focusMinutes * 60);
    const liveDelta =
      sessionStartRef.current && activeClock.phase === 'focus'
        ? Math.max(0, Math.floor((nowMs - sessionStartRef.current) / 1000))
        : 0;
    const nextElapsed = Math.min(totalTargetSec, accumulatedSecRef.current + liveDelta);
    setFocusedSeconds(nextElapsed);

    // Periodically persist progress to localStorage every ~10s so F5 stays accurate
    if (nextElapsed > 0 && nextElapsed % 10 === 0) {
      saveActiveFocusSession(sessionKeyId, {
        sessionId: sessionIdRef.current,
        taskTitle: `ROOM:${activeRoom.code}`,
        totalMinutes: activeRoom.focusMinutes,
        species: 'sprout',
        useCustomTreeArtwork: false,
        running: activeClock.phase === 'focus',
        startedAtMs: Date.now(),
        accumulatedSec: nextElapsed,
        savedAtMs: Date.now(),
      });
    }

    if (nextElapsed >= totalTargetSec && claimFocusSessionOnce(account.id, sessionIdRef.current)) {
      const creditedMins = activeRoom.focusMinutes;
      const visibleCount = Math.max(1, liveMembers.length);
      const pts = calculateSharedFocusPoints(creditedMins, visibleCount);
      playFocusCompleteChime();
      launchCelebrationConfetti();
      notifyFocusCompleteBrowser(`Phòng ${activeRoom.name}`, creditedMins);
      const unlocks = getEffectiveGardenUnlocks(account.id, fullUnlock);
      const species = pickBestAvailableSpecies(creditedMins, unlocks);
      plantGardenTree(account.id, {
        species,
        minutes: creditedMins,
        title: `Phòng học: ${activeRoom.name}`,
      });
      plantOnAllUserDuoIslands({
        userId: account.id,
        userName: account.displayName,
        title: `Phòng học: ${activeRoom.name}`,
        minutes: creditedMins,
        species,
      });
      onSessionCompleted(creditedMins, activeRoom.name, pts.totalPoints);

      // Start fresh cycle session id so next full round can also earn rewards
      const nextSid = createFocusSessionId();
      sessionIdRef.current = nextSid;
      accumulatedSecRef.current = 0;
      sessionStartRef.current = Date.now();
      setFocusedSeconds(0);
      saveActiveFocusSession(sessionKeyId, {
        sessionId: nextSid,
        taskTitle: `ROOM:${activeRoom.code}`,
        totalMinutes: activeRoom.focusMinutes,
        species: 'sprout',
        useCustomTreeArtwork: false,
        running: true,
        startedAtMs: Date.now(),
        accumulatedSec: 0,
        savedAtMs: Date.now(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowMs]);

  const handleSendEmojiCheer = (emoji: string) => {
    if (!activeRoom) return;
    const senderName = presenceStatus === 'invisible' ? 'Bạn học ẩn danh' : account.displayName;
    spawnCheerBubble(emoji, account.displayName);
    try {
      bcRef.current?.postMessage({ type: 'emoji_cheer', emoji, from: senderName });
    } catch {
      // ignore
    }
    if (channelRef.current && !isGuestView) {
      void channelRef.current
        .send({
          type: 'broadcast',
          event: 'emoji_cheer',
          payload: { emoji, from: senderName },
        })
        .catch(() => {});
    }
  };

  const handleSendChatMessage = (text: string) => {
    if (!activeRoom) return;
    const msg: RoomChatMessage = {
      id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: account.id,
      senderName: presenceStatus === 'invisible' ? 'Bạn học ẩn danh' : account.displayName,
      text,
      at: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev.slice(-79), msg]);
    try {
      bcRef.current?.postMessage({ type: 'room_chat', msg });
    } catch {
      // ignore
    }
    if (channelRef.current && !isGuestView) {
      void channelRef.current
        .send({
          type: 'broadcast',
          event: 'room_chat',
          payload: msg,
        })
        .catch(() => {});
    }
  };

  const handleJoinByCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFocusPodInput(joinCodeInput);
    if (!parsed) {
      onNotify('Mã phòng hoặc link mời chưa hợp lệ (VD: POD-GLIMMER01).', 'error');
      return;
    }
    const found = await fetchFocusRoomByCode(parsed);
    if (!found) {
      onNotify(`Không tìm thấy phòng đang mở với mã ${parsed}.`, 'error');
      return;
    }
    setJoinCodeInput('');
    enterRoom(found);
  };

  const handleCreateRoomSubmit = async (
    input: Parameters<typeof createFocusRoom>[0]['input']
  ) => {
    setCreatingRoom(true);
    try {
      const res = await createFocusRoom({
        account,
        input,
        existingRooms: rooms,
        isGuest: isGuestView,
      });
      if (!res.ok) {
        onNotify(res.error, 'error');
        return;
      }
      setRooms((prev) => [res.room, ...prev.filter((r) => r.code !== res.room.code)]);
      setCreateModalOpen(false);
      onNotify(
        res.room.visibility === 'private'
          ? `Đã mở phòng riêng tư "${res.room.name}" — gửi Link mời hoặc mã ${res.room.code} cho bạn bè!`
          : `Đã mở phòng công khai "${res.room.name}" trên sảnh!`
      );
      enterRoom(res.room);
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!activeRoom) return;
    const url = buildFocusPodInviteUrl(activeRoom.code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      onNotify(`Đã sao chép link mời vào phòng "${activeRoom.name}"!`);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      onNotify(`Link phòng: ${url}`);
    }
  };

  const handleCopyRoomCode = async () => {
    if (!activeRoom) return;
    try {
      await navigator.clipboard.writeText(activeRoom.code);
      setCopiedCode(true);
      onNotify(`Đã chép mã phòng ${activeRoom.code}!`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      onNotify(`Mã phòng: ${activeRoom.code}`);
    }
  };

  // =========================================================================
  // VIEW A: ACTIVE FOCUS ROOM (LiveKit On-Demand + 4-Tab Side Panel)
  // =========================================================================
  if (activeRoom && activeClock && activeVibe) {
    const displayedMembers: LiveRoomParticipantCard[] = [];
    const seenIds = new Set<string>();

    if (!isGuestView) {
      for (const m of liveMembers) {
        if (seenIds.has(m.id)) continue;
        seenIds.add(m.id);
        displayedMembers.push({ ...m, isSelf: m.id === account.id });
      }
    }

    if (!seenIds.has(account.id)) {
      displayedMembers.unshift({
        id: account.id,
        name: account.displayName,
        username: account.username,
        avatarColor: account.avatarColor,
        avatarUrl: account.avatarUrl,
        petId: myPetSettings.petId,
        petStage: myPetGrowth.stage,
        mediaActive: selfMediaState.mediaActive,
        camOn: selfMediaState.camOn,
        micOn: selfMediaState.micOn,
        goalTitle: attachedGoal?.title,
        isSelf: true,
        isHiddenSelf: presenceStatus === 'invisible',
      });
    }

    const visibleOnlineCount = computeActiveRoomVisibleCount({
      isGuest: isGuestView,
      isInvisible: presenceStatus === 'invisible',
      currentUserId: account.id,
      liveMemberIds: liveMembers.map((m) => m.id),
    });

    const rewardPreview = calculateSharedFocusPoints(
      activeRoom.focusMinutes,
      Math.max(1, visibleOnlineCount)
    );
    const focusedMinsNow = Math.floor(focusedSeconds / 60);
    const sessionProgressPct = Math.min(
      100,
      Math.round((focusedSeconds / Math.max(60, activeRoom.focusMinutes * 60)) * 100)
    );

    return (
      <div
        data-testid="study-room-active-view"
        className="pf-view-enter max-w-6xl mx-auto space-y-4"
      >
        <div className="rounded-3xl border border-zinc-800 bg-[#0d111a] text-white overflow-hidden shadow-[0_24px_75px_-28px_rgba(2,6,23,0.75)]">
          {/* Top Room Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5 bg-[#111622]">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                data-testid="study-room-leave-btn"
                onClick={leaveRoom}
                className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Rời phòng</span>
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-sm sm:text-base font-bold tracking-tight truncate">
                    {activeVibe.emoji} {activeRoom.name}
                  </h1>
                  {activeRoom.visibility === 'private' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/20 border border-violet-400/35 text-violet-200">
                      <Lock className="w-2.5 h-2.5" />
                      Riêng tư
                    </span>
                  )}
                  <span
                    data-testid="study-room-live-count"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-black/50 border border-white/15 text-zinc-100 whitespace-nowrap"
                  >
                    {isGuestView ? (
                      <>
                        <Users className="w-3 h-3 text-zinc-300" />
                        <span>Chế độ Khách · Học cục bộ</span>
                      </>
                    ) : presenceStatus === 'invisible' ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-zinc-400" />
                        <span>
                          {visibleOnlineCount > 0
                            ? `Đang ẩn · ${visibleOnlineCount} người khác`
                            : 'Đang ẩn · 0 hiển thị'}
                        </span>
                      </>
                    ) : visibleOnlineCount > 0 ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        <span className="text-emerald-200">{visibleOnlineCount} đang học</span>
                      </>
                    ) : (
                      <>
                        <Users className="w-3 h-3 text-indigo-300" />
                        <span>Sẵn sàng · 24/7</span>
                      </>
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 truncate hidden sm:block">
                  {activeRoom.tagline}
                </p>
              </div>
            </div>

            {/* Audio Toggle (OFF by default) + Copy Link + Room Code */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                data-testid="study-room-audio-toggle"
                aria-pressed={audioOn}
                onClick={() => setAudioOn((v) => !v)}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  audioOn
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                    : 'bg-white/8 hover:bg-white/15 border-white/15 text-zinc-200'
                }`}
              >
                {audioOn ? (
                  <Volume2 className="w-4 h-4 text-emerald-300" />
                ) : (
                  <VolumeX className="w-4 h-4 text-zinc-400" />
                )}
                <span className="hidden sm:inline">
                  {audioOn ? 'Đang phát nền' : 'Âm thanh: Tắt'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-semibold text-zinc-100 inline-flex items-center justify-center gap-1.5 transition-colors"
                title="Sao chép link mời vào phòng này"
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-zinc-300" />
                )}
                <span className="hidden md:inline">{copiedLink ? 'Đã chép' : 'Link mời'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyRoomCode}
                className="hidden sm:inline-flex min-h-[44px] px-2.5 rounded-xl bg-black/40 hover:bg-black/60 border border-white/10 text-[11px] font-mono text-indigo-300 items-center gap-1"
                title="Chép mã phòng"
              >
                <Hash className="w-3 h-3" />
                <span>{copiedCode ? 'Đã chép' : activeRoom.code}</span>
              </button>
            </div>
          </div>

          {/* Invisible Status Warning Banner (Preserved from Batch 1) */}
          {presenceStatus === 'invisible' && !isGuestView && (
            <div
              data-testid="focus-room-invisible-notice"
              className="mx-4 sm:mx-5 mt-4 rounded-2xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs text-amber-100"
            >
              <span>
                Bạn đang ở trạng thái <strong>Ẩn</strong> — người khác trong phòng hiện{' '}
                <strong>không thấy</strong> bạn đang học. Đổi sang Trực tuyến để hiện diện hoặc bật Cam/Mic.
              </span>
              {onChangePresenceStatus && (
                <button
                  type="button"
                  onClick={() => onChangePresenceStatus('online')}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-[11px] whitespace-nowrap transition-colors"
                >
                  Đổi sang Trực tuyến
                </button>
              )}
            </div>
          )}

          {/* Main 2-Column Body: Live Stage (7 cols) + 4-Tab Panel (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3">
              <FocusRoomLiveStage
                roomCode={activeRoom.code}
                vibeId={activeRoom.vibeId}
                focusMinutes={activeRoom.focusMinutes}
                breakMinutes={activeRoom.breakMinutes}
                clock={activeClock}
                displayName={account.displayName}
                isGuest={isGuestView}
                presenceStatus={presenceStatus}
                participants={displayedMembers}
                floatingCheers={floatingCheers}
                lastStaticCheer={lastStaticCheer}
                sessionProgressLabel={`Phiên học nghiêm túc: ${focusedMinsNow}/${activeRoom.focusMinutes}p · Thưởng +${rewardPreview.totalPoints}đ (${rewardPreview.multiplierLabel}) & 1 cây`}
                sessionProgressPct={sessionProgressPct}
                onMediaStateChange={setSelfMediaState}
                onSendCheer={handleSendEmojiCheer}
                onOpenTreeStudio={onOpenTreeStudio}
                onNotify={onNotify}
              />

              {/* Compact Audio Layer Strip */}
              <div className="rounded-2xl border border-white/10 bg-[#131826] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-zinc-200 truncate">
                    🎧 {activeVibe.soundLabel}
                  </span>
                  {activeVibe.secondaryAudio && activeVibe.secondaryAudioLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!audioOn) setAudioOn(true);
                        setSecondaryAudioOn((v) => !v);
                      }}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                        audioOn && secondaryAudioOn
                          ? 'bg-violet-500/25 border-violet-400/50 text-violet-100'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      + {activeVibe.secondaryAudioLabel}
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-2 text-[11px] text-zinc-400">
                  <span>Âm lượng</span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={audioVolume}
                    style={
                      {
                        '--pf-slider-pct': `${Math.round(((audioVolume - 0.1) / 0.9) * 100)}%`,
                        '--pf-slider-fill': '#34d399',
                      } as React.CSSProperties
                    }
                    onChange={(e) => setAudioVolume(Number(e.target.value))}
                    aria-label="Âm lượng nền"
                    className="pf-glass-slider w-24"
                  />
                </label>
              </div>
            </div>

            <FocusRoomSidePanel
              userId={account.id}
              roomCode={activeRoom.code}
              roomName={activeRoom.name}
              isGuest={isGuestView}
              messages={chatMessages}
              onSendMessage={handleSendChatMessage}
              roadmaps={roadmaps}
              todayBlocks={todayBlocks}
              attachedGoal={attachedGoal}
              onAttachGoal={setAttachedGoal}
              onToggleLessonComplete={onToggleLessonComplete}
              onToggleBlockComplete={onToggleBlockComplete}
              participants={displayedMembers}
              friendUsernames={friends.map((f) => f.username)}
              onQuickAddFriend={onQuickAddFriend}
              onSyncRoomNotes={onSyncRoomNotes}
              onNotify={onNotify}
            />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: MULTI-VIBE LOBBY (Official Admin Rooms + Community Public Rooms + Create Room)
  // =========================================================================
  const officialRooms = rooms.filter((r) => r.isOfficial && r.isActive);
  const communityRooms = rooms.filter(
    (r) =>
      !r.isOfficial &&
      r.isActive &&
      (r.visibility === 'public' || r.createdBy === account.id)
  );
  const displayedRooms =
    lobbyFilter === 'official'
      ? officialRooms
      : lobbyFilter === 'community'
      ? communityRooms
      : [...officialRooms, ...communityRooms];

  const userActiveRoomsCount = rooms.filter(
    (r) => !r.isOfficial && r.isActive && r.createdBy === account.id
  ).length;

  return (
    <div
      data-testid="study-rooms-247-lobby"
      className="pf-view-enter max-w-6xl mx-auto space-y-5"
    >
      <section className="rounded-3xl border border-zinc-800 bg-[#0d111a] text-white p-4 sm:p-6 shadow-[0_24px_75px_-28px_rgba(2,6,23,0.75)] space-y-5">
        {presenceStatus === 'invisible' && !isGuestView && (
          <div
            data-testid="focus-room-invisible-notice"
            className="rounded-2xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs text-amber-100"
          >
            <span>
              Bạn đang ở trạng thái <strong>Ẩn</strong> — khi vào phòng, người khác sẽ{' '}
              <strong>không thấy</strong> bạn đang học (chỉ thấy khi đổi sang Trực tuyến).
            </span>
            {onChangePresenceStatus && (
              <button
                type="button"
                onClick={() => onChangePresenceStatus('online')}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-[11px] whitespace-nowrap transition-colors"
              >
                Đổi sang Trực tuyến
              </button>
            )}
          </div>
        )}

        {/* Lobby Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                PHÒNG HỌC CHUNG 24/7
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                LiveKit On-Demand · Cam/Mic tắt mặc định
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Học chung đa vibe — Tự do bật Cam, Chat, Tick lộ trình &amp; Lưu Note
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenFriends && (
              <button
                type="button"
                onClick={onOpenFriends}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>
                  {onlineFriendsCount > 0 ? `${onlineFriendsCount} bạn online` : 'Bạn bè'}
                </span>
              </button>
            )}
            {onOpenSoloSanctuary && (
              <button
                type="button"
                onClick={onOpenSoloSanctuary}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span>Học một mình</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenTreeStudio}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/15 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Trees className="w-3.5 h-3.5" />
              <span>Đảo Cây</span>
            </button>
            <button
              type="button"
              data-testid="open-create-room-btn"
              onClick={() => setCreateModalOpen(true)}
              className="pf-cta-lift pf-pressable min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-lg shadow-violet-600/30 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo phòng mới</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs + Join by Code/Link Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-xl bg-white/5 border border-white/10 w-fit overflow-x-auto max-w-full">
            {(
              [
                { id: 'all', label: `Tất cả (${officialRooms.length + communityRooms.length})` },
                { id: 'official', label: `Phòng chính thức (${officialRooms.length})` },
                { id: 'community', label: `Cộng đồng mở (${communityRooms.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLobbyFilter(t.id)}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  lobbyFilter === t.id
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleJoinByCodeSubmit} className="flex items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-72">
              <Hash className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="lobby-join-code-input"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="Dán link mời hoặc mã phòng POD-..."
                className="w-full min-h-[44px] pl-8 pr-3 py-2 rounded-xl bg-[#151a26] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-400"
              />
            </div>
            <button
              type="submit"
              data-testid="lobby-join-code-btn"
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-400" />
              <span>Vào phòng</span>
            </button>
          </form>
        </div>

        {/* Rooms Grid */}
        {displayedRooms.length === 0 ? (
          <div className="py-12 text-center space-y-2.5 rounded-2xl border border-dashed border-white/15">
            <p className="text-sm font-semibold text-zinc-200">
              Chưa có phòng cộng đồng nào đang mở
            </p>
            <p className="text-xs text-zinc-400">
              Hãy là người đầu tiên mở phòng theo concept &amp; nhịp học của bạn!
            </p>
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo phòng ngay</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedRooms.map((room) => {
              const vibe = getStudyRoomVibe(room.vibeId);
              const clock = getSharedRoomClockState(room, nowMs);
              const liveRoomUsers = countRealUsersInRoom({
                roomCode: room.code,
                onlinePeers,
                currentUserId: account.id,
                currentActiveRoomCode: null,
                isGuest: isGuestView,
              });

              return (
                <button
                  key={room.code}
                  type="button"
                  data-testid={room.isOfficial ? `study-room-card-${room.vibeId}` : `study-room-card-${room.code}`}
                  data-room-code={room.code}
                  onClick={() => enterRoom(room)}
                  className={`pf-card-lift pf-pressable group text-left p-[1.5px] rounded-2xl bg-gradient-to-br ${vibe.accentGradient} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400`}
                  style={{ boxShadow: `0 12px 34px -16px ${vibe.glowColor}` }}
                >
                  <div className="relative w-full min-h-[176px] rounded-[15px] overflow-hidden bg-[#10141f] flex flex-col justify-between p-4">
                    <StudyRoomBackdropSvg
                      themeId={room.vibeId}
                      phase={clock.phase}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090c14]/95 via-[#090c14]/45 to-[#090c14]/50" />

                    {/* Top Status Badges */}
                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/75 border border-white/15 text-zinc-100">
                        {isGuestView ? (
                          <>
                            <Users className="w-3 h-3 text-zinc-300" />
                            <span>Khách · Cục bộ</span>
                          </>
                        ) : liveRoomUsers > 0 ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span className="text-emerald-200">{liveRoomUsers} đang học</span>
                          </>
                        ) : (
                          <>
                            <Users className="w-3 h-3 text-indigo-300" />
                            <span>Sẵn sàng · 24/7</span>
                          </>
                        )}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold border ${vibe.badgeClass}`}
                      >
                        <Clock className="w-3 h-3" />
                        <span>
                          {clock.phase === 'focus' ? 'Học' : 'Nghỉ'} · {clock.mm}:{clock.ss}
                        </span>
                      </span>
                    </div>

                    {/* Bottom Info + 1-Tap Enter */}
                    <div className="relative z-10 flex items-end justify-between gap-2.5 pt-8">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300/90">
                            {room.isOfficial ? vibe.conceptTag : `Phòng của ${room.creatorName}`}
                          </span>
                          {room.visibility === 'private' && (
                            <Lock className="w-3 h-3 text-violet-300 shrink-0" />
                          )}
                        </div>
                        <h2 className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
                          {vibe.emoji} {room.name}
                        </h2>
                        <p className="text-[11px] text-zinc-300/90 truncate mt-0.5">
                          {room.tagline}
                        </p>
                        <p className="text-[10px] text-zinc-400 mt-1">
                          Nhịp {room.focusMinutes}/{room.breakMinutes}p · {vibe.soundLabel}
                        </p>
                      </div>

                      <span className="min-h-[40px] px-3.5 rounded-full text-xs font-bold bg-white/95 group-hover:bg-white text-zinc-950 inline-flex items-center justify-center shrink-0 shadow-md">
                        Vào →
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <CreateFocusRoomModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        defaultCreatorName={account.displayName}
        userActiveRoomsCount={userActiveRoomsCount}
        isAdmin={account.role === 'admin'}
        isGuest={isGuestView}
        submitting={creatingRoom}
        onSubmit={handleCreateRoomSubmit}
      />
    </div>
  );
};
