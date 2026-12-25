import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Sparkles,
  Trees,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CompanionPetSettings, TimelineBlock, UserAccount } from '../types';
import {
  buildFocusPodInviteUrl,
  calculateSharedFocusPoints,
  clearPendingFocusPodCode,
  countRealUsersInRoom,
  type FocusPodMember,
} from '../utils/focusPod';
import { shouldSubscribePresence } from '../utils/accounts';
import type { OnlinePresencePeer } from '../services/friendsService';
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
import { IslandPetAvatar } from './IslandPetAvatar';
import { StudyRoomBackdropSvg } from './StudyRoomBackdropSvg';
import {
  computeActiveRoomVisibleCount,
  getSharedRoomClockState,
  resolveStudyRoom247,
  ROOM_CHEER_EMOJIS,
  STUDY_ROOMS_247,
  type StudyRoom247,
} from '../utils/studyRooms247';
import { notifyFocusCompleteBrowser, playFocusCompleteChime } from '../utils/sound';
import { plantOnAllUserDuoIslands } from '../utils/duoIsland';
import { launchCelebrationConfetti } from '../utils/confetti';
import { prefersReducedMotion } from '../utils/motionEffects';
import { supabase } from '../services/supabaseClient';
import type { UserPresenceStatus } from '../utils/presenceStatus';

export const FEATURED_FOCUS_ROOMS = STUDY_ROOMS_247;

interface FloatingCheerItem {
  id: string;
  emoji: string;
  from: string;
  leftPct: number;
}

interface FocusRoomHubViewProps {
  account: UserAccount;
  todayBlocks: TimelineBlock[];
  initialRoomCode?: string | null;
  onlinePeers?: OnlinePresencePeer[];
  onlineFriendsCount?: number;
  presenceStatus?: UserPresenceStatus;
  onChangePresenceStatus?: (next: UserPresenceStatus) => void;
  companionPet?: CompanionPetSettings;
  fullUnlock?: boolean;
  onConsumedInitialRoom?: () => void;
  onSessionCompleted: (minutes: number, roomName: string, earnedPoints?: number) => void;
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
  initialRoomCode,
  onlinePeers = [],
  onlineFriendsCount = 0,
  presenceStatus = 'online',
  onChangePresenceStatus,
  companionPet,
  fullUnlock = false,
  onConsumedInitialRoom,
  onSessionCompleted,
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

