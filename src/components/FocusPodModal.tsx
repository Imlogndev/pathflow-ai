import React, { useEffect, useRef, useState } from 'react';
import {
  Users,
  Flame,
  Play,
  Pause,
  RotateCcw,
  Copy,
  Check,
  Sparkles,
  Send,
  LogIn,
  Plus,
  Link2,
  Share2,
  Hash,
  Clock,
  Radio,
} from 'lucide-react';
import { UserAccount } from '../types';
import {
  addPodCheer,
  buildFocusPodInviteUrl,
  clampPodDuration,
  clearPendingFocusPodCode,
  createInitialFocusPod,
  FocusPodMember,
  FocusPodState,
  generateFocusPodCode,
  loadLocalFocusPod,
  mergeFocusPodStates,
  parseFocusPodInput,
  saveLocalFocusPod,
  upsertPodMember,
} from '../utils/focusPod';
import { notifyFocusCompleteBrowser, playFocusCompleteChime } from '../utils/sound';
import { supabase } from '../services/supabaseClient';
import { Modal } from './Modal';

interface FocusPodModalProps {
  open: boolean;
  onClose: () => void;
  account: UserAccount;
  initialPodCode?: string | null;
  onPodSessionCompleted: (minutes: number, podName: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const CHEER_PRESETS = [
  '🔥 Giữ nhịp cực cháy!',
  '👏 Hoàn thành phiên xuất sắc!',
  '☕ Nghỉ 10 phút nạp năng lượng nha!',
  '💪 Cố lên, sắp xong chặng rồi!',
];

const QUICK_DURATIONS = [25, 45, 50, 90] as const;

export const FocusPodModal: React.FC<FocusPodModalProps> = ({
  open,
  onClose,
  account,
  initialPodCode,
  onPodSessionCompleted,
  onNotify,
}) => {
  const [pod, setPod] = useState<FocusPodState | null>(() => {
    if (initialPodCode) {
      const existing = loadLocalFocusPod(initialPodCode);
      if (existing) {
        return upsertPodMember(existing, {
          id: account.id,
          name: account.displayName,
          status: 'focusing',
          sessionsDone:
            existing.members.find((m) => m.id === account.id)?.sessionsDone ?? 0,
          lastActiveAt: new Date().toISOString(),
        });
      }
      return createInitialFocusPod(
        initialPodCode,
        `Phòng học chung ${initialPodCode}`,
        account.id,
        account.displayName,
        50
      );
    }
    return null;
  });

  const [newRoomName, setNewRoomName] = useState('Phòng học chung tối nay');
  const [newDuration, setNewDuration] = useState<number>(50);
  const [joinCodeInput, setJoinCodeInput] = useState(initialPodCode ?? '');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(false);

  // Timer state
  const [secondsLeft, setSecondsLeft] = useState((pod?.durationMinutes ?? 50) * 60);
  const [running, setRunning] = useState(false);
  const [customCheer, setCustomCheer] = useState('');
  const [editingDuration, setEditingDuration] = useState(false);
  const [roomDurationInput, setRoomDurationInput] = useState(String(pod?.durationMinutes ?? 50));

  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const podRef = useRef<FocusPodState | null>(pod);
  const runningRef = useRef(running);
  const secondsLeftRef = useRef(secondsLeft);

  useEffect(() => {
    podRef.current = pod;
  }, [pod]);
  useEffect(() => {
    runningRef.current = running;
  }, [running]);
  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  // Auto-clean pending invite code once modal opens with initialPodCode
  useEffect(() => {
    if (open && initialPodCode) {
      clearPendingFocusPodCode();
    }
  }, [open, initialPodCode]);

  const applyIncomingPod = (incoming: FocusPodState) => {
    setPod((prev) => {
      const merged = prev ? mergeFocusPodStates(prev, incoming) : incoming;
      saveLocalFocusPod(merged);
      return merged;
    });

    if (typeof incoming.timerRunning === 'boolean') {
      setRunning(incoming.timerRunning);
      if (incoming.timerRunning && incoming.timerEndsAt) {
        const remain = Math.max(0, Math.round((incoming.timerEndsAt - Date.now()) / 1000));
        setSecondsLeft(remain);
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

  // Connect live Realtime (Supabase Presence + Broadcast + local BroadcastChannel) when in a pod
  useEffect(() => {
    if (!open || !pod?.code) {
      setRealtimeConnected(false);
      setOnlineCount(1);
      return;
    }

    const myMember: FocusPodMember = {
      id: account.id,
      name: account.displayName,
      status: 'focusing',
      sessionsDone: podRef.current?.members.find((m) => m.id === account.id)?.sessionsDone ?? 0,
      lastActiveAt: new Date().toISOString(),
    };

    const respondToSyncRequest = (joiner: FocusPodMember) => {
      const current = podRef.current;
      if (!current) return;
      const withMember = upsertPodMember(
        {
          ...current,
          timerRunning: runningRef.current,
          timerSecondsLeft: secondsLeftRef.current,
          timerEndsAt: runningRef.current ? Date.now() + secondsLeftRef.current * 1000 : null,
        },
        joiner
      );
      setPod(withMember);
      broadcastState(withMember);
    };

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`pathflow_pod_${pod.code}`);
      bc.onmessage = (e) => {
        if (e.data?.type === 'pod_sync' && e.data.pod) {
          applyIncomingPod(e.data.pod as FocusPodState);
        } else if (e.data?.type === 'sync_request' && e.data.member) {
          respondToSyncRequest(e.data.member as FocusPodMember);
        }
      };
      bcRef.current = bc;
      try {
        bc.postMessage({ type: 'sync_request', member: myMember });
      } catch {
        // ignore
      }
    }

    if (supabase) {
      const ch = supabase.channel(`focus-pod-${pod.code}`, {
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
          respondToSyncRequest((payload as { member: FocusPodMember }).member);
        }
      });

      ch.on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState();
        const keys = Object.keys(state);
        setOnlineCount(Math.max(1, keys.length));

        // Sync live presence entries into member list so cross-device joiners show up immediately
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
          setPod((prev) => {
            if (!prev) return prev;
            let next = prev;
            for (const lm of liveMembers) {
              const existing = next.members.find((m) => m.id === lm.id);
              next = upsertPodMember(next, {
                ...lm,
                status: existing?.status ?? lm.status,
                sessionsDone: Math.max(existing?.sessionsDone ?? 0, lm.sessionsDone),
              });
            }
            saveLocalFocusPod(next);
            return next;
          });
        }
      });

      ch.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeConnected(true);
          try {
            await ch.track({
              id: account.id,
              name: account.displayName,
              sessionsDone: myMember.sessionsDone,
              joinedAt: new Date().toISOString(),
            });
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
  }, [open, pod?.code, account.id, account.displayName]);

  // Countdown tick
  useEffect(() => {
    if (!running || !pod) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      playFocusCompleteChime();
      notifyFocusCompleteBrowser(`Phòng học chung: ${pod.name}`, pod.durationMinutes);
      const me = pod.members.find((m) => m.id === account.id);
      const updated = addPodCheer(
        upsertPodMember(
          {
            ...pod,
            groupStreakDays: Math.max(1, pod.groupStreakDays),
            timerRunning: false,
            timerEndsAt: null,
            timerSecondsLeft: 0,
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
        `vừa hoàn thành trọn vẹn phiên ${pod.durationMinutes} phút! 🎉`
      );
      setPod(updated);
      broadcastState(updated);
      onPodSessionCompleted(pod.durationMinutes, pod.name);
      return;
    }

    const id = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running, secondsLeft, pod, account.id, account.displayName, onPodSessionCompleted]);

  const handleCreatePod = () => {
    const safeMins = clampPodDuration(newDuration);
    const code = generateFocusPodCode(newRoomName);
    const created = createInitialFocusPod(
      code,
      newRoomName,
      account.id,
      account.displayName,
      safeMins
    );
    setPod(created);
    setSecondsLeft(safeMins * 60);
    setRoomDurationInput(String(safeMins));
    setRunning(false);
    saveLocalFocusPod(created);
    onNotify(`Đã tạo Phòng học chung "${created.name}" (${created.code})!`);
  };

  const handleJoinPod = () => {
    const parsed = parseFocusPodInput(joinCodeInput);
    if (!parsed) {
      onNotify(
        'Mã phòng hoặc link mời chưa hợp lệ (VD: POD-FLOW1234 hoặc dán trực tiếp link mời).',
        'error'
      );
      return;
    }
    const existing = loadLocalFocusPod(parsed);
    const joined = existing
      ? addPodCheer(
          upsertPodMember(existing, {
            id: account.id,
            name: account.displayName,
            status: 'focusing',
            sessionsDone:
              existing.members.find((mb) => mb.id === account.id)?.sessionsDone ?? 0,
            lastActiveAt: new Date().toISOString(),
          }),
          account.displayName,
          'vừa tham gia Phòng học chung!'
        )
      : createInitialFocusPod(
          parsed,
          `Phòng học chung ${parsed}`,
          account.id,
          account.displayName,
          50
        );

    setPod(joined);
    setSecondsLeft(joined.timerSecondsLeft ?? joined.durationMinutes * 60);
    setRoomDurationInput(String(joined.durationMinutes));
    setRunning(Boolean(joined.timerRunning));
    broadcastState(joined);
    onNotify(`Đã vào phòng ${joined.code}!`);
  };

  const handleToggleTimer = () => {
    if (!pod) return;
    const nextRunning = !running;
    const baseSec = secondsLeft > 0 ? secondsLeft : pod.durationMinutes * 60;
    setRunning(nextRunning);
    setSecondsLeft(baseSec);
    const nextPod: FocusPodState = {
      ...pod,
      timerRunning: nextRunning,
      timerSecondsLeft: baseSec,
      timerEndsAt: nextRunning ? Date.now() + baseSec * 1000 : null,
    };
    setPod(nextPod);
    broadcastState(nextPod);
  };

  const handleResetTimer = () => {
    if (!pod) return;
    const resetSec = pod.durationMinutes * 60;
    setRunning(false);
    setSecondsLeft(resetSec);
    const nextPod: FocusPodState = {
      ...pod,
      timerRunning: false,
      timerSecondsLeft: resetSec,
      timerEndsAt: null,
    };
    setPod(nextPod);
    broadcastState(nextPod);
  };

  const handleUpdateRoomDuration = (mins: number) => {
    if (!pod || running) return;
    const safe = clampPodDuration(mins);
    const nextPod: FocusPodState = {
      ...pod,
      durationMinutes: safe,
      timerRunning: false,
      timerEndsAt: null,
      timerSecondsLeft: safe * 60,
    };
    setPod(nextPod);
    setSecondsLeft(safe * 60);
    setRoomDurationInput(String(safe));
    setEditingDuration(false);
    broadcastState(nextPod);
    onNotify(`Đã đổi thời lượng phòng sang ${safe} phút!`);
  };

  const handleSendCheer = (text: string) => {
    if (!pod || !text.trim()) return;
    const next = addPodCheer(pod, account.displayName, text.trim());
    setPod(next);
    broadcastState(next);
    setCustomCheer('');
  };

  const inviteUrl = pod ? buildFocusPodInviteUrl(pod.code) : '';

  const handleCopyInviteLink = async () => {
    if (!pod) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      onNotify(`Đã sao chép link mời phòng ${pod.code}! Gửi cho bạn bè để vào ngay.`);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      onNotify('Không sao chép tự động được — hãy copy link trong ô mời.', 'error');
    }
  };

  const handleCopyRoomCode = async () => {
    if (!pod) return;
    try {
      await navigator.clipboard.writeText(pod.code);
      setCopiedCode(true);
      onNotify(`Đã sao chép mã phòng ${pod.code}!`);
      setTimeout(() => setCopiedCode(false), 2400);
    } catch {
      onNotify('Hãy sao chép mã phòng thủ công.', 'error');
    }
  };

  const handleNativeShare = async () => {
    if (!pod) return;
    const shareText = `Vào Phòng học chung "${pod.name}" cùng mình trên PathFlow AI nhé! Mã phòng: ${pod.code}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Phòng học chung PathFlow · ${pod.code}`,
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch {
        // user cancelled share sheet -> fallback silently
      }
    }
    await handleCopyInviteLink();
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Phòng Học Chung · Focus Pod (Share link & Mã phòng)"
      subtitle="Tạo phòng, gửi link mời hoặc mã phòng để ghép học cùng bạn bè theo đồng hồ đồng bộ thời gian thực"
      maxWidthClass="max-w-2xl"
    >
      {!pod ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Create new Focus Pod */}
          <div className="p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3.5">
            <h3 className="text-sm font-bold flex items-center gap-1.5 text-indigo-800 dark:text-indigo-200">
              <Plus className="w-4 h-4" />
              Tạo phòng học chung mới
            </h3>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Tên phòng / mục tiêu buổi học
              </label>
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="VD: Ôn thi cuối kỳ, Chạy deadline nhóm..."
                className="w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                  Thời lượng phiên đồng bộ
                </label>
                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300 tabular-nums">
                  {newDuration} phút
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {QUICK_DURATIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setNewDuration(m)}
                    className={`py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      newDuration === m
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {m}p
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={newDuration}
                  onChange={(e) => setNewDuration(clampPodDuration(Number(e.target.value)))}
                  aria-label="Tự chọn số phút phòng học chung"
                  className="w-20 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-center tabular-nums"
                />
                <span className="text-[11px] text-zinc-500">phút tự chọn (5–180p)</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCreatePod}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors shadow-xs"
            >
              Mở phòng &amp; Lấy link / mã mời bạn bè
            </button>
          </div>

          {/* Join existing Focus Pod */}
          <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-3.5 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <LogIn className="w-4 h-4 text-emerald-500" />
                Ghép vào phòng của bạn bè
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Nhập <strong>Mã phòng</strong> (VD: <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">POD-FLOW1234</code>) hoặc dán nguyên <strong>Link mời</strong> nhận từ Zalo / Messenger.
              </p>
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleJoinPod();
                }}
                placeholder="Dán link mời hoặc nhập mã POD-..."
                className="w-full px-3 py-2.5 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleJoinPod}
                className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                Ghép phòng ngay
              </button>
              <p className="text-[11px] text-zinc-400 text-center">
                Tự động đồng bộ đồng hồ &amp; thành viên qua Cloud Realtime
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Room Header + Copy Code + Share Link Bar */}
          <div className="p-4 rounded-2xl border border-indigo-200/70 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/80 to-violet-50/50 dark:from-indigo-950/35 dark:to-violet-950/20 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-600 text-white font-mono">
                    <Hash className="w-3 h-3" />
                    {pod.code}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                    <Radio className="w-3 h-3 animate-pulse" />
                    {realtimeConnected ? `${onlineCount} trực tuyến` : 'Đồng bộ cục bộ'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    <Flame className="w-3.5 h-3.5" />
                    Streak nhóm: {pod.groupStreakDays} ngày
                  </span>
                </div>
                <h3 className="text-sm font-bold mt-1.5 truncate">{pod.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setPod(null);
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white shrink-0"
              >
                Rời / Đổi phòng
              </button>
            </div>

            {/* Dedicated Share Link + Room Code Controls */}
            <div className="p-2.5 rounded-xl bg-white/90 dark:bg-zinc-900/90 border border-indigo-200/60 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1 px-1">
                <Link2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <code className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 truncate">
                  {inviteUrl}
                </code>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyRoomCode}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 inline-flex items-center gap-1"
                >
                  {copiedCode ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Hash className="w-3 h-3" />
                  )}
                  <span>{copiedCode ? 'Đã chép mã' : 'Chép mã'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1"
                >
                  {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedLink ? 'Đã chép link' : 'Chép link mời'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="p-1.5 rounded-lg border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                  title="Chia sẻ nhanh qua Zalo / Messenger / ứng dụng"
                  aria-label="Chia sẻ nhanh"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Synchronized Focus Clock */}
          <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 text-center space-y-3">
            <div className="flex items-center justify-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Đồng hồ Focus đồng bộ ({pod.durationMinutes} phút)
              </p>
              {!running && (
                <button
                  type="button"
                  onClick={() => {
                    setRoomDurationInput(String(pod.durationMinutes));
                    setEditingDuration((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25"
                >
                  <Clock className="w-3 h-3" />
                  Đổi giờ
                </button>
              )}
            </div>

            {editingDuration && !running && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {QUICK_DURATIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleUpdateRoomDuration(m)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      pod.durationMinutes === m
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700'
                    }`}
                  >
                    {m}p
                  </button>
                ))}
                <div className="inline-flex items-center gap-1">
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={roomDurationInput}
                    onChange={(e) => setRoomDurationInput(e.target.value)}
                    className="w-16 px-2 py-1 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-center"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateRoomDuration(Number(roomDurationInput))}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900"
                  >
                    Áp dụng
                  </button>
                </div>
              </div>
            )}

            <p className="text-5xl font-bold font-mono tracking-tight tabular-nums text-zinc-900 dark:text-white">
              {mm}:{ss}
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleToggleTimer}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5 shadow-xs"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? 'Tạm dừng cả phòng' : 'Bắt đầu tập trung cùng nhau'}
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                title="Đặt lại đồng hồ"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Members & Live Cheers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2.5">
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-500" />
                Thành viên trong phòng ({pod.members.length})
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {pod.members.map((mb) => (
                  <div
                    key={mb.id}
                    className="flex items-center justify-between text-xs p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          mb.status === 'completed'
                            ? 'bg-emerald-500'
                            : 'bg-indigo-500 animate-pulse'
                        }`}
                      />
                      <span className="font-medium truncate">
                        {mb.name}
                        {mb.id === account.id ? ' (Bạn)' : ''}
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-500 shrink-0">
                      {mb.sessionsDone} phiên xong
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Cổ vũ &amp; Hoạt động nhóm
                </p>
                <div className="flex flex-wrap gap-1">
                  {CHEER_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleSendCheer(c)}
                      className="px-2 py-1 rounded-lg text-[10px] bg-zinc-100 dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 text-zinc-700 dark:text-zinc-300 transition-colors"
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto text-[11px]">
                  {pod.cheers.map((ch) => (
                    <p key={ch.id} className="text-zinc-600 dark:text-zinc-400">
                      <strong className="text-zinc-900 dark:text-zinc-100">{ch.from}</strong>{' '}
                      {ch.text}
                    </p>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={customCheer}
                  onChange={(e) => setCustomCheer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendCheer(customCheer);
                  }}
                  placeholder="Nhắn cổ vũ nhanh..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                />
                <button
                  type="button"
                  onClick={() => handleSendCheer(customCheer)}
                  className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                  aria-label="Gửi cổ vũ"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
