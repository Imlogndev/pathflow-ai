import { Roadmap, TimelineBlock, UserLifestyleProfile } from '../types';
import { getDueFlashcards } from './srs';
import { isNativeStoreApp } from './platform';

export const PATHFLOW_NOTIFICATION_CHANNEL_ID = 'pathflow-reminders';
export const PATHFLOW_BLOCK_ID_MIN = 41000;
export const PATHFLOW_BLOCK_ID_MAX = 41999;
export const PATHFLOW_SRS_ID = 42001;
export const DEFAULT_BLOCK_REMIND_BEFORE_MINUTES = 5;

export type NativeNotificationExtra =
  | { type: 'block'; blockId: string }
  | { type: 'srs'; dueCount: number };

export interface NativeNotificationPlanItem {
  id: number;
  channelId: string;
  title: string;
  body: string;
  at: Date;
  extra: NativeNotificationExtra;
}

/**
 * Returns true if `id` belongs to PathFlow's managed notification ID range
 * (block reminders 41000..41999 or daily SRS reminder 42001).
 */
export function isPathFlowManagedNotificationId(id: number): boolean {
  return (
    (id >= PATHFLOW_BLOCK_ID_MIN && id <= PATHFLOW_BLOCK_ID_MAX) ||
    id === PATHFLOW_SRS_ID
  );
}

/**
 * Checks whether `minuteOfDay` (0..1439) falls inside Quiet Hours [startMinute, endMinute).
 * Supports overnight ranges (e.g., 22:30 -> 07:00) and same-day ranges (e.g., 13:00 -> 14:00).
 */
export function isMinuteInQuietHours(
  minuteOfDay: number,
  startMinute: number,
  endMinute: number
): boolean {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  const start = ((startMinute % 1440) + 1440) % 1440;
  const end = ((endMinute % 1440) + 1440) % 1440;
  if (start === end) return false;
  if (start < end) {
    return m >= start && m < end;
  }
  // Overnight wrap-around (e.g. 22:30 -> 07:00)
  return m >= start || m < end;
}

function formatDateKeyLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Pure deterministic planner for PathFlow Native Local Notifications:
 * - Default OFF when `profile.notifications.nativeRemindersEnabled` is not true.
 * - Type 1: Block reminders (5 minutes before start, skipping completed & break blocks).
 * - Type 2: Bundled SRS Flashcard reminder (1 per day at configured hour:minute when dueCount > 0).
 * - Suppresses any notification falling inside Quiet Hours.
 */
