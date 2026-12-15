import { TimelineBlock } from '../types';
import { formatMinutesToTime, formatShortDateVi } from './date';

export function buildDailyDigestText(payload: {
  displayName: string;
  dateKey: string;
  blocks: TimelineBlock[];
  dueFlashcardsCount: number;
  streakDays?: number;
}): string {
  const dayBlocks = payload.blocks
    .filter((b) => b.date === payload.dateKey)
    .sort((a, b) => a.startMinute - b.startMinute);

  const lines: string[] = [
    `✨ Chào buổi sáng ${payload.displayName}!`,
    `📅 Lịch trình PathFlow AI hôm nay (${formatShortDateVi(payload.dateKey)}):`,
    '',
  ];

  if (dayBlocks.length === 0) {
    lines.push('• Hôm nay lịch đang trống — mở PathFlow để AI tự xếp khung giờ khoa học.');
  } else {
    dayBlocks.slice(0, 8).forEach((b) => {
      const start = formatMinutesToTime(b.startMinute);
      const end = formatMinutesToTime(b.startMinute + b.durationMinutes);
      const icon =
        b.category === 'deep-focus' || b.category === 'study'
          ? '🧠'
          : b.category === 'review'
          ? '🔁'
          : b.category === 'work'
          ? '💼'
          : b.category === 'social'
          ? '🎉'
          : '📌';
      lines.push(`${icon} ${start}–${end}: ${b.title}`);
    });
  }

  lines.push('');
  if (payload.dueFlashcardsCount > 0) {
    lines.push(
      `🗂️ Bạn có ${payload.dueFlashcardsCount} thẻ Flashcard SM-2 đến hạn ôn tập (chỉ mất ~5 phút để khóa trí nhớ).`
    );
  }
  if (payload.streakDays && payload.streakDays > 0) {
    lines.push(`🔥 Chuỗi hiện tại: ${payload.streakDays} ngày liên tiếp — giữ vững phong độ nhé!`);
  }
  lines.push('👉 Mở học ngay: https://pathflower.vercel.app/');

  return lines.join('\n');
}

/**
 * Builds a direct Google Calendar "Add Event" deep link for 1-click push
 * without needing OAuth tokens.
 */
export function buildGoogleCalendarEventUrl(block: TimelineBlock): string {
  const dateCompact = block.date.replace(/-/g, '');
  const toHHMMSS = (min: number) => {
    const safe = Math.max(0, Math.min(23 * 60 + 59, min));
    const h = String(Math.floor(safe / 60)).padStart(2, '0');
    const m = String(safe % 60).padStart(2, '0');
    return `${h}${m}00`;
  };

  const startStr = `${dateCompact}T${toHHMMSS(block.startMinute)}`;
  const endStr = `${dateCompact}T${toHHMMSS(block.startMinute + block.durationMinutes)}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: block.title,
    dates: `${startStr}/${endStr}`,
    details: `${block.description || 'Khung giờ từ PathFlow AI'}\n\nĐồng bộ từ https://pathflower.vercel.app/`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
