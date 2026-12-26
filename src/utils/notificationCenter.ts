import type { Roadmap, SystemAnnouncement, TimelineBlock } from '../types';
import type { FriendRequestRecord } from '../services/friendsService';
import { getDueFlashcards } from './srs';
import { formatMinutesToTime, toDateKey } from './date';

export type NotificationSource = 'friend_request' | 'admin' | 'schedule' | 'exam_srs';

export type NotificationAction =
  | { type: 'open_timeline'; blockId?: string }
  | { type: 'open_focus'; title: string; durationMinutes: number }
  | { type: 'open_roadmaps'; roadmapId?: string }
  | { type: 'open_srs' }
  | { type: 'open_friends' };

export interface NotificationItem {
  id: string;
  source: NotificationSource;
  title: string;
  body: string;
  createdAt: string;
  unread: boolean;
  actionLabel?: string;
  action?: NotificationAction;
  friendRequest?: FriendRequestRecord;
}

const READ_STORAGE_PREFIX = 'pathflow_notif_read_v1_';
const MAX_STORED_READ_IDS = 150;

export function loadReadNotificationIds(userId: string): Set<string> {
  if (!userId || typeof localStorage === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(`${READ_STORAGE_PREFIX}${userId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function saveReadNotificationIds(userId: string, ids: Iterable<string>): void {
  if (!userId || typeof localStorage === 'undefined') return;
  try {
    const arr = Array.from(new Set(ids)).slice(-MAX_STORED_READ_IDS);
    localStorage.setItem(`${READ_STORAGE_PREFIX}${userId}`, JSON.stringify(arr));
  } catch {
    // ignore quota errors
  }
}

export function markAllNotificationsRead(userId: string, items: NotificationItem[]): Set<string> {
  const next = loadReadNotificationIds(userId);
  for (const item of items) {
    next.add(item.id);
  }
  saveReadNotificationIds(userId, next);
  return next;
}

function diffCalendarDays(fromDateKey: string, toDateKey: string): number {
  const a = new Date(`${fromDateKey}T00:00:00`);
  const b = new Date(`${toDateKey}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 999;
  return Math.round((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));
}

/**
 * Pure aggregator combining 4 zero-extra-table notification sources:
 * 1. Incoming pending friend requests
 * 2. Active Admin system announcement
 * 3. Upcoming tasks (within 30 min) & overdue tasks today
 * 4. Exam deadlines (<= 7 days) & SM-2 flashcards due today
 */
export function buildNotificationItems(params: {
  incomingRequests: FriendRequestRecord[];
  announcement: SystemAnnouncement | null;
  blocks: TimelineBlock[];
  roadmaps: Roadmap[];
  readIds: Set<string>;
  now?: Date;
}): NotificationItem[] {
  const { incomingRequests, announcement, blocks, roadmaps, readIds } = params;
  const now = params.now ?? new Date();
  const todayKey = toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowIso = now.toISOString();

  const items: NotificationItem[] = [];

  // 1. Incoming pending friend requests (highest priority)
  for (const req of incomingRequests) {
    if (req.status !== 'pending' || req.direction !== 'incoming') continue;
    const id = `fr:${req.requestId}`;
    items.push({
      id,
      source: 'friend_request',
      title: `${req.peerDisplayName} muốn kết bạn`,
      body: `@${req.peerUsername} đã gửi lời mời kết bạn học chung cùng bạn.`,
      createdAt: req.createdAt || nowIso,
      unread: !readIds.has(id),
      friendRequest: req,
    });
  }

  // 2. Admin system announcement
  if (announcement?.active && announcement.message?.trim()) {
    const id = `ann:${announcement.updatedAt || announcement.message.trim().slice(0, 32)}`;
    items.push({
      id,
      source: 'admin',
      title: 'Thông báo từ PathFlow Admin',
      body: announcement.message.trim(),
      createdAt: announcement.updatedAt || nowIso,
      unread: !readIds.has(id),
    });
  }

  // 3. Upcoming tasks (within next 30 minutes) & Overdue tasks today
  const todayPending = blocks
    .filter((b) => b.date === todayKey && !b.completed)
    .sort((a, b) => a.startMinute - b.startMinute);

  const upcomingSoon = todayPending.filter(
    (b) => b.startMinute >= nowMinutes && b.startMinute <= nowMinutes + 30
  );
  for (const blk of upcomingSoon.slice(0, 2)) {
    const minsLeft = Math.max(0, blk.startMinute - nowMinutes);
    const id = `up:${todayKey}:${blk.id}:${blk.startMinute}`;
    items.push({
      id,
      source: 'schedule',
      title: minsLeft === 0 ? `Đến giờ: ${blk.title}` : `Sắp bắt đầu (${minsLeft}p nữa)`,
      body: `${blk.title} · ${formatMinutesToTime(blk.startMinute)} (${blk.durationMinutes} phút)`,
      createdAt: nowIso,
      unread: !readIds.has(id),
      actionLabel: 'Vào Focus',
      action: {
        type: 'open_focus',
        title: blk.title,
        durationMinutes: blk.durationMinutes,
      },
    });
  }

  const overdueToday = todayPending.filter(
    (b) => b.startMinute + Math.max(15, b.durationMinutes) < nowMinutes
  );
  if (overdueToday.length > 0) {
    const first = overdueToday[0];
    const id = `late:${todayKey}:${overdueToday.length}`;
    items.push({
      id,
      source: 'schedule',
      title: `Có ${overdueToday.length} việc đang trễ hôm nay`,
      body:
        overdueToday.length === 1
          ? `"${first.title}" (${formatMinutesToTime(first.startMinute)}) chưa hoàn thành.`
          : `Gồm "${first.title}" và ${overdueToday.length - 1} việc khác — mở Lịch để dời nhanh.`,
      createdAt: nowIso,
      unread: !readIds.has(id),
      actionLabel: 'Mở Lịch',
      action: { type: 'open_timeline', blockId: first.id },
    });
  }

  // 4. Upcoming exam / roadmap deadlines (<= 7 days) & SM-2 due flashcards
  for (const rm of roadmaps) {
    if (!rm.targetDate) continue;
    const daysLeft = diffCalendarDays(todayKey, rm.targetDate);
    if (daysLeft < 0 || daysLeft > 7) continue;
    const id = `exam:${rm.id}:${rm.targetDate}:${daysLeft}`;
    items.push({
      id,
      source: 'exam_srs',
      title:
        daysLeft === 0
          ? `Hạn chót hôm nay: ${rm.title}`
          : `Còn ${daysLeft} ngày đến hạn: ${rm.title}`,
      body: `Mục tiêu ngày ${rm.targetDate} — kiểm tra tiến độ bài học còn lại ngay.`,
      createdAt: nowIso,
      unread: !readIds.has(id),
      actionLabel: 'Xem Lộ trình',
      action: { type: 'open_roadmaps', roadmapId: rm.id },
    });
  }

  const dueCount = getDueFlashcards(roadmaps, todayKey).length;
  if (dueCount > 0) {
    const id = `srs:${todayKey}:${dueCount}`;
    items.push({
      id,
      source: 'exam_srs',
      title: `${dueCount} thẻ Flashcard SM-2 đến hạn ôn`,
      body: 'Ôn nhanh 5 phút hôm nay để giữ đường cong trí nhớ không bị rơi.',
      createdAt: nowIso,
      unread: !readIds.has(id),
      actionLabel: 'Ôn thẻ ngay',
      action: { type: 'open_srs' },
    });
  }

  return items;
}
