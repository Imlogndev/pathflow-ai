import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Clock,
  Loader2,
  Mic,
  MicOff,
  Trees,
  Video,
  VideoOff,
  Wifi,
} from 'lucide-react';
import type { AccentColor } from '../types';
import type { IslandPetId } from '../utils/focusGarden';
import type { PetGrowthStage } from '../data/petQuotes';
import type { StudyRoomThemeId, SharedRoomClockState } from '../utils/studyRooms247';
import { ROOM_CHEER_EMOJIS } from '../utils/studyRooms247';
import { StudyRoomBackdropSvg } from './StudyRoomBackdropSvg';
import { IslandPetAvatar } from './IslandPetAvatar';
import { UserAvatar } from './UserAvatar';
import { prefersReducedMotion } from '../utils/motionEffects';
import {
  evaluateLiveKitMediaAccess,
  LIVEKIT_IDLE_DISCONNECT_MS,
  LIVEKIT_LOW_BANDWIDTH_VIDEO,
  shouldStayConnectedToLiveKit,
} from '../utils/livekitOnDemand';
import { requestLiveKitToken } from '../services/focusRoomsService';
import type { UserPresenceStatus } from '../utils/presenceStatus';

export interface LiveRoomParticipantCard {
  id: string;
  name: string;
  username?: string;
  avatarColor?: AccentColor;
  avatarUrl?: string;
  petId?: IslandPetId;
  petStage?: PetGrowthStage;
  mediaActive?: boolean;
  camOn?: boolean;
  micOn?: boolean;
  goalTitle?: string;
  isSelf?: boolean;
  isHiddenSelf?: boolean;
}

export interface FloatingCheerBubble {
  id: string;
  emoji: string;
  from: string;
  leftPct: number;
}

interface AttachedVideoTile {
  sid: string;
  identity: string;
  name: string;
  isLocal: boolean;
  track: { attach: (el?: HTMLMediaElement) => HTMLMediaElement; detach: (el?: HTMLMediaElement) => HTMLMediaElement[] };
}

interface FocusRoomLiveStageProps {
  roomCode: string;
  vibeId: StudyRoomThemeId;
  focusMinutes: number;
  breakMinutes: number;
  clock: SharedRoomClockState;
  displayName: string;
  isGuest: boolean;
  presenceStatus: UserPresenceStatus;
  participants: LiveRoomParticipantCard[];
  floatingCheers: FloatingCheerBubble[];
  lastStaticCheer: { emoji: string; from: string } | null;
  sessionProgressLabel: string;
  sessionProgressPct: number;
  onMediaStateChange: (state: { mediaActive: boolean; camOn: boolean; micOn: boolean }) => void;
  onSendCheer: (emoji: string) => void;
  onOpenTreeStudio: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const VideoTileRenderer: React.FC<{ tile: AttachedVideoTile }> = ({ tile }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    try {
      tile.track.attach(el);
    } catch {
      // ignore attach race
    }
    return () => {
      try {
        tile.track.detach(el);
      } catch {
        // ignore
      }
    };
  }, [tile.track]);

  return (
    <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-white/15">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={tile.isLocal}
        className={`w-full h-full object-cover ${tile.isLocal ? 'scale-x-[-1]' : ''}`}
      />
      <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/70 border border-white/15 text-[10px] font-semibold text-white truncate max-w-[80%]">
        {tile.name}
        {tile.isLocal ? ' (Bạn)' : ''}
      </div>
    </div>
  );
};

