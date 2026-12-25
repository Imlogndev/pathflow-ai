import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Users,
  Heart,
  Play,
  Pause,
  RotateCcw,
  Copy,
  Check,
  Share2,
  Hash,
  Link2,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Music,
  Sparkles,
  Plus,
  Send,
  LogOut,
  Clock,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  Trees,
  Volume2,
  VolumeX,
  BookOpen,
  Flame,
  Radio,
  LogIn,
} from 'lucide-react';
import { TimelineBlock, UserAccount } from '../types';
import {
  addPodCheer,
  buildFocusPodInviteUrl,
  calculateSharedFocusPoints,
  clampPodDuration,
  clearPendingFocusPodCode,
  countRealUsersInRoom,
  createInitialFocusPod,
  FocusPodMember,
  FocusPodState,
  generateFocusPodCode,
  loadLocalFocusPod,
  mergeFocusPodStates,
  parseFocusPodInput,
  reconcilePodMembers,
  saveLocalFocusPod,
  upsertPodMember,
} from '../utils/focusPod';
import { shouldSubscribePresence } from '../utils/accounts';
import type { OnlinePresencePeer } from '../services/friendsService';
import {
  FOCUS_YOUTUBE_STATIONS,
  buildYouTubeEmbedUrl,
  evaluateFocusClaimEligibility,
  extractYouTubeVideoId,
} from '../utils/focusSanctuaryRules';
import { AmbientSoundEngine } from '../utils/ambientAudio';
import { loadCustomTreeConfig } from '../utils/treeCustomizer';
import {
  getEffectiveGardenUnlocks,
  pickBestAvailableSpecies,
  plantGardenTree,
} from '../utils/focusGarden';
import { TreeArtworkSvg } from './TreeCustomizerStudio';
import { notifyFocusCompleteBrowser, playFocusCompleteChime } from '../utils/sound';
import { plantOnAllUserDuoIslands } from '../utils/duoIsland';
import { launchCelebrationConfetti } from '../utils/confetti';
import { supabase } from '../services/supabaseClient';
import type { UserPresenceStatus } from '../utils/presenceStatus';

export interface FeaturedRoomPreset {
  code: string;
  name: string;
  vibe: string;
  coverImage: string;
  borderGradient: string;
  glowColor: string;
  badgeColor: string;
  defaultMinutes: number;
  youtubeStationId: string;
}

export const FEATURED_FOCUS_ROOMS: FeaturedRoomPreset[] = [
  {
    code: 'POD-GLIMMER01',
    name: 'The Glimmer',
    vibe: 'Quán cà phê đêm mưa · Piano & Lofi',
    coverImage: '/rooms/room-glimmer.jpg',
    borderGradient: 'from-emerald-400/70 via-cyan-400/70 to-indigo-500/70',
    glowColor: 'rgba(56, 189, 248, 0.25)',
    badgeColor: 'text-emerald-300 bg-emerald-950/80 border-emerald-400/35',
    defaultMinutes: 50,
    youtubeStationId: 'piano-rain',
  },
  {
    code: 'POD-QUIET02',
    name: 'Quiet Room',
    vibe: 'Bàn học đèn vàng ấm áp · Mèo ngủ',
    coverImage: '/rooms/room-quiet.jpg',
    borderGradient: 'from-rose-400/70 via-amber-400/70 to-orange-500/70',
    glowColor: 'rgba(251, 146, 60, 0.25)',
    badgeColor: 'text-rose-300 bg-rose-950/80 border-rose-400/35',
    defaultMinutes: 25,
    youtubeStationId: 'lofi-girl',
  },
  {
    code: 'POD-OCEAN03',
    name: 'Ocean Deep',
    vibe: 'Sóng biển đêm yên tĩnh · Tập trung sâu',
    coverImage: '/rooms/room-ocean.jpg',
    borderGradient: 'from-teal-400/70 via-sky-400/60 to-slate-400/60',
    glowColor: 'rgba(45, 212, 191, 0.22)',
    badgeColor: 'text-teal-300 bg-teal-950/80 border-teal-400/35',
    defaultMinutes: 50,
    youtubeStationId: 'piano-warm',
  },
  {
    code: 'POD-ZEN04',
    name: 'Thanh Nguyệt',
    vibe: 'Trúc mực thủy mặc · Thiền & ôn thi',
    coverImage: '/rooms/room-zen.jpg',
    borderGradient: 'from-amber-300/75 via-yellow-400/60 to-indigo-400/70',
    glowColor: 'rgba(251, 191, 36, 0.22)',
    badgeColor: 'text-amber-200 bg-amber-950/80 border-amber-400/35',
    defaultMinutes: 90,
    youtubeStationId: 'lofi-night',
  },
  {
    code: 'POD-MIDNIGHT05',
    name: 'Midnight Cram',
    vibe: 'Cày đêm GenZ · Đèn LED tím chill',
    coverImage: '/rooms/room-midnight.jpg',
    borderGradient: 'from-fuchsia-400/75 via-violet-400/70 to-indigo-400/70',
    glowColor: 'rgba(192, 132, 252, 0.25)',
    badgeColor: 'text-fuchsia-200 bg-fuchsia-950/80 border-fuchsia-400/35',
    defaultMinutes: 45,
    youtubeStationId: 'lofi-night',
  },
];

const FAVORITES_STORAGE_KEY = 'pathflow_favorite_rooms_v1';
const ROOM_TODO_PREFIX = 'pathflow_room_todos_v1_';

const CHEER_PRESETS = [
  '🔥 Giữ nhịp cực cháy!',
  '☕ Nghỉ 5p uống nước nha!',
  '💪 Sắp xong chặng rồi!',
  '👏 Xuất sắc luôn!',
];

interface RoomTodoItem {
  id: string;
  text: string;
  done: boolean;
}

