import { TimelineBlock } from '../types';
import { addDays, createId, formatMinutesToTime, formatShortDateVi } from './date';
import { insertHangoutAndReschedule } from './scheduler';

export interface ReplanChangeItem {
  kind: 'added' | 'moved' | 'shortened';
  title: string;
  detail: string;
}

export interface VoiceReplanResult {
  ok: boolean;
  summary: string;
  changes: ReplanChangeItem[];
  nextBlocks: TimelineBlock[];
}

function findFreeSlotOnDay(
  blocks: TimelineBlock[],
  dateKey: string,
  duration: number,
  minStart = 9 * 60,
  maxEnd = 22 * 60
): number {
  const sameDay = blocks
    .filter((b) => b.date === dateKey)
    .sort((a, b) => a.startMinute - b.startMinute);

  let cursor = minStart;
  for (const b of sameDay) {
    const bEnd = b.startMinute + b.durationMinutes;
    if (cursor + duration <= b.startMinute) {
      return cursor;
    }
    if (cursor < bEnd + 10) {
      cursor = bEnd + 10;
    }
  }
  return Math.min(maxEnd - duration, cursor);
}

/**
 * Natural-language compound Day Re-Planner (Voice or Text):
 * Understands real-life Vietnamese adjustments (spontaneous hangout, fatigue/power-nap,
 * waking up late tomorrow, deferring a topic to tomorrow) and returns a crisp Before/After diff.
 */
