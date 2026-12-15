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
} from 'lucide-react';
import { UserAccount } from '../types';
import {
  addPodCheer,
  buildFocusPodInviteUrl,
  createInitialFocusPod,
  FocusPodState,
  generateFocusPodCode,
  loadLocalFocusPod,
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
          sessionsDone: 0,
          lastActiveAt: new Date().toISOString(),
        });
      }
      return createInitialFocusPod(
        initialPodCode,
        `Nhóm Focus ${initialPodCode}`,
        account.id,
        account.displayName,
        50
      );
    }
    return null;
  });

  const [newRoomName, setNewRoomName] = useState('Nhóm học & Deep Work tối nay');
  const [newDuration, setNewDuration] = useState<25 | 50 | 90>(50);
  const [joinCodeInput, setJoinCodeInput] = useState(initialPodCode ?? '');
  const [copiedLink, setCopiedLink] = useState(false);

  // Timer state
  const [secondsLeft, setSecondsLeft] = useState((pod?.durationMinutes ?? 50) * 60);
  const [running, setRunning] = useState(false);
  const [customCheer, setCustomCheer] = useState('');

  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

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

  // Connect live Realtime (Supabase Broadcast + local BroadcastChannel) when in a pod
  useEffect(() => {
    if (!open || !pod?.code) return;

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`pathflow_pod_${pod.code}`);
      bc.onmessage = (e) => {
        if (e.data?.type === 'pod_sync' && e.data.pod) {
          setPod(e.data.pod as FocusPodState);
        }
      };
      bcRef.current = bc;
    }

    if (supabase) {
      const ch = supabase.channel(`focus-pod-${pod.code}`, {
        config: { broadcast: { self: false } },
      });
      ch.on('broadcast', { event: 'pod_sync' }, ({ payload }) => {
        if (payload && typeof payload === 'object') {
          const incoming = payload as FocusPodState;
          saveLocalFocusPod(incoming);
          setPod(incoming);
        }
      }).subscribe();
      channelRef.current = ch;
    }

    return () => {
      bcRef.current?.close();
      bcRef.current = null;
      if (channelRef.current && supabase) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [open, pod?.code]);

  // Countdown tick
  useEffect(() => {
    if (!running || !pod) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      playFocusCompleteChime();
      notifyFocusCompleteBrowser(`Phòng Focus: ${pod.name}`, pod.durationMinutes);
      const me = pod.members.find((m) => m.id === account.id);
      const updated = addPodCheer(
        upsertPodMember(
          { ...pod, groupStreakDays: Math.max(1, pod.groupStreakDays) },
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
    const code = generateFocusPodCode(newRoomName);
    const created = createInitialFocusPod(
      code,
      newRoomName,
      account.id,
      account.displayName,
      newDuration
    );
    setPod(created);
    setSecondsLeft(newDuration * 60);
    setRunning(false);
    saveLocalFocusPod(created);
    onNotify(`Đã tạo Phòng Focus "${created.name}" (${created.code})!`);
  };

  const handleJoinPod = () => {
    let raw = joinCodeInput.trim().toUpperCase();
    const m = raw.match(/POD=[A-Z0-9-]+/i);
    if (m) raw = m[0].replace(/^POD=/i, '');
    if (!/^POD-[A-Z0-9]{4,16}$/.test(raw)) {
      onNotify('Mã phòng chưa đúng định dạng (VD: POD-FLOW1234).', 'error');
      return;
    }
    const existing = loadLocalFocusPod(raw);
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
          'vừa tham gia Phòng Focus!'
        )
      : createInitialFocusPod(raw, `Phòng Focus ${raw}`, account.id, account.displayName, 50);

    setPod(joined);
    setSecondsLeft(joined.durationMinutes * 60);
    setRunning(false);
    broadcastState(joined);
    onNotify(`Đã tham gia phòng ${joined.code}!`);
  };

  const handleSendCheer = (text: string) => {
    if (!pod || !text.trim()) return;
    const next = addPodCheer(pod, account.displayName, text.trim());
    setPod(next);
    broadcastState(next);
    setCustomCheer('');
  };

  const handleCopyInvite = async () => {
    if (!pod) return;
    try {
      await navigator.clipboard.writeText(buildFocusPodInviteUrl(pod.code));
      setCopiedLink(true);
      onNotify(`Đã sao chép link mời Phòng Focus (${pod.code})!`);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      onNotify('Hãy sao chép mã phòng thủ công.', 'error');
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Phòng Focus Nhóm & Giữ Streak (3–5 người)"
      subtitle="Học & Deep Work cùng bạn bè theo đồng hồ chung, cổ vũ nhau và giữ chuỗi không bỏ cuộc"
      maxWidthClass="max-w-2xl"
    >
      {!pod ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Create new Focus Pod */}
          <div className="p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5 text-indigo-800 dark:text-indigo-200">
              <Plus className="w-4 h-4" />
              Tạo Phòng Focus mới
            </h3>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Tên nhóm / mục tiêu phiên này
              </label>
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Thời lượng phiên đồng bộ
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([25, 50, 90] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setNewDuration(m)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      newDuration === m
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900'
                    }`}
                  >
                    {m} phút
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCreatePod}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
            >
              Mở phòng &amp; Lấy link mời bạn bè
            </button>
          </div>

          {/* Join existing Focus Pod */}
          <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <LogIn className="w-4 h-4 text-emerald-500" />
                Tham gia phòng của bạn bè
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Dán mã phòng (VD: <code>POD-FLOW1234</code>) hoặc link mời từ bạn học/đồng nghiệp.
              </p>
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="Nhập mã POD-... hoặc dán link"
                className="w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 uppercase"
              />
            </div>
            <button
              type="button"
              onClick={handleJoinPod}
              className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90"
            >
              Vào phòng ngay
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Room Header & Invite Link */}
          <div className="p-4 rounded-2xl border border-indigo-200/70 dark:border-indigo-500/30 bg-gradient-to-r from-indigo-50/80 to-violet-50/60 dark:from-indigo-950/30 dark:to-violet-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white font-mono">
                  {pod.code}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  <Flame className="w-3.5 h-3.5" />
                  Streak nhóm: {pod.groupStreakDays} ngày
                </span>
              </div>
              <h3 className="text-sm font-bold mt-1">{pod.name}</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Đã chép link' : 'Mời bạn bè'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setPod(null);
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              >
                Đổi phòng
              </button>
            </div>
          </div>

          {/* Synchronized Focus Clock */}
          <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 text-center space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Đồng hồ Focus đồng bộ ({pod.durationMinutes} phút)
            </p>
            <p className="text-5xl font-bold font-mono tracking-tight tabular-nums text-zinc-900 dark:text-white">
              {mm}:{ss}
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? 'Tạm dừng' : 'Bắt đầu tập trung'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(pod.durationMinutes * 60);
                }}
                className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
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
                      <span className="font-medium truncate">{mb.name}</span>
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