export function buildNativeNotificationPlan(params: {
  blocks: TimelineBlock[];
  roadmaps: Roadmap[];
  profile?: UserLifestyleProfile;
  now?: Date;
  maxBlockReminders?: number;
}): NativeNotificationPlanItem[] {
  const { blocks, roadmaps, profile, maxBlockReminders = 20 } = params;
  const settings = profile?.notifications;
  if (!settings?.nativeRemindersEnabled) return [];

  const nowDate = params.now ?? new Date();
  const nowMs = nowDate.getTime();
  const todayKey = formatDateKeyLocal(nowDate);

  const leadMinutes = Math.max(
    1,
    Math.min(60, settings.remindBlocksBeforeMinutes ?? DEFAULT_BLOCK_REMIND_BEFORE_MINUTES)
  );
  const quietEnabled = settings.quietHoursEnabled ?? true;
  const quietStart = settings.quietHoursStartMinute ?? profile?.sleepTimeMinute ?? 23 * 60;
  const quietEnd = settings.quietHoursEndMinute ?? profile?.wakeTimeMinute ?? 7 * 60;

  const plan: NativeNotificationPlanItem[] = [];

  // 1. Block reminders (5 mins before start)
  const upcomingBlocks = blocks
    .filter((b) => !b.completed && b.category !== 'break' && b.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute);

  let blockSlotIndex = 0;
  for (const blk of upcomingBlocks) {
    if (blockSlotIndex >= maxBlockReminders) break;
    const [y, m, d] = blk.date.split('-').map(Number);
    if (!y || !m || !d) continue;

    const fireAt = new Date(y, m - 1, d, 0, blk.startMinute - leadMinutes, 0, 0);
    if (fireAt.getTime() <= nowMs + 30_000) continue;

    const fireMinuteOfDay = fireAt.getHours() * 60 + fireAt.getMinutes();
    if (quietEnabled && isMinuteInQuietHours(fireMinuteOfDay, quietStart, quietEnd)) {
      continue;
    }

    plan.push({
      id: PATHFLOW_BLOCK_ID_MIN + blockSlotIndex,
      channelId: PATHFLOW_NOTIFICATION_CHANNEL_ID,
      title: `Sắp tới giờ: ${blk.title}`,
      body: `Bắt đầu sau ${leadMinutes} phút (${blk.durationMinutes}p) · Chạm để mở trong Timeline`,
      at: fireAt,
      extra: { type: 'block', blockId: blk.id },
    });
    blockSlotIndex += 1;
  }

  // 2. Bundled daily SRS Flashcard reminder (1 per day when due cards > 0)
  const srsEnabled = settings.srsReminderEnabled ?? true;
  if (srsEnabled) {
    const dueCount = getDueFlashcards(roadmaps, todayKey).length;
    if (dueCount > 0) {
      const srsHour = Math.max(0, Math.min(23, settings.srsReminderHour ?? 20));
      const srsMinute = Math.max(0, Math.min(59, settings.srsReminderMinute ?? 0));
      const srsMinuteOfDay = srsHour * 60 + srsMinute;

      if (!quietEnabled || !isMinuteInQuietHours(srsMinuteOfDay, quietStart, quietEnd)) {
        const fireAt = new Date(
          nowDate.getFullYear(),
          nowDate.getMonth(),
          nowDate.getDate(),
          srsHour,
          srsMinute,
          0,
          0
        );
        // If today's SRS reminder time already passed, schedule for tomorrow at the same hour
        if (fireAt.getTime() <= nowMs + 30_000) {
          fireAt.setDate(fireAt.getDate() + 1);
        }

        plan.push({
          id: PATHFLOW_SRS_ID,
          channelId: PATHFLOW_NOTIFICATION_CHANNEL_ID,
          title: `Ôn ${dueCount} thẻ Flashcard đến hạn`,
          body: 'Chạm để mở ôn ngắt quãng SM-2 và giữ trí nhớ dài hạn · PathFlow AI',
          at: fireAt,
          extra: { type: 'srs', dueCount },
        });
      }
    }
  }

  return plan;
}

/**
 * Subtle tactile haptic pulse (12ms) on supported Android / Mobile devices.
 */
export function triggerLightHaptic(durationMs = 12): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // ignore unsupported environments
  }
}

/**
 * Configures Native Android/iOS Status Bar to match PathFlow theme.
 * No-ops gracefully on Web/PWA.
 */
export async function syncNativeStatusBar(theme: 'light' | 'dark'): Promise<void> {
  if (!isNativeStoreApp()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
    await StatusBar.setBackgroundColor({
      color: theme === 'dark' ? '#09090b' : '#ffffff',
    });
  } catch {
    // Plugin unavailable in current environment
  }
}

/**
 * Ensures the Android notification channel exists for PathFlow reminders.
 */
export async function ensureNativeNotificationChannel(): Promise<void> {
  if (!isNativeStoreApp()) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.createChannel({
      id: PATHFLOW_NOTIFICATION_CHANNEL_ID,
      name: 'Nhắc lịch học & Flashcard',
      description:
        'Thông báo nhắc trước 5 phút cho khung giờ học/làm việc và nhắc ôn Flashcard SRS hằng ngày.',
      importance: 4,
      visibility: 1,
    });
  } catch {
    // Channel API not supported on non-Android platforms
  }
}

