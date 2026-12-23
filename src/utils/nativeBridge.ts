import { TimelineBlock } from '../types';
import { getTodayKey } from './date';
import { isNativeStoreApp } from './platform';

/**
 * Configures Native Android/iOS Status Bar to match PathFlow theme.
 * No-ops gracefully on Web/PWA.
 */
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
 * Schedules up to 10 upcoming native Local Notifications (10 minutes before each block)
 * when running inside the Capacitor Android/iOS Store app.
 */
export async function syncNativeBlockReminders(blocks: TimelineBlock[]): Promise<number> {
  if (!isNativeStoreApp()) return 0;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return 0;

    const today = getTodayKey();
    const now = Date.now();
    const upcoming = blocks
      .filter((b) => !b.completed && b.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute)
      .slice(0, 10);

    const notifications: {
      id: number;
      title: string;
      body: string;
      schedule: { at: Date };
    }[] = [];

    upcoming.forEach((blk, idx) => {
      const [y, m, d] = blk.date.split('-').map(Number);
      const remindMin = Math.max(0, blk.startMinute - 10);
      const fireAt = new Date(y, (m || 1) - 1, d || 1, Math.floor(remindMin / 60), remindMin % 60);
      if (fireAt.getTime() > now + 30_000) {
        notifications.push({
          id: 4000 + idx,
          title: `Sắp tới giờ: ${blk.title}`,
          body: `Bắt đầu sau 10 phút (${blk.durationMinutes}p) · PathFlow AI`,
          schedule: { at: fireAt },
        });
      }
    });

    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications });
    }
    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
    return notifications.length;
  } catch {
    return 0;
  }
}