interface FocusRoomHubViewProps {
  account: UserAccount;
  todayBlocks: TimelineBlock[];
  initialRoomCode?: string | null;
  onlinePeers?: OnlinePresencePeer[];
  onlineFriendsCount?: number;
  presenceStatus?: UserPresenceStatus;
  onChangePresenceStatus?: (next: UserPresenceStatus) => void;
  fullUnlock?: boolean;
  onConsumedInitialRoom?: () => void;
  onSessionCompleted: (minutes: number, roomName: string, earnedPoints?: number) => void;
  onOpenTreeStudio: () => void;
  onOpenSoloSanctuary?: () => void;
  onOpenFriends?: () => void;
  onActiveRoomChange?: (room: { roomCode: string; roomName: string } | null) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const FocusRoomHubView: React.FC<FocusRoomHubViewProps> = ({
  account,
  todayBlocks,
  initialRoomCode,
  onlinePeers = [],
  onlineFriendsCount = 0,
  presenceStatus = 'online',
  onChangePresenceStatus,
  fullUnlock = false,
  onConsumedInitialRoom,
  onSessionCompleted,
  onOpenTreeStudio,
  onOpenSoloSanctuary,
  onOpenFriends,
  onActiveRoomChange,
  onNotify,
}) => {
  const presenceStatusRef = useRef<UserPresenceStatus>(presenceStatus);
  presenceStatusRef.current = presenceStatus;
  const favoritesKey = `${FAVORITES_STORAGE_KEY}_${account.id}`;
  const [lobbyTab, setLobbyTab] = useState<'featured' | 'favorites' | 'create'>('featured');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(favoritesKey) || localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : ['POD-GLIMMER01'];
    } catch {
      return ['POD-GLIMMER01'];
    }
  });

  // Create / Join inputs
  const [newRoomName, setNewRoomName] = useState(`${account.displayName.split(' ')[0]}'s Room`);
  const [newRoomMinutes, setNewRoomMinutes] = useState<number>(50);
  const [joinInput, setJoinInput] = useState('');

  // Active room state
  const [activePod, setActivePod] = useState<FocusPodState | null>(null);
  const [activeCover, setActiveCover] = useState<string>('/rooms/room-glimmer.jpg');
  const [rightTab, setRightTab] = useState<'room' | 'mode' | 'members'>('room');
  const [stageMode, setStageMode] = useState<'vibe' | 'music' | 'camera'>('vibe');

  // Timer state
  const [secondsLeft, setSecondsLeft] = useState<number>(50 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [editingTime, setEditingTime] = useState<boolean>(false);
  const [customTimeInput, setCustomTimeInput] = useState<string>('50');

  // Audio & Camera state
  const [activeVideoId, setActiveVideoId] = useState<string>(FOCUS_YOUTUBE_STATIONS[0].videoId);
  const [customYtInput, setCustomYtInput] = useState('');
  const [rainOn, setRainOn] = useState(false);
  const [micMuted, setMicMuted] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraMirror, setCameraMirror] = useState(true);
  const [cameraSoftBlur, setCameraSoftBlur] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioEngineRef = useRef<AmbientSoundEngine | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const localFocusedSecRef = useRef<number>(0);
  const sessionClaimedRef = useRef<boolean>(false);
  const onlineCountRef = useRef<number>(1);

  // Task focus ("Đang thực hiện" + "Today I Will")
  const [showCurrentTask, setShowCurrentTask] = useState(true);
  const [currentTaskText, setCurrentTaskText] = useState<string>(() => {
    const firstPending = todayBlocks.find((b) => !b.completed);
    return firstPending?.title || '';
  });
  const [roomTodos, setRoomTodos] = useState<RoomTodoItem[]>(() => {
    try {
      const raw = localStorage.getItem(`${ROOM_TODO_PREFIX}${account.id}`);
      if (raw) return JSON.parse(raw) as RoomTodoItem[];
    } catch {
      // ignore
    }
    return todayBlocks.slice(0, 4).map((b) => ({
      id: b.id,
      text: b.title,
      done: Boolean(b.completed),
    }));
  });
  const [newTodoText, setNewTodoText] = useState('');

  // Presence & share state
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [cheerInput, setCheerInput] = useState('');

  const customTree = useMemo(() => loadCustomTreeConfig(account.id), [account.id]);

  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const podRef = useRef<FocusPodState | null>(activePod);
  const runningRef = useRef(running);
  const secondsLeftRef = useRef(secondsLeft);

  useEffect(() => {
    podRef.current = activePod;
  }, [activePod]);
  useEffect(() => {
    onActiveRoomChange?.(
      activePod ? { roomCode: activePod.code, roomName: activePod.name } : null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePod?.code, activePod?.name]);
  useEffect(() => {
    onlineCountRef.current = onlineCount;
  }, [onlineCount]);
  useEffect(() => {
    runningRef.current = running;
  }, [running]);
  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => {
    try {
      localStorage.setItem(`${ROOM_TODO_PREFIX}${account.id}`, JSON.stringify(roomTodos));
    } catch {
      // ignore
    }
  }, [roomTodos, account.id]);

  // Stop media/audio & clear presence cleanly on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      audioEngineRef.current?.dispose();
      videoStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      videoStreamRef.current = null;
      audioStreamRef.current = null;
      onActiveRoomChange?.(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Bind live camera MediaStream reliably whenever <video> mounts; stop camera if leaving camera stage
  useEffect(() => {
    if (stageMode !== 'camera' && videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((t) => t.stop());
      videoStreamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setCameraOn(false);
      return;
    }
    if (!cameraOn || stageMode !== 'camera') return;
    const videoEl = videoRef.current;
    const stream = videoStreamRef.current;
    if (videoEl && stream) {
      videoEl.srcObject = stream;
      videoEl.play().catch(() => undefined);
    }
  }, [cameraOn, stageMode]);

  const stopCamera = () => {
    videoStreamRef.current?.getTracks().forEach((t) => t.stop());
    videoStreamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  };

  const stopMic = () => {
    audioStreamRef.current?.getTracks().forEach((t) => t.stop());
    audioStreamRef.current = null;
    setMicMuted(true);
  };

  const toggleCamera = async () => {
    if (cameraOn) {
      stopCamera();
      setCameraError('');
      return;
    }
    setStageMode('camera');
    setCameraError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Trình duyệt hiện tại không hỗ trợ truy cập camera (hãy mở bằng Chrome/Edge trên HTTPS).'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      videoStreamRef.current?.getTracks().forEach((t) => t.stop());
      videoStreamRef.current = stream;
      setCameraOn(true);
    } catch (err) {
      if (!isMountedRef.current) return;
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('Không tìm thấy thiết bị camera trên máy này. Bạn có thể chuyển sang Nền Chill!');
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setCameraError(
          'Camera đang được dùng bởi ứng dụng khác (Zoom/Meet/Teams). Hãy tắt ứng dụng đó rồi bấm Thử lại.'
        );
      } else {
        setCameraError(
          'Trình duyệt đang chặn quyền camera — hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Camera rồi bấm Thử lại.'
        );
      }
      setCameraOn(false);
    }
  };

  const toggleMic = async () => {
    if (!micMuted) {
      stopMic();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onNotify('Trình duyệt không hỗ trợ micro.', 'error');
      return;
    }
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (!isMountedRef.current) {
        audioStream.getTracks().forEach((t) => t.stop());
        return;
      }
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = audioStream;
      setMicMuted(false);
    } catch {
      if (!isMountedRef.current) return;
      onNotify('Không thể bật micro — hãy cấp quyền Micro ở thanh địa chỉ trình duyệt.', 'error');
      setMicMuted(true);
    }
  };

  const toggleRain = () => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new AmbientSoundEngine();
    }
    if (rainOn) {
      audioEngineRef.current.stopAll();
      setRainOn(false);
    } else {
      audioEngineRef.current.setChannelVolume('rain', 0.45);
      audioEngineRef.current.setChannelVolume('alpha40', 0.4);
      setRainOn(true);
    }
  };

  const toggleFavorite = (code: string) => {
    setFavorites((prev) => {
      const next = prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code];
      try {
        localStorage.setItem(favoritesKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const enterRoom = (
    code: string,
    name: string,
    minutes: number,
    cover = '/rooms/room-glimmer.jpg',
    stationId?: string
  ) => {
    const safeMins = clampPodDuration(minutes);
    const existing = loadLocalFocusPod(code);
    const selfMember: FocusPodMember = {
      id: account.id,
      name: account.displayName,
      status: 'focusing',
      sessionsDone:
        existing?.members.find((m) => m.id === account.id)?.sessionsDone ?? 0,
      lastActiveAt: new Date().toISOString(),
    };
    const joined: FocusPodState = existing
      ? shouldSubscribePresence(account)
        ? upsertPodMember(existing, selfMember)
        : { ...existing, members: [selfMember] }
      : createInitialFocusPod(code, name, account.id, account.displayName, safeMins);

    setActivePod(joined);
    setActiveCover(cover);
    setSecondsLeft(joined.timerSecondsLeft ?? joined.durationMinutes * 60);
    setCustomTimeInput(String(joined.durationMinutes));
    setRunning(Boolean(joined.timerRunning));
    setStageMode('vibe');
    setCameraError('');
    stopCamera();

    if (stationId) {
      const foundSt = FOCUS_YOUTUBE_STATIONS.find((s) => s.id === stationId);
      if (foundSt) setActiveVideoId(foundSt.videoId);
    }
    saveLocalFocusPod(joined);
    onNotify(`Đã vào phòng "${joined.name}" (${joined.code})!`);
  };

  // Auto-join from shared invite link (?pod=POD-XXXX)
  useEffect(() => {
    if (!initialRoomCode) return;
    const preset = FEATURED_FOCUS_ROOMS.find((r) => r.code === initialRoomCode);
    enterRoom(
      initialRoomCode,
      preset?.name ?? `Phòng học chung ${initialRoomCode}`,
      preset?.defaultMinutes ?? 50,
      preset?.coverImage ?? '/rooms/room-glimmer.jpg',
      preset?.youtubeStationId
    );
    clearPendingFocusPodCode();
    onConsumedInitialRoom?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomCode]);

  const applyIncomingPod = (incoming: FocusPodState) => {
    const curTs = podRef.current?.timerUpdatedAt ?? 0;
    const incTs = incoming.timerUpdatedAt ?? 0;
    setActivePod((prev) => {
      const merged = prev ? mergeFocusPodStates(prev, incoming) : incoming;
      saveLocalFocusPod(merged);
      return merged;
    });
    if (incTs >= curTs && typeof incoming.timerRunning === 'boolean') {
      setRunning(incoming.timerRunning);
      if (incoming.timerRunning && incoming.timerEndsAt) {
        const rem = Math.max(0, Math.round((incoming.timerEndsAt - Date.now()) / 1000));
        setSecondsLeft(rem);
        if (rem > 0) sessionClaimedRef.current = false;
      } else if (typeof incoming.timerSecondsLeft === 'number') {
        setSecondsLeft(Math.max(0, incoming.timerSecondsLeft));
      }
    }
  };

  const broadcastState = (next: FocusPodState) => {
    saveLocalFocusPod(next);
    try {
      bcRef.current?.postMessage({ type: 'pod_sync', pod: next });
    } catch {
      // ignore
    }
    try {
      channelRef.current?.send({
        type: 'broadcast',
        event: 'pod_sync',
        payload: next,
      });
    } catch {
      // ignore
    }
  };

  // Live Supabase Realtime Presence & Broadcast for active room
  useEffect(() => {
    if (!activePod?.code) {
      setRealtimeConnected(false);
      setOnlineCount(1);
      return;
    }

    const myMember: FocusPodMember = {
      id: account.id,
      name: account.displayName,
      status: 'focusing',
      sessionsDone:
        podRef.current?.members.find((m) => m.id === account.id)?.sessionsDone ?? 0,
      lastActiveAt: new Date().toISOString(),
    };

    const respondToSync = (joiner: FocusPodMember) => {
      const cur = podRef.current;
      if (!cur) return;
      const merged = upsertPodMember(
        {
          ...cur,
          timerRunning: runningRef.current,
          timerSecondsLeft: secondsLeftRef.current,
          timerEndsAt:
            runningRef.current
              ? cur.timerEndsAt ?? Date.now() + secondsLeftRef.current * 1000
              : null,
        },
        joiner
      );
      setActivePod(merged);
      broadcastState(merged);
    };

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`pathflow_pod_${activePod.code}`);
      bc.onmessage = (e) => {
        if (e.data?.type === 'pod_sync' && e.data.pod) {
          applyIncomingPod(e.data.pod as FocusPodState);
        } else if (e.data?.type === 'sync_request' && e.data.member) {
          respondToSync(e.data.member as FocusPodMember);
        }
      };
      bcRef.current = bc;
      try {
        bc.postMessage({ type: 'sync_request', member: myMember });
      } catch {
        // ignore
      }
    }

    if (supabase && shouldSubscribePresence(account)) {
      const ch = supabase.channel(`focus-pod-${activePod.code}`, {
        config: {
          broadcast: { self: false },
          presence: { key: account.id },
        },
      });

      ch.on('broadcast', { event: 'pod_sync' }, ({ payload }) => {
        if (payload && typeof payload === 'object') {
          applyIncomingPod(payload as FocusPodState);
        }
      });

      ch.on('broadcast', { event: 'sync_request' }, ({ payload }) => {
        if (payload && typeof payload === 'object' && 'member' in payload) {
          respondToSync((payload as { member: FocusPodMember }).member);
        }
      });

      ch.on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState();
        const keys = Object.keys(state);
        setOnlineCount(Math.max(1, keys.length));
        const liveMembers: FocusPodMember[] = [];
        for (const list of Object.values(state)) {
          const entry = Array.isArray(list) ? (list[0] as Record<string, unknown>) : null;
          if (entry && typeof entry.id === 'string' && typeof entry.name === 'string') {
            liveMembers.push({
              id: entry.id,
              name: entry.name,
              status: 'focusing',
              sessionsDone: typeof entry.sessionsDone === 'number' ? entry.sessionsDone : 0,
              lastActiveAt: new Date().toISOString(),
            });
          }
        }
        if (liveMembers.length > 0) {
          setActivePod((prev) => {
            if (!prev) return prev;
            const selfMember: FocusPodMember = {
              id: account.id,
              name: account.displayName,
              status: 'focusing',
              sessionsDone:
                prev.members.find((m) => m.id === account.id)?.sessionsDone ?? 0,
              lastActiveAt: new Date().toISOString(),
            };
            const next = reconcilePodMembers(prev, selfMember, liveMembers);
            saveLocalFocusPod(next);
            return next;
          });
        }
      });

      ch.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeConnected(true);
          try {
            if (presenceStatusRef.current !== 'invisible') {
              await ch.track({
                id: account.id,
                name: account.displayName,
                sessionsDone: myMember.sessionsDone,
                joinedAt: new Date().toISOString(),
              });
            }
            await ch.send({
              type: 'broadcast',
              event: 'sync_request',
              payload: { member: myMember },
            });
          } catch {
            // ignore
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
  }, [activePod?.code, account.id, account.displayName]);

  // Immediately untrack or re-track Focus Room presence when user toggles Invisible status (no reload!)
  useEffect(() => {
    const ch = channelRef.current;
    if (!ch || !activePod || !realtimeConnected) return;
    if (presenceStatus === 'invisible') {
      void ch.untrack().catch(() => {});
    } else {
      const existingSessions =
        activePod.members.find((m) => m.id === account.id)?.sessionsDone ?? 0;
      void ch
        .track({
          id: account.id,
          name: account.displayName,
          sessionsDone: existingSessions,
          joinedAt: new Date().toISOString(),
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presenceStatus, realtimeConnected, activePod?.code]);

  // Wall-clock shared countdown tick (immune to background tab throttling & cheer re-renders)
  const activeTimerEndsAt = activePod?.timerEndsAt ?? null;
  useEffect(() => {
    if (!running || !activePod?.code) return;
    let lastLocalMs = Date.now();
    const tick = () => {
      const now = Date.now();
      const delta = Math.max(0, Math.round((now - lastLocalMs) / 1000));
      lastLocalMs = now;
      localFocusedSecRef.current += delta;
      if (activeTimerEndsAt) {
        setSecondsLeft(Math.max(0, Math.round((activeTimerEndsAt - now) / 1000)));
      } else {
        setSecondsLeft((s) => Math.max(0, s - Math.max(1, delta)));
      }
    };
    const id = setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [running, activePod?.code, activeTimerEndsAt]);

  // Complete session cleanly with anti-cheat eligibility check (Admin/Tester fullUnlock can test-complete)
  useEffect(() => {
    if (!running || !activePod || secondsLeft > 0 || sessionClaimedRef.current) return;
    sessionClaimedRef.current = true;
    setRunning(false);
    playFocusCompleteChime();

    const elapsedSecs = localFocusedSecRef.current;
    const elig = evaluateFocusClaimEligibility(
      activePod.durationMinutes,
      elapsedSecs
    );
    const qualified = fullUnlock || elig.eligible;
    const creditedMins = fullUnlock ? activePod.durationMinutes : elig.creditedMinutes;
    localFocusedSecRef.current = 0;

    if (!qualified) {
      onNotify(
        `Phiên phòng đã kết thúc (bạn mới tham gia ${Math.floor(elapsedSecs / 60)}p, cần ≥80% để nhận điểm & nở cây).`,
        'error'
      );
      return;
    }

    launchCelebrationConfetti();
    notifyFocusCompleteBrowser(`Phòng Focus: ${activePod.name}`, creditedMins);
    const me = activePod.members.find((m) => m.id === account.id);
    const updated = addPodCheer(
      upsertPodMember(
        {
          ...activePod,
          groupStreakDays: Math.max(1, activePod.groupStreakDays),
          timerRunning: false,
          timerEndsAt: null,
          timerSecondsLeft: 0,
          timerUpdatedAt: Date.now(),
        },
        {
          id: account.id,
          name: account.displayName,
          status: 'completed',
          sessionsDone: (me?.sessionsDone ?? 0) + 1,
          lastActiveAt: new Date().toISOString(),
        }
      ),
      account.displayName,
      `vừa hoàn thành trọn vẹn ${creditedMins} phút tập trung! 🎉`
    );
    const rewardInfo = calculateSharedFocusPoints(
      creditedMins,
      Math.max(onlineCountRef.current, activePod.members.length)
    );
    const chosenSpecies = pickBestAvailableSpecies(
      creditedMins,
      getEffectiveGardenUnlocks(account.id, fullUnlock)
    );
    plantGardenTree(account.id, {
      title: `Focus Room: ${activePod.name}`,
      minutes: creditedMins,
      species: chosenSpecies,
      customTree: customTree,
    });
    plantOnAllUserDuoIslands({
      userId: account.id,
      userName: account.displayName,
      title: `Focus Room: ${activePod.name}`,
      minutes: creditedMins,
      species: chosenSpecies,
      customTree: customTree,
    });
    setActivePod(updated);
    broadcastState(updated);
    onSessionCompleted(creditedMins, activePod.name, rewardInfo.totalPoints);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, secondsLeft, activePod?.code, fullUnlock]);

  const handleJoinByInput = () => {
    const code = parseFocusPodInput(joinInput);
    if (!code) {
      onNotify('Hãy dán link mời hoặc nhập mã phòng hợp lệ (VD: POD-GLIMMER01).', 'error');
      return;
    }
    const preset = FEATURED_FOCUS_ROOMS.find((r) => r.code === code);
    enterRoom(
      code,
      preset?.name ?? `Phòng học chung ${code}`,
      preset?.defaultMinutes ?? 50,
      preset?.coverImage ?? '/rooms/room-midnight.jpg',
      preset?.youtubeStationId
    );
    setJoinInput('');
  };

  const handleCreateCustomRoom = () => {
    const code = generateFocusPodCode(newRoomName);
    enterRoom(
      code,
      newRoomName.trim() || `${account.displayName}'s Room`,
      newRoomMinutes,
      '/rooms/room-quiet.jpg',
      'piano-rain'
    );
  };

  const handleToggleTimer = () => {
    if (!activePod) return;
    const nextRun = !running;
    const base = secondsLeft > 0 ? secondsLeft : activePod.durationMinutes * 60;
    if (nextRun && secondsLeft <= 0) {
      localFocusedSecRef.current = 0;
      sessionClaimedRef.current = false;
    }
    setRunning(nextRun);
    setSecondsLeft(base);
    const next: FocusPodState = {
      ...activePod,
      timerRunning: nextRun,
      timerSecondsLeft: base,
      timerEndsAt: nextRun ? Date.now() + base * 1000 : null,
      timerUpdatedAt: Date.now(),
    };
    setActivePod(next);
    broadcastState(next);
  };

  const handleResetTimer = () => {
    if (!activePod) return;
    const resetSec = activePod.durationMinutes * 60;
    localFocusedSecRef.current = 0;
    sessionClaimedRef.current = false;
    setRunning(false);
    setSecondsLeft(resetSec);
    const next: FocusPodState = {
      ...activePod,
      timerRunning: false,
      timerSecondsLeft: resetSec,
      timerEndsAt: null,
      timerUpdatedAt: Date.now(),
    };
    setActivePod(next);
    broadcastState(next);
  };

  const handleChangeDuration = (mins: number) => {
    if (!activePod || running) return;
    const safe = clampPodDuration(mins);
    localFocusedSecRef.current = 0;
    sessionClaimedRef.current = false;
    const next: FocusPodState = {
      ...activePod,
      durationMinutes: safe,
      timerRunning: false,
      timerEndsAt: null,
      timerSecondsLeft: safe * 60,
      timerUpdatedAt: Date.now(),
    };
    setActivePod(next);
    setSecondsLeft(safe * 60);
    setCustomTimeInput(String(safe));
    setEditingTime(false);
    broadcastState(next);
    onNotify(`Đã chỉnh đồng hồ phòng thành ${safe} phút!`);
  };

  const handleSendCheer = (text: string) => {
    if (!activePod || !text.trim()) return;
    const next = addPodCheer(activePod, account.displayName, text.trim());
    setActivePod(next);
    broadcastState(next);
    setCheerInput('');
  };

  const inviteUrl = activePod ? buildFocusPodInviteUrl(activePod.code) : '';

  const copyLink = async () => {
    if (!activePod) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      onNotify(`Đã chép link mời phòng ${activePod.code}!`);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      onNotify('Không sao chép tự động được.', 'error');
    }
  };

  const copyCode = async () => {
    if (!activePod) return;
    try {
      await navigator.clipboard.writeText(activePod.code);
      setCopiedCode(true);
      onNotify(`Đã chép mã phòng ${activePod.code}!`);
      setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      onNotify('Không sao chép tự động được.', 'error');
    }
  };

  const handleShareNative = async () => {
    if (!activePod) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Focus Room: ${activePod.name}`,
          text: `Vào học chung với mình trên PathFlow AI nhé! Mã phòng: ${activePod.code}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // user dismissed
      }
    }
    await copyLink();
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoText.trim()) return;
    setRoomTodos((prev) => [
      { id: `rt_${Date.now()}`, text: newTodoText.trim(), done: false },
      ...prev,
    ]);
    setNewTodoText('');
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  // =========================================================================
  // VIEW A: ACTIVE IMMERSIVE GENZ FOCUS ROOM (Inspired by Reference #2)
  // =========================================================================
  if (activePod) {
    const isFav = favorites.includes(activePod.code);
    return (
      <div className="pf-view-enter max-w-7xl mx-auto">
        <div className="rounded-3xl border border-white/10 bg-[#0e1118] text-white shadow-[0_24px_80px_-24px_rgba(2,6,23,0.85)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[650px]">
          {/* LEFT / MAIN STAGE */}
          <div className="lg:col-span-8 flex flex-col justify-between p-4 sm:p-5 bg-[#0b0e14] gap-4">
            {/* Room Top Bar */}
            <div className="px-4 py-2.5 rounded-2xl border border-white/10 bg-[#131722] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <h2 className="text-sm font-bold text-white truncate">{activePod.name}</h2>
                <span className="text-white/20">|</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  {realtimeConnected
                    ? `${activePod.members.length} ONLINE`
                    : `${activePod.members.length} ONLINE`}
                </span>
                <span className="text-white/20 hidden sm:inline">|</span>
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-indigo-300 transition-colors"
                  title="Bấm để sao chép mã phòng"
                >
                  {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Hash className="w-3 h-3" />}
                  {activePod.code}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={copyLink}
                  className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition-colors"
                  title="Sao chép link mời bạn bè"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5 text-indigo-300" />}
                  <span className="hidden sm:inline">{copiedLink ? 'Đã chép link' : 'Link mời'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareNative}
                  className="p-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300"
                  title="Chia sẻ nhanh"
                  aria-label="Chia sẻ nhanh"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(activePod.code)}
                  className={`p-1.5 rounded-lg border border-white/10 transition-colors ${
                    isFav ? 'bg-rose-500/20 text-rose-400 border-rose-500/35' : 'bg-white/5 text-zinc-400 hover:text-white'
                  }`}
                  title="Yêu thích phòng này"
                  aria-label="Yêu thích phòng"
                >
                  <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    stopCamera();
                    audioEngineRef.current?.stopAll();
                    setRainOn(false);
                    setActivePod(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-rose-500/20 hover:border-rose-400/40 hover:text-rose-200 text-[11px] font-bold tracking-wider uppercase text-zinc-300 inline-flex items-center gap-1 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>RỜI PHÒNG</span>
                </button>
              </div>
            </div>

            {/* Clear notice when user is in Invisible status inside Focus Room */}
            {presenceStatus === 'invisible' && (
              <div
                data-testid="focus-room-invisible-notice"
                className="rounded-xl border border-amber-400/35 bg-amber-500/12 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100"
              >
                <span>
                  Bạn đang ở trạng thái <strong>Ẩn</strong> — người khác trong phòng hiện{' '}
                  <strong>không thấy</strong> bạn đang học. Đổi trạng thái nếu muốn hiện diện cùng mọi người.
                </span>
                {onChangePresenceStatus && (
                  <button
                    type="button"
                    onClick={() => onChangePresenceStatus('online')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-[11px] whitespace-nowrap transition-colors"
                  >
                    Đổi sang Trực tuyến
                  </button>
                )}
              </div>
            )}

            {/* Optional Camera Warning Banner (Graceful like Reference #2) */}
            {cameraError && stageMode === 'camera' && (
              <div className="px-4 py-2.5 rounded-xl border border-rose-500/40 bg-rose-950/35 text-xs text-rose-200 flex items-center justify-between gap-3">
                <span>{cameraError}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={toggleCamera}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold"
                  >
                    Thử lại
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraError('');
                      setStageMode('vibe');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-500/30 hover:bg-indigo-500/40 text-[11px] font-semibold text-indigo-100"
                  >
                    Dùng nền Chill
                  </button>
                </div>
              </div>
            )}

            {/* Central Stage Viewport */}
            <div className="relative flex-1 min-h-[340px] sm:min-h-[410px] rounded-2xl border border-white/10 bg-[#151923] overflow-hidden flex items-center justify-center">
              {stageMode === 'camera' ? (
                cameraOn ? (
                  <div className="relative w-full h-full">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover transition-all ${
                        cameraMirror ? 'scale-x-[-1]' : ''
                      } ${cameraSoftBlur ? 'blur-[2px]' : ''}`}
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-black/60 border border-emerald-400/40 text-[10px] font-bold text-emerald-300 inline-flex items-center gap-1.5 backdrop-blur-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        CAM LIVE · {account.displayName}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCameraMirror((v) => !v)}
                        className="px-2.5 py-1 rounded-full bg-black/60 hover:bg-black/80 border border-white/15 text-[10px] font-semibold text-white backdrop-blur-md"
                      >
                        {cameraMirror ? 'Lật gương: Bật' : 'Lật gương: Tắt'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraSoftBlur((v) => !v)}
                        className="px-2.5 py-1 rounded-full bg-black/60 hover:bg-black/80 border border-white/15 text-[10px] font-semibold text-white backdrop-blur-md"
                      >
                        {cameraSoftBlur ? 'Làm dịu: Bật' : 'Làm dịu: Tắt'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-3 p-6">
                    <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto">
                      <CameraOff className="w-7 h-7 text-rose-400" />
                    </div>
                    <p className="text-sm font-semibold text-zinc-300">Camera chưa bật</p>
                    <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                      Bật camera để học kiểu Study-With-Me hoặc chuyển sang nền Chill / Nhạc Piano &amp; Mưa.
                    </p>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={toggleCamera}
                        className="px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold"
                      >
                        Bật Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => setStageMode('vibe')}
                        className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-zinc-200"
                      >
                        Nền Chill cực cuốn
                      </button>
                    </div>
                  </div>
                )
              ) : stageMode === 'music' ? (
                <div className="w-full h-full flex flex-col">
                  <div className="flex-1 relative bg-black">
                    <iframe
                      key={activeVideoId}
                      src={buildYouTubeEmbedUrl(activeVideoId)}
                      title="Nhạc tập trung Phòng Focus"
                      className="w-full h-full min-h-[340px]"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              ) : (
                <>
                  <img
                    src={activeCover}
                    alt={activePod.name}
                    className="absolute inset-0 w-full h-full object-cover opacity-85 transition-transform duration-1000"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14]/90 via-[#0b0e14]/25 to-[#0b0e14]/35" />

                  {/* Floating Custom Tree Companion */}
                  <button
                    type="button"
                    onClick={onOpenTreeStudio}
                    title="Bấm để tùy chỉnh cây đồng hành của bạn"
                    className="absolute bottom-4 right-4 z-10 p-2 rounded-2xl bg-slate-950/70 hover:bg-slate-950/90 border border-white/15 backdrop-blur-md flex items-center gap-2 transition-all group"
                  >
                    <TreeArtworkSvg
                      styleId={customTree.styleId}
                      paletteId={customTree.paletteId}
                      glowIntensity={customTree.glowIntensity}
                      useCustomColors={customTree.useCustomColors}
                      customColors={customTree.customColors}
                      topperId={customTree.topperId}
                      baseId={customTree.baseId}
                      mode={customTree.mode}
                      freeform={customTree.freeform}
                      className="w-12 h-14 group-hover:scale-105 transition-transform"
                    />
                    <div className="text-left pr-1.5 hidden sm:block">
                      <p className="text-[10px] font-semibold text-amber-200">Cây của bạn</p>
                      <p className="text-[11px] font-bold text-white truncate max-w-[110px]">
                        {customTree.treeName}
                      </p>
                    </div>
                  </button>

                  {/* Live Study Task Overlay */}
                  <div className="relative z-10 text-center px-6 max-w-lg space-y-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-black/50 border border-white/15 text-indigo-200 backdrop-blur-md">
                      <Radio className={`w-3 h-3 ${running ? 'text-emerald-400 animate-pulse' : 'text-zinc-400'}`} />
                      {running ? 'Đang trong phiên tập trung sâu' : 'Sẵn sàng vào guồng cùng phòng'}
                    </span>
                    {showCurrentTask && currentTaskText && (
                      <p className="text-lg sm:text-xl font-bold text-white drop-shadow-md">
                        {currentTaskText}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setStageMode('music')}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-black/55 hover:bg-black/75 border border-white/20 text-white backdrop-blur-md inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Music className="w-3.5 h-3.5 text-violet-300" />
                        <span>Mở nhạc Piano &amp; Mưa</span>
                      </button>
                      <button
                        type="button"
                        onClick={toggleCamera}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-black/55 hover:bg-black/75 border border-white/20 text-white backdrop-blur-md inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Bật Cam Study-With-Me</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Bottom Floating Control Pill Dock (Exact GenZ Reference #2 Vibe!) */}
            <div className="flex items-center justify-center">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 p-2 rounded-full bg-[#151924] border border-white/10 shadow-xl">
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
                    micMuted
                      ? 'bg-rose-500/15 border-rose-500/35 text-rose-400 hover:bg-rose-500/25'
                      : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                  }`}
                  title={micMuted ? 'Mic đang tắt' : 'Mic đang bật'}
                  aria-label="Bật/tắt micro"
                >
                  {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={toggleCamera}
                  className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
                    cameraOn
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                      : 'bg-rose-500/15 border-rose-500/35 text-rose-400 hover:bg-rose-500/25'
                  }`}
                  title={cameraOn ? 'Tắt Camera' : 'Bật Camera'}
                  aria-label="Bật/tắt camera"
                >
                  {cameraOn ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={toggleRain}
                  className={`px-3 h-10 rounded-full flex items-center gap-1.5 border text-xs font-semibold transition-colors ${
                    rainOn
                      ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                  }`}
                  title="Bật/tắt tiếng mưa nền offline"
                >
                  {rainOn ? <Volume2 className="w-3.5 h-3.5 text-sky-300" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">Mưa chill</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStageMode((m) => (m === 'music' ? 'vibe' : 'music'))}
                  className={`px-3 h-10 rounded-full flex items-center gap-1.5 border text-xs font-semibold transition-colors ${
                    stageMode === 'music'
                      ? 'bg-indigo-500/25 border-indigo-400/45 text-indigo-100'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Nhạc YT</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleTimer}
                  className="px-5 h-10 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-lg shadow-violet-600/35 inline-flex items-center gap-1.5 transition-all"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                  <span>{running ? 'Tạm dừng phiên' : 'Bắt đầu tập trung'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetTimer}
                  className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 flex items-center justify-center"
                  title="Đặt lại đồng hồ"
                  aria-label="Đặt lại đồng hồ"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT STUDIO PANEL (Exact Reference #2 Architecture) */}
          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#131722] flex flex-col">
            {/* 3 Clean Uppercase Tabs */}
            <div className="grid grid-cols-3 border-b border-white/10 px-2 pt-2">
              {(
                [
                  { id: 'room', label: 'PHÒNG' },
                  { id: 'mode', label: 'CHẾ ĐỘ' },
                  { id: 'members', label: `THÀNH VIÊN (${activePod.members.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRightTab(t.id)}
                  className={`py-2.5 text-[11px] font-bold tracking-wider transition-colors border-b-2 ${
                    rightTab === t.id
                      ? 'border-white text-white'
                      : 'border-transparent text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Split Flip-Clock Card (Always visible at top of right panel) */}
            <div className="p-4 border-b border-white/10 space-y-2.5">
              <div className="grid grid-cols-2 rounded-2xl border border-white/10 bg-[#0d1018] overflow-hidden divide-x divide-white/10">
                <div className="py-4 text-center">
                  <p className="text-4xl font-light font-mono tabular-nums text-white">{mm}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mt-1">
                    PHÚT
                  </p>
                </div>
                <div className="py-4 text-center">
                  <p className="text-4xl font-light font-mono tabular-nums text-white">{ss}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mt-1">
                    GIÂY
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400 inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  Streak nhóm: {activePod.groupStreakDays} ngày
                </span>
                {!running && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomTimeInput(String(activePod.durationMinutes));
                      setEditingTime((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 font-semibold"
                  >
                    <Clock className="w-3 h-3" />
                    <span>Đổi giờ ({activePod.durationMinutes}p)</span>
                  </button>
                )}
              </div>

              {/* Duration-Scaled Shared Reward Points Preview */}
              {(() => {
                const effMembers = Math.max(onlineCount, activePod.members.length);
                const reward = calculateSharedFocusPoints(activePod.durationMinutes, effMembers);
                return (
                  <div className="px-3 py-2 rounded-xl bg-amber-400/10 border border-amber-400/25 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-amber-200 font-medium">
                        Thưởng phiên {activePod.durationMinutes}p:
                      </span>
                      <span className="font-bold text-amber-300 tabular-nums">
                        +{reward.totalPoints}đ ({reward.multiplierLabel})
                      </span>
                    </div>
                    {fullUnlock && (
                      <button
                        type="button"
                        onClick={() => {
                          setRunning(true);
                          setSecondsLeft(0);
                        }}
                        className="w-full py-1 rounded-lg bg-amber-400/25 hover:bg-amber-400/35 border border-amber-300/40 text-amber-100 font-bold text-[10px] transition-colors"
                      >
                        ⚡ Test hoàn thành &amp; trồng cây ngay (Admin)
                      </button>
                    )}
                  </div>
                );
              })()}

              {editingTime && !running && (
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {[15, 25, 45, 50, 90].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleChangeDuration(m)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                          activePod.durationMinutes === m
                            ? 'bg-violet-600 text-white'
                            : 'bg-white/10 text-zinc-300 hover:bg-white/15'
                        }`}
                      >
                        {m}p
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={customTimeInput}
                      onChange={(e) => setCustomTimeInput(e.target.value)}
                      className="w-20 px-2 py-1 rounded-lg bg-[#0b0e14] border border-white/15 text-xs text-center text-white"
                    />
                    <span className="text-[11px] text-zinc-400">phút (5–180)</span>
                    <button
                      type="button"
                      onClick={() => handleChangeDuration(Number(customTimeInput))}
                      className="ml-auto px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-[11px] font-bold"
                    >
                      Áp dụng
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Tab Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {rightTab === 'room' ? (
                <>
                  {/* ĐANG THỰC HIỆN */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        ĐANG THỰC HIỆN
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowCurrentTask((v) => !v)}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400 hover:text-white"
                      >
                        {showCurrentTask ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{showCurrentTask ? 'Đang hiển thị' : 'Đang ẩn'}</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={currentTaskText}
                      onChange={(e) => setCurrentTaskText(e.target.value)}
                      placeholder="Nhập việc bạn đang tập trung..."
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0d1018] border border-dashed border-white/20 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-400"
                    />
                  </div>

                  {/* DANH SÁCH CÔNG VIỆC (Today I Will) */}
                  <div className="space-y-2.5 pt-2 border-t border-white/10">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      DANH SÁCH CÔNG VIỆC · TODAY I WILL
                    </p>
                    <form onSubmit={handleAddTodo} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newTodoText}
                        onChange={(e) => setNewTodoText(e.target.value)}
                        placeholder="Thêm mục tiêu cho phiên này..."
                        className="flex-1 px-3 py-2 rounded-xl bg-[#0d1018] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-400"
                      />
                      <button
                        type="submit"
                        className="p-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white"
                        aria-label="Thêm công việc"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </form>

                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                      {roomTodos.length === 0 ? (
                        <p className="text-xs text-zinc-500 text-center py-4">
                          Chưa có công việc nào — thêm 1 mục tiêu nhỏ để bắt đầu ngay!
                        </p>
                      ) : (
                        roomTodos.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0d1018] border border-white/8 hover:border-white/15 group"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setRoomTodos((prev) =>
                                  prev.map((t) =>
                                    t.id === item.id ? { ...t, done: !t.done } : t
                                  )
                                )
                              }
                              className="flex items-center gap-2 min-w-0 text-left flex-1"
                            >
                              {item.done ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-zinc-500 shrink-0" />
                              )}
                              <span
                                className={`text-xs truncate ${
                                  item.done ? 'line-through text-zinc-500' : 'text-zinc-200'
                                }`}
                              >
                                {item.text}
                              </span>
                            </button>
                            {!item.done && (
                              <button
                                type="button"
                                onClick={() => setCurrentTaskText(item.text)}
                                className="text-[10px] font-semibold text-violet-300 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                              >
                                Chọn
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              ) : rightTab === 'mode' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      KHÔNG GIAN SÂN KHẤU
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'vibe', label: 'Nền Chill' },
                          { id: 'music', label: 'Nhạc YT' },
                          { id: 'camera', label: 'Camera' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (m.id === 'camera') {
                              toggleCamera();
                            } else {
                              stopCamera();
                              setStageMode(m.id);
                            }
                          }}
                          className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                            stageMode === m.id
                              ? 'border-violet-400 bg-violet-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      TRẠM NHẠC PIANO &amp; MƯA
                    </p>
                    <div className="space-y-1.5">
                      {FOCUS_YOUTUBE_STATIONS.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            setActiveVideoId(st.videoId);
                            setStageMode('music');
                          }}
                          className={`w-full p-2.5 rounded-xl border text-left transition-colors ${
                            activeVideoId === st.videoId
                              ? 'border-violet-400/60 bg-violet-500/15 text-white'
                              : 'border-white/10 bg-[#0d1018] text-zinc-300 hover:bg-white/5'
                          }`}
                        >
                          <p className="text-xs font-semibold">
                            {st.emoji} {st.label}
                          </p>
                          <p className="text-[10px] text-zinc-400 truncate mt-0.5">{st.subtitle}</p>
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const vid = extractYouTubeVideoId(customYtInput);
                        if (!vid) {
                          onNotify('Link YouTube chưa hợp lệ.', 'error');
                          return;
                        }
                        setActiveVideoId(vid);
                        setStageMode('music');
                        setCustomYtInput('');
                      }}
                      className="flex gap-1.5 pt-1"
                    >
                      <input
                        type="text"
                        value={customYtInput}
                        onChange={(e) => setCustomYtInput(e.target.value)}
                        placeholder="Dán link YouTube nhạc bạn thích..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0d1018] border border-white/10 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-semibold"
                      >
                        Phát
                      </button>
                    </form>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenTreeStudio}
                    className="w-full py-2.5 px-3 rounded-xl border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/15 text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Trees className="w-4 h-4" />
                    <span>Tùy chỉnh cây đồng hành của tôi</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Share Invite Box */}
                  <div className="p-3 rounded-xl bg-[#0d1018] border border-white/10 space-y-2">
                    <p className="text-[11px] font-bold text-zinc-300">Mời bạn bè ghép phòng</p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={copyLink}
                        className="flex-1 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                      >
                        {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedLink ? 'Đã chép link' : 'Chép link mời'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={copyCode}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-mono font-semibold"
                      >
                        {copiedCode ? 'Đã chép' : activePod.code}
                      </button>
                    </div>
                  </div>

                  {/* Members List */}
                  <div className="space-y-1.5">
                    {activePod.members.map((mb) => (
                      <div
                        key={mb.id}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#0d1018] border border-white/8 text-xs"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                          <span className="truncate font-medium">
                            {mb.name}
                            {mb.id === account.id ? ' (Bạn)' : ''}
                          </span>
                        </span>
                        <span className="text-[11px] text-zinc-400 shrink-0">
                          {mb.sessionsDone} phiên
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Cheers & Live Chat */}
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="flex flex-wrap gap-1">
                      {CHEER_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleSendCheer(c)}
                          className="px-2 py-1 rounded-lg bg-white/5 hover:bg-violet-500/25 text-[10px] text-zinc-300"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1 max-h-28 overflow-y-auto text-[11px]">
                      {activePod.cheers.map((ch) => (
                        <p key={ch.id} className="text-zinc-400">
                          <strong className="text-white">{ch.from}:</strong> {ch.text}
                        </p>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={cheerInput}
                        onChange={(e) => setCheerInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSendCheer(cheerInput);
                        }}
                        placeholder="Nhắn cổ vũ cả phòng..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0d1018] border border-white/10 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendCheer(cheerInput)}
                        className="p-2 rounded-lg bg-violet-600 hover:bg-violet-500"
                        aria-label="Gửi tin nhắn"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: FEATURED ATMOSPHERIC FOCUS ROOMS LOBBY (Inspired by Reference #3)
  // =========================================================================
  const displayedRooms =
    lobbyTab === 'favorites'
      ? FEATURED_FOCUS_ROOMS.filter((r) => favorites.includes(r.code))
      : FEATURED_FOCUS_ROOMS;

  return (
    <div className="pf-view-enter max-w-6xl mx-auto space-y-5">
      {/* Dark GenZ Lobby Header Shell */}
      <section className="rounded-3xl border border-zinc-800 bg-[#0d111a] text-white p-5 sm:p-6 shadow-[0_24px_75px_-28px_rgba(2,6,23,0.75)] space-y-5">
        {presenceStatus === 'invisible' && (
          <div
            data-testid="focus-room-invisible-notice"
            className="rounded-2xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs text-amber-100"
          >
            <span>
              Bạn đang ở trạng thái <strong>Ẩn</strong> — khi vào phòng, người khác sẽ{' '}
              <strong>không thấy</strong> bạn đang học (chỉ thấy khi bạn đổi sang Trực tuyến / Bận / Vắng).
            </span>
            {onChangePresenceStatus && (
              <button
                type="button"
                onClick={() => onChangePresenceStatus('online')}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-[11px] whitespace-nowrap transition-colors"
              >
                Đổi sang Trực tuyến
              </button>
            )}
          </div>
        )}
        {/* Top Navigation & Quick Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                PHÒNG FOCUS NỔI BẬT
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Realtime
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Chọn vibe học tập hoặc mở phòng riêng cùng bạn bè
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenFriends && (
              <button
                type="button"
                onClick={onOpenFriends}
                className="px-3 py-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  {onlineFriendsCount > 0
                    ? `${onlineFriendsCount} bạn bè online`
                    : 'Bạn bè trực tuyến'}
                </span>
              </button>
            )}
            {onOpenSoloSanctuary && (
              <button
                type="button"
                onClick={onOpenSoloSanctuary}
                className="px-3.5 py-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span>Phòng Focus Cá Nhân</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenTreeStudio}
              className="px-3.5 py-2 rounded-xl border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/15 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Trees className="w-3.5 h-3.5" />
              <span>Trồng cây của tôi</span>
            </button>
            <button
              type="button"
              onClick={() => setLobbyTab('create')}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-lg shadow-violet-600/30 inline-flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo phòng riêng</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs + Instant Join by Room Code / Share Link Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          <div className="inline-flex p-1 rounded-xl bg-white/5 border border-white/10 w-fit">
            {(
              [
                { id: 'featured', label: 'Phòng nổi bật' },
                { id: 'favorites', label: `Yêu thích (${favorites.length})` },
                { id: 'create', label: 'Tạo / Ghép mã' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLobbyTab(t.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  lobbyTab === t.id
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Instant Join by Share Link or Room Code */}
          <div className="flex items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-72">
              <Hash className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleJoinByInput();
                }}
                placeholder="Dán link mời hoặc mã phòng POD-..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#151a26] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-400"
              />
            </div>
            <button
              type="button"
              onClick={handleJoinByInput}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ghép phòng</span>
            </button>
          </div>
        </div>

        {/* Create / Join Panel OR Featured Neon-Border Room Cards */}
        {lobbyTab === 'create' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="p-5 rounded-2xl border border-violet-500/35 bg-violet-950/20 space-y-4">
              <h3 className="text-sm font-bold text-violet-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-400" />
                Tạo phòng riêng &amp; Share link mời bạn bè
              </h3>
              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Tên phòng của bạn
                </label>
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0b0e14] border border-white/15 text-xs text-white"
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>Thời lượng tập trung (tự chọn 5–180 phút)</span>
                  <strong className="text-violet-300">{newRoomMinutes} phút</strong>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[25, 45, 50, 60, 90].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setNewRoomMinutes(m)}
                      className={`py-1.5 rounded-lg text-xs font-semibold border ${
                        newRoomMinutes === m
                          ? 'bg-violet-600 border-violet-400 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300'
                      }`}
                    >
                      {m}p
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={newRoomMinutes}
                  onChange={(e) => setNewRoomMinutes(clampPodDuration(Number(e.target.value)))}
                  className="w-28 px-3 py-1.5 rounded-lg bg-[#0b0e14] border border-white/15 text-xs text-center text-white"
                />
              </div>
              <button
                type="button"
                onClick={handleCreateCustomRoom}
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-lg shadow-violet-600/25"
              >
                Mở phòng ngay &amp; Lấy Link / Mã mời
              </button>
            </div>

            <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-4 flex flex-col justify-between">
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Cách ghép phòng nhanh với hội bạn
                </h3>
                <ul className="space-y-2 text-xs text-zinc-400 leading-relaxed">
                  <li>
                    • <strong className="text-zinc-200">Gửi Link mời:</strong> Bấm <em>Link mời</em> trong phòng gửi qua Zalo/Messenger — bạn bè nhấn là vào thẳng phòng.
                  </li>
                  <li>
                    • <strong className="text-zinc-200">Gửi Mã phòng ngắn:</strong> Đọc mã <code className="px-1.5 py-0.5 rounded bg-white/10 text-indigo-300">POD-XXXX</code> để nhập ở thanh trên.
                  </li>
                  <li>
                    • <strong className="text-zinc-200">Đồng bộ thời gian thực:</strong> Chung đồng hồ, checklist việc đang làm, nhạc Piano &amp; Mưa và thả cổ vũ trực tiếp.
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setLobbyTab('featured')}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
              >
                ← Xem 5 Phòng Focus Nổi Bật
              </button>
            </div>
          </div>
        ) : displayedRooms.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-zinc-300">Chưa có phòng yêu thích nào</p>
            <p className="text-xs text-zinc-500">
              Bấm biểu tượng trái tim trên các phòng nổi bật để lưu phòng quen thuộc của bạn.
            </p>
          </div>
        ) : (
          /* Neon-Bordered Atmospheric Cards Grid (Top 2 wide + Bottom 3 — Exact Reference #3!) */
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4 pt-1">
            {displayedRooms.map((room, idx) => {
              const isHeroRow = lobbyTab === 'featured' && idx < 2;
              const isFav = favorites.includes(room.code);
              const isGuestView = !shouldSubscribePresence(account);
              const liveRoomUsers = countRealUsersInRoom({
                roomCode: room.code,
                onlinePeers,
                currentUserId: account.id,
                currentActiveRoomCode: null,
                isGuest: isGuestView,
              });
              return (
                <div
                  key={room.code}
                  className={`${
                    isHeroRow ? 'md:col-span-3 h-64 sm:h-72' : 'md:col-span-2 h-56 sm:h-60'
                  } p-[1.5px] rounded-2xl bg-gradient-to-br ${room.borderGradient} transition-transform duration-300 hover:-translate-y-1 group`}
                  style={{ boxShadow: `0 12px 38px -14px ${room.glowColor}` }}
                >
                  <div className="relative w-full h-full rounded-[15px] overflow-hidden bg-[#10141f] flex flex-col justify-between p-4">
                    {/* Background Cover Artwork */}
                    <img
                      src={room.coverImage}
                      alt={room.name}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090c14]/95 via-[#090c14]/30 to-[#090c14]/45" />

                    {/* Card Top Badges (crisp translucent bg instead of 25 simultaneous backdrop-blur layers for 60fps mobile) */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border ${room.badgeColor}`}
                        >
                          ✦ NỔI BẬT
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/75 border border-white/15 text-zinc-100">
                          {isGuestView ? (
                            <>
                              <Users className="w-3 h-3 text-zinc-300" />
                              <span>Phòng mẫu · Chế độ Khách</span>
                            </>
                          ) : liveRoomUsers > 0 ? (
                            <>
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <span className="text-emerald-200">{liveRoomUsers} đang học</span>
                            </>
                          ) : (
                            <>
                              <Users className="w-3 h-3 text-indigo-300" />
                              <span>Sẵn sàng · Mở phòng</span>
                            </>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium bg-black/75 border border-white/15 text-zinc-200">
                          <BookOpen className="w-3 h-3 text-indigo-300" />
                          {room.defaultMinutes}p
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleFavorite(room.code)}
                        aria-label={`Yêu thích ${room.name}`}
                        className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                          isFav
                            ? 'bg-rose-500/35 border-rose-400/50 text-rose-300'
                            : 'bg-black/70 border-white/15 text-zinc-300 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {/* Card Bottom Info & Enter Pill */}
                    <div className="relative z-10 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white drop-shadow-sm truncate">
                          {room.name}
                        </h3>
                        <p className="text-[11px] text-zinc-300/90 truncate mt-0.5">{room.vibe}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          enterRoom(
                            room.code,
                            room.name,
                            room.defaultMinutes,
                            room.coverImage,
                            room.youtubeStationId
                          )
                        }
                        className="px-4 py-2 rounded-full text-xs font-bold bg-black/75 hover:bg-white hover:text-zinc-950 text-white border border-white/25 transition-all shrink-0"
                      >
                        Vào phòng
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
