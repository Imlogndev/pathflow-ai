import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Circle,
  MessageSquare,
  Mic,
  Save,
  Send,
  StickyNote,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { FocusRoomNote, Roadmap, TimelineBlock } from '../types';
import type { LiveRoomParticipantCard } from './FocusRoomLiveStage';
import { UserAvatar } from './UserAvatar';
import { getRoadmapStats } from '../utils/storage';
import {
  canSendChatMessage,
  MAX_ROOM_CHAT_LENGTH,
  sanitizeRoomChatMessage,
} from '../utils/livekitOnDemand';
import {
  loadRoomNotes,
  removeRoomNote,
  upsertRoomNote,
} from '../services/focusRoomsService';
import { useTravelingPill } from '../hooks/useTravelingPill';

export interface RoomChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  at: string;
}

export interface AttachedSessionGoal {
  kind: 'roadmap-lesson' | 'timeline-block';
  id: string;
  title: string;
  roadmapId?: string;
  milestoneId?: string;
  completed?: boolean;
}

interface FocusRoomSidePanelProps {
  userId: string;
  roomCode: string;
  roomName: string;
  isGuest: boolean;
  messages: RoomChatMessage[];
  onSendMessage: (text: string) => void;
  roadmaps: Roadmap[];
  todayBlocks: TimelineBlock[];
  attachedGoal: AttachedSessionGoal | null;
  onAttachGoal: (goal: AttachedSessionGoal | null) => void;
  onToggleLessonComplete?: (roadmapId: string, milestoneId: string, lessonId: string) => void;
  onToggleBlockComplete?: (blockId: string) => void;
  participants: LiveRoomParticipantCard[];
  friendUsernames: string[];
  onQuickAddFriend?: (peer: {
    username: string;
    displayName: string;
    avatarColor?: LiveRoomParticipantCard['avatarColor'];
    avatarUrl?: string;
  }) => void;
  onSyncRoomNotes?: (notes: FocusRoomNote[]) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

type SideTabId = 'chat' | 'roadmap' | 'notes' | 'members';

export const FocusRoomSidePanel: React.FC<FocusRoomSidePanelProps> = ({
  userId,
  roomCode,
  roomName,
  isGuest,
  messages,
  onSendMessage,
  roadmaps,
  todayBlocks,
  attachedGoal,
  onAttachGoal,
  onToggleLessonComplete,
  onToggleBlockComplete,
  participants,
  friendUsernames,
  onQuickAddFriend,
  onSyncRoomNotes,
  onNotify,
}) => {
  const [tab, setTab] = useState<SideTabId>('chat');
  const {
    containerRef: sideTabsContainerRef,
    setItemRef: setSideTabRef,
    pillRect: sideTabPill,
  } = useTravelingPill(tab, participants.length);

  // Chat state
  const [chatDraft, setChatDraft] = useState('');
  const lastChatSentRef = useRef<number>(0);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, tab]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeRoomChatMessage(chatDraft);
    if (!clean) return;
    const now = Date.now();
    if (!canSendChatMessage(lastChatSentRef.current, now)) {
      onNotify('Gửi tin chậm lại một chút để giữ không gian tập trung nhé.', 'error');
      return;
    }
    lastChatSentRef.current = now;
    onSendMessage(clean);
    setChatDraft('');
  };

  // Notes state (auto-save after 1.2s pause + explicit save to Cloud Note Vault)
  const [savedNotes, setSavedNotes] = useState<FocusRoomNote[]>(() => loadRoomNotes(userId));
  const [activeNoteId, setActiveNoteId] = useState<string | undefined>(undefined);
  const activeNoteIdRef = useRef<string | undefined>(undefined);
  const [noteTitle, setNoteTitle] = useState<string>(`Ghi chú · ${roomName}`);
  const [noteContent, setNoteContent] = useState<string>('');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSavedNotes(loadRoomNotes(userId));
  }, [userId]);

  const persistCurrentNote = (explicitToast: boolean) => {
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (!noteContent.trim()) {
      if (explicitToast) {
        onNotify('Hãy viết ít nhất 1 dòng ghi chú trước khi lưu vào Kho Note Cloud.', 'error');
      }
      return;
    }
    const { note, allNotes } = upsertRoomNote(userId, {
      id: activeNoteIdRef.current ?? activeNoteId,
      roomCode,
      roomName,
      title: noteTitle.trim() || (attachedGoal?.title ? `Note: ${attachedGoal.title}` : `Ghi chú · ${roomName}`),
      content: noteContent,
      roadmapId: attachedGoal?.roadmapId,
      lessonTitle: attachedGoal?.title,
    });
    activeNoteIdRef.current = note.id;
    setActiveNoteId(note.id);
    setSavedNotes(allNotes);
    setLastSavedAt(
      new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    );
    onSyncRoomNotes?.(allNotes);
    if (explicitToast) {
      onNotify('Đã lưu ghi chú vào Kho Note Cloud (mở lại bất cứ lúc nào trong Kho mẫu / Kho kiến thức)!');
    }
  };

  useEffect(() => {
    if (!noteContent.trim()) return;
    if (autoSaveTimerRef.current !== null) window.clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = window.setTimeout(() => {
      persistCurrentNote(false);
    }, 1200);
    return () => {
      if (autoSaveTimerRef.current !== null) window.clearTimeout(autoSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteContent, noteTitle]);

  // Selected roadmap for Roadmap tab
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string>(roadmaps[0]?.id ?? '');
  const activeRoadmap = useMemo(
    () => roadmaps.find((r) => r.id === selectedRoadmapId) ?? roadmaps[0] ?? null,
    [roadmaps, selectedRoadmapId]
  );
  const rmStats = activeRoadmap ? getRoadmapStats(activeRoadmap) : null;

  const friendSet = useMemo(
    () => new Set(friendUsernames.map((u) => u.trim().toLowerCase())),
    [friendUsernames]
  );

  return (
    <aside className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#121723] flex flex-col min-h-[420px]">
      {/* 4 Crisp Tabs */}
      <div
        ref={sideTabsContainerRef}
        role="tablist"
        aria-label="Công cụ trong phòng học"
        data-testid="room-side-tabs"
        className="relative grid grid-cols-4 border-b border-white/10 p-1.5 gap-1 bg-[#0f1420]"
      >
        {sideTabPill.ready && (
          <span
            aria-hidden="true"
            data-testid="room-panel-traveling-pill"
            className={`pf-traveling-pill pf-traveling-pill-dark rounded-xl ${
              sideTabPill.animated ? 'pf-traveling-pill-animated' : ''
            }`}
            style={{
              width: sideTabPill.width,
              height: sideTabPill.height,
              transform: `translate3d(${sideTabPill.x}px, ${sideTabPill.y}px, 0)`,
            }}
          />
        )}
        {(
          [
            { id: 'chat', label: 'Chat', icon: MessageSquare },
            { id: 'roadmap', label: 'Lộ trình', icon: BookOpen },
            { id: 'notes', label: 'Ghi chú', icon: StickyNote },
            { id: 'members', label: `Bạn (${participants.length})`, icon: Users },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              ref={setSideTabRef(t.id)}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`room-side-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`relative z-10 min-h-[42px] px-1.5 py-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                active
                  ? `text-white ${sideTabPill.ready ? '' : 'bg-white/10'}`
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: REALTIME CHAT */}
      {tab === 'chat' && (
        <div className="flex-1 flex flex-col p-3.5 gap-3 min-h-[340px]">
          <div
            data-testid="room-chat-messages"
            className="flex-1 overflow-y-auto space-y-2 max-h-[300px] pr-1"
          >
            {messages.length === 0 ? (
              <div className="py-10 text-center space-y-1">
                <p className="text-xs font-semibold text-zinc-300">
                  Phòng đang yên tĩnh tập trung ✨
                </p>
                <p className="text-[11px] text-zinc-500">
                  Nhắn mục tiêu phiên này hoặc gửi biểu tượng cổ vũ để tiếp thêm động lực cho cả phòng.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="px-3 py-2 rounded-xl bg-[#0b0f18] border border-white/8 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-indigo-300 truncate">{m.senderName}</span>
                    <span className="text-[10px] text-zinc-500 shrink-0">
                      {new Date(m.at).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-zinc-200 break-words leading-relaxed">{m.text}</p>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
            <input
              type="text"
              data-testid="room-chat-input"
              maxLength={MAX_ROOM_CHAT_LENGTH}
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder="Nhắn mục tiêu hoặc cổ vũ cả phòng..."
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#0b0f18] border border-white/12 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-400"
            />
            <button
              type="submit"
              data-testid="room-chat-send-btn"
              disabled={!chatDraft.trim()}
              aria-label="Gửi tin nhắn"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: ROADMAP & TODAY TIMELINE GOAL PICKER */}
      {tab === 'roadmap' && (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4 max-h-[420px]">
          {attachedGoal && (
            <div className="p-3 rounded-xl border border-indigo-400/40 bg-indigo-500/15 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  Mục tiêu đang gắn phiên này
                </span>
                <button
                  type="button"
                  onClick={() => onAttachGoal(null)}
                  className="text-[10px] text-zinc-400 hover:text-white"
                >
                  Bỏ gắn
                </button>
              </div>
              <p className="text-xs font-bold text-white">{attachedGoal.title}</p>
            </div>
          )}

          {/* Today Timeline Blocks */}
          {todayBlocks.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Việc trong lịch hôm nay ({todayBlocks.length})
              </p>
              <div className="space-y-1.5">
                {todayBlocks.slice(0, 6).map((b) => {
                  const isAttached =
                    attachedGoal?.kind === 'timeline-block' && attachedGoal.id === b.id;
                  return (
                    <div
                      key={b.id}
                      className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                        isAttached
                          ? 'border-indigo-400/60 bg-indigo-500/15'
                          : 'border-white/10 bg-[#0b0f18]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleBlockComplete?.(b.id)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      >
                        {b.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-zinc-500 shrink-0" />
                        )}
                        <span
                          className={`truncate ${
                            b.completed ? 'line-through text-zinc-500' : 'text-zinc-200'
                          }`}
                        >
                          {b.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAttachGoal({
                            kind: 'timeline-block',
                            id: b.id,
                            title: b.title,
                            completed: b.completed,
                          })
                        }
                        className="px-2 py-1 rounded-lg bg-white/8 hover:bg-indigo-500/30 text-[10px] font-semibold text-indigo-200 shrink-0"
                      >
                        {isAttached ? 'Đang gắn' : 'Gắn'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Roadmap Lessons + Live Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Lộ trình học của bạn
              </p>
              {rmStats && (
                <span className="text-[11px] font-bold text-emerald-300 tabular-nums">
                  {rmStats.percent}% xong
                </span>
              )}
            </div>

            {roadmaps.length === 0 ? (
              <p className="text-xs text-zinc-500 py-2">
                Chưa có lộ trình nào — bạn có thể thêm ở mục Lộ trình học hoặc Kho mẫu.
              </p>
            ) : (
              <>
                <select
                  value={activeRoadmap?.id ?? ''}
                  onChange={(e) => setSelectedRoadmapId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0b0f18] border border-white/12 text-xs text-white"
                >
                  {roadmaps.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      {rm.title}
                    </option>
                  ))}
                </select>

                {rmStats && (
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-[width] duration-300"
                      style={{ width: `${rmStats.percent}%` }}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  {activeRoadmap?.milestones.flatMap((ms) =>
                    ms.lessons.map((ls) => {
                      const isAttached =
                        attachedGoal?.kind === 'roadmap-lesson' && attachedGoal.id === ls.id;
                      return (
                        <div
                          key={ls.id}
                          className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                            isAttached
                              ? 'border-indigo-400/60 bg-indigo-500/15'
                              : 'border-white/10 bg-[#0b0f18]'
                          }`}
                        >
                          <button
                            type="button"
                            data-testid={`room-lesson-toggle-${ls.id}`}
                            onClick={() =>
                              onToggleLessonComplete?.(activeRoadmap.id, ms.id, ls.id)
                            }
                            className="flex items-center gap-2 min-w-0 flex-1 text-left"
                          >
                            {ls.completed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-zinc-500 shrink-0" />
                            )}
                            <span
                              className={`truncate ${
                                ls.completed ? 'line-through text-zinc-500' : 'text-zinc-200'
                              }`}
                            >
                              {ls.title}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onAttachGoal({
                                kind: 'roadmap-lesson',
                                id: ls.id,
                                title: ls.title,
                                roadmapId: activeRoadmap.id,
                                milestoneId: ms.id,
                                completed: ls.completed,
                              })
                            }
                            className="px-2 py-1 rounded-lg bg-white/8 hover:bg-indigo-500/30 text-[10px] font-semibold text-indigo-200 shrink-0"
                          >
                            {isAttached ? 'Đang gắn' : 'Gắn'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AUTO-SAVE CLOUD NOTES */}
      {tab === 'notes' && (
        <div className="flex-1 flex flex-col p-3.5 gap-2.5 overflow-y-auto max-h-[420px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Ghi chú phiên học (Auto-save)
            </span>
            {lastSavedAt && (
              <span
                data-testid="room-note-saved-badge"
                className="text-[10px] font-semibold text-emerald-300 inline-flex items-center gap-1"
              >
                <Check className="w-3 h-3" />
                Đã lưu {lastSavedAt}
              </span>
            )}
          </div>

          <input
            type="text"
            data-testid="room-note-title-input"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Tiêu đề ghi chú..."
            className="w-full px-3 py-2 rounded-xl bg-[#0b0f18] border border-white/12 text-xs font-semibold text-white"
          />

          <textarea
            rows={6}
            data-testid="room-note-textarea"
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Ghi nhanh công thức, ý chính bài học... Tự động lưu vào Kho Note Cloud sau khi ngừng gõ."
            className="w-full px-3 py-2.5 rounded-xl bg-[#0b0f18] border border-white/12 text-xs text-zinc-100 placeholder:text-zinc-500 resize-y focus:outline-none focus:border-indigo-400"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="room-note-save-btn"
              onClick={() => persistCurrentNote(true)}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu vào Kho Note Cloud</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (autoSaveTimerRef.current !== null) {
                  window.clearTimeout(autoSaveTimerRef.current);
                  autoSaveTimerRef.current = null;
                }
                activeNoteIdRef.current = undefined;
                setActiveNoteId(undefined);
                setNoteTitle(`Ghi chú · ${roomName}`);
                setNoteContent('');
                setLastSavedAt(null);
              }}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-semibold text-zinc-200"
            >
              Note mới
            </button>
          </div>

          {savedNotes.length > 0 && (
            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Ghi chú đã lưu ({savedNotes.length})
              </p>
              {savedNotes.slice(0, 5).map((n) => (
                <div
                  key={n.id}
                  className="px-2.5 py-2 rounded-xl bg-[#0b0f18] border border-white/8 flex items-center justify-between gap-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      activeNoteIdRef.current = n.id;
                      setActiveNoteId(n.id);
                      setNoteTitle(n.title);
                      setNoteContent(n.content);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="font-semibold text-zinc-100 truncate">{n.title}</p>
                    <p className="text-[10px] text-zinc-500 truncate">{n.content}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = removeRoomNote(userId, n.id);
                      setSavedNotes(next);
                      onSyncRoomNotes?.(next);
                      if (activeNoteId === n.id || activeNoteIdRef.current === n.id) {
                        activeNoteIdRef.current = undefined;
                        setActiveNoteId(undefined);
                      }
                    }}
                    aria-label="Xóa ghi chú"
                    className="p-1.5 text-zinc-500 hover:text-rose-400 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: LIVE MEMBERS & QUICK ADD FRIEND */}
      {tab === 'members' && (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2 max-h-[420px]">
          {participants.map((mb) => {
            const cleanUsername = (mb.username || '').trim().toLowerCase();
            const canAddFriend =
              !isGuest &&
              !mb.isSelf &&
              Boolean(cleanUsername) &&
              !friendSet.has(cleanUsername) &&
              Boolean(onQuickAddFriend);

            return (
              <div
                key={mb.id}
                className="px-3 py-2.5 rounded-xl bg-[#0b0f18] border border-white/10 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar
                    displayName={mb.name}
                    avatarColor={mb.avatarColor}
                    avatarUrl={mb.avatarUrl}
                    className="w-8 h-8 rounded-xl text-[11px]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                      <span className="truncate">
                        {mb.name}
                        {mb.isSelf ? ' (Bạn)' : ''}
                      </span>
                      {mb.camOn && <Camera className="w-3 h-3 text-emerald-400 shrink-0" />}
                      {mb.micOn && <Mic className="w-3 h-3 text-sky-400 shrink-0" />}
                    </p>
                    <p className="text-[10px] text-zinc-400 truncate">
                      {mb.isHiddenSelf
                        ? 'Đang ở trạng thái Ẩn'
                        : mb.goalTitle || (mb.username ? `@${mb.username}` : 'Đang tập trung')}
                    </p>
                  </div>
                </div>

                {canAddFriend && (
                  <button
                    type="button"
                    onClick={() =>
                      onQuickAddFriend?.({
                        username: cleanUsername,
                        displayName: mb.name,
                        avatarColor: mb.avatarColor,
                        avatarUrl: mb.avatarUrl,
                      })
                    }
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/35 text-[11px] font-semibold text-indigo-200 inline-flex items-center gap-1 shrink-0"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>Kết bạn</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
