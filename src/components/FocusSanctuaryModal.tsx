import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  Sparkles,
  Trees,
  Lock,
  Music,
  Sliders,
  Link2,
  Clock,
  Minus,
  Plus,
  Users,
} from 'lucide-react';
import {
  AMBIENT_CHANNELS,
  AmbientChannelId,
  AmbientSoundEngine,
} from '../utils/ambientAudio';
import {
  FocusGardenTree,
  getGrowthStage,
  plantGardenTree,
  TREE_SPECIES_META,
} from '../utils/focusGarden';
import {
  FOCUS_YOUTUBE_STATIONS,
  buildYouTubeEmbedUrl,
  evaluateFocusClaimEligibility,
  extractYouTubeVideoId,
} from '../utils/focusSanctuaryRules';
import { launchCelebrationConfetti } from '../utils/confetti';
import { notifyFocusCompleteBrowser, playFocusCompleteChime } from '../utils/sound';

interface FocusSanctuaryModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  initialTaskTitle?: string;
  initialMinutes?: number;
  onSessionCompleted: (minutes: number, taskTitle: string) => void;
  onOpenFocusPod?: () => void;
}

const DURATION_PRESETS = [15, 25, 50, 90] as const;
const CUSTOM_QUICK_PICKS = [20, 40, 45, 60, 120] as const;
const MIN_CUSTOM_MINUTES = 5;
const MAX_CUSTOM_MINUTES = 180;