export const FocusRoomLiveStage: React.FC<FocusRoomLiveStageProps> = ({
  roomCode,
  vibeId,
  focusMinutes,
  breakMinutes,
  clock,
  displayName,
  isGuest,
  presenceStatus,
  participants,
  floatingCheers,
  lastStaticCheer,
  sessionProgressLabel,
  sessionProgressPct,
  onMediaStateChange,
  onSendCheer,
  onOpenTreeStudio,
  onNotify,
}) => {
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [viewerOptedIn, setViewerOptedIn] = useState(false);
  const [lkState, setLkState] = useState<'idle' | 'connecting' | 'connected' | 'draining'>('idle');
  const [lkNotice, setLkNotice] = useState<string | null>(null);
  const [videoTiles, setVideoTiles] = useState<AttachedVideoTile[]>([]);

  const lkRoomRef = useRef<{
    disconnect: (stopTracks?: boolean) => Promise<void> | void;
    localParticipant: {
      setCameraEnabled: (enabled: boolean, opts?: Record<string, unknown>) => Promise<unknown>;
      setMicrophoneEnabled: (enabled: boolean) => Promise<unknown>;
      videoTrackPublications: Map<string, { track?: AttachedVideoTile['track']; trackSid?: string }>;
    };
    remoteParticipants: Map<
      string,
      {
        identity: string;
        name?: string;
        videoTrackPublications: Map<string, { track?: AttachedVideoTile['track']; trackSid?: string }>;
        audioTrackPublications: Map<string, { track?: AttachedVideoTile['track'] }>;
      }
    >;
  } | null>(null);
  const audioElsRef = useRef<HTMLAudioElement[]>([]);
  const idleDisconnectTimerRef = useRef<number | null>(null);

  const activeRemoteMediaCount = participants.filter((p) => !p.isSelf && p.mediaActive).length;

  const clearIdleTimer = () => {
    if (idleDisconnectTimerRef.current !== null) {
      window.clearTimeout(idleDisconnectTimerRef.current);
      idleDisconnectTimerRef.current = null;
    }
  };

  const cleanupRemoteAudioElements = () => {
    for (const el of audioElsRef.current) {
      try {
        el.pause();
        el.srcObject = null;
        el.remove();
      } catch {
        // ignore
      }
    }
    audioElsRef.current = [];
  };

  const disconnectLiveKitImmediately = async () => {
    clearIdleTimer();
    cleanupRemoteAudioElements();
    const room = lkRoomRef.current;
    lkRoomRef.current = null;
    if (room) {
      try {
        await room.disconnect(true);
      } catch {
        // ignore
      }
    }
    setVideoTiles([]);
    setLkState('idle');
  };

  const refreshVideoTiles = () => {
    const room = lkRoomRef.current;
    if (!room) {
      setVideoTiles([]);
      return;
    }
    const next: AttachedVideoTile[] = [];
    room.localParticipant.videoTrackPublications.forEach((pub, key) => {
      if (pub?.track) {
        next.push({
          sid: pub.trackSid || `local_${key}`,
          identity: 'local',
          name: displayName,
          isLocal: true,
          track: pub.track,
        });
      }
    });
    room.remoteParticipants.forEach((rp) => {
      rp.videoTrackPublications.forEach((pub, key) => {
        if (pub?.track) {
          next.push({
            sid: pub.trackSid || `${rp.identity}_${key}`,
            identity: rp.identity,
            name: rp.name || 'Bạn học',
            isLocal: false,
            track: pub.track,
          });
        }
      });
    });
    setVideoTiles(next);
  };

  // Notify parent presence whenever self Cam/Mic changes
  useEffect(() => {
    onMediaStateChange({
      mediaActive: camOn || micOn,
      camOn,
      micOn,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camOn, micOn]);

  // Instant disconnect & release MediaStream on room change or unmount
  useEffect(() => {
    return () => {
      void disconnectLiveKitImmediately();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode]);

  // Auto-disconnect after 15s grace period when nobody in the room uses Cam/Mic
  useEffect(() => {
    const shouldStay = shouldStayConnectedToLiveKit({
      selfCamOn: camOn,
      selfMicOn: micOn,
      viewerOptedIn,
      activeRemoteMediaCount,
    });

    if (shouldStay) {
      clearIdleTimer();
      if (lkState === 'draining') setLkState('connected');
      return;
    }

    if (lkRoomRef.current && idleDisconnectTimerRef.current === null) {
      setLkState('draining');
      idleDisconnectTimerRef.current = window.setTimeout(() => {
        idleDisconnectTimerRef.current = null;
        setViewerOptedIn(false);
        void disconnectLiveKitImmediately();
      }, LIVEKIT_IDLE_DISCONNECT_MS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camOn, micOn, viewerOptedIn, activeRemoteMediaCount]);

  const ensureLiveKitConnected = async (publish: boolean): Promise<boolean> => {
    const gate = evaluateLiveKitMediaAccess({ isGuest, presenceStatus });
    if (!gate.allowed) {
      setLkNotice(gate.message);
      onNotify(gate.message, 'error');
      return false;
    }

    clearIdleTimer();
    if (lkRoomRef.current) {
      setLkState('connected');
      return true;
    }

    setLkState('connecting');
    setLkNotice(null);

    const tokenRes = await requestLiveKitToken({
      roomCode,
      publish,
      displayName,
    });
    if (!tokenRes.ok) {
      setLkState('idle');
      setLkNotice(tokenRes.error);
      onNotify(tokenRes.error, 'error');
      return false;
    }

    try {
      // Strictly lazy-loaded ONLY when someone actually activates LiveKit
      const lk = await import('livekit-client');
      const room = new lk.Room({
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: {
          resolution: {
            width: LIVEKIT_LOW_BANDWIDTH_VIDEO.width,
            height: LIVEKIT_LOW_BANDWIDTH_VIDEO.height,
            frameRate: LIVEKIT_LOW_BANDWIDTH_VIDEO.frameRate,
          },
        },
        publishDefaults: {
          videoEncoding: {
            maxBitrate: LIVEKIT_LOW_BANDWIDTH_VIDEO.maxBitrate,
            maxFramerate: LIVEKIT_LOW_BANDWIDTH_VIDEO.frameRate,
          },
        },
      });

      const syncAll = () => refreshVideoTiles();

      room.on(lk.RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === lk.Track.Kind.Audio) {
          const audioEl = track.attach() as HTMLAudioElement;
          audioEl.autoplay = true;
          document.body.appendChild(audioEl);
          audioElsRef.current.push(audioEl);
        }
        syncAll();
      });
      room.on(lk.RoomEvent.TrackUnsubscribed, (track) => {
        try {
          track.detach().forEach((el) => el.remove());
        } catch {
          // ignore
        }
        syncAll();
      });
      room.on(lk.RoomEvent.LocalTrackPublished, syncAll);
      room.on(lk.RoomEvent.LocalTrackUnpublished, syncAll);
      room.on(lk.RoomEvent.ParticipantDisconnected, syncAll);
      room.on(lk.RoomEvent.Disconnected, () => {
        cleanupRemoteAudioElements();
        lkRoomRef.current = null;
        setCamOn(false);
        setMicOn(false);
        setViewerOptedIn(false);
        setVideoTiles([]);
        setLkState('idle');
      });

      await room.connect(tokenRes.url, tokenRes.token);
      lkRoomRef.current = room as unknown as typeof lkRoomRef.current;
      setLkState('connected');
      refreshVideoTiles();
      return true;
    } catch {
      setLkState('idle');
      const msg = 'Không thể kết nối máy chủ LiveKit lúc này. Vui lòng thử lại sau.';
      setLkNotice(msg);
      onNotify(msg, 'error');
      return false;
    }
  };

  const handleToggleCamera = async () => {
    if (camOn) {
      setCamOn(false);
      try {
        await lkRoomRef.current?.localParticipant.setCameraEnabled(false);
      } catch {
        // ignore
      }
      refreshVideoTiles();
      return;
    }
    const ok = await ensureLiveKitConnected(true);
    if (!ok) return;
    try {
      await lkRoomRef.current?.localParticipant.setCameraEnabled(true, {
        resolution: {
          width: LIVEKIT_LOW_BANDWIDTH_VIDEO.width,
          height: LIVEKIT_LOW_BANDWIDTH_VIDEO.height,
          frameRate: LIVEKIT_LOW_BANDWIDTH_VIDEO.frameRate,
        },
      });
      setCamOn(true);
      refreshVideoTiles();
    } catch {
      onNotify('Không truy cập được Camera (hãy kiểm tra quyền trình duyệt hoặc thiết bị).', 'error');
    }
  };

  const handleToggleMic = async () => {
    if (micOn) {
      setMicOn(false);
      try {
        await lkRoomRef.current?.localParticipant.setMicrophoneEnabled(false);
      } catch {
        // ignore
      }
      return;
    }
    const ok = await ensureLiveKitConnected(true);
    if (!ok) return;
    try {
      await lkRoomRef.current?.localParticipant.setMicrophoneEnabled(true);
      setMicOn(true);
    } catch {
      onNotify('Không truy cập được Micro (hãy kiểm tra quyền trình duyệt hoặc thiết bị).', 'error');
    }
  };

  const handleToggleWatchStream = async () => {
    if (viewerOptedIn) {
      setViewerOptedIn(false);
      if (!camOn && !micOn) {
        await disconnectLiveKitImmediately();
      }
      return;
    }
    const ok = await ensureLiveKitConnected(false);
    if (ok) {
      setViewerOptedIn(true);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 1-Tap Opt-in LiveKit Viewer Banner (saves Free minutes — never auto-pulls silent learners!) */}
      {activeRemoteMediaCount > 0 && !viewerOptedIn && !camOn && !micOn && (
        <div
          data-testid="livekit-viewer-banner"
          className="rounded-2xl border border-indigo-400/40 bg-indigo-500/15 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-100"
        >
          <span className="inline-flex items-center gap-2">
            <Video className="w-4 h-4 text-indigo-300 shrink-0" />
            <span>
              Đang có <strong>{activeRemoteMediaCount} bạn</strong> bật Cam/Mic trong phòng.
            </span>
          </span>
          <button
            type="button"
            data-testid="livekit-watch-btn"
            onClick={handleToggleWatchStream}
            disabled={lkState === 'connecting'}
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs whitespace-nowrap transition-colors"
          >
            {lkState === 'connecting' ? 'Đang nối...' : 'Xem trực tiếp'}
          </button>
        </div>
      )}

      {/* Graceful notice when LiveKit env is not configured / Guest / Invisible */}
      {lkNotice && (
        <div
          data-testid="livekit-status-notice"
          className="rounded-2xl border border-amber-400/35 bg-amber-500/12 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-100"
        >
          <span>{lkNotice}</span>
          <button
            type="button"
            onClick={() => setLkNotice(null)}
            className="text-[11px] font-semibold text-amber-200 hover:text-white shrink-0"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Main Atmospheric Stage / Live Video Grid */}
      <div className="relative rounded-2xl border border-white/10 overflow-hidden bg-[#101521] min-h-[260px] sm:min-h-[340px] flex flex-col justify-between p-4 sm:p-5">
        <StudyRoomBackdropSvg
          themeId={vibeId}
          phase={clock.phase}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090d16]/92 via-[#090d16]/35 to-[#090d16]/50 pointer-events-none" />

        {/* Floating Emoji Cheers Overlay */}
        <div aria-live="polite" className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          {floatingCheers.map((ch) => (
            <div
              key={ch.id}
              style={{ left: `${ch.leftPct}%`, bottom: '20%' }}
              className="pf-cheer-float absolute inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 border border-white/20 text-xs font-semibold text-white shadow-lg"
            >
              <span className="text-base leading-none">{ch.emoji}</span>
              <span className="max-w-[96px] truncate text-[11px] text-zinc-200">{ch.from}</span>
            </div>
          ))}
          {lastStaticCheer && (
            <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 border border-white/20 text-xs font-semibold text-white">
              <span>{lastStaticCheer.emoji}</span>
              <span className="text-zinc-200">{lastStaticCheer.from} vừa cổ vũ</span>
            </div>
          )}
        </div>

        {/* Stage Top Row: Shared Clock Pill + LiveKit On-Demand Status + Đảo Cây */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              data-testid="study-room-shared-clock"
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border font-mono tabular-nums ${
                clock.phase === 'focus'
                  ? 'bg-violet-500/25 border-violet-300/40 text-violet-100'
                  : 'bg-emerald-500/25 border-emerald-300/40 text-emerald-100'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {clock.mm}:{clock.ss} · {clock.phaseLabel} ({focusMinutes}/{breakMinutes})
              </span>
            </span>

            <span
              data-testid="livekit-connection-badge"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                lkState === 'connected'
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : lkState === 'draining'
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                  : 'bg-black/60 border-white/15 text-zinc-300'
              }`}
            >
              <Wifi className="w-3 h-3" />
              <span>
                {lkState === 'connected'
                  ? 'LiveKit 360p'
                  : lkState === 'connecting'
                  ? 'Đang nối LiveKit...'
                  : lkState === 'draining'
                  ? 'Tự ngắt sau 15s...'
                  : 'Tiết kiệm · 0p LiveKit'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {viewerOptedIn && !camOn && !micOn && (
              <button
                type="button"
                onClick={handleToggleWatchStream}
                className="min-h-[34px] px-2.5 py-1 rounded-full bg-rose-500/25 border border-rose-400/40 text-[11px] font-semibold text-rose-100 inline-flex items-center gap-1"
              >
                <VideoOff className="w-3 h-3" />
                <span>Dừng xem</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenTreeStudio}
              className="min-h-[34px] px-3 py-1 rounded-full bg-black/60 hover:bg-black/80 border border-white/15 text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <Trees className="w-3.5 h-3.5" />
              <span>Đảo Cây</span>
            </button>
          </div>
        </div>

        {/* Center Area: LiveKit Video Grid (if connected & tracks active) OR Learner Mascot Cards */}
        {videoTiles.length > 0 ? (
          <div
            data-testid="livekit-video-grid"
            className={`relative z-10 my-4 grid gap-2.5 ${
              videoTiles.length === 1
                ? 'grid-cols-1 max-w-md mx-auto w-full'
                : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {videoTiles.map((tile) => (
              <VideoTileRenderer key={tile.sid} tile={tile} />
            ))}
          </div>
        ) : (
          <div className="relative z-10 py-6 sm:py-10 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-300/90">
              Bạn học trong phòng ({participants.length})
            </p>
            <div data-testid="study-room-mascots-list" className="flex flex-wrap items-stretch gap-2.5">
              {participants.map((mb) => (
                <div
                  key={mb.id}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-2xl border ${
                    mb.isSelf
                      ? 'bg-violet-950/75 border-violet-400/50'
                      : 'bg-black/65 border-white/15'
                  }`}
                >
                  <UserAvatar
                    displayName={mb.name}
                    avatarColor={mb.avatarColor}
                    avatarUrl={mb.avatarUrl}
                    className="w-8 h-8 rounded-xl text-[11px]"
                  />
                  <IslandPetAvatar
                    petId={mb.petId ?? 'lofi-cat'}
                    stage={mb.petStage ?? 1}
                    size={34}
                    animate={!prefersReducedMotion()}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate max-w-[120px] flex items-center gap-1">
                      <span className="truncate">
                        {mb.name}
                        {mb.isSelf ? ' (Bạn)' : ''}
                      </span>
                      {mb.camOn && <Camera className="w-3 h-3 text-emerald-400 shrink-0" />}
                      {mb.micOn && <Mic className="w-3 h-3 text-sky-400 shrink-0" />}
                    </p>
                    <p className="text-[10px] text-zinc-300 truncate max-w-[140px]">
                      {mb.isHiddenSelf
                        ? 'Đang ẩn'
                        : mb.goalTitle || `Cấp ${mb.petStage ?? 1} · ${clock.phaseLabel}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Focus Session Reward Progress Bar inside Stage */}
        <div className="relative z-10 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-zinc-300">
            <span>{sessionProgressLabel}</span>
            <span className="font-bold tabular-nums text-emerald-300">{sessionProgressPct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-[width] duration-500"
              style={{ width: `${sessionProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Zoom-style Bottom Control Dock: Selective Liquid Glass (dark) + Cam, Mic + 5 Quick Emoji Cheers */}
      <div
        data-testid="focus-room-control-dock"
        className="pf-liquid-glass pf-liquid-glass-dark rounded-2xl border border-white/15 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="room-toggle-cam-btn"
            aria-pressed={camOn}
            disabled={lkState === 'connecting'}
            onClick={handleToggleCamera}
            className={`pf-pressable min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
              camOn
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                : 'bg-white/6 hover:bg-white/12 border-white/12 text-zinc-200'
            }`}
          >
            {lkState === 'connecting' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : camOn ? (
              <Camera className="w-4 h-4 text-emerald-300" />
            ) : (
              <CameraOff className="w-4 h-4 text-zinc-400" />
            )}
            <span>{camOn ? 'Cam: Bật' : 'Cam: Tắt'}</span>
          </button>

          <button
            type="button"
            data-testid="room-toggle-mic-btn"
            aria-pressed={micOn}
            disabled={lkState === 'connecting'}
            onClick={handleToggleMic}
            className={`pf-pressable min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
              micOn
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                : 'bg-white/6 hover:bg-white/12 border-white/12 text-zinc-200'
            }`}
          >
            {micOn ? (
              <Mic className="w-4 h-4 text-sky-300" />
            ) : (
              <MicOff className="w-4 h-4 text-zinc-400" />
            )}
            <span>{micOn ? 'Mic: Bật' : 'Mic: Tắt'}</span>
          </button>
        </div>

        {/* 5 Preset Emoji Cheers */}
        <div data-testid="study-room-cheer-bar" className="flex items-center gap-1.5">
          {ROOM_CHEER_EMOJIS.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`study-room-cheer-${item.id}`}
              onClick={() => onSendCheer(item.emoji)}
              aria-label={`Gửi cổ vũ ${item.label}`}
              title={item.label}
              className="pf-pressable min-h-[44px] min-w-[44px] rounded-xl bg-white/6 hover:bg-violet-500/25 border border-white/10 text-lg flex items-center justify-center"
            >
              {item.emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