export function planDayReorganization(
  rawUtterance: string,
  allBlocks: TimelineBlock[],
  selectedDate: string
): VoiceReplanResult {
  const text = rawUtterance.trim();
  const lower = text.toLowerCase();
  if (text.length < 4) {
    return {
      ok: false,
      summary: 'Hãy nói hoặc nhập ngắn gọn tình huống của bạn (VD: "Tối nay 19h bạn rủ đi ăn nướng, hôm nay hơi mệt").',
      changes: [],
      nextBlocks: allBlocks,
    };
  }

  let working = allBlocks.map((b) => ({ ...b }));
  const changes: ReplanChangeItem[] = [];
  const tomorrow = addDays(selectedDate, 1);

  // 1. Spontaneous Hangout / Social invite
  const hangoutSignal =
    /(rủ|đi chơi|ăn nướng|đi ăn|sinh nhật|cafe|cà phê|hẹn hò|xem phim|đi nhậu|gặp bạn)/i.test(
      lower
    );
  if (hangoutSignal) {
    const timeMatch = lower.match(/\b(\d{1,2})\s*(?:h|:)\s*(\d{2})?\b/);
    let startMinute = 19 * 60;
    if (timeMatch) {
      let h = Number(timeMatch[1]);
      const m = timeMatch[2] ? Number(timeMatch[2]) : 0;
      if (/(tối|chiều)/i.test(lower) && h >= 1 && h <= 11) h += 12;
      if (h >= 6 && h <= 22) startMinute = h * 60 + Math.min(59, m);
    }

    const durHourMatch = lower.match(/\b(\d)\s*(?:tiếng|giờ)\b/);
    const durationMinutes = durHourMatch
      ? Math.max(60, Math.min(240, Number(durHourMatch[1]) * 60))
      : 120;

    const targetDate = /\b(ngày mai|tối mai|chiều mai)\b/i.test(lower)
      ? tomorrow
      : selectedDate;

    const titleGuess = /ăn nướng/i.test(lower)
      ? 'Đi ăn nướng cùng bạn bè'
      : /sinh nhật/i.test(lower)
      ? 'Dự tiệc sinh nhật'
      : /xem phim/i.test(lower)
      ? 'Đi xem phim giải trí'
      : /(cafe|cà phê)/i.test(lower)
      ? 'Đi cà phê & trò chuyện'
      : 'Đi chơi / Gặp gỡ bạn bè';

    const res = insertHangoutAndReschedule(working, {
      date: targetDate,
      title: titleGuess,
      startMinute,
      durationMinutes,
    });
    working = res.nextBlocks;

    changes.push({
      kind: 'added',
      title: titleGuess,
      detail: `Thêm vào ${formatShortDateVi(targetDate)} lúc ${formatMinutesToTime(
        startMinute
      )}–${formatMinutesToTime(startMinute + durationMinutes)}`,
    });

    for (const mv of res.movedBlocks) {
      changes.push({
        kind: 'moved',
        title: mv.title,
        detail: `Tự dời từ ${formatShortDateVi(mv.fromDate)} → ${formatShortDateVi(
          mv.toDate
        )} lúc ${formatMinutesToTime(mv.toStartMinute)}`,
      });
    }
  }

  // 2. Fatigue / Low-Energy Recovery Mode
  if (/(mệt|buồn ngủ|thiếu ngủ|kiệt sức|oải|căng thẳng|stress|nhức đầu)/i.test(lower)) {
    let shortenedCount = 0;
    working = working.map((b) => {
      if (
        b.date === selectedDate &&
        !b.completed &&
        (b.category === 'study' || b.category === 'deep-focus') &&
        b.durationMinutes >= 75
      ) {
        shortenedCount += 1;
        changes.push({
          kind: 'shortened',
          title: b.title,
          detail: `Giảm tải từ ${b.durationMinutes}p → 45p để bảo vệ năng lượng`,
        });
        return {
          ...b,
          durationMinutes: 45,
          scienceTag: 'Recovery · 45p nhẹ',
        };
      }
      return b;
    });

    // Add a 20p Power Nap if not already present today
    const hasNap = working.some(
      (b) => b.date === selectedDate && /power nap|ngủ trưa/i.test(b.title)
    );
    if (!hasNap) {
      const napStart = findFreeSlotOnDay(working, selectedDate, 20, 12 * 60 + 30, 16 * 60);
      const napBlock: TimelineBlock = {
        id: createId('tb'),
        date: selectedDate,
        title: 'Power Nap phục hồi năng lượng (20p)',
        description:
          'Voice Re-Planner tự chèn nghỉ ngắn 20p khi bạn mệt giúp hồi phục sự tỉnh táo mà không gây ngủ sâu.',
        startMinute: napStart,
        durationMinutes: 20,
        category: 'break',
        priority: 'medium',
        completed: false,
        isAutoGenerated: false,
      };
      working.push(napBlock);
      changes.push({
        kind: 'added',
        title: napBlock.title,
        detail: `Chèn tự động hôm nay lúc ${formatMinutesToTime(napStart)}`,
      });
    } else if (shortenedCount === 0) {
      changes.push({
        kind: 'shortened',
        title: 'Chế độ hồi phục năng lượng',
        detail: 'Đã giữ lịch hôm nay ở mức nhẹ nhàng, không thêm phiên nặng.',
      });
    }
  }

  // 3. Wake up late tomorrow
  const wakeMatch = lower.match(
    /(?:dậy muộn|ngủ nướng|dậy lúc)\s*(?:đến|tới|lúc)?\s*(\d{1,2})\s*(?:h|:)\s*(\d{2})?/i
  );
  if (wakeMatch) {
    const h = Math.max(7, Math.min(12, Number(wakeMatch[1])));
    const m = wakeMatch[2] ? Number(wakeMatch[2]) : 0;
    const wakeMin = h * 60 + Math.min(59, m);

    working = working.map((b) => {
      if (
        b.date === tomorrow &&
        b.startMinute < wakeMin &&
        b.category !== 'school' &&
        b.category !== 'work' &&
        b.category !== 'event'
      ) {
        const nextStart = findFreeSlotOnDay(
          working.filter((x) => x.id !== b.id),
          tomorrow,
          b.durationMinutes,
          wakeMin + 15,
          21 * 60 + 30
        );
        changes.push({
          kind: 'moved',
          title: b.title,
          detail: `Dời buổi sáng mai từ ${formatMinutesToTime(
            b.startMinute
          )} → ${formatMinutesToTime(nextStart)} (sau giờ dậy ${formatMinutesToTime(wakeMin)})`,
        });
        return { ...b, startMinute: nextStart };
      }
      return b;
    });
  }

  // 4. Defer a specific task/subject to tomorrow (e.g., "đẩy bài giải thuật sang mai")
  const deferMatch = lower.match(/(?:đẩy|dời|chuyển)\s+(.+?)\s+(?:sang|qua)\s+(?:ngày\s+)?mai/i);
  if (deferMatch) {
    const keyword = deferMatch[1]
      .replace(/^(bài|môn|phần|việc|khung)\s+/i, '')
      .trim();
    if (keyword.length >= 2) {
      const target = working.find(
        (b) =>
          b.date === selectedDate &&
          b.title.toLowerCase().includes(keyword) &&
          b.category !== 'school' &&
          b.category !== 'work'
      );
      if (target) {
        const nextStart = findFreeSlotOnDay(
          working,
          tomorrow,
          target.durationMinutes,
          14 * 60,
          21 * 60
        );
        working = working.map((b) =>
          b.id === target.id ? { ...b, date: tomorrow, startMinute: nextStart } : b
        );
        changes.push({
          kind: 'moved',
          title: target.title,
          detail: `Chuyển sang ${formatShortDateVi(tomorrow)} lúc ${formatMinutesToTime(
            nextStart
          )}`,
        });
      }
    }
  }

  working.sort((a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute);

  if (changes.length === 0) {
    return {
      ok: false,
      summary:
        'Chưa nhận diện được lịch cần đổi. Thử nói rõ hơn VD: "Tối nay 19h bạn rủ đi ăn nướng 2 tiếng" hoặc "Hôm nay tôi hơi mệt, đẩy bài học sang ngày mai".',
      changes: [],
      nextBlocks: allBlocks,
    };
  }

  return {
    ok: true,
    summary: `AI đã tính xong phương án tái cấu trúc (${changes.length} điều chỉnh) mà vẫn giữ nguyên toàn bộ lịch cố định của bạn.`,
    changes,
    nextBlocks: working,
  };
}
