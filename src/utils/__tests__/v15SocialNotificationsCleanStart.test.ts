import { describe, expect, it } from 'vitest';
import {
  FriendRequestRecord,
  partitionFriendConnections,
} from '../../services/friendsService';
import {
  buildNotificationItems,
  loadReadNotificationIds,
  markAllNotificationsRead,
} from '../notificationCenter';
import {
  createCleanNewCloudWorkspaceData,
  createDemoWorkspaceData,
} from '../../data/seedData';
import type { Roadmap, TimelineBlock } from '../../types';
import { addDays, toDateKey } from '../date';

describe('V15 Two-Way Friends, Notification Center & Clean New-User Start', () => {
  it('counts ONLY accepted connections as mutual friends and splits pending requests by direction', () => {
    const rows: FriendRequestRecord[] = [
      {
        requestId: 'req-1',
        peerUserId: 'u-1',
        peerUsername: 'minhanh',
        peerDisplayName: 'Minh Anh',
        peerAvatarColor: 'emerald',
        direction: 'incoming',
        status: 'pending',
        createdAt: '2026-12-26T10:00:00Z',
        updatedAt: '2026-12-26T10:00:00Z',
      },
      {
        requestId: 'req-2',
        peerUserId: 'u-2',
        peerUsername: 'quanghuy',
        peerDisplayName: 'Quang Huy',
        peerAvatarColor: 'sky',
        direction: 'outgoing',
        status: 'pending',
        createdAt: '2026-12-26T10:05:00Z',
        updatedAt: '2026-12-26T10:05:00Z',
      },
      {
        requestId: 'req-3',
        peerUserId: 'u-3',
        peerUsername: 'thuha',
        peerDisplayName: 'Thu Hà',
        peerAvatarColor: 'violet',
        direction: 'outgoing',
        status: 'accepted',
        createdAt: '2026-12-25T09:00:00Z',
        updatedAt: '2026-12-25T09:30:00Z',
      },
    ];

    const graph = partitionFriendConnections(rows);
    expect(graph.accepted).toHaveLength(1);
    expect(graph.accepted[0]).toMatchObject({
      requestId: 'req-3',
      username: 'thuha',
      displayName: 'Thu Hà',
    });
    expect(graph.incomingPending.map((r) => r.peerUsername)).toEqual(['minhanh']);
    expect(graph.outgoingPending.map((r) => r.peerUsername)).toEqual(['quanghuy']);
  });

  it('aggregates all 4 notification sources and persists mark-all-read per userId', () => {
    const now = new Date('2026-12-26T14:00:00');
    const todayKey = toDateKey(now);

    const incomingRequests: FriendRequestRecord[] = [
      {
        requestId: 'fr-101',
        peerUserId: 'u-friend',
        peerUsername: 'an.nguyen',
        peerDisplayName: 'An Nguyễn',
        peerAvatarColor: 'emerald',
        direction: 'incoming',
        status: 'pending',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ];

    const blocks: TimelineBlock[] = [
      {
        id: 'blk-soon',
        date: todayKey,
        title: 'Ôn Giải tích 1',
        category: 'study',
        startMinute: 14 * 60 + 15, // 15 minutes from now
        durationMinutes: 45,
        priority: 'high',
        completed: false,
      },
      {
        id: 'blk-late',
        date: todayKey,
        title: 'Nộp bài tập nhóm',
        category: 'study',
        startMinute: 9 * 60, // ended at 09:45, overdue at 14:00
        durationMinutes: 45,
        priority: 'high',
        completed: false,
      },
    ];

    const roadmaps: Roadmap[] = [
      {
        id: 'rm-exam',
        title: 'Thi cuối kỳ Mạng máy tính',
        description: '',
        category: 'CNTT',
        color: 'emerald',
        targetDate: addDays(todayKey, 3),
        createdAt: now.toISOString(),
        milestones: [
          {
            id: 'ms-1',
            title: 'Chương 1',
            lessons: [
              {
                id: 'ls-1',
                title: 'TCP vs UDP',
                estimatedMinutes: 30,
                priority: 'high',
                completed: false,
                recallCards: [
                  {
                    id: 'fc-1',
                    question: 'TCP là gì?',
                    answer: 'Giao thức hướng kết nối',
                    srs: {
                      nextReviewDate: todayKey,
                      intervalDays: 1,
                      easeFactor: 2.5,
                      repetitions: 1,
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ];

    const items = buildNotificationItems({
      incomingRequests,
      announcement: {
        id: 'ann-1',
        active: true,
        message: 'PathFlow V15 đã mở kết bạn 2 chiều!',
        level: 'info',
        updatedAt: '2026-12-26T08:00:00Z',
      },
      blocks,
      roadmaps,
      readIds: new Set(),
      now,
    });

    const sources = new Set(items.map((i) => i.source));
    expect(sources.has('friend_request')).toBe(true);
    expect(sources.has('admin')).toBe(true);
    expect(sources.has('schedule')).toBe(true);
    expect(sources.has('exam_srs')).toBe(true);
    expect(items.some((i) => i.title.includes('An Nguyễn'))).toBe(true);
    expect(items.some((i) => i.title.includes('Sắp bắt đầu'))).toBe(true);
    expect(items.some((i) => i.title.includes('trễ hôm nay'))).toBe(true);
    expect(items.some((i) => i.title.includes('Còn 3 ngày'))).toBe(true);
    expect(items.some((i) => i.title.includes('1 thẻ Flashcard SM-2'))).toBe(true);
    expect(items.every((i) => i.unread)).toBe(true);

    // Verify per-userId mark-all-read persistence
    const store = new Map<string, string>();
    const prevLS = (globalThis as { localStorage?: unknown }).localStorage;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    try {
      const readSet = markAllNotificationsRead('user-a', items);
      expect(loadReadNotificationIds('user-a').size).toBe(items.length);
      expect(loadReadNotificationIds('user-b').size).toBe(0);

      const afterRead = buildNotificationItems({
        incomingRequests,
        announcement: {
          id: 'ann-1',
          active: true,
          message: 'PathFlow V15 đã mở kết bạn 2 chiều!',
          level: 'info',
          updatedAt: '2026-12-26T08:00:00Z',
        },
        blocks,
        roadmaps,
        readIds: readSet,
        now,
      });
      expect(afterRead.every((i) => !i.unread)).toBe(true);
    } finally {
      (globalThis as { localStorage?: unknown }).localStorage = prevLS;
    }
  });

  it('initializes brand-new Cloud accounts completely clean (0 fake roadmaps/blocks/fixedEvents) while keeping Demo/Guest samples intact', () => {
    const clean = createCleanNewCloudWorkspaceData({
      displayName: 'Bạn Mới Cloud',
      roleTitle: 'Sinh viên',
      userMode: 'student',
      focusStyle: 'balanced',
      targetShiftsPerWeek: 0,
      initialGoalTitle: '',
      initialGoalCategory: 'Học tập',
    });

    expect(clean.roadmaps).toEqual([]);
    expect(clean.timelineBlocks).toEqual([]);
    expect(clean.profile.fixedWeeklyEvents).toEqual([]);
    expect(clean.profile.monthlyEvents).toEqual([]);
    expect(clean.profile.userMode).toBe('student');
    expect(clean.profile.focusStyle).toBe('balanced');

    // Guest / Demo workspace still keeps sample data
    const demo = createDemoWorkspaceData();
    expect(demo.roadmaps.length).toBeGreaterThan(0);
    expect(demo.timelineBlocks.length).toBeGreaterThan(0);
  });
});
