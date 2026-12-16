import React, { useEffect, useRef, useState } from 'react';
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
import { launchCelebrationConfetti } from '../utils/confetti';
import { notifyFocusCompleteBrowser, playFocusCompleteChime } from '../utils/sound';

interface FocusSanctuaryModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  initialTaskTitle?: string;
  initialMinutes?: number;
  onSessionCompleted: (minutes: number, taskTitle: string) => void;
}

const DURATION_PRESETS = [25, 50, 90] as const;

export const FocusSanctuaryModal: React.FC<FocusSanctuaryModalProps> = ({
  open,
  onClose,
  userId,
  initialTaskTitle,
  initialMinutes = 50,
  onSessionCompleted,
}) => {
  const [taskTitle, setTaskTitle] = useState(
    initialTaskTitle || 'Phiên Tập trung Sâu (Ultradian Flow)'
  );
  const [totalMinutes, setTotalMinutes] = useState(
    initialMinutes >= 15 && initialMinutes <= 120 ? initialMinutes : 50
  );
  const [secondsLeft, setSecondsLeft] = useState(totalMinutes * 60);
  const [running, setRunning] = useState(false);
  const [completedNow, setCompletedNow] = useState(false);
  const [species, setSpecies] = useState<FocusGardenTree['species']>('sakura');
  const [volumes, setVolumes] = useState<Record<AmbientChannelId, number>>({
    rain: 0,
    brown: 0,
    alpha40: 0,
    cafe: 0,
  });

  const engineRef = useRef<AmbientSoundEngine | null>(null);

  useEffect(() => {
    if (open) {
      if (initialTaskTitle) setTaskTitle(initialTaskTitle);
      const mins =
        initialMinutes && initialMinutes >= 15 && initialMinutes <= 120
          ? initialMinutes
          : 50;
      setTotalMinutes(mins);
      setSecondsLeft(mins * 60);
      setRunning(false);
      setCompletedNow(false);
    } else {
      engineRef.current?.stopAll();
    }
    return () => {
      engineRef.current?.stopAll();
    };
  }, [open, initialTaskTitle, initialMinutes]);

  const finishFocusSession = () => {
    setRunning(false);
    setCompletedNow(true);
    setSecondsLeft(0);
    playFocusCompleteChime();
    launchCelebrationConfetti();
    notifyFocusCompleteBrowser(taskTitle, totalMinutes);
    plantGardenTree(userId, {
      title: taskTitle,
      minutes: totalMinutes,
      species,
    });
    onSessionCompleted(totalMinutes, taskTitle);
  };

  useEffect(() => {
    if (!open || !running) return;
    if (secondsLeft <= 0) {
      finishFocusSession();
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [open, running, secondsLeft]);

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
      updateChannel('rain', 0.55);
      updateChannel('brown', 0.35);
    }
  };

  if (!open) return null;

  const progress = Math.min(
    100,
    Math.max(0, Math.round(((totalMinutes * 60 - secondsLeft) / (totalMinutes * 60)) * 100))
  );
  const growth = getGrowthStage(completedNow ? 100 : progress);
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress / 100);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const anySoundPlaying = Object.values(volumes).some((v) => v > 0);
  const spMeta = TREE_SPECIES_META[species];

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-slate-950 via-indigo-950 to-zinc-950 text-white flex flex-col overflow-y-auto">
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

      {/* Top Bar */}
      <header className="relative z-10 px-5 sm:px-8 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
            <Trees className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-tight">
              PathFlow Sanctuary · Phòng Focus Đắm Chìm
            </p>
            <p className="text-[10px] text-indigo-200/70">
              {growth.label} · Trồng cây vào Vườn Năng Lượng
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMuteAll}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/10 inline-flex items-center gap-1.5 transition-colors"
          >
            {anySoundPlaying ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden sm:inline">Âm thanh đang bật</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                <span className="hidden sm:inline">Bật nhạc nền nhanh</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              engineRef.current?.stopAll();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 transition-colors"
            aria-label="Thoát Phòng Focus"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Immersive Center */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left/Center: Glowing Ring + Living Focus Tree */}
        <div className="lg:col-span-7 flex flex-col items-center text-center space-y-5">
          {/* Editable Task Pill */}
          <input
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            aria-label="Mục tiêu phiên tập trung"
            className="w-full max-w-md text-center px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-semibold text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />

          {/* Circular Progress + Living SVG Plant */}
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

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
              {/* Growing Tree Visual */}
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
              <span className="text-[11px] font-medium text-indigo-200/80">
                {completedNow
                  ? `Đã trồng 1 ${spMeta.label} vào Vườn của bạn!`
                  : `${progress}% · ${growth.label}`}
              </span>
            </div>
          </div>

          {/* Species + Duration Presets */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {DURATION_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                disabled={running}
                onClick={() => {
                  setTotalMinutes(m);
                  setSecondsLeft(m * 60);
                  setCompletedNow(false);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors disabled:opacity-50 ${
                  totalMinutes === m
                    ? 'bg-white text-zinc-950 border-white'
                    : 'bg-white/5 text-zinc-300 border-white/15 hover:bg-white/10'
                }`}
              >
                {m} phút
              </button>
            ))}
            <span className="text-white/20">|</span>
            {(Object.keys(TREE_SPECIES_META) as FocusGardenTree['species'][]).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpecies(sp)}
                className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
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

          {/* Main Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                if (completedNow) {
                  setSecondsLeft(totalMinutes * 60);
                  setCompletedNow(false);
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
                setSecondsLeft(totalMinutes * 60);
              }}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-zinc-200"
              title="Đặt lại đồng hồ"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {!completedNow && (
              <button
                type="button"
                onClick={finishFocusSession}
                className="px-4 py-3 rounded-2xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 inline-flex items-center gap-1.5 transition-colors"
                title="Đánh dấu hoàn thành phiên sớm để nhận cây & điểm thưởng"
              >
                <CheckCircle2 className="w-4 h-4" />
                Hoàn thành &amp; Nhận cây
              </button>
            )}
          </div>
        </div>

        {/* Right: Endel / Noisli Multi-Layer Web Audio Sound Mixer */}
        <div className="lg:col-span-5 rounded-2xl border border-white/15 bg-white/5 backdrop-blur-md p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold flex items-center gap-1.5 text-indigo-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Bộ trộn Âm thanh Tập trung (Web Audio)
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Phối hợp tự do · 0 quảng cáo · Chạy trực tiếp offline
              </p>
            </div>
          </div>

          <div className="space-y-3">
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

          <div className="pt-2 border-t border-white/10 text-[11px] text-zinc-400 flex items-center justify-between">
            <span>Gợi ý ADHD Flow:</span>
            <button
              type="button"
              onClick={() => {
                updateChannel('rain', 0.45);
                updateChannel('brown', 0.5);
                updateChannel('alpha40', 0.25);
                updateChannel('cafe', 0);
              }}
              className="text-indigo-300 hover:text-white font-semibold underline"
            >
              Nạp preset "Deep Flow"
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