  // Active 24/7 room (null = Lobby showing 4 quiet rooms)
  const [activeRoom, setActiveRoom] = useState<StudyRoom247 | null>(null);
  // Global 1-second wall-clock tick shared across Lobby preview clocks & Active Room clock
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Audio state: ALWAYS muted/OFF by default when entering a room (user taps speaker to play)
  const [audioOn, setAudioOn] = useState(false);
  const [secondaryAudioOn, setSecondaryAudioOn] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0.55);
  const audioEngineRef = useRef<AmbientSoundEngine | null>(null);

  // Presence & realtime cheer state
  const [liveMembers, setLiveMembers] = useState<FocusPodMember[]>([]);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [floatingCheers, setFloatingCheers] = useState<FloatingCheerItem[]>([]);
  const [lastStaticCheer, setLastStaticCheer] = useState<{ emoji: string; from: string } | null>(
    null
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [personalGoal, setPersonalGoal] = useState<string>(() => {
    const firstPending = todayBlocks.find((b) => !b.completed);
    return firstPending?.title ?? '';
  });

  // Focus credit tracking for current 24/7 cycle
  const focusedSecInCycleRef = useRef<number>(0);
  const lastCycleIndexRef = useRef<number | null>(null);
  const lastPhaseRef = useRef<'focus' | 'break' | null>(null);
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  // 1-second UTC wall-clock heartbeat (pauses neatly & snaps back on visibilitychange)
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

  // Notify parent (Global Presence) when entering / leaving a 24/7 room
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

  // Auto-open room when arriving from ?pod=... invite link
  useEffect(() => {
    if (!initialRoomCode) return;
    const matched = resolveStudyRoom247(initialRoomCode) ?? STUDY_ROOMS_247[0];
    enterRoom(matched);
    clearPendingFocusPodCode();
    onConsumedInitialRoom?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomCode]);

  const stopAllAudio = () => {
    audioEngineRef.current?.stopAll();
    setAudioOn(false);
    setSecondaryAudioOn(false);
  };

  const enterRoom = (room: StudyRoom247) => {
    stopAllAudio();
    focusedSecInCycleRef.current = 0;
    const snap = getSharedRoomClockState(room, Date.now());
    lastCycleIndexRef.current = snap.cycleIndex;
    lastPhaseRef.current = snap.phase;
    setFloatingCheers([]);
    setLastStaticCheer(null);
    setLiveMembers([]);
    setActiveRoom(room);
  };

  const leaveRoom = () => {
    stopAllAudio();
    setActiveRoom(null);
    setLiveMembers([]);
    setFloatingCheers([]);
    setLastStaticCheer(null);
  };

  // Sync procedural Web Audio channels ONLY when user explicitly turns speaker ON
  useEffect(() => {
    if (!activeRoom || !audioOn) {
      audioEngineRef.current?.stopAll();
      return;
    }
    if (!audioEngineRef.current) {
      audioEngineRef.current = new AmbientSoundEngine();
    }
    const engine = audioEngineRef.current;
    engine.stopAll();
    engine.setChannelVolume(activeRoom.primaryAudio, audioVolume);
    if (secondaryAudioOn && activeRoom.secondaryAudio) {
      engine.setChannelVolume(activeRoom.secondaryAudio, Math.min(1, audioVolume * 0.75));
    }
  }, [activeRoom, audioOn, secondaryAudioOn, audioVolume]);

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

  // Realtime Presence & Preset Emoji Cheer channel (completely skipped in Guest Mode)
  useEffect(() => {
    if (!activeRoom) return;

    const myTrackPayload = () => ({
      id: account.id,
      name: account.displayName,
      petId: myPetSettings.petId,
      petStage: myPetGrowth.stage,
      joinedAt: new Date().toISOString(),
    });

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`pathflow_room247_${activeRoom.code}`);
      bc.onmessage = (e) => {
        if (e.data?.type === 'emoji_cheer' && typeof e.data.emoji === 'string') {
          spawnCheerBubble(e.data.emoji, String(e.data.from || 'Bạn học'));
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

      ch.on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState();
        const nextMembers: FocusPodMember[] = [];
        for (const list of Object.values(state)) {
          const entry = Array.isArray(list) ? (list[0] as Record<string, unknown>) : null;
          if (entry && typeof entry.id === 'string' && typeof entry.name === 'string') {
            nextMembers.push({
              id: entry.id,
              name: entry.name,
              status: 'focusing',
              sessionsDone: 0,
              lastActiveAt: new Date().toISOString(),
              petId: isValidPetId(entry.petId) ? entry.petId : 'lofi-cat',
              petStage: isValidPetStage(entry.petStage) ? entry.petStage : 1,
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
              await ch.track(myTrackPayload());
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
  }, [activeRoom?.code, account.id, account.displayName, isGuestView, myPetSettings.petId, myPetGrowth.stage]);

  // Immediately untrack or re-track Focus Room presence when toggling Invisible status (no reload!)
  useEffect(() => {
    const ch = channelRef.current;
    if (!ch || !activeRoom || !realtimeConnected || isGuestView) return;
    if (presenceStatus === 'invisible') {
      void ch.untrack().catch(() => {});
    } else {
      void ch
        .track({
          id: account.id,
          name: account.displayName,
          petId: myPetSettings.petId,
          petStage: myPetGrowth.stage,
          joinedAt: new Date().toISOString(),
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presenceStatus, realtimeConnected, activeRoom?.code, isGuestView]);

  const activeClock = useMemo(
    () => (activeRoom ? getSharedRoomClockState(activeRoom, nowMs) : null),
    [activeRoom, nowMs]
  );

  // Track real focused seconds & award Focus points + Garden tree when a 24/7 focus block finishes
  useEffect(() => {
    if (!activeRoom || !activeClock) return;
    if (activeClock.phase === 'focus') {
      focusedSecInCycleRef.current += 1;
    }

    const prevPhase = lastPhaseRef.current;
    const prevCycle = lastCycleIndexRef.current;
    if (prevPhase === 'focus' && (activeClock.phase === 'break' || prevCycle !== activeClock.cycleIndex)) {
      const focusedMins = Math.floor(focusedSecInCycleRef.current / 60);
      focusedSecInCycleRef.current = 0;
      const minRequiredMins = Math.min(15, Math.floor(activeRoom.focusMinutes * 0.6));
      if (fullUnlock || focusedMins >= minRequiredMins) {
        const creditedMins = fullUnlock
          ? activeRoom.focusMinutes
          : Math.min(activeRoom.focusMinutes, Math.max(minRequiredMins, focusedMins));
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
          title: `Phòng 24/7: ${activeRoom.name}`,
        });
        plantOnAllUserDuoIslands({
          userId: account.id,
          userName: account.displayName,
          title: `Phòng 24/7: ${activeRoom.name}`,
          minutes: creditedMins,
          species,
        });
        onSessionCompleted(creditedMins, activeRoom.name, pts.totalPoints);
      }
    }
    lastPhaseRef.current = activeClock.phase;
    lastCycleIndexRef.current = activeClock.cycleIndex;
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

  // =========================================================================
  // VIEW A: ACTIVE 24/7 QUIET STUDY ROOM (No camera, No free-text chat, No YouTube)
  // =========================================================================
  if (activeRoom && activeClock) {
    // Combine live tracked members + ensure self is visible on own screen (marked as hidden if invisible)
    const displayedMembers: (FocusPodMember & { isSelf?: boolean; isHiddenSelf?: boolean })[] = [];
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
        status: activeClock.phase === 'focus' ? 'focusing' : 'break',
        sessionsDone: 0,
        lastActiveAt: new Date().toISOString(),
        petId: myPetSettings.petId,
        petStage: myPetGrowth.stage,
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
                    {activeRoom.emoji} {activeRoom.name}
                  </h1>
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
                  Phòng yên tĩnh 24/7 · Không camera · Không chat tự do
                </p>
              </div>
            </div>

            {/* Audio Toggle (OFF by default!) + Invite Link */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="study-room-audio-toggle"
                aria-pressed={audioOn}
                onClick={() => setAudioOn((v) => !v)}
                className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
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
                <span>{audioOn ? 'Đang phát nền' : 'Âm thanh: Tắt'}</span>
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
                <span className="hidden md:inline">
                  {copiedLink ? 'Đã chép' : 'Link mời'}
                </span>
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
                <strong>không thấy</strong> bạn đang học. Đổi trạng thái nếu muốn hiện diện cùng mọi người.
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

          {/* Main 2-Column Room Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT 7 COLS: Original SVG Stage + Floating Emoji Cheers + Learners' Mascots */}
            <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col gap-4">
              <div className="relative rounded-2xl border border-white/10 overflow-hidden bg-[#101521] min-h-[260px] sm:min-h-[340px] flex flex-col justify-between p-4 sm:p-5">
                <StudyRoomBackdropSvg
                  themeId={activeRoom.id}
                  phase={activeClock.phase}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090d16]/90 via-[#090d16]/25 to-[#090d16]/45 pointer-events-none" />

                {/* Floating Preset Emoji Cheers Overlay (pointer-events: none, respects prefers-reduced-motion) */}
                <div
                  aria-live="polite"
                  className="pointer-events-none absolute inset-0 overflow-hidden z-20"
                >
                  {floatingCheers.map((ch) => (
                    <div
                      key={ch.id}
                      style={{ left: `${ch.leftPct}%`, bottom: '20%' }}
                      className="pf-cheer-float absolute inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 border border-white/20 text-xs font-semibold text-white shadow-lg"
                    >
                      <span className="text-base leading-none">{ch.emoji}</span>
                      <span className="max-w-[96px] truncate text-[11px] text-zinc-200">
                        {ch.from}
                      </span>
                    </div>
                  ))}
                  {lastStaticCheer && (
                    <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 border border-white/20 text-xs font-semibold text-white">
                      <span>{lastStaticCheer.emoji}</span>
                      <span className="text-zinc-200">{lastStaticCheer.from} vừa cổ vũ</span>
                    </div>
                  )}
                </div>

                {/* Top Phase Pill inside Stage */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                      activeClock.phase === 'focus'
                        ? 'bg-violet-500/25 border-violet-300/40 text-violet-100'
                        : 'bg-emerald-500/25 border-emerald-300/40 text-emerald-100'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {activeClock.phaseLabel} · Nhịp {activeRoom.focusMinutes}/{activeRoom.breakMinutes}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={onOpenTreeStudio}
                    className="min-h-[36px] px-3 py-1 rounded-full bg-black/60 hover:bg-black/80 border border-white/15 text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trees className="w-3.5 h-3.5" />
                    <span>Đảo Cây</span>
                  </button>
                </div>

                {/* Bottom Learner Mascots Desk Row */}
                <div className="relative z-10 space-y-2.5 pt-16 sm:pt-24">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-300/90">
                    Linh vật đang học trong phòng ({displayedMembers.length})
                  </p>
                  <div
                    data-testid="study-room-mascots-list"
                    className="flex flex-wrap items-end gap-2.5"
                  >
                    {displayedMembers.map((mb) => (
                      <div
                        key={mb.id}
                        className={`flex items-center gap-2 px-3 py-2 rounded-2xl border ${
                          mb.isSelf
                            ? 'bg-violet-950/75 border-violet-400/50'
                            : 'bg-black/65 border-white/15'
                        }`}
                      >
                        <IslandPetAvatar
                          petId={mb.petId ?? 'lofi-cat'}
                          stage={mb.petStage ?? 1}
                          size={38}
                          animate={!prefersReducedMotion()}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate max-w-[110px]">
                            {mb.name}
                            {mb.isSelf ? ' (Bạn)' : ''}
                          </p>
                          <p className="text-[10px] text-zinc-300">
                            {mb.isHiddenSelf
                              ? 'Đang ẩn'
                              : `Cấp ${mb.petStage ?? 1} · ${
                                  activeClock.phase === 'focus' ? 'Tập trung' : 'Nghỉ ngắn'
                                }`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Audio Layer Controls (Compact, Web Audio API only) */}
              <div className="rounded-2xl border border-white/10 bg-[#131826] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xs font-semibold text-zinc-200 truncate">
                    🎧 {activeRoom.soundLabel}
                  </span>
                  {activeRoom.secondaryAudio && activeRoom.secondaryAudioLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!audioOn) setAudioOn(true);
                        setSecondaryAudioOn((v) => !v);
                      }}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                        audioOn && secondaryAudioOn
                          ? 'bg-violet-500/25 border-violet-400/50 text-violet-100'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      + {activeRoom.secondaryAudioLabel}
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
                    onChange={(e) => setAudioVolume(Number(e.target.value))}
                    aria-label="Âm lượng nền"
                    className="w-24 accent-emerald-400"
                  />
                </label>
              </div>
            </div>

            {/* RIGHT 5 COLS: Synchronized 24/7 Clock + Preset Emoji Cheers + Private 1-line Goal */}
            <aside className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#121723] p-4 sm:p-5 flex flex-col justify-between gap-5">
              <div className="space-y-5">
                {/* Shared 24/7 Synchronized Clock */}
                <div className="rounded-2xl border border-white/10 bg-[#0b0f18] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Đồng hồ chung 24/7
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        activeClock.phase === 'focus' ? 'text-violet-300' : 'text-emerald-300'
                      }`}
                    >
                      {activeClock.phaseLabel}
                    </span>
                  </div>

                  <div
                    data-testid="study-room-shared-clock"
                    className="text-center py-2"
                  >
                    <p className="text-5xl font-light font-mono tabular-nums tracking-tight text-white">
                      {activeClock.mm}:{activeClock.ss}
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-1.5">
                      Đồng bộ chuẩn theo giờ chung · Tiến độ pha {activeClock.progressPct}%
                    </p>
                  </div>

                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        activeClock.phase === 'focus'
                          ? 'bg-gradient-to-r from-indigo-500 to-violet-400'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-300'
                      }`}
                      style={{ width: `${activeClock.progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Preset Emoji Cheer Bar ONLY (No free-text chat!) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Cổ vũ nhẹ bằng biểu tượng
                    </p>
                    <span className="text-[10px] text-zinc-500">Không chat chữ</span>
                  </div>
                  <div
                    data-testid="study-room-cheer-bar"
                    className="grid grid-cols-5 gap-2"
                  >
                    {ROOM_CHEER_EMOJIS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`study-room-cheer-${item.id}`}
                        onClick={() => handleSendEmojiCheer(item.emoji)}
                        aria-label={`Gửi cổ vũ ${item.label}`}
                        title={item.label}
                        className="min-h-[48px] rounded-xl bg-white/6 hover:bg-violet-500/25 active:scale-95 border border-white/10 hover:border-violet-400/50 text-xl flex items-center justify-center transition-all"
                      >
                        {item.emoji}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Private 1-line Personal Focus Intention (never sent to chat) */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="pf-room-personal-goal"
                    className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400"
                  >
                    Mục tiêu cá nhân phiên này (chỉ bạn thấy)
                  </label>
                  <input
                    id="pf-room-personal-goal"
                    type="text"
                    maxLength={90}
                    value={personalGoal}
                    onChange={(e) => setPersonalGoal(e.target.value)}
                    placeholder="VD: Hoàn thành 15 câu trắc nghiệm chương 3..."
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0b0f18] border border-white/12 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-400"
                  />
                </div>
              </div>

              {/* Quick Switch to Another 24/7 Room */}
              <div className="pt-3 border-t border-white/10 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Đổi nhanh phòng 24/7 khác
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {STUDY_ROOMS_247.filter((r) => r.id !== activeRoom.id).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => enterRoom(r)}
                      className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-200 text-left truncate transition-colors"
                    >
                      {r.emoji} {r.name}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: 4 QUIET 24/7 STUDY ROOMS LOBBY (1-TAP ENTRY, NO FORMS)
  // =========================================================================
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
              <strong>không thấy</strong> bạn đang học (chỉ thấy khi bạn đổi sang Trực tuyến / Bận / Vắng).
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
                PHÒNG HỌC 24/7
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                Không camera · Không chat chữ · Vào 1 chạm
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Chọn 1 trong 4 không gian yên tĩnh để vào học ngay
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenFriends && (
              <button
                type="button"
                onClick={onOpenFriends}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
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
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span>Học một mình</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenTreeStudio}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/15 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Trees className="w-3.5 h-3.5" />
              <span>Đảo Cây</span>
            </button>
          </div>
        </div>

        {/* 2x2 Grid of 4 Quiet 24/7 Study Rooms (1-tap direct entry) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {STUDY_ROOMS_247.map((room) => {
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
                key={room.id}
                type="button"
                data-testid={`study-room-card-${room.id}`}
                onClick={() => enterRoom(room)}
                className={`group text-left p-[1.5px] rounded-2xl bg-gradient-to-br ${room.accentGradient} transition-transform duration-200 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-violet-400`}
                style={{ boxShadow: `0 12px 34px -16px ${room.glowColor}` }}
              >
                <div className="relative w-full min-h-[168px] sm:min-h-[208px] rounded-[15px] overflow-hidden bg-[#10141f] flex flex-col justify-between p-4 sm:p-5">
                  <StudyRoomBackdropSvg
                    themeId={room.id}
                    phase={clock.phase}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090c14]/95 via-[#090c14]/40 to-[#090c14]/45" />

                  {/* Top Status Badges */}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-black/75 border border-white/15 text-zinc-100">
                      {isGuestView ? (
                        <>
                          <Users className="w-3 h-3 text-zinc-300" />
                          <span>Chế độ Khách · Học cục bộ</span>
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
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${room.badgeClass}`}
                    >
                      <Clock className="w-3 h-3" />
                      <span>
                        {clock.phase === 'focus' ? 'Đang học' : 'Nghỉ ngắn'} · {clock.mm}:{clock.ss}
                      </span>
                    </span>
                  </div>

                  {/* Bottom Room Title + 1-Tap Action Pill */}
                  <div className="relative z-10 flex items-end justify-between gap-3 pt-8">
                    <div className="min-w-0">
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                        {room.emoji} {room.name}
                      </h2>
                      <p className="text-xs text-zinc-300/95 truncate mt-0.5">{room.tagline}</p>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        Nhịp {room.focusMinutes}/{room.breakMinutes}p · {room.soundLabel} (mặc định tắt)
                      </p>
                    </div>

                    <span className="min-h-[44px] px-4 rounded-full text-xs font-bold bg-white/95 group-hover:bg-white text-zinc-950 inline-flex items-center justify-center shrink-0 shadow-md transition-transform group-hover:scale-[1.02]">
                      Vào học →
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
