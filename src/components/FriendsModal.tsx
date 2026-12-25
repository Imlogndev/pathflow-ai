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
} from 'lucide-react';
import { UserAccount } from '../types';
import {
  addFriendConnection,
  buildFriendInviteUrl,
  FriendConnection,
  OnlinePresencePeer,
  removeFriendConnection,
} from '../services/friendsService';
import { ACCENT_STYLES } from '../utils/styles';
import { getPresenceStatusMeta } from '../utils/presenceStatus';
import { Modal } from './Modal';

interface FriendsModalProps {
  open: boolean;
  onClose: () => void;
  account: UserAccount;
  friends: FriendConnection[];
  onlinePeers: OnlinePresencePeer[];
  onFriendsChanged: (next: FriendConnection[]) => void;
  onJoinFriendRoom: (roomCode: string) => void;
  onOpenDuoIsland?: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  open,
  onClose,
  account,
  friends,
  onlinePeers,
  onFriendsChanged,
  onJoinFriendRoom,
  onOpenDuoIsland,
  onNotify,
}) => {
  const [friendInput, setFriendInput] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const onlineByUsername = new Map(onlinePeers.map((p) => [p.username, p]));
  const onlineFriends = friends.filter((f) => onlineByUsername.has(f.username));
  const offlineFriends = friends.filter((f) => !onlineByUsername.has(f.username));
  const suggestedPeers = onlinePeers.filter(
    (p) => !friends.some((f) => f.username === p.username)
  );

  const myInviteUrl = buildFriendInviteUrl(account.username);

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendInput.trim()) return;
    const onlineMatch = onlineByUsername.get(friendInput.trim().replace(/^@/, '').toLowerCase());
    const res = addFriendConnection(
      account.id,
      account.username,
      friendInput,
      onlineMatch?.displayName,
      onlineMatch?.avatarColor || 'indigo'
    );
    if (!res.ok) {
      onNotify(res.error, 'error');
      return;
    }
    onFriendsChanged(res.friends);
    setFriendInput('');
    onNotify(`Đã kết bạn với @${res.added.username}!`);
  };

  const handleQuickAddPeer = (peer: OnlinePresencePeer) => {
    const res = addFriendConnection(
      account.id,
      account.username,
      peer.username,
      peer.displayName,
      peer.avatarColor
    );
    if (!res.ok) {
      onNotify(res.error, 'error');
      return;
    }
    onFriendsChanged(res.friends);
    onNotify(`Đã kết bạn với ${peer.displayName} (@${peer.username})!`);
  };

  const handleRemoveFriend = (username: string) => {
    const next = removeFriendConnection(account.id, username);
    onFriendsChanged(next);
    onNotify(`Đã xóa @${username} khỏi danh sách bạn bè.`);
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
      subtitle="Xem ai đang online hoặc đang học trong Focus Room để ghép phòng cổ vũ nhau tức thì"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Share My Friend Link + Add Friend Form */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <form
            onSubmit={handleAddFriend}
            className="p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-2.5"
          >
            <p className="text-xs font-bold flex items-center gap-1.5 text-zinc-900 dark:text-white">
              <UserPlus className="w-3.5 h-3.5 text-indigo-500" />
              Kết bạn mới qua @username hoặc Link
            </p>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={friendInput}
                onChange={(e) => setFriendInput(e.target.value)}
                placeholder="VD: @minhanh hoặc dán link..."
                className="flex-1 px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0"
              >
                Kết bạn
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
                className="px-3 py-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold inline-flex items-center gap-1 shrink-0"
              >
                {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedInvite ? 'Đã chép' : 'Chép link'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Online Friends */}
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
              Chưa có bạn bè nào đang online lúc này — gửi link kết bạn hoặc mở phòng học chung để rủ bạn vào học!
            </div>
          ) : (
            <div className="space-y-2">
              {onlineFriends.map((fr) => {
                const live = onlineByUsername.get(fr.username)!;
                const av = ACCENT_STYLES[live.avatarColor] || ACCENT_STYLES.indigo;
                const statusMeta = getPresenceStatusMeta(live.presenceStatus || 'online');
                return (
                  <div
                    key={fr.username}
                    className="p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <div
                          className={`w-9 h-9 rounded-xl ${av.dot} text-white text-xs font-bold flex items-center justify-center`}
                        >
                          {live.displayName.slice(0, 2).toUpperCase()}
                        </div>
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
                        <p className={`text-[11px] truncate ${live.roomCode ? 'text-violet-700 dark:text-violet-300' : statusMeta.textClass}`}>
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
                        onClick={() => handleRemoveFriend(fr.username)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500"
                        title="Hủy kết bạn"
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

        {/* Suggested Online Learners on PathFlow (1-Click Add!) */}
        {suggestedPeers.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <p className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Đang online trên PathFlow lúc này ({suggestedPeers.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestedPeers.slice(0, 6).map((peer) => {
                const av = ACCENT_STYLES[peer.avatarColor] || ACCENT_STYLES.indigo;
                return (
                  <div
                    key={peer.userId}
                    className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg ${av.dot} text-white text-[11px] font-bold flex items-center justify-center shrink-0`}
                      >
                        {peer.displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{peer.displayName}</p>
                        <p className="text-[10px] text-zinc-400 truncate">
                          @{peer.username} · {peer.roomCode ? `Đang học ${peer.roomName}` : 'Online'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickAddPeer(peer)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 text-[11px] font-bold shrink-0"
                    >
                      + Kết bạn
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Offline Friends */}
        {offlineFriends.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <p className="text-xs font-semibold text-zinc-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Bạn bè đang ngoại tuyến ({offlineFriends.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
              {offlineFriends.map((fr) => {
                const av = ACCENT_STYLES[fr.avatarColor] || ACCENT_STYLES.indigo;
                return (
                  <div
                    key={fr.username}
                    className="p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg ${av.dot} opacity-65 text-white text-[10px] font-bold flex items-center justify-center shrink-0`}
                      >
                        {fr.displayName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate">
                          {fr.displayName}
                        </p>
                        <p className="text-[10px] text-zinc-400 truncate">@{fr.username}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFriend(fr.username)}
                      className="p-1 text-zinc-400 hover:text-rose-500"
                      title="Xóa bạn"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