export const FocusSanctuaryModal: React.FC<FocusSanctuaryModalProps> = ({
  open,
  onClose,
  userId,
  initialTaskTitle,
  initialMinutes = 50,
  onSessionCompleted,
  onOpenFocusPod,
}) => {
  const clampMinutes = (m: number) =>
    Math.min(MAX_CUSTOM_MINUTES, Math.max(MIN_CUSTOM_MINUTES, Math.round(m || 25)));

  const [taskTitle, setTaskTitle] = useState(
    initialTaskTitle || 'Phiên Tập trung Sâu (Ultradian Flow)'
  );
  const [totalMinutes, setTotalMinutes] = useState(
    initialMinutes >= MIN_CUSTOM_MINUTES && initialMinutes <= MAX_CUSTOM_MINUTES
      ? initialMinutes
      : 50
  );
  const [customTimeOpen, setCustomTimeOpen] = useState(false);
  const [customMinutesInput, setCustomMinutesInput] = useState(
    String(
      initialMinutes >= MIN_CUSTOM_MINUTES && initialMinutes <= MAX_CUSTOM_MINUTES
        ? initialMinutes
        : 50
    )
  );
  const [focusedSeconds, setFocusedSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [completedNow, setCompletedNow] = useState(false);
  const [species, setSpecies] = useState<FocusGardenTree['species']>('sakura');

  // Audio panel: default to YouTube Piano & Rain music (far warmer & more accessible!)
  const [audioTab, setAudioTab] = useState<'youtube' | 'mixer'>('youtube');
  const [activeVideoId, setActiveVideoId] = useState<string>(
    FOCUS_YOUTUBE_STATIONS[0].videoId
  );
  const [customYtUrl, setCustomYtUrl] = useState('');
  const [customYtError, setCustomYtError] = useState('');

  const [volumes, setVolumes] = useState<Record<AmbientChannelId, number>>({
    rain: 0,
    brown: 0,
    alpha40: 0,
    cafe: 0,
  });

  const engineRef = useRef<AmbientSoundEngine | null>(null);
  const lastTickMsRef = useRef<number | null>(null);
  const hasClaimedRef = useRef(false);

  useEffect(() => {
    if (open) {
      if (initialTaskTitle) setTaskTitle(initialTaskTitle);
      const mins =
        initialMinutes &&
        initialMinutes >= MIN_CUSTOM_MINUTES &&
        initialMinutes <= MAX_CUSTOM_MINUTES
          ? initialMinutes
          : 50;
      setTotalMinutes(mins);
      setCustomMinutesInput(String(mins));
      setCustomTimeOpen(false);
      setFocusedSeconds(0);
      setRunning(false);
      setCompletedNow(false);
      hasClaimedRef.current = false;
      lastTickMsRef.current = null;
    } else {
      engineRef.current?.stopAll();
    }
    return () => {
      engineRef.current?.stopAll();
    };
  }, [open, initialTaskTitle, initialMinutes]);

  const totalSeconds = totalMinutes * 60;
  const secondsLeft = Math.max(0, totalSeconds - focusedSeconds);

  const eligibility = useMemo(
    () => evaluateFocusClaimEligibility(totalMinutes, focusedSeconds),
    [totalMinutes, focusedSeconds]
  );

  const finishFocusSession = (forceFullSeconds?: number) => {
    if (hasClaimedRef.current) return;
    const effectiveFocused =
      typeof forceFullSeconds === 'number' ? forceFullSeconds : focusedSeconds;
    const check = evaluateFocusClaimEligibility(totalMinutes, effectiveFocused);
    // Strict anti-cheat guard: refuse rewarding trees/XP under 80% real focus time
    if (!check.eligible) return;

    hasClaimedRef.current = true;
    setRunning(false);
    setCompletedNow(true);
    setFocusedSeconds(totalSeconds);
    playFocusCompleteChime();
    launchCelebrationConfetti();
    notifyFocusCompleteBrowser(taskTitle, check.creditedMinutes);
    plantGardenTree(userId, {
      title: taskTitle,
      minutes: check.creditedMinutes,
      species,
    });
    onSessionCompleted(check.creditedMinutes, taskTitle);
  };

  // Real elapsed timer with capped delta (prevents clock-jump cheating while staying smooth)
  useEffect(() => {
    if (!open || !running) {
      lastTickMsRef.current = null;
      return;
    }
    lastTickMsRef.current = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const prev = lastTickMsRef.current ?? now;
      lastTickMsRef.current = now;
      // Cap each tick delta to <= 3s so users cannot cheat by jumping OS clock forward
      const deltaSec = Math.min(3, Math.max(1, Math.round((now - prev) / 1000)));
      setFocusedSeconds((cur) => {
        const next = Math.min(totalSeconds, cur + deltaSec);
        if (next >= totalSeconds) {
          setTimeout(() => finishFocusSession(totalSeconds), 0);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [open, running, totalSeconds]);

  const updateChannel = (id: AmbientChannelId, vol: number) => {
    if (!engineRef.current) {
      engineRef.current = new AmbientSoundEngine();
    }
    engineRef.current.setChannelVolume(id, vol);
    setVolumes((prev) => ({ ...prev, [id]: vol }));
  };

  const toggleMuteAll = () => {
    const anyOn = Object.values(volumes).some((v) => v > 0);
    if (anyOn) {
      engineRef.current?.stopAll();
      setVolumes({ rain: 0, brown: 0, alpha40: 0, cafe: 0 });
    } else {
      updateChannel('rain', 0.4);
      updateChannel('alpha40', 0.55);
    }
  };

  const handleApplyCustomYoutube = (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractYouTubeVideoId(customYtUrl);
    if (!extracted) {
      setCustomYtError('Link YouTube chưa hợp lệ — hãy dán dạng youtube.com/watch?v=... hoặc youtu.be/...');
      return;
    }
    setActiveVideoId(extracted);
    setCustomYtError('');
    setCustomYtUrl('');
  };

  if (!open) return null;

  const progress = eligibility.percentCompleted;
  const growth = getGrowthStage(completedNow ? 100 : progress);
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - (completedNow ? 100 : progress) / 100);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const unlockMinsLeft = Math.ceil(eligibility.remainingSecondsToUnlock / 60);
  const anySoundPlaying = Object.values(volumes).some((v) => v > 0);
  const spMeta = TREE_SPECIES_META[species];
  const activeStation = FOCUS_YOUTUBE_STATIONS.find((s) => s.videoId === activeVideoId);

  return (
    <div className="pf-modal-enter fixed inset-0 z-50 bg-gradient-to-br from-slate-950 via-indigo-950 to-zinc-950 text-white flex flex-col overflow-y-auto overflow-x-hidden">
      {/* Subtle Ambient Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className={`absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[540px] rounded-full blur-3xl transition-opacity duration-1000 ${
            running ? 'opacity-35 bg-indigo-500' : 'opacity-15 bg-violet-500'
          }`}
        />
      </div>

      {/* Top Bar (Never clips on right edge) */}
      <header className="relative z-10 w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Trees className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-tight truncate">
              PathFlow Sanctuary · Phòng Focus Đắm Chìm
            </p>
            <p className="text-[10px] text-indigo-200/70 truncate">
              {growth.label} · Học tối thiểu 80% phiên để trồng cây &amp; nhận điểm
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenFocusPod && (
            <button
              type="button"
              onClick={() => {
                engineRef.current?.stopAll();
                onClose();
                onOpenFocusPod();
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/35 text-indigo-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Mở Phòng học chung với bạn bè qua link hoặc mã phòng"
            >
              <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="hidden sm:inline">Phòng học chung</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleMuteAll}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/10 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Bật/tắt tiếng mưa nền offline"
          >
            {anySoundPlaying ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="hidden md:inline">Tiếng mưa đang bật</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="hidden md:inline">Thêm tiếng mưa</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              engineRef.current?.stopAll();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 transition-colors shrink-0"
            aria-label="Thoát Phòng Focus"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Immersive Center */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        {/* Left/Center: Glowing Ring + Living Focus Tree */}
        <div className="lg:col-span-6 flex flex-col items-center text-center space-y-5">
          {/* Editable Task Pill */}
          <input
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            aria-label="Mục tiêu phiên tập trung"
            className="w-full max-w-md text-center px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-semibold text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />

          {/* Circular Progress + Living Plant */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 260 260">
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="10"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke={spMeta.color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-6">
              <div
                className="transition-transform duration-700"
                style={{ transform: `scale(${0.75 + growth.stage * 0.12})` }}
              >
                <span className="text-4xl drop-shadow-lg" role="img" aria-label={spMeta.label}>
                  {growth.stage === 1
                    ? '🌱'
                    : growth.stage === 2
                    ? '🌿'
                    : spMeta.emoji}
                </span>
              </div>
              <p className="text-5xl sm:text-6xl font-bold font-mono tracking-tight tabular-nums">
                {mm}:{ss}
              </p>
              <span className="text-[11px] font-medium text-indigo-200/85">
                {completedNow
                  ? `Đã trồng 1 ${spMeta.label} vào Vườn của bạn!`
                  : `${progress}% · ${growth.label}`}
              </span>
            </div>
          </div>

          {/* Species + Duration Presets + Custom Time Picker */}
          <div className="w-full max-w-md space-y-2.5">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {DURATION_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={running || focusedSeconds > 0}
                  onClick={() => {
                    setTotalMinutes(m);
                    setCustomMinutesInput(String(m));
                    setCustomTimeOpen(false);
                    setFocusedSeconds(0);
                    setCompletedNow(false);
                    hasClaimedRef.current = false;
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors disabled:opacity-45 ${
                    totalMinutes === m && !customTimeOpen
                      ? 'bg-white text-zinc-950 border-white shadow-xs'
                      : 'bg-white/5 text-zinc-300 border-white/15 hover:bg-white/10'
                  }`}
                  title={focusedSeconds > 0 ? 'Bấm đặt lại đồng hồ để đổi thời lượng' : undefined}
                >
                  {m}p
                </button>
              ))}

              <button
                type="button"
                disabled={running || focusedSeconds > 0}
                onClick={() => {
                  setCustomMinutesInput(String(totalMinutes));
                  setCustomTimeOpen((v) => !v);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1 transition-colors disabled:opacity-45 ${
                  customTimeOpen || !(DURATION_PRESETS as readonly number[]).includes(totalMinutes)
                    ? 'bg-indigo-500 text-white border-indigo-400 shadow-xs'
                    : 'bg-white/5 text-indigo-200 border-indigo-400/30 hover:bg-white/10'
                }`}
                title="Tự chỉnh số phút tập trung (5 – 180 phút)"
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span>
                  {!(DURATION_PRESETS as readonly number[]).includes(totalMinutes)
                    ? `Tự chọn (${totalMinutes}p)`
                    : 'Tự chọn'}
                </span>
              </button>

              <span className="text-white/20 px-0.5">|</span>

              {(Object.keys(TREE_SPECIES_META) as FocusGardenTree['species'][]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpecies(sp)}
                  className={`px-2.5 py-1.5 rounded-full text-xs border transition-colors ${
                    species === sp
                      ? 'bg-indigo-500/30 border-indigo-400 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                  }`}
                  title={TREE_SPECIES_META[sp].label}
                >
                  {TREE_SPECIES_META[sp].emoji}
                </button>
              ))}
            </div>

            {customTimeOpen && !running && focusedSeconds === 0 && (
              <div className="p-3.5 rounded-2xl bg-white/[0.07] border border-white/15 backdrop-blur-md space-y-3 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-indigo-200">
                    Chỉnh thời lượng tự chọn ({MIN_CUSTOM_MINUTES} – {MAX_CUSTOM_MINUTES} phút)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = clampMinutes(totalMinutes - 5);
                        setTotalMinutes(next);
                        setCustomMinutesInput(String(next));
                      }}
                      className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-white"
                      aria-label="Giảm 5 phút"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center gap-1 bg-black/30 border border-white/15 rounded-lg px-2 py-1">
                      <input
                        type="number"
                        min={MIN_CUSTOM_MINUTES}
                        max={MAX_CUSTOM_MINUTES}
                        value={customMinutesInput}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setCustomMinutesInput(raw);
                          const parsed = Number(raw);
                          if (
                            Number.isFinite(parsed) &&
                            parsed >= MIN_CUSTOM_MINUTES &&
                            parsed <= MAX_CUSTOM_MINUTES
                          ) {
                            setTotalMinutes(Math.round(parsed));
                          }
                        }}
                        onBlur={() => {
                          const clamped = clampMinutes(Number(customMinutesInput));
                          setTotalMinutes(clamped);
                          setCustomMinutesInput(String(clamped));
                        }}
                        aria-label="Nhập số phút tập trung"
                        className="w-12 bg-transparent text-center text-xs font-bold text-white focus:outline-none tabular-nums"
                      />
                      <span className="text-[11px] text-indigo-200/80">phút</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = clampMinutes(totalMinutes + 5);
                        setTotalMinutes(next);
                        setCustomMinutesInput(String(next));
                      }}
                      className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-white"
                      aria-label="Tăng 5 phút"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={MIN_CUSTOM_MINUTES}
                  max={MAX_CUSTOM_MINUTES}
                  step={5}
                  value={totalMinutes}
                  onChange={(e) => {
                    const val = clampMinutes(Number(e.target.value));
                    setTotalMinutes(val);
                    setCustomMinutesInput(String(val));
                  }}
                  aria-label="Thanh trượt chọn thời lượng phút"
                  className="w-full accent-indigo-400 cursor-pointer"
                />

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {CUSTOM_QUICK_PICKS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setTotalMinutes(m);
                          setCustomMinutesInput(String(m));
                        }}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors ${
                          totalMinutes === m
                            ? 'bg-indigo-500 text-white'
                            : 'bg-white/10 text-zinc-300 hover:bg-white/20'
                        }`}
                      >
                        {m}p
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomTimeOpen(false)}
                    className="text-[11px] font-semibold text-emerald-300 hover:text-emerald-200"
                  >
                    Xong ✓
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Main Controls + Anti-Cheat Reward Lock */}
          <div className="flex flex-col items-center gap-2.5 pt-1 w-full">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (completedNow) {
                    setFocusedSeconds(0);
                    setCompletedNow(false);
                    hasClaimedRef.current = false;
                    setRunning(true);
                    return;
                  }
                  setRunning((r) => !r);
                }}
                className="px-7 py-3 rounded-2xl text-sm font-bold bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/30 inline-flex items-center gap-2 transition-all"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {completedNow ? 'Trồng cây mới' : running ? 'Tạm dừng' : 'Bắt đầu tập trung'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setCompletedNow(false);
                  setFocusedSeconds(0);
                  hasClaimedRef.current = false;
                }}
                className="p-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-zinc-200"
                title="Đặt lại đồng hồ (không nhận cây)"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {!completedNow && eligibility.eligible && (
                <button
                  type="button"
                  onClick={() => finishFocusSession()}
                  className="px-4 py-3 rounded-2xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-white shadow-md shadow-emerald-500/25 inline-flex items-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Hoàn thành &amp; Nhận cây ({eligibility.creditedMinutes}p)
                </button>
              )}
            </div>

            {!completedNow && !eligibility.eligible && (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-indigo-200/80">
                <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                <span>
                  Cần tập trung tối thiểu <strong>80% phiên</strong> (còn{' '}
                  <strong>{unlockMinsLeft} phút</strong>) để mở khóa Cây &amp; Điểm thưởng
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Dual Music Studio (YouTube Piano & Rain Default + Offline Web Audio Mixer) */}
        <div className="lg:col-span-6 rounded-2xl border border-white/15 bg-white/5 backdrop-blur-md p-4 sm:p-5 space-y-4">
          {/* Audio Source Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-black/30 border border-white/10">
              <button
                type="button"
                onClick={() => setAudioTab('youtube')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                  audioTab === 'youtube'
                    ? 'bg-indigo-500 text-white shadow-xs'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>Piano &amp; Mưa (YouTube)</span>
              </button>
              <button
                type="button"
                onClick={() => setAudioTab('mixer')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                  audioTab === 'mixer'
                    ? 'bg-indigo-500 text-white shadow-xs'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Trộn âm Offline</span>
              </button>
            </div>
            <span className="text-[10px] text-indigo-200/70">
              {audioTab === 'youtube' ? 'Dễ nghe · Có thể trộn thêm mưa offline' : 'Chạy không cần mạng'}
            </span>
          </div>

          {audioTab === 'youtube' ? (
            <div className="space-y-3.5">
              {/* Curated Station Chips */}
              <div className="grid grid-cols-2 gap-2">
                {FOCUS_YOUTUBE_STATIONS.map((st) => {
                  const selected = activeVideoId === st.videoId;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setActiveVideoId(st.videoId);
                        setCustomYtError('');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-indigo-400 bg-indigo-500/20 text-white'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <p className="text-xs font-semibold flex items-center gap-1.5 truncate">
                        <span>{st.emoji}</span>
                        <span className="truncate">{st.label}</span>
                      </p>
                      <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                        {st.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Embedded Privacy-Enhanced YouTube Player (Verified Permanent VODs) */}
              <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-white/15 bg-black/50 shadow-inner">
                <iframe
                  key={activeVideoId}
                  src={buildYouTubeEmbedUrl(activeVideoId)}
                  title={activeStation?.label || 'Nhạc tập trung YouTube'}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className="truncate">
                  Đang chọn: <strong className="text-indigo-200">{activeStation?.label || 'Video YouTube tuỳ chỉnh'}</strong>
                </span>
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(activeVideoId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-300 hover:text-white underline shrink-0 ml-2"
                >
                  Mở trên YouTube ↗
                </a>
              </div>

              {/* Paste Custom YouTube Link */}
              <form onSubmit={handleApplyCustomYoutube} className="space-y-1.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={customYtUrl}
                      onChange={(e) => {
                        setCustomYtUrl(e.target.value);
                        if (customYtError) setCustomYtError('');
                      }}
                      placeholder="Hoặc dán link YouTube nhạc tập trung bạn thích..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-white/10 border border-white/15 text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/15 hover:bg-white/25 border border-white/15 text-white shrink-0 transition-colors"
                  >
                    Phát
                  </button>
                </div>
                {customYtError && (
                  <p className="text-[11px] text-rose-300">{customYtError}</p>
                )}
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold flex items-center gap-1.5 text-indigo-200">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Bộ trộn Âm thanh Offline (Web Audio)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    updateChannel('rain', 0.4);
                    updateChannel('alpha40', 0.6);
                    updateChannel('brown', 0.15);
                    updateChannel('cafe', 0);
                  }}
                  className="text-[11px] text-indigo-300 hover:text-white font-semibold underline"
                >
                  Nạp preset "Piano &amp; Mưa êm"
                </button>
              </div>

              {AMBIENT_CHANNELS.map((ch) => {
                const vol = volumes[ch.id];
                const active = vol > 0;
                return (
                  <div
                    key={ch.id}
                    className={`p-3 rounded-xl border transition-colors ${
                      active
                        ? 'border-indigo-400/50 bg-indigo-500/15'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => updateChannel(ch.id, active ? 0 : 0.55)}
                        className="flex items-center gap-2 text-left"
                      >
                        <span className="text-base">{ch.emoji}</span>
                        <div>
                          <p className="text-xs font-semibold text-white">{ch.label}</p>
                          <p className="text-[10px] text-zinc-400">{ch.subtitle}</p>
                        </div>
                      </button>
                      <span className="text-[11px] font-mono text-indigo-200 tabular-nums">
                        {Math.round(vol * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={vol}
                      onChange={(e) => updateChannel(ch.id, Number(e.target.value))}
                      className="w-full accent-indigo-400"
                      aria-label={`Âm lượng ${ch.label}`}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
