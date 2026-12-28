import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  Circle,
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
  ChevronDown,
  ChevronUp,
  NotebookPen,
  BookmarkPlus,
  ListChecks,
  Trash2,
} from 'lucide-react';
import {
  AMBIENT_CHANNELS,
  AmbientChannelId,
  AmbientSoundEngine,
} from '../utils/ambientAudio';
import {
  evaluateSpeciesAvailability,
  getEffectiveGardenUnlocks,
  getGrowthStage,
  getTreeSpeciesSpec,
  pickBestAvailableSpecies,
  plantGardenTree,
  TREE_SPECIES_CATALOG,
  TreeSpeciesId,
} from '../utils/focusGarden';
import { loadCustomTreeConfig, resolveTreeColors } from '../utils/treeCustomizer';
import { TreeArtworkSvg } from './TreeCustomizerStudio';
import {
  FOCUS_YOUTUBE_STATIONS,
  buildYouTubeEmbedUrl,
  evaluateFocusClaimEligibility,
  extractYouTubeVideoId,
} from '../utils/focusSanctuaryRules';
import {
  buildLocalStudyPack,
  loadStudyPacks,
  saveStudyPacks,
} from '../services/studyStudioService';
import { launchCelebrationConfetti } from '../utils/confetti';
import {
  notifyFocusCompleteBrowser,
  playFocusCompleteChime,
  playStageUpChime,
} from '../utils/sound';
import { triggerLightHaptic } from '../utils/nativeBridge';
import { plantOnAllUserDuoIslands } from '../utils/duoIsland';
import { resolveTreeGrowthVisuals } from '../utils/freeformTree';
import {
  claimFocusSessionOnce,
  clearActiveFocusSession,
  createFocusSessionId,
  findNextUpBlock,
  getActiveFocusSessionStorageKey,
  isFocusSessionClaimed,
  restoreActiveFocusSession,
  saveActiveFocusSession,
} from '../utils/focusSessionPersistence';
import { formatMinutesToTime, getTodayKey } from '../utils/date';
import type { TimelineBlock } from '../types';

interface FocusSanctuaryModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  userDisplayName?: string;
  todayBlocks?: TimelineBlock[];
  availablePoints?: number;
  fullUnlock?: boolean;
  initialTaskTitle?: string;
  initialMinutes?: number;
  initialSpecies?: TreeSpeciesId;
  useCustomTreeArtwork?: boolean;
  onSessionCompleted: (minutes: number, taskTitle: string) => void;
  onUnlockSpecies?: (speciesId: TreeSpeciesId, costPoints: number, label: string) => void;
  onOpenFocusPod?: () => void;
  onOpenGarden?: () => void;
  onNotify?: (text: string, type?: 'success' | 'error') => void;
}

interface SessionChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

const DURATION_PRESETS = [15, 25, 50, 90] as const;
const CUSTOM_QUICK_PICKS = [20, 45, 60, 120] as const;
const MIN_CUSTOM_MINUTES = 5;
const MAX_CUSTOM_MINUTES = 180;

