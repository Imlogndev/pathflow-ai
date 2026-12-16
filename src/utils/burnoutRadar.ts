import { Roadmap, TimelineBlock, UserLifestyleProfile } from '../types';
import { getWeekDates } from './date';
import { getDueFlashcards } from './srs';

export interface BurnoutRadarReport {
  riskScore: number; // 0 (very healthy) .. 100 (high burnout risk)
  level: 'healthy' | 'watch' | 'overload';
  headline: string;
  reasons: string[];
  suggestion: string;
}

export function analyzeWeeklyBurnoutRisk(
  blocks: TimelineBlock[],
  roadmaps: Roadmap[],
  profile: UserLifestyleProfile,
  referenceDate: string
): BurnoutRadarReport {
  const weekDates = getWeekDates(referenceDate);
  const weekSet = new Set(weekDates);
  const weekBlocks = blocks.filter((b) => weekSet.has(b.date));

  let score = 15; // healthy baseline
  const reasons: string[] = [];

  // 1. Check heavy days (> 7.5 hours of study + work + school without recovery)
  let overloadedDays = 0;
  let lateNightCount = 0;
  let socialOrRestCount = 0;

  const sleepCutoff = Math.max(21 * 60, (profile.sleepTimeMinute || 23 * 60) - 30);

  for (const dk of weekDates) {
    const dayBlocks = weekBlocks.filter((b) => b.date === dk);
    const loadMinutes = dayBlocks
      .filter((b) =>
        ['study', 'deep-focus', 'review', 'school', 'work'].includes(b.category)
      )
      .reduce((sum, b) => sum + b.durationMinutes, 0);

    if (loadMinutes >= 450) {
      overloadedDays += 1;
    }

    for (const b of dayBlocks) {
      if (b.category === 'social' || b.category === 'break' || b.category === 'personal') {
        socialOrRestCount += 1;
      }
      const endMin = b.startMinute + b.durationMinutes;
      if (
        endMin > sleepCutoff &&
        ['study', 'deep-focus', 'work'].includes(b.category)
      ) {
        lateNightCount += 1;
      }
    }
  }

  if (overloadedDays >= 2) {
    score += Math.min(35, overloadedDays * 14);
    reasons.push(
      `Có ${overloadedDays} ngày tải học/làm vượt 7.5 tiếng (dễ giảm hiệu suất nhận thức).`
    );
  } else if (overloadedDays === 1) {
    score += 12;
    reasons.push('Có 1 ngày lịch khá dày (>7.5 tiếng học & làm).');
  }

  if (lateNightCount > 0) {
    score += Math.min(25, lateNightCount * 10);
    reasons.push(
      `${lateNightCount} phiên học/làm kéo sát giờ ngủ (ảnh hưởng củng cố trí nhớ ban đêm).`
    );
  }

  if (weekBlocks.length >= 6 && socialOrRestCount === 0) {
    score += 22;
    reasons.push('Chưa có khung giờ nghỉ phục hồi hoặc đi chơi/xã hội trong tuần này.');
  }

  const dueCards = getDueFlashcards(roadmaps, referenceDate).length;
  if (dueCards >= 20) {
    score += 15;
    reasons.push(`Tồn đọng ${dueCards} thẻ Flashcard SM-2 quá hạn cần ôn giải tỏa.`);
  }

  const riskScore = Math.max(5, Math.min(98, score));
  const level: BurnoutRadarReport['level'] =
    riskScore >= 65 ? 'overload' : riskScore >= 38 ? 'watch' : 'healthy';

  const headline =
    level === 'overload'
      ? 'Cảnh báo quá tải nhận thức — cần chèn khoảng thở ngay'
      : level === 'watch'
      ? 'Nhịp làm việc hơi căng — chú ý giữ giấc ngủ & khoảng nghỉ'
      : 'Nhịp sinh học khỏe mạnh · Cân bằng bền vững';

  const suggestion =
    level === 'overload'
      ? 'Hãy bấm "Cân bằng lại tuần" để áp dụng Quy tắc 70%, cắt bớt phiên học sát giờ ngủ và chừa ít nhất 1 buổi đi chơi/thư giãn.'
      : level === 'watch'
      ? 'Chèn thêm 1 khoảng Power Nap 20 phút buổi trưa hoặc ôn gọn thẻ SM-2 trong 10 phút tối nay.'
      : 'Tuyệt vời! Bạn đang giữ tốt cân bằng 4 trụ cột Học tập – Công việc – Đời sống – Nghỉ ngơi.';

  return {
    riskScore,
    level,
    headline,
    reasons,
    suggestion,
  };
}