/**
 * Requests Android 13+ POST_NOTIFICATIONS permission ONLY when the user actively enables reminders.
 */
export async function requestNativeNotificationPermission(): Promise<
  'granted' | 'denied' | 'unsupported'
> {
  if (!isNativeStoreApp()) return 'unsupported';
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display === 'granted') {
      await ensureNativeNotificationChannel();
      return 'granted';
    }
    return 'denied';
  } catch {
    return 'unsupported';
  }
}

/**
 * Cancels ONLY PathFlow's managed pending notifications (leaves any other app notifications intact).
 */
export async function cancelPathFlowNativeReminders(): Promise<void> {
  if (!isNativeStoreApp()) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const pending = await LocalNotifications.getPending();
    const managed = pending.notifications.filter((n) =>
      isPathFlowManagedNotificationId(n.id)
    );
    if (managed.length > 0) {
      await LocalNotifications.cancel({ notifications: managed });
    }
  } catch {
    // ignore when plugin unavailable
  }
}

/**
 * Synchronizes PathFlow native reminders without ever prompting for permission automatically.
 * - If reminders are OFF: cancels only PathFlow's managed IDs.
 * - If reminders are ON: passively checks permission, ensures channel, cancels managed IDs, schedules plan.
 */
export async function syncNativeReminders(params: {
  blocks: TimelineBlock[];
  roadmaps: Roadmap[];
  profile?: UserLifestyleProfile;
}): Promise<number> {
  if (!isNativeStoreApp()) return 0;

  if (!params.profile?.notifications?.nativeRemindersEnabled) {
    await cancelPathFlowNativeReminders();
    return 0;
  }

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return 0;

    await ensureNativeNotificationChannel();

    const plan = buildNativeNotificationPlan({
      blocks: params.blocks,
      roadmaps: params.roadmaps,
      profile: params.profile,
    });

    await cancelPathFlowNativeReminders();

    if (plan.length > 0) {
      await LocalNotifications.schedule({
        notifications: plan.map((item) => ({
          id: item.id,
          channelId: item.channelId,
          title: item.title,
          body: item.body,
          schedule: { at: item.at },
          extra: item.extra,
        })),
      });
    }
    return plan.length;
  } catch {
    return 0;
  }
}

/**
 * Backwards-compatible wrapper for legacy callers.
 */
export async function syncNativeBlockReminders(
  blocks: TimelineBlock[],
  roadmaps: Roadmap[] = [],
  profile?: UserLifestyleProfile
): Promise<number> {
  return syncNativeReminders({ blocks, roadmaps, profile });
}

/**
 * Registers a listener for tapping a PathFlow local notification:
 * - `{ type: 'block', blockId }` -> opens that exact block in Timeline
 * - `{ type: 'srs' }` -> opens Flashcard SRS review
 */
export function registerNativeNotificationActionListener(handlers: {
  onOpenBlock: (blockId: string) => void;
  onOpenSrs: () => void;
}): () => void {
  if (!isNativeStoreApp()) return () => {};
  let removed = false;
  let removeHandle: (() => Promise<void>) | null = null;

  void (async () => {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const listener = await LocalNotifications.addListener(
        'localNotificationActionPerformed',
        (event) => {
          const extra = event.notification?.extra as
            | Partial<NativeNotificationExtra>
            | undefined;
          if (!extra) return;
          if (extra.type === 'block' && typeof extra.blockId === 'string') {
            handlers.onOpenBlock(extra.blockId);
          } else if (extra.type === 'srs') {
            handlers.onOpenSrs();
          }
        }
      );
      if (removed) {
        await listener.remove();
      } else {
        removeHandle = () => listener.remove();
      }
    } catch {
      // ignore on unsupported environments
    }
  })();

  return () => {
    removed = true;
    if (removeHandle) {
      void removeHandle();
    }
  };
}
