import { TimelineBlock } from '../types';
import { CATEGORY_STYLES } from './styles';

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsLocalDateTime(dateKey: string, minutesFromMidnight: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 0, minutesFromMidnight, 0);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mi = String(dt.getMinutes()).padStart(2, '0');
  return `${yy}${mm}${dd}T${hh}${mi}00`;
}

function formatIcsUtcStamp(): string {
  const now = new Date();
  return (
    now.getUTCFullYear() +
    String(now.getUTCMonth() + 1).padStart(2, '0') +
    String(now.getUTCDate()).padStart(2, '0') +
    'T' +
    String(now.getUTCHours()).padStart(2, '0') +
    String(now.getUTCMinutes()).padStart(2, '0') +
    String(now.getUTCSeconds()).padStart(2, '0') +
    'Z'
  );
}

/**
 * Generates an RFC-5545 .ics calendar file compatible with Google Calendar,
 * Apple Calendar, and Outlook, complete with 15-minute reminder alerts.
 */
export function exportBlocksToIcs(
  blocks: TimelineBlock[],
  calendarTitle = 'PathFlow Timeline',
  fileName = 'pathflow-schedule.ics'
): number {
  if (blocks.length === 0) return 0;

  const dtStamp = formatIcsUtcStamp();
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PathFlow AI//Study & Work Timeline//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarTitle)}`,
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];

  for (const b of blocks) {
    const startStr = formatIcsLocalDateTime(b.date, b.startMinute);
    const endStr = formatIcsLocalDateTime(b.date, b.startMinute + b.durationMinutes);
    const catLabel = CATEGORY_STYLES[b.category]?.label ?? b.category;
    const descParts = [
      b.description?.trim(),
      b.scienceTag ? `Phương pháp: ${b.scienceTag}` : '',
      `Nhóm: ${catLabel} · Xuất từ PathFlow AI (pathflower.vercel.app)`,
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:${b.id}@pathflower.vercel.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;TZID=Asia/Ho_Chi_Minh:${startStr}`,
      `DTEND;TZID=Asia/Ho_Chi_Minh:${endStr}`,
      `SUMMARY:${escapeIcsText(b.title)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
      `CATEGORIES:${escapeIcsText(catLabel)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT15M',
      `DESCRIPTION:${escapeIcsText(`Sắp đến giờ: ${b.title}`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return blocks.length;
}
