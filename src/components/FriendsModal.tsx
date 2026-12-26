import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Copy,
  Check,
  Radio,
  Trash2,
  ArrowRight,
  Sparkles,
  Link2,
  Clock,
  Loader2,
  X,
} from 'lucide-react';
import { UserAccount } from '../types';
import {
  addFriendConnection,
  buildFriendInviteUrl,
  FriendConnection,
  FriendRequestRecord,
  OnlinePresencePeer,
  removeFriendConnection,
} from '../services/friendsService';
import { getPresenceStatusMeta } from '../utils/presenceStatus';
import { isGuestAccount } from '../utils/guestMode';
import { Modal } from './Modal';
import { UserAvatar } from './UserAvatar';

interface FriendsModalProps {
  open: boolean;
  onClose: () => void;
  account: UserAccount;
  isCloudMode?: boolean;
  friends: FriendConnection[];
  incomingRequests?: FriendRequestRecord[];
  outgoingRequests?: FriendRequestRecord[];
  onlinePeers: OnlinePresencePeer[];
  onFriendsChanged: (next: FriendConnection[]) => void;
  onSendFriendRequest?: (
    input: string
  ) => Promise<{ ok: boolean; peerUsername?: string; peerDisplayName?: string; error?: string }>;
  onAcceptFriendRequest?: (requestId: string) => Promise<void>;
  onDeclineFriendRequest?: (requestId: string) => Promise<void>;
  onCancelOrUnfriend?: (requestId: string, username: string) => Promise<void>;
  onJoinFriendRoom: (roomCode: string) => void;
  onOpenDuoIsland?: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  open,
  onClose,
  account,
  isCloudMode = false,
  friends,
  incomingRequests = [],
  outgoingRequests = [],
  onlinePeers,
  onFriendsChanged,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onCancelOrUnfriend,
  onJoinFriendRoom,
  onOpenDuoIsland,
  onNotify,
}) => {
  const [friendInput, setFriendInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const isGuest = isGuestAccount(account);
  const useTwoWayCloud = isCloudMode && !isGuest && Boolean(onSendFriendRequest);

  const onlineByUsername = new Map(onlinePeers.map((p) => [p.username, p]));
  const onlineFriends = friends.filter((f) => onlineByUsername.has(f.username));
  const offlineFriends = friends.filter((f) => !onlineByUsername.has(f.username));

  const pendingUsernames = new Set([
    ...incomingRequests.map((r) => r.peerUsername),
    ...outgoingRequests.map((r) => r.peerUsername),
  ]);
  const suggestedPeers = onlinePeers.filter(
    (p) => !friends.some((f) => f.username === p.username) && !pendingUsernames.has(p.username)
  );

  const myInviteUrl = buildFriendInviteUrl(account.username);

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendInput.trim() || submitting) return;

    if (isGuest) {
      onNotify('Hãy đăng nhập tài khoản miễn phí để kết bạn 2 chiều và học chung.', 'error');
      return;
    }

    if (useTwoWayCloud && onSendFriendRequest) {
      setSubmitting(true);
      try {
        const res = await onSendFriendRequest(friendInput);
        if (!res.ok) {
          onNotify(res.error || 'Không gửi được lời mời kết bạn.', 'error');
          return;
        }
        setFriendInput('');
        onNotify(
          `Đã gửi lời mời kết bạn tới @${res.peerUsername} — chờ họ chấp nhận để kết nối!`
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const onlineMatch = onlineByUsername.get(friendInput.trim().replace(/^@/, '').toLowerCase());
    const res = addFriendConnection(
      account.id,
      account.username,
      friendInput,
      onlineMatch?.displayName,
      onlineMatch?.avatarColor || 'indigo',
      onlineMatch?.avatarUrl
    );
    if (!res.ok) {
      onNotify(res.error, 'error');
      return;
    }
    onFriendsChanged(res.friends);
    setFriendInput('');
    onNotify(`Đã kết bạn với @${res.added.username}!`);
  };

  const handleQuickAddPeer = async (peer: OnlinePresencePeer) => {
    if (isGuest) {
      onNotify('Hãy đăng nhập tài khoản miễn phí để kết bạn 2 chiều.', 'error');
      return;
    }
    if (useTwoWayCloud && onSendFriendRequest) {
      setBusyId(peer.username);
      try {
        const res = await onSendFriendRequest(peer.username);
        if (!res.ok) {
          onNotify(res.error || 'Không gửi được lời mời.', 'error');
          return;
        }
        onNotify(`Đã gửi lời mời kết bạn tới ${peer.displayName} (@${peer.username})!`);
      } finally {
        setBusyId(null);
      }
      return;
    }

    const res = addFriendConnection(
      account.id,
      account.username,
      peer.username,
      peer.displayName,
      peer.avatarColor,
      peer.avatarUrl
    );
    if (!res.ok) {
      onNotify(res.error, 'error');
      return;
    }
    onFriendsChanged(res.friends);
    onNotify(`Đã kết bạn với ${peer.displayName} (@${peer.username})!`);
  };

  const handleRemoveFriend = async (fr: FriendConnection) => {
    if (useTwoWayCloud && fr.requestId && onCancelOrUnfriend) {
      setBusyId(fr.requestId);
      try {
        await onCancelOrUnfriend(fr.requestId, fr.username);
      } finally {
        setBusyId(null);
      }
      return;
    }
    const next = removeFriendConnection(account.id, fr.username);
    onFriendsChanged(next);
    onNotify(`Đã xóa @${fr.username} khỏi danh sách bạn bè.`);
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(myInviteUrl);
      setCopiedInvite(true);
      onNotify('Đã sao chép Link kết bạn của bạn! Gửi cho bạn bè để kết nối ngay.');
      setTimeout(() => setCopiedInvite(false), 2200);
    } catch {
      onNotify('Không sao chép tự động được.', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bạn bè & Kết nối học chung trực tuyến"
      subtitle="Gửi lời mời kết bạn 2 chiều theo @username — chỉ hiện trạng thái online khi cả hai đã chấp nhận"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {isGuest && (
          <div className="p-3.5 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-xs text-amber-900 dark:text-amber-200">
            Bạn đang ở <strong>Chế độ Khách</strong> (không nối kênh trực tuyến công khai). Đăng
            nhập tài khoản miễn phí để gửi lời mời kết bạn 2 chiều và học chung cùng bạn bè!
          </div>
        )}

        {/* Share My Friend Link + Send Friend Request Form */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <form
            onSubmit={handleAddFriend}
            data-testid="friends-send-request-form"
            className="p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-2.5"
          >
            <p className="text-xs font-bold flex items-center gap-1.5 text-zinc-900 dark:text-white">
              <UserPlus className="w-3.5 h-3.5 text-indigo-500" />
              Gửi lời mời kết bạn qua @username
            </p>
            <div className="flex gap-1.5">
              <input
                type="text"
                data-testid="friends-username-input"
                disabled={isGuest || submitting}
                value={friendInput}
                onChange={(e) => setFriendInput(e.target.value)}
                placeholder="VD: @minhanh hoặc dán link..."
                className="flex-1 min-h-[40px] px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 disabled:opacity-60"
              />
              <button
                type="submit"
                data-testid="friends-send-request-btn"
                disabled={isGuest || submitting || !friendInput.trim()}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shrink-0 inline-flex items-center gap-1"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>{useTwoWayCloud ? 'Gửi lời mời' : 'Kết bạn'}</span>
              </button>
            </div>
          </form>

          <div className="p-3.5 rounded-2xl border border-indigo-200/70 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/25 space-y-2.5">
            <p className="text-xs font-bold flex items-center gap-1.5 text-indigo-900 dark:text-indigo-200">
              <Link2 className="w-3.5 h-3.5" />
              Link kết bạn của bạn (@{account.username})
            </p>
            <div className="flex items-center gap-1.5">
              <code className="flex-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-indigo-200/70 dark:border-zinc-700 text-[11px] font-mono truncate text-zinc-600 dark:text-zinc-300">
                {myInviteUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold inline-flex items-center gap-1 shrink-0"
              >
                {copiedInvite ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedInvite ? 'Đã chép' : 'Chép link'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Incoming Pending Requests (Accept / Decline) */}
        {incomingRequests.length > 0 && (
          <div className="space-y-2" data-testid="friends-incoming-requests">
            <p className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5" />
              <span>Lời mời kết bạn chờ bạn duyệt ({incomingRequests.length})</span>
            </p>
            <div className="space-y-2">
              {incomingRequests.map((req) => {
                const isBusy = busyId === req.requestId;
                return (
                  <div
                    key={req.requestId}
                    data-testid="friends-incoming-row"
                    className="p-3 rounded-2xl border border-amber-200/90 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        displayName={req.peerDisplayName}
                        avatarColor={req.peerAvatarColor}
                        avatarUrl={req.peerAvatarUrl}
                        className="w-9 h-9 rounded-xl text-xs shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                          {req.peerDisplayName}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">@{req.peerUsername}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        data-testid="friends-accept-btn"
                        onClick={async () => {
                          if (!onAcceptFriendRequest) return;
                          setBusyId(req.requestId);
                          try {
                            await onAcceptFriendRequest(req.requestId);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Chấp nhận</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        data-testid="friends-decline-btn"
                        onClick={async () => {
                          if (!onDeclineFriendRequest) return;
                          setBusyId(req.requestId);
                          try {
                            await onDeclineFriendRequest(req.requestId);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 text-zinc-600 dark:text-zinc-300 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Từ chối</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Outgoing Pending Requests */}
        {outgoingRequests.length > 0 && (
          <div className="space-y-2" data-testid="friends-outgoing-requests">
            <p className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Lời mời đã gửi — đang chờ phản hồi ({outgoingRequests.length})</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {outgoingRequests.map((req) => {
                const isBusy = busyId === req.requestId;
                return (
                  <div
                    key={req.requestId}
                    data-testid="friends-outgoing-row"
                    className="p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <UserAvatar
                        displayName={req.peerDisplayName}
                        avatarColor={req.peerAvatarColor}
                        avatarUrl={req.peerAvatarUrl}
                        className="w-7 h-7 rounded-lg text-[10px]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{req.peerDisplayName}</p>
                        <p className="text-[10px] text-zinc-400 truncate">
                          @{req.peerUsername} · Đang chờ
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        if (!onCancelOrUnfriend) return;
                        setBusyId(req.requestId);
                        try {
                          await onCancelOrUnfriend(req.requestId, req.peerUsername);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium text-zinc-500 hover:text-rose-600 shrink-0"
                    >
                      Hủy lời mời
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Live Online Friends (accepted only) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>Bạn bè đang trực tuyến ({onlineFriends.length})</span>
            </p>
            <span className="text-[11px] text-zinc-400">
              Tổng cộng: {friends.length} bạn bè
            </span>
          </div>

          {onlineFriends.length === 0 ? (
            <div className="p-4 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-500">
              Chưa có bạn bè nào đang online lúc này — gửi lời mời kết bạn hoặc mở phòng học chung để rủ bạn vào học!
            </div>
          ) : (
            <div className="space-y-2">
              {onlineFriends.map((fr) => {
                const live = onlineByUsername.get(fr.username)!;
                const statusMeta = getPresenceStatusMeta(live.presenceStatus || 'online');
                return (
                  <div
                    key={fr.username}
                    data-testid="friends-accepted-row"
                    className="p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <UserAvatar
                          displayName={live.displayName}
                          avatarColor={live.avatarColor}
                          avatarUrl={live.avatarUrl || fr.avatarUrl}
                          className="w-9 h-9 rounded-xl text-xs"
                        />
                        <span
                          title={statusMeta.label}
                          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ${statusMeta.dotClass} border-2 border-white dark:border-zinc-900`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                          {live.displayName}{' '}
                          <span className="font-normal text-zinc-400">@{fr.username}</span>
                        </p>
                        <p
                          className={`text-[11px] truncate ${
                            live.roomCode
                              ? 'text-violet-700 dark:text-violet-300'
                              : statusMeta.textClass
                          }`}
                        >
                          {live.roomCode
                            ? `Đang học trong ${live.roomName || live.roomCode} · ${statusMeta.label}`
                            : `${statusMeta.label} trên PathFlow`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {live.roomCode && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onJoinFriendRoom(live.roomCode!);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <span>Học chung</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === fr.requestId}
                        onClick={() => void handleRemoveFriend(fr)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500"
                        title="Hủy kết bạn (gỡ cả 2 bên)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Co-op Duo Island Invite CTA */}
        {onOpenDuoIsland && (
          <div className="p-3.5 rounded-2xl border border-rose-200/80 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs text-rose-900 dark:text-rose-100">
              <p className="font-bold">💞 Mời bạn thân lập Đảo Chung (Co-op Duo Island)</p>
              <p className="text-[11px] text-rose-700/90 dark:text-rose-200/80">
                Cùng trồng cây chung 1 hòn đảo &amp; giữ Duo Streak dịu dàng mỗi ngày!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDuoIsland();
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              Mở Đảo Chung →
            </button>
          </div>
        )}

        {/* Suggested Online Learners on PathFlow (Send 2-way Request) */}
        {!isGuest && suggestedPeers.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <p className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Đang online trên PathFlow lúc này ({suggestedPeers.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestedPeers.slice(0, 6).map((peer) => (
                <div
                  key={peer.userId}
                  className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <UserAvatar
                      displayName={peer.displayName}
                      avatarColor={peer.avatarColor}
                      avatarUrl={peer.avatarUrl}
                      className="w-8 h-8 rounded-lg text-[11px]"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{peer.displayName}</p>
                      <p className="text-[10px] text-zinc-400 truncate">
                        @{peer.username} · {peer.roomCode ? `Đang học ${peer.roomName}` : 'Online'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === peer.username}
                    onClick={() => void handleQuickAddPeer(peer)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 text-[11px] font-bold shrink-0"
                  >
                    {useTwoWayCloud ? '+ Gửi lời mời' : '+ Kết bạn'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Offline Accepted Friends */}
        {offlineFriends.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <p className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Bạn bè đang ngoại tuyến ({offlineFriends.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
              {offlineFriends.map((fr) => (
                <div
                  key={fr.username}
                  data-testid="friends-accepted-row"
                  className="p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <UserAvatar
                      displayName={fr.displayName}
                      avatarColor={fr.avatarColor}
                      avatarUrl={fr.avatarUrl}
                      className="w-7 h-7 rounded-lg text-[10px] opacity-75"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate">
                        {fr.displayName}
                      </p>
                      <p className="text-[10px] text-zinc-400 truncate">@{fr.username}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === fr.requestId}
                    onClick={() => void handleRemoveFriend(fr)}
                    className="p-1 text-zinc-400 hover:text-rose-500"
                    title="Hủy kết bạn (gỡ cả 2 bên)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