export const FocusSanctuaryModal: React.FC<FocusSanctuaryModalProps> = ({
  open,
  onClose,
  userId,
  userDisplayName = 'Bạn',
  todayBlocks = [],
  availablePoints = 0,
  fullUnlock = false,
  initialTaskTitle,
  initialMinutes = 50,
  initialSpecies,
  useCustomTreeArtwork = false,
  onSessionCompleted,
  onUnlockSpecies,
  onOpenFocusPod,
  onOpenGarden,
  onNotify,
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
  const [customMinutesInput, setCustomMinutesInput] = useState(String(initialMinutes || 50));
  const [focusedSeconds, setFocusedSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [completedNow, setCompletedNow] = useState(false);

  // Species unlock state & duration-gated selection (Admin/Tester auto-unlocks ALL!)
  const [unlocksTick, setUnlocksTick] = useState(0);
  const [bypassDurationForQa, setBypassDurationForQa] = useState(fullUnlock);
  const [showCustomArtwork, setShowCustomArtwork] = useState(useCustomTreeArtwork);
  const customTreeConfig = useMemo(() => loadCustomTreeConfig(userId), [userId, open]);
  const unlocks = useMemo(
    () => getEffectiveGardenUnlocks(userId, fullUnlock),
    [userId, fullUnlock, unlocksTick, open]
  );
  const [species, setSpecies] = useState<TreeSpeciesId>(() =>
    initialSpecies ?? pickBestAvailableSpecies(initialMinutes || 50, getEffectiveGardenUnlocks(userId, fullUnlock))
  );
  const [lockedSpeciesHint, setLockedSpeciesHint] = useState<{
    speciesId: TreeSpeciesId;
    reason: 'duration' | 'points';
  } | null>(null);

  // Compact Mini Music Player (starts sleek collapsed so Scratchpad & Checklist get 70%+ space!)
  const [miniPlayerMode, setMiniPlayerMode] = useState<'collapsed' | 'youtube' | 'mixer'>('collapsed');
  const [activeVideoId, setActiveVideoId] = useState<string>(FOCUS_YOUTUBE_STATIONS[0].videoId);
  const [customYtUrl, setCustomYtUrl] = useState('');
  const [customYtError, setCustomYtError] = useState('');
  const [volumes, setVolumes] = useState<Record<AmbientChannelId, number>>({
    rain: 0,
    brown: 0,
    alpha40: 0,
    cafe: 0,
  });

  // 70% Bottom Right: Scratchpad & Session Checklist
  const scratchKey = `pathflow_focus_scratchpad_v1_${userId}`;
  const checklistKey = `pathflow_focus_checklist_v1_${userId}`;
  const [scratchpad, setScratchpad] = useState<string>(() => {
    try {
      return localStorage.getItem(scratchKey) ?? '';
    } catch {
      return '';
    }
  });
  const [checklist, setChecklist] = useState<SessionChecklistItem[]>(() => {
    try {
      const raw = localStorage.getItem(checklistKey);
      return raw ? (JSON.parse(raw) as SessionChecklistItem[]) : [];
    } catch {
      return [];
    }
  });
  const [newCheckText, setNewCheckText] = useState('');
  const [savedToVault, setSavedToVault] = useState(false);
  const [restoredFromReload, setRestoredFromReload] = useState(false);

  const engineRef = useRef<AmbientSoundEngine | null>(null);
  const startedAtMsRef = useRef<number | null>(null);
  const accumulatedSecRef = useRef<number>(0);
  const hasClaimedRef = useRef(false);
  const sessionIdRef = useRef<string>(createFocusSessionId());

  useEffect(() => {
    try {
      localStorage.setItem(scratchKey, scratchpad);
    } catch {
      // ignore
    }
  }, [scratchKey, scratchpad]);

  useEffect(() => {
    try {
      localStorage.setItem(checklistKey, JSON.stringify(checklist));
    } catch {
      // ignore
    }
  }, [checklistKey, checklist]);

  useEffect(() => {
    if (open) {
      if (initialTaskTitle) setTaskTitle(initialTaskTitle);
      const mins =
        initialMinutes &&
        initialMinutes >= MIN_CUSTOM_MINUTES &&
        initialMinutes <= MAX_CUSTOM_MINUTES
          ? initialMinutes
          : 50;
      const freshUnlocks = getEffectiveGardenUnlocks(userId, fullUnlock);
      setBypassDurationForQa(fullUnlock);

      // Auto-recover active session across F5 / mobile background tab reload!
      const restored = restoreActiveFocusSession(userId);
      const matchesRequested =
        restored &&
        (!initialTaskTitle ||
          restored.taskTitle.trim().toLowerCase() === initialTaskTitle.trim().toLowerCase());

      if (restored && matchesRequested && restored.elapsedSeconds > 0 && !isFocusSessionClaimed(userId, restored.sessionId)) {
        const cappedElapsed = Math.min(restored.totalMinutes * 60, restored.elapsedSeconds);
        sessionIdRef.current = restored.sessionId;
        setTaskTitle(restored.taskTitle);
        setTotalMinutes(restored.totalMinutes);
        setCustomMinutesInput(String(restored.totalMinutes));
        setCustomTimeOpen(false);
        setSpecies(restored.species);
        setShowCustomArtwork(restored.useCustomTreeArtwork);
        setLockedSpeciesHint(null);
        setFocusedSeconds(cappedElapsed);
        setRunning(restored.running && cappedElapsed < restored.totalMinutes * 60);
        setCompletedNow(false);
        setSavedToVault(false);
        setRestoredFromReload(true);
        hasClaimedRef.current = false;
        accumulatedSecRef.current = cappedElapsed;
        startedAtMsRef.current =
          restored.running && cappedElapsed < restored.totalMinutes * 60 ? Date.now() : null;
      } else {
        sessionIdRef.current = createFocusSessionId();
        setRestoredFromReload(false);
        setShowCustomArtwork(Boolean(useCustomTreeArtwork));
        let resolvedMins = mins;
        let resolvedSpecies = initialSpecies
          ? initialSpecies
          : pickBestAvailableSpecies(mins, freshUnlocks);
        if (initialSpecies) {
          const spec = getTreeSpeciesSpec(initialSpecies);
          if (!fullUnlock && resolvedMins < spec.minMinutes) {
            resolvedMins = spec.minMinutes;
          }
          const ev = evaluateSpeciesAvailability(initialSpecies, resolvedMins, freshUnlocks);
          if (!ev.canPlant && !fullUnlock) {
            resolvedSpecies = pickBestAvailableSpecies(resolvedMins, freshUnlocks);
          }
        }
        setTotalMinutes(resolvedMins);
        setCustomMinutesInput(String(resolvedMins));
        setCustomTimeOpen(false);
        setSpecies(resolvedSpecies);
        setLockedSpeciesHint(null);
        setFocusedSeconds(0);
        setRunning(false);
        setCompletedNow(false);
        setSavedToVault(false);
        hasClaimedRef.current = false;
        startedAtMsRef.current = null;
        accumulatedSecRef.current = 0;
      }
    } else {
      engineRef.current?.dispose();
    }
    return () => {
      engineRef.current?.dispose();
    };
  }, [open, initialTaskTitle, initialMinutes, initialSpecies, useCustomTreeArtwork, fullUnlock, userId]);

  // Allow closing Focus Sanctuary cleanly via Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        engineRef.current?.dispose();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Ensure selected species remains eligible when user changes duration
  const applyDurationMinutes = (nextMins: number) => {
    const safe = clampMinutes(nextMins);
    setTotalMinutes(safe);
    setCustomMinutesInput(String(safe));
    setFocusedSeconds(0);
    setCompletedNow(false);
    setLockedSpeciesHint(null);
    hasClaimedRef.current = false;
    startedAtMsRef.current = null;
    accumulatedSecRef.current = 0;
    if (!bypassDurationForQa) {
      const ev = evaluateSpeciesAvailability(species, safe, unlocks);
      if (!ev.canPlant) {
        setSpecies(pickBestAvailableSpecies(safe, unlocks));
      }
    }
  };

  const totalSeconds = totalMinutes * 60;
  const secondsLeft = Math.max(0, totalSeconds - focusedSeconds);

  const eligibility = useMemo(
    () => evaluateFocusClaimEligibility(totalMinutes, focusedSeconds),
    [totalMinutes, focusedSeconds]
  );

  const finishFocusSession = (forceFullSeconds?: number) => {
    if (hasClaimedRef.current) return;
    const effectiveFocused = Math.min(
      totalSeconds,
      typeof forceFullSeconds === 'number' ? forceFullSeconds : focusedSeconds
    );
    const check = evaluateFocusClaimEligibility(totalMinutes, effectiveFocused);
    if (!check.eligible) return;
    // Cross-tab idempotency key: guarantees 2 open tabs or reload can NEVER double-award points
    if (!claimFocusSessionOnce(userId, sessionIdRef.current)) {
      hasClaimedRef.current = true;
      setRunning(false);
      setCompletedNow(true);
      clearActiveFocusSession(userId);
      return;
    }

    hasClaimedRef.current = true;
    clearActiveFocusSession(userId);
    setRestoredFromReload(false);
    setRunning(false);
    setCompletedNow(true);
    setFocusedSeconds(totalSeconds);
    const safeCreditedMins = Math.min(totalMinutes, check.creditedMinutes);
    playFocusCompleteChime();
    launchCelebrationConfetti();
    notifyFocusCompleteBrowser(taskTitle, safeCreditedMins);
    const normalizedFocusTitle = taskTitle.trim().toLowerCase().replace(/\s+/g, ' ');
    const matchedTodayBlock = todayBlocks.find(
      (b) => b.title.trim().toLowerCase().replace(/\s+/g, ' ') === normalizedFocusTitle
    );
    plantGardenTree(userId, {
      title: taskTitle,
      minutes: safeCreditedMins,
      species,
      sourceBlockId: matchedTodayBlock?.id,
      customTree: showCustomArtwork ? customTreeConfig : undefined,
    });
    plantOnAllUserDuoIslands({
      userId,
      userName: userDisplayName,
      title: taskTitle,
      minutes: safeCreditedMins,
      species,
      customTree: showCustomArtwork ? customTreeConfig : undefined,
    });
    triggerLightHaptic(25);
    onSessionCompleted(safeCreditedMins, taskTitle);
  };

  // Wall-clock accurate timer with F5/reload persistence & deduplicated second updates
  useEffect(() => {
    if (!open || !running) {
      if (startedAtMsRef.current !== null) {
        accumulatedSecRef.current += Math.floor((Date.now() - startedAtMsRef.current) / 1000);
        startedAtMsRef.current = null;
      }
      if (open && accumulatedSecRef.current > 0 && !completedNow) {
        saveActiveFocusSession(userId, {
          sessionId: sessionIdRef.current,
          taskTitle,
          totalMinutes,
          species,
          useCustomTreeArtwork: showCustomArtwork,
          running: false,
          startedAtMs: null,
          accumulatedSec: accumulatedSecRef.current,
          savedAtMs: Date.now(),
        });
      }
      return;
    }
    const nowStart = Date.now();
    startedAtMsRef.current = nowStart;
    saveActiveFocusSession(userId, {
      sessionId: sessionIdRef.current,
      taskTitle,
      totalMinutes,
      species,
      useCustomTreeArtwork: showCustomArtwork,
      running: true,
      startedAtMs: nowStart,
      accumulatedSec: accumulatedSecRef.current,
      savedAtMs: nowStart,
    });
    const syncElapsed = () => {
      if (startedAtMsRef.current === null) return;
      const elapsed =
        accumulatedSecRef.current + Math.floor((Date.now() - startedAtMsRef.current) / 1000);
      const clamped = Math.min(totalSeconds, Math.max(0, elapsed));
      setFocusedSeconds((prev) => (prev === clamped ? prev : clamped));
    };
    const id = setInterval(syncElapsed, 500);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncElapsed();
    };
    const onStorage = (ev: StorageEvent) => {
      if (!ev.key) return;
      if (isFocusSessionClaimed(userId, sessionIdRef.current)) {
        hasClaimedRef.current = true;
        setRunning(false);
        setCompletedNow(true);
        return;
      }
      if (ev.key === getActiveFocusSessionStorageKey(userId) && ev.newValue === null) {
        setRunning(false);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('storage', onStorage);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('storage', onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, running, totalSeconds]);

  // Trigger session completion cleanly outside state updaters with fresh taskTitle/species
  useEffect(() => {
    if (!open || !running || completedNow || hasClaimedRef.current) return;
    if (focusedSeconds >= totalSeconds && totalSeconds > 0) {
      finishFocusSession(totalSeconds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, running, completedNow, focusedSeconds, totalSeconds]);

  const growthStageRef = useRef<number>(1);
  useEffect(() => {
    const pct =
      totalSeconds > 0 ? Math.min(100, Math.round((focusedSeconds / totalSeconds) * 100)) : 0;
    const nextStage = resolveTreeGrowthVisuals(pct).stage;
    if (running && nextStage > growthStageRef.current) {
      playStageUpChime();
      triggerLightHaptic(15);
    }
    growthStageRef.current = nextStage;
  }, [focusedSeconds, totalSeconds, running]);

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
      updateChannel('alpha40', 0.5);
    }
  };

  const handleApplyCustomYoutube = (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractYouTubeVideoId(customYtUrl);
    if (!extracted) {
      setCustomYtError('Link YouTube chưa hợp lệ (youtube.com/watch?v=... hoặc youtu.be/...)');
      return;
    }
    setActiveVideoId(extracted);
    setCustomYtError('');
    setCustomYtUrl('');
    setMiniPlayerMode('youtube');
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckText.trim()) return;
    setChecklist((prev) => [
      ...prev,
      { id: `chk_${Date.now()}`, text: newCheckText.trim(), done: false },
    ]);
    setNewCheckText('');
  };

  const handleSaveNotesToKnowledgeVault = () => {
    const cleanNote = scratchpad.trim();
    const checkedLines = checklist.map((c) => `${c.done ? '✓' : '○'} ${c.text}`);
    if (!cleanNote && checkedLines.length === 0) {
      onNotify?.('Hãy ghi ít nhất 1 dòng ghi chú hoặc checklist trước khi lưu vào Kho kiến thức.', 'error');
      return;
    }

    const combinedText = [
      cleanNote,
      checkedLines.length > 0 ? `\nChecklist phiên học:\n${checkedLines.join('\n')}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const newPack = buildLocalStudyPack({
      title: `Ghi chú Focus: ${taskTitle.trim() || 'Phiên tập trung'}`,
      subjectTag: `Focus ${totalMinutes}p`,
      sourceName: `Focus Sanctuary (${new Date().toLocaleDateString('vi-VN')})`,
      sourceText: combinedText,
    });

    const existingPacks = loadStudyPacks(userId);
    saveStudyPacks(userId, [newPack, ...existingPacks]);
    setSavedToVault(true);
    onNotify?.('Đã lưu Ghi chú & Checklist thẳng vào Kho kiến thức (Phòng Ôn Thi AI)!');
  };

  if (!open) return null;

  const progress = eligibility.percentCompleted;
  const growth = getGrowthStage(completedNow ? 100 : progress);
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - (completedNow ? 100 : progress) / 100);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const unlockMinsLeft = Math.ceil(eligibility.remainingSecondsToUnlock / 60);
  const anySoundPlaying = Object.values(volumes).some((v) => v > 0);
  const spSpec = getTreeSpeciesSpec(species);
  const activeStation = FOCUS_YOUTUBE_STATIONS.find((s) => s.videoId === activeVideoId);
  const doneCheckCount = checklist.filter((c) => c.done).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Không gian Tập trung Sâu"
      data-testid="focus-sanctuary-modal"
      className="pf-keep-dark pf-modal-enter fixed inset-0 z-50 bg-gradient-to-br from-slate-950 via-indigo-950 to-zinc-950 text-white flex flex-col overflow-y-auto overflow-x-hidden"
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className={`absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[540px] rounded-full blur-3xl transition-opacity duration-1000 ${
            running ? 'opacity-35 bg-indigo-500' : 'opacity-15 bg-violet-500'
          }`}
        />
      </div>

      {/* Top Bar */}
      <header
        data-testid="focus-sanctuary-header"
        className="pf-keep-dark relative z-10 w-full px-4 sm:px-6 h-15 flex items-center justify-between gap-3 bg-slate-950/60 backdrop-blur-md text-white border-b border-white/10 shrink-0"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Trees className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-tight truncate">
              PathFlow Sanctuary · Phòng Focus Đắm Chìm
            </p>
            <p className="text-[10px] text-indigo-200/70 truncate">
              {showCustomArtwork
                ? `Đang gieo: ✨ ${customTreeConfig.treeName} (Cây tự thiết kế) · Học ≥ 80% phiên để nở cây`
                : `Đang gieo: ${spSpec.emoji} ${spSpec.label} (${spSpec.tierLabel}) · Học ≥ 80% phiên để nở cây`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-[11px] font-bold text-amber-200">
            <Sparkles className="w-3 h-3" />
            {availablePoints.toLocaleString('vi-VN')} điểm
          </span>
          {onOpenFocusPod && (
            <button
              type="button"
              onClick={() => {
                engineRef.current?.stopAll();
                onClose();
                onOpenFocusPod();
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/35 text-indigo-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="hidden sm:inline">Phòng học chung</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleMuteAll}
            className="px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/10 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Bật/tắt tiếng mưa nền offline"
          >
            {anySoundPlaying ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            )}
            <span className="hidden lg:inline">
              {anySoundPlaying ? 'Mưa đang bật' : 'Mưa nền'}
            </span>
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

      {/* Main 2-Column Immersive Workspace */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-7 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT COLUMN (6 cols): Timer Ring + Duration Presets + Tier-Gated Species Selector */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center text-center space-y-4">
          <input
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            aria-label="Mục tiêu phiên tập trung"
            className="w-full max-w-md text-center px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-semibold text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />

          {/* Glowing Progress Ring */}
          <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="10"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={
                  showCustomArtwork
                    ? resolveTreeColors(customTreeConfig).accent
                    : spSpec.color
                }
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset,stroke] duration-700"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-6">
              {showCustomArtwork ? (
                <div className="transition-transform duration-700 -mb-1">
                  <TreeArtworkSvg
                    styleId={customTreeConfig.styleId}
                    paletteId={customTreeConfig.paletteId}
                    glowIntensity={customTreeConfig.glowIntensity}
                    useCustomColors={customTreeConfig.useCustomColors}
                    customColors={customTreeConfig.customColors}
                    topperId={customTreeConfig.topperId}
                    baseId={customTreeConfig.baseId}
                    mode={customTreeConfig.mode}
                    freeform={customTreeConfig.freeform}
                    growthPercent={completedNow ? 100 : progress}
                    className="w-16 h-20 drop-shadow-lg"
                  />
                </div>
              ) : (
                <div
                  className="transition-transform duration-700"
                  style={{ transform: `scale(${0.8 + growth.stage * 0.1})` }}
                >
                  <span className="text-4xl drop-shadow-lg" role="img" aria-label={spSpec.label}>
                    {growth.stage === 1 && !completedNow
                      ? spSpec.emoji
                      : growth.stage === 2 && !completedNow
                      ? '🌿'
                      : spSpec.emoji}
                  </span>
                </div>
              )}
              <p className="text-5xl font-bold font-mono tracking-tight tabular-nums">
                {mm}:{ss}
              </p>
              <span className="text-[11px] font-medium text-indigo-200/85 truncate max-w-[190px]">
                {completedNow
                  ? `Đã trồng ${showCustomArtwork ? customTreeConfig.treeName : spSpec.label}!`
                  : `${progress}% · ${resolveTreeGrowthVisuals(progress).label}`}
              </span>
              {restoredFromReload && !completedNow && (
                <span className="text-[10px] font-semibold text-emerald-300">
                  ⏱️ Đã khôi phục sau tải lại trang
                </span>
              )}
            </div>
          </div>

          {/* Compact "Next Up" Task Strip for smooth flow transitions */}
          {(() => {
            const nowD = new Date();
            const nextUp = findNextUpBlock(
              todayBlocks,
              getTodayKey(),
              nowD.getHours() * 60 + nowD.getMinutes(),
              taskTitle
            );
            if (!nextUp) return null;
            return (
              <div className="w-full max-w-md px-3.5 py-2.5 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-between gap-2.5 text-xs">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Tiếp theo · {formatMinutesToTime(nextUp.startMinute)} ({nextUp.durationMinutes}p)
                  </p>
                  <p className="text-xs font-semibold text-white truncate">{nextUp.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearActiveFocusSession(userId);
                    setRestoredFromReload(false);
                    setRunning(false);
                    setTaskTitle(nextUp.title);
                    applyDurationMinutes(nextUp.durationMinutes || 50);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold text-indigo-100 whitespace-nowrap shrink-0 transition-colors"
                >
                  Chuyển sang →
                </button>
              </div>
            );
          })()}

          {/* Duration Presets + Custom Picker */}
          <div className="w-full max-w-md space-y-2.5">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {DURATION_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={running || focusedSeconds > 0}
                  onClick={() => {
                    applyDurationMinutes(m);
                    setCustomTimeOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors disabled:opacity-45 ${
                    totalMinutes === m && !customTimeOpen
                      ? 'bg-white text-zinc-950 border-white shadow-xs'
                      : 'bg-white/5 text-zinc-300 border-white/15 hover:bg-white/10'
                  }`}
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
                    ? 'bg-indigo-500 text-white border-indigo-400'
                    : 'bg-white/5 text-indigo-200 border-indigo-400/30 hover:bg-white/10'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>
                  {!(DURATION_PRESETS as readonly number[]).includes(totalMinutes)
                    ? `Tự chọn (${totalMinutes}p)`
                    : 'Tự chọn'}
                </span>
              </button>
            </div>

            {customTimeOpen && !running && focusedSeconds === 0 && (
              <div className="p-3 rounded-2xl bg-white/[0.07] border border-white/15 backdrop-blur-md space-y-2.5 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-indigo-200">
                    Thời lượng tự chọn (5–180p)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyDurationMinutes(totalMinutes - 5)}
                      className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                      aria-label="Giảm 5 phút"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={MIN_CUSTOM_MINUTES}
                      max={MAX_CUSTOM_MINUTES}
                      value={customMinutesInput}
                      onChange={(e) => {
                        setCustomMinutesInput(e.target.value);
                        const parsed = Number(e.target.value);
                        if (
                          Number.isFinite(parsed) &&
                          parsed >= MIN_CUSTOM_MINUTES &&
                          parsed <= MAX_CUSTOM_MINUTES
                        ) {
                          applyDurationMinutes(parsed);
                        }
                      }}
                      onBlur={() => applyDurationMinutes(Number(customMinutesInput))}
                      className="w-14 py-1 rounded-lg bg-black/30 border border-white/15 text-center text-xs font-bold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => applyDurationMinutes(totalMinutes + 5)}
                      className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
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
                  onChange={(e) => applyDurationMinutes(Number(e.target.value))}
                  style={
                    {
                      '--pf-slider-pct': `${Math.round(
                        ((totalMinutes - MIN_CUSTOM_MINUTES) /
                          Math.max(1, MAX_CUSTOM_MINUTES - MIN_CUSTOM_MINUTES)) *
                          100
                      )}%`,
                      '--pf-slider-fill': '#818cf8',
                    } as React.CSSProperties
                  }
                  className="pf-glass-slider w-full"
                />
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    {CUSTOM_QUICK_PICKS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => applyDurationMinutes(m)}
                        className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold"
                      >
                        {m}p
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomTimeOpen(false)}
                    className="text-[11px] font-semibold text-emerald-300"
                  >
                    Xong ✓
                  </button>
                </div>
              </div>
            )}

            {/* Tier-Gated Species Selector (Dims rare trees when duration < 45p / < 90p; Admin/Tester full unlock!) */}
            <div className="p-3 rounded-2xl bg-white/[0.05] border border-white/10 space-y-2 text-left">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                <span className="font-semibold text-indigo-100">
                  Chọn giống cây theo thời lượng
                </span>
                {fullUnlock ? (
                  <button
                    type="button"
                    onClick={() => setBypassDurationForQa((v) => !v)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                      bypassDurationForQa
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                        : 'bg-white/5 border-white/15 text-zinc-300'
                    }`}
                    title="Tài khoản Admin/Tester tự động mở khóa toàn bộ để kiểm thử"
                  >
                    {bypassDurationForQa ? '🔓 Admin/Tester: Full Unlock' : '🔒 Xem thử chế độ thường'}
                  </button>
                ) : (
                  <span className="text-[10px] text-indigo-200/75">
                    15p Cơ bản · 45p Trung bình · 90p Hiếm
                  </span>
                )}
              </div>

              {/* Dedicated Custom Tree Companion Toggle */}
              <button
                type="button"
                disabled={running}
                onClick={() => {
                  setShowCustomArtwork(true);
                  setLockedSpeciesHint(null);
                }}
                className={`w-full px-2.5 py-2 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] flex items-center justify-between gap-2 ${
                  showCustomArtwork
                    ? 'bg-amber-400/20 border-amber-300/70 text-amber-50 shadow-xs'
                    : 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <TreeArtworkSvg
                    styleId={customTreeConfig.styleId}
                    paletteId={customTreeConfig.paletteId}
                    glowIntensity={customTreeConfig.glowIntensity}
                    useCustomColors={customTreeConfig.useCustomColors}
                    customColors={customTreeConfig.customColors}
                    topperId={customTreeConfig.topperId}
                    baseId={customTreeConfig.baseId}
                    mode={customTreeConfig.mode}
                    freeform={customTreeConfig.freeform}
                    className="w-7 h-8 shrink-0"
                  />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold truncate">
                      ✨ Cây tự thiết kế: {customTreeConfig.treeName}
                    </span>
                    <span className="block text-[9px] text-amber-200/80 truncate">
                      Trồng cây nghệ thuật bạn đã custom vào Đảo Cây
                    </span>
                  </span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${
                    showCustomArtwork
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-white/10 text-zinc-300'
                  }`}
                >
                  {showCustomArtwork ? 'Đang chọn ✓' : 'Dùng cây này'}
                </span>
              </button>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {TREE_SPECIES_CATALOG.map((sp) => {
                  const rawEv = evaluateSpeciesAvailability(sp.id, totalMinutes, unlocks);
                  const lockedByDuration = bypassDurationForQa ? false : rawEv.lockedByDuration;
                  const canPlant = !rawEv.lockedByPoints && !lockedByDuration;
                  const isSelected = !showCustomArtwork && species === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      disabled={running}
                      onClick={() => {
                        if (rawEv.lockedByPoints) {
                          setLockedSpeciesHint({ speciesId: sp.id, reason: 'points' });
                          return;
                        }
                        if (lockedByDuration) {
                          setLockedSpeciesHint({ speciesId: sp.id, reason: 'duration' });
                          return;
                        }
                        setSpecies(sp.id);
                        setShowCustomArtwork(false);
                        setLockedSpeciesHint(null);
                      }}
                      className={`relative px-2 py-1.5 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-indigo-500/30 border-indigo-400 text-white shadow-xs'
                          : canPlant
                          ? 'bg-white/5 border-white/10 text-zinc-200 hover:bg-white/10'
                          : 'bg-black/25 border-white/5 text-zinc-400 opacity-50 hover:opacity-80'
                      }`}
                    >
                      <span className="text-base shrink-0">{sp.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold leading-tight">{sp.label}</p>
                        <p className="text-[9px] text-indigo-200/75 truncate leading-tight mt-0.5">
                          {rawEv.lockedByPoints
                            ? `🔒 ${sp.unlockCost}đ`
                            : lockedByDuration
                            ? `🔒 ≥${sp.minMinutes}p`
                            : `${sp.minMinutes}p+`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Contextual motivation prompt when user clicks a locked high-tier tree */}
              {lockedSpeciesHint && (() => {
                const target = getTreeSpeciesSpec(lockedSpeciesHint.speciesId);
                return (
                  <div className="p-2.5 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-amber-100 leading-snug">
                      {lockedSpeciesHint.reason === 'duration' ? (
                        <>
                          {target.emoji} <strong>{target.label}</strong> cần phiên học tối thiểu{' '}
                          <strong>{target.minMinutes} phút</strong> để nở rộ!
                        </>
                      ) : (
                        <>
                          Mở khóa {target.emoji} <strong>{target.label}</strong> bằng{' '}
                          <strong>{target.unlockCost} điểm thưởng</strong> (bạn đang có {availablePoints}đ).
                        </>
                      )}
                    </span>
                    {lockedSpeciesHint.reason === 'duration' ? (
                      <button
                        type="button"
                        disabled={focusedSeconds > 0}
                        onClick={() => {
                          applyDurationMinutes(target.minMinutes);
                          setSpecies(target.id);
                          setShowCustomArtwork(false);
                          setLockedSpeciesHint(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold text-[10px] shrink-0 disabled:opacity-45"
                      >
                        Nâng lên {target.minMinutes}p
                      </button>
                    ) : onUnlockSpecies && availablePoints >= target.unlockCost ? (
                      <button
                        type="button"
                        onClick={() => {
                          onUnlockSpecies(target.id, target.unlockCost, `${target.emoji} ${target.label}`);
                          setUnlocksTick((v) => v + 1);
                          if (totalMinutes >= target.minMinutes) {
                            setSpecies(target.id);
                            setShowCustomArtwork(false);
                          }
                          setLockedSpeciesHint(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 font-bold text-[10px] shrink-0"
                      >
                        Mở ngay · {target.unlockCost}đ
                      </button>
                    ) : null}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Primary Play / Claim Controls + 80% Anti-Cheat Lock */}
          <div className="flex flex-col items-center gap-2 w-full">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (completedNow) {
                    setFocusedSeconds(0);
                    accumulatedSecRef.current = 0;
                    startedAtMsRef.current = null;
                    setCompletedNow(false);
                    hasClaimedRef.current = false;
                    setRunning(true);
                    return;
                  }
                  setRunning((r) => !r);
                }}
                className="px-7 py-2.5 rounded-2xl text-sm font-bold bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/30 inline-flex items-center gap-2 transition-[transform,opacity,background-color,border-color]"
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
                  accumulatedSecRef.current = 0;
                  startedAtMsRef.current = null;
                  hasClaimedRef.current = false;
                }}
                className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-zinc-200"
                title="Đặt lại đồng hồ"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {!completedNow && eligibility.eligible && (
                <button
                  type="button"
                  onClick={() => finishFocusSession()}
                  className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-white shadow-md inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Nhận {showCustomArtwork ? '✨' : spSpec.emoji} ({eligibility.creditedMinutes}p)
                </button>
              )}

              {!completedNow && fullUnlock && !eligibility.eligible && (
                <button
                  type="button"
                  onClick={() => finishFocusSession(totalSeconds)}
                  className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md inline-flex items-center gap-1.5"
                  title="Đặc quyền Admin/Tester: Trồng cây & nhận điểm ngay để kiểm thử"
                >
                  <Sparkles className="w-4 h-4" />
                  Trồng ngay (Admin Test)
                </button>
              )}

              {completedNow && onOpenGarden && (
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.stopAll();
                    onOpenGarden();
                  }}
                  className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-white shadow-md inline-flex items-center gap-1.5"
                >
                  <Trees className="w-4 h-4" />
                  Xem cây trên Đảo Cây →
                </button>
              )}
            </div>

            {!completedNow && !eligibility.eligible && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-indigo-200/80">
                <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                <span>
                  {fullUnlock
                    ? 'Chế độ thường cần ≥80% phiên — Admin có thể bấm "Trồng ngay (Admin Test)" để kiểm thử.'
                    : (
                      <>
                        Học tối thiểu <strong>80% phiên</strong> (còn <strong>{unlockMinsLeft} phút</strong>) để mở khóa{' '}
                        {showCustomArtwork ? customTreeConfig.treeName : spSpec.emoji} &amp; điểm
                      </>
                    )}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (6 cols): 30% Compact Mini-Player TOP + 70% Scratchpad & Checklist BOTTOM */}
        <div className="lg:col-span-6 flex flex-col gap-3.5 min-h-[520px]">
          {/* TOP ~30%: Compact Mini Music Player */}
          <div className="rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md p-3.5 space-y-2.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-indigo-500/30 border border-indigo-400/30 flex items-center justify-center shrink-0">
                  <Music className="w-3.5 h-3.5 text-indigo-200" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">
                    {activeStation ? `${activeStation.emoji} ${activeStation.label}` : 'Nhạc tập trung YouTube'}
                  </p>
                  <p className="text-[10px] text-indigo-200/70 truncate">
                    Mini-Player gọn gàng · Có thể thu gọn để lấy chỗ ghi chú
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setMiniPlayerMode((m) => (m === 'youtube' ? 'collapsed' : 'youtube'))
                  }
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border inline-flex items-center gap-1 ${
                    miniPlayerMode === 'youtube'
                      ? 'bg-indigo-500 border-indigo-400 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <span>{miniPlayerMode === 'youtube' ? 'Thu gọn' : 'Mở nhạc'}</span>
                  {miniPlayerMode === 'youtube' ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setMiniPlayerMode((m) => (m === 'mixer' ? 'collapsed' : 'mixer'))}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border inline-flex items-center gap-1 ${
                    miniPlayerMode === 'mixer'
                      ? 'bg-emerald-500/30 border-emerald-400/40 text-emerald-100'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <Sliders className="w-3 h-3" />
                  <span>Offline</span>
                </button>
              </div>
            </div>

            {/* 4 Quick Station Chips */}
            <div className="flex flex-wrap gap-1.5">
              {FOCUS_YOUTUBE_STATIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setActiveVideoId(st.videoId);
                    setMiniPlayerMode('youtube');
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${
                    activeVideoId === st.videoId
                      ? 'bg-indigo-500/35 border-indigo-400 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {st.emoji} {st.label}
                </button>
              ))}
            </div>

            {miniPlayerMode === 'youtube' && (
              <div className="space-y-2 pt-0.5">
                <div className="rounded-xl overflow-hidden border border-white/10 bg-black h-36">
                  <iframe
                    key={activeVideoId}
                    src={buildYouTubeEmbedUrl(activeVideoId)}
                    title="Mini-Player nhạc tập trung"
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <form onSubmit={handleApplyCustomYoutube} className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Link2 className="w-3 h-3 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={customYtUrl}
                      onChange={(e) => setCustomYtUrl(e.target.value)}
                      placeholder="Hoặc dán link YouTube nhạc bạn thích..."
                      className="w-full pl-7 pr-2.5 py-1.5 rounded-lg bg-black/30 border border-white/10 text-[11px] text-white placeholder:text-zinc-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold"
                  >
                    Phát
                  </button>
                </form>
                {customYtError && <p className="text-[10px] text-rose-300">{customYtError}</p>}
              </div>
            )}

            {miniPlayerMode === 'mixer' && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                {AMBIENT_CHANNELS.map((ch) => {
                  const pct = Math.round((volumes[ch.id] ?? 0) * 100);
                  return (
                    <div
                      key={ch.id}
                      className="p-2 rounded-xl bg-black/25 border border-white/10 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold truncate">
                          {ch.emoji} {ch.label}
                        </span>
                        <span className="tabular-nums text-indigo-200">{pct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={pct}
                        onChange={(e) => updateChannel(ch.id, Number(e.target.value) / 100)}
                        style={
                          {
                            '--pf-slider-pct': `${pct}%`,
                            '--pf-slider-fill': '#818cf8',
                          } as React.CSSProperties
                        }
                        className="pf-glass-slider w-full"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* BOTTOM ~70%: Session Checklist + Scratchpad Quick Notes -> 1-Click Save to Knowledge Vault */}
          <div className="flex-1 rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md p-4 flex flex-col gap-3.5 min-h-[340px]">
            {/* Session Checklist */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4 text-emerald-300" />
                  <span>Checklist việc cần làm phiên này</span>
                </p>
                <span className="text-[10px] font-semibold text-indigo-200/80">
                  {doneCheckCount}/{checklist.length} xong
                </span>
              </div>

              <form onSubmit={handleAddChecklistItem} className="flex gap-1.5">
                <input
                  type="text"
                  value={newCheckText}
                  onChange={(e) => setNewCheckText(e.target.value)}
                  placeholder="Thêm việc nhỏ cần giải quyết xong trong phiên này..."
                  className="flex-1 px-3 py-1.5 rounded-xl bg-black/30 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-xs font-bold shrink-0"
                >
                  + Thêm
                </button>
              </form>

              {checklist.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                  {checklist.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/20 border border-white/8 text-xs group"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setChecklist((prev) =>
                            prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                          )
                        }
                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      >
                        {item.done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        )}
                        <span
                          className={`truncate ${
                            item.done ? 'line-through text-zinc-500' : 'text-zinc-100'
                          }`}
                        >
                          {item.text}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setChecklist((prev) => prev.filter((c) => c.id !== item.id))
                        }
                        className="text-zinc-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Xóa đầu việc"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Scratchpad Quick Notes */}
            <div className="flex-1 flex flex-col gap-1.5 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <NotebookPen className="w-4 h-4 text-amber-300" />
                  <span>Ghi chú nhanh (Scratchpad)</span>
                </label>
                <span className="text-[10px] text-indigo-200/70">
                  Tự lưu nháp · {scratchpad.length} ký tự
                </span>
              </div>
              <textarea
                value={scratchpad}
                onChange={(e) => {
                  setScratchpad(e.target.value);
                  if (savedToVault) setSavedToVault(false);
                }}
                placeholder="Ghi nhanh công thức, ý chính bài học, hoặc câu hỏi nảy ra trong lúc tập trung... Khi xong bấm nút bên dưới để lưu thẳng vào Kho kiến thức!"
                className="flex-1 min-h-[150px] w-full p-3 rounded-xl bg-black/30 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 leading-relaxed resize-none focus:outline-none focus:border-amber-300/60"
              />
            </div>

            {savedToVault && (
              <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-semibold text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  Đã lưu thành công vào <strong>Phòng Ôn Thi AI (Kho kiến thức)</strong> kèm Mindmap &amp; Flashcard SM-2!
                </span>
              </div>
            )}

            {/* 1-Click Save Scratchpad to Knowledge Vault */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[10px] text-indigo-200/70">
                Tự tạo thẻ ôn tập &amp; tóm tắt trong Phòng Ôn Thi AI
              </span>
              <button
                type="button"
                disabled={savedToVault}
                onClick={handleSaveNotesToKnowledgeVault}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color] disabled:opacity-90 ${
                  savedToVault
                    ? 'bg-emerald-500 text-white'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm'
                }`}
              >
                {savedToVault ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đã lưu vào Kho kiến thức!</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Lưu ghi chú vào Kho kiến thức</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
