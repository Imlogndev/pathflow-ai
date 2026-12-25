import type {
  ActiveRecallCard,
  Roadmap,
  StudyPack,
  TimelineBlock,
  UserLifestyleProfile,
} from '../types';
import {
  getPetGrowthStage,
  normalizeCompanionPetSettings,
  PetGrowthStage,
} from '../data/petQuotes';
import type { FocusGardenTree, IslandPetId } from './focusGarden';
import { formatDurationVi, formatShortDateVi } from './date';
import { CATEGORY_STYLES } from './styles';

export const WEEKLY_CARD_WIDTH = 1080;
export const WEEKLY_CARD_HEIGHT = 1920;

/** Friendly plain-Vietnamese explanation shown ON the 9:16 shareable card (no technical jargon). */
export const MASTERED_CARD_RULE_FRIENDLY =
  'Thẻ đã thuộc là thẻ bạn đã nhớ chắc qua ít nhất 2 lần ôn cách ngày.';

/** Technical SM-2 definition shown BELOW the preview inside the modal. */
export const MASTERED_CARD_RULE_TECHNICAL =
  'Chi tiết kỹ thuật: thẻ flashcard SM-2 đạt ≥ 2 lần đánh giá Tốt/Dễ liên tiếp (repetitions ≥ 2) và chu kỳ ôn tiếp theo ≥ 3 ngày (intervalDays ≥ 3).';

export interface WeeklyStoryStats {
  weekStart: string;
  weekEnd: string;
  weekRangeLabel: string;
  petId: IslandPetId;
  petName: string;
  petStage: PetGrowthStage;
  petStageLabel: string;
  petFeedCount: number;
  studyMinutes: number;
  studyTimeLabel: string;
  masteredThisWeekCount: number;
  masteredTotalCount: number;
  /** Number to display on the card (> 0 when shown; 0 means card hides the mastered-card stat so it never boasts 0). */
  masteredDisplayCount: number;
  /** Explicit label clarifying whether the count is from this week or all-time total. */
  masteredScopeLabel: string;
  masteredScopeSubtext: string;
  hasWeeklyActivity: boolean;
  encouragementHeadline: string;
  encouragementBody: string;
  masteredRuleFriendly: string;
  masteredRuleTechnical: string;
  watermark: string;
}

/**
 * A flashcard is considered "đã thuộc" (mastered) strictly by real SM-2 state:
 * at least 2 consecutive Good/Easy reviews (repetitions >= 2) and intervalDays >= 3.
 */
export function isFlashcardMastered(card: ActiveRecallCard): boolean {
  const srs = card.srs;
  if (!srs) return false;
  return Number(srs.repetitions) >= 2 && Number(srs.intervalDays) >= 3;
}

function toLocalDateKeyFromIso(iso: string | undefined): string | null {
  if (!iso || typeof iso !== 'string') return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    const match = iso.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : null;
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeTaskTitle(title: string | undefined): string {
  return (title ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function isStudyPillarBlock(b: TimelineBlock): boolean {
  return (
    CATEGORY_STYLES[b.category]?.pillar === 'study' ||
    b.category === 'study' ||
    b.category === 'deep-focus'
  );
}

/**
 * Computes deduplicated real weekly study minutes across completed study blocks and Focus Garden sessions.
 * Order-independent (Focus-then-tick === tick-then-Focus):
 * - If a Focus session matches a completed study block (by sourceBlockId OR same normalized title + same day),
 *   they are deduplicated via Math.max(block.durationMinutes, matchedFocusMinutes) so a 25m Focus + 25m completed block = 25m (never 50m).
 * - Unmatched Focus sessions (standalone Focus or block not ticked completed) are added normally.
 */
export function computeDeduplicatedWeeklyStudyMinutes(
  blocks: TimelineBlock[],
  gardenTrees: FocusGardenTree[],
  weekDates: string[]
): number {
  const weekSet = new Set(weekDates);

  const completedStudyBlocks = blocks.filter(
    (b) => weekSet.has(b.date) && b.completed === true && isStudyPillarBlock(b)
  );
  const weekTrees = gardenTrees.filter((t) => {
    const key = toLocalDateKeyFromIso(t.plantedAt);
    return key !== null && weekSet.has(key) && Number(t.minutes) > 0;
  });

  const matchedFocusByBlockId = new Map<string, number>();
  let standaloneFocusMinutes = 0;

  for (const tree of weekTrees) {
    const treeMins = Math.max(0, Number(tree.minutes) || 0);
    const treeDate = toLocalDateKeyFromIso(tree.plantedAt);
    const treeNormTitle = normalizeTaskTitle(tree.title);

    // 1. Exact sourceBlockId match
    let matchedBlock = tree.sourceBlockId
      ? completedStudyBlocks.find((b) => b.id === tree.sourceBlockId)
      : undefined;

    // 2. Fallback: same day + same normalized title (covers legacy trees & tick-first-then-Focus)
    if (!matchedBlock && treeDate && treeNormTitle) {
      matchedBlock = completedStudyBlocks.find(
        (b) => b.date === treeDate && normalizeTaskTitle(b.title) === treeNormTitle
      );
    }

    if (matchedBlock) {
      matchedFocusByBlockId.set(
        matchedBlock.id,
        (matchedFocusByBlockId.get(matchedBlock.id) ?? 0) + treeMins
      );
    } else {
      standaloneFocusMinutes += treeMins;
    }
  }

  let totalMinutes = standaloneFocusMinutes;
  for (const b of completedStudyBlocks) {
    const blockMins = Math.max(0, Number(b.durationMinutes) || 0);
    const focusMins = matchedFocusByBlockId.get(b.id) ?? 0;
    totalMinutes += Math.max(blockMins, focusMins);
  }

  return totalMinutes;
}

/**
 * Computes strictly real, privacy-safe weekly story metrics.
 * NEVER includes task titles, schedules, subject names, roadmap names, or email addresses.
 */
export function computeWeeklyStoryStats(params: {
  blocks: TimelineBlock[];
  roadmaps: Roadmap[];
  studyPacks: StudyPack[];
  gardenTrees: FocusGardenTree[];
  profile: UserLifestyleProfile;
  weekDates: string[];
}): WeeklyStoryStats {
  const { blocks, roadmaps, studyPacks, gardenTrees, profile, weekDates } = params;
  const weekSet = new Set(weekDates);
  const weekStart = weekDates[0] ?? '';
  const weekEnd = weekDates[weekDates.length - 1] ?? weekStart;
  const weekRangeLabel =
    weekStart && weekEnd
      ? `${formatShortDateVi(weekStart)} – ${formatShortDateVi(weekEnd)}`
      : 'Tuần này';

  // 1. Companion pet (exact species + exact growth stage 1/2/3)
  const pet = normalizeCompanionPetSettings(profile.companionPet);
  const growth = getPetGrowthStage(pet.feedCount ?? 0);

  // 2. Deduplicated real study minutes this week
  const studyMinutes = computeDeduplicatedWeeklyStudyMinutes(blocks, gardenTrees, weekDates);

  // 3. Real mastered SM-2 flashcards (deduplicated across Study Packs & Roadmap lessons)
  const cardById = new Map<string, ActiveRecallCard>();
  for (const pack of studyPacks) {
    for (const card of pack.flashcards ?? []) {
      if (card?.id) cardById.set(card.id, card);
    }
  }
  for (const rm of roadmaps) {
    for (const ms of rm.milestones ?? []) {
      for (const ls of ms.lessons ?? []) {
        for (const card of ls.recallCards ?? []) {
          if (card?.id && !cardById.has(card.id)) {
            cardById.set(card.id, card);
          }
        }
      }
    }
  }

  let masteredThisWeekCount = 0;
  let masteredTotalCount = 0;
  for (const card of cardById.values()) {
    if (!isFlashcardMastered(card)) continue;
    masteredTotalCount += 1;
    const reviewedKey = toLocalDateKeyFromIso(card.srs?.lastReviewedAt);
    if (reviewedKey && weekSet.has(reviewedKey)) {
      masteredThisWeekCount += 1;
    }
  }

  const hasWeeklyActivity = studyMinutes > 0 || masteredThisWeekCount > 0;

  // Clarify explicitly whether the mastered count is from this week or all-time total; never boast 0!
  let masteredDisplayCount = 0;
  let masteredScopeLabel = 'THẺ ĐÃ THUỘC TUẦN NÀY';
  let masteredScopeSubtext = MASTERED_CARD_RULE_FRIENDLY;

  if (masteredThisWeekCount > 0) {
    masteredDisplayCount = masteredThisWeekCount;
    masteredScopeLabel = 'THẺ ĐÃ THUỘC TUẦN NÀY';
    masteredScopeSubtext = MASTERED_CARD_RULE_FRIENDLY;
  } else if (masteredTotalCount > 0 && hasWeeklyActivity) {
    masteredDisplayCount = masteredTotalCount;
    masteredScopeLabel = 'TỔNG THẺ ĐÃ THUỘC (TỪ TRƯỚC ĐẾN NAY)';
    masteredScopeSubtext = MASTERED_CARD_RULE_FRIENDLY;
  }

  return {
    weekStart,
    weekEnd,
    weekRangeLabel,
    petId: pet.petId,
    petName: pet.customName || 'Mèo Cam',
    petStage: growth.stage,
    petStageLabel: growth.label,
    petFeedCount: growth.feedCount,
    studyMinutes,
    studyTimeLabel: studyMinutes > 0 ? formatDurationVi(studyMinutes) : '',
    masteredThisWeekCount,
    masteredTotalCount,
    masteredDisplayCount,
    masteredScopeLabel,
    masteredScopeSubtext,
    hasWeeklyActivity,
    encouragementHeadline: 'Tuần mới nhẹ nhàng bắt đầu',
    encouragementBody: `${pet.customName || 'Mèo Cam'} đang chờ bạn mở một phiên tập trung ngắn hoặc ôn vài thẻ đầu tiên. Đi chậm cũng được, miễn là bắt đầu.`,
    masteredRuleFriendly: MASTERED_CARD_RULE_FRIENDLY,
    masteredRuleTechnical: MASTERED_CARD_RULE_TECHNICAL,
    watermark: 'pathflower.vercel.app',
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws the exact PathFlow Island Pet vector (matching IslandPetAvatar.tsx 1:1)
 * onto a Canvas 2D context at center (cx, cy) with scale factor `unitScale`.
 */
function drawIslandPetOnCanvas(
  ctx: CanvasRenderingContext2D,
  petId: IslandPetId,
  stage: PetGrowthStage,
  cx: number,
  cy: number,
  unitScale: number
) {
  const stageScale = stage === 1 ? 0.88 : stage === 2 ? 1.0 : 1.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(unitScale * stageScale, unitScale * stageScale);

  if (stage === 3) {
    ctx.beginPath();
    ctx.arc(0, -4, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(0, 4, 9, 3, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fill();

  if (petId === 'lofi-cat') {
    ctx.beginPath();
    ctx.ellipse(0, -3, 8, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fb923c';
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-6, -7);
    ctx.lineTo(-5, -13);
    ctx.lineTo(-1, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -7);
    ctx.lineTo(5, -13);
    ctx.lineTo(1, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(-2.5, -4, 1.15, 0, Math.PI * 2);
    ctx.arc(2.5, -4, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7, -2);
    ctx.quadraticCurveTo(12, -6, 10, -10);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (stage >= 2) {
      drawRoundedRect(ctx, -5.5, 0.2, 11, 2.4, 1.2);
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(3, 1.6);
      ctx.lineTo(5.2, 4.5);
      ctx.lineTo(2.2, 4.3);
      ctx.closePath();
      ctx.fillStyle = '#dc2626';
      ctx.fill();
    }
    if (stage === 3) {
      ctx.beginPath();
      ctx.moveTo(-3.2, -9.5);
      ctx.lineTo(-2, -12.8);
      ctx.lineTo(0, -10.8);
      ctx.lineTo(2, -12.8);
      ctx.lineTo(3.2, -9.5);
      ctx.closePath();
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 0.4;
      ctx.stroke();
    }
  } else if (petId === 'matcha-fox') {
    ctx.beginPath();
    ctx.ellipse(0, -3, 8.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ea8a48';
    ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(-7, -13);
    ctx.lineTo(-1, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.lineTo(7, -13);
    ctx.lineTo(1, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -1, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff7ed';
    ctx.fill();
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(-2.5, -4, 1.15, 0, Math.PI * 2);
    ctx.arc(2.5, -4, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -10, 3, 1.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    if (stage >= 2) {
      ctx.save();
      ctx.translate(3.2, -10.8);
      ctx.rotate((-24 * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.4, 1.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#16a34a';
      ctx.fill();
      ctx.restore();
    }
    if (stage === 3) {
      ctx.beginPath();
      ctx.arc(-3, -10.5, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 0.4;
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(0, -5, 7, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6366f1';
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(-2.6, -7, 2.4, 0, Math.PI * 2);
    ctx.arc(2.6, -7, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(-2.6, -7, 1, 0, Math.PI * 2);
    ctx.arc(2.6, -7, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(-1.8, -3);
    ctx.lineTo(1.8, -3);
    ctx.closePath();
    ctx.fill();
    if (stage >= 2) {
      ctx.strokeStyle = '#e0e7ff';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(-2.6, -7, 2.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2.6, -7, 2.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.1, -7);
      ctx.lineTo(0.1, -7);
      ctx.stroke();
    }
    if (stage === 3) {
      ctx.beginPath();
      ctx.moveTo(0, -15.5);
      ctx.lineTo(4.8, -13.4);
      ctx.lineTo(0, -11.5);
      ctx.lineTo(-4.8, -13.4);
      ctx.closePath();
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 0.4;
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Renders the privacy-safe 9:16 (1080x1920) PathFlow Weekly Story Card onto a Canvas.
 */
export function renderWeeklyStoryCanvas(stats: WeeklyStoryStats): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WEEKLY_CARD_WIDTH;
  canvas.height = WEEKLY_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const W = WEEKLY_CARD_WIDTH;
  const H = WEEKLY_CARD_HEIGHT;

  // Deep Obsidian-Indigo-Emerald backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#090d1a');
  bg.addColorStop(0.52, '#131836');
  bg.addColorStop(1, '#071a19');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft ambient aurora blobs
  const glow1 = ctx.createRadialGradient(840, 290, 20, 840, 290, 480);
  glow1.addColorStop(0, 'rgba(99, 102, 241, 0.34)');
  glow1.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(220, 1480, 20, 220, 1480, 480);
  glow2.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
  glow2.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // Top header pill
  ctx.textAlign = 'center';
  drawRoundedRect(ctx, 290, 140, 500, 64, 32);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#a5b4fc';
  ctx.font = '700 26px Inter, system-ui, sans-serif';
  ctx.fillText('PATHFLOW AI · THẺ TUẦN 9:16', W / 2, 182);

  // Week range title
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 58px Inter, system-ui, sans-serif';
  ctx.fillText(stats.weekRangeLabel, W / 2, 290);

  // Pet hero medallion
  const petCenterY = 590;
  const petHalo = ctx.createRadialGradient(W / 2, petCenterY - 20, 30, W / 2, petCenterY - 20, 250);
  petHalo.addColorStop(0, 'rgba(52, 211, 153, 0.24)');
  petHalo.addColorStop(0.65, 'rgba(99, 102, 241, 0.14)');
  petHalo.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = petHalo;
  ctx.beginPath();
  ctx.arc(W / 2, petCenterY - 20, 250, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedRect(ctx, 180, 360, 720, 440, 44);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawIslandPetOnCanvas(ctx, stats.petId, stats.petStage, W / 2, 575, 11.5);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 42px Inter, system-ui, sans-serif';
  ctx.fillText(stats.petName, W / 2, 700);

  const stagePillText = `Cấp ${stats.petStage} · ${stats.petStageLabel}`;
  drawRoundedRect(ctx, 355, 724, 370, 52, 26);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 26px Inter, system-ui, sans-serif';
  ctx.fillText(stagePillText, W / 2, 759);

  // Main body: show ONLY non-zero real metrics; never boast 0!
  if (stats.hasWeeklyActivity) {
    const showHours = stats.studyMinutes > 0;
    const showMastered = stats.masteredDisplayCount > 0;

    if (showHours && showMastered) {
      // Both stats > 0: 2 stacked glass cards
      drawRoundedRect(ctx, 96, 860, 888, 280, 36);
      ctx.fillStyle = 'rgba(99, 102, 241, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.32)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#c7d2fe';
      ctx.font = '700 28px Inter, system-ui, sans-serif';
      ctx.fillText('GIỜ HỌC TUẦN NÀY', W / 2, 932);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 84px Inter, system-ui, sans-serif';
      ctx.fillText(stats.studyTimeLabel, W / 2, 1042);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '500 24px Inter, system-ui, sans-serif';
      ctx.fillText('Tính từ các phiên tập trung & việc học đã hoàn thành', W / 2, 1100);

      drawRoundedRect(ctx, 96, 1180, 888, 310, 36);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.34)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#6ee7b7';
      ctx.font = '700 26px Inter, system-ui, sans-serif';
      ctx.fillText(stats.masteredScopeLabel, W / 2, 1250);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 84px Inter, system-ui, sans-serif';
      ctx.fillText(`${stats.masteredDisplayCount} thẻ`, W / 2, 1358);

      ctx.fillStyle = '#d4d4d8';
      ctx.font = '500 24px Inter, system-ui, sans-serif';
      const ruleLines = wrapCanvasText(ctx, stats.masteredRuleFriendly, 780);
      ruleLines.slice(0, 2).forEach((line, i) => {
        ctx.fillText(line, W / 2, 1420 + i * 34);
      });
    } else if (showHours) {
      // Only study hours > 0 (0 mastered cards -> NEVER show 0!)
      drawRoundedRect(ctx, 96, 920, 888, 360, 40);
      ctx.fillStyle = 'rgba(99, 102, 241, 0.15)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.34)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#c7d2fe';
      ctx.font = '700 30px Inter, system-ui, sans-serif';
      ctx.fillText('GIỜ HỌC TUẦN NÀY', W / 2, 1006);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 104px Inter, system-ui, sans-serif';
      ctx.fillText(stats.studyTimeLabel, W / 2, 1140);

      ctx.fillStyle = '#d4d4d8';
      ctx.font = '500 26px Inter, system-ui, sans-serif';
      ctx.fillText('Tính từ các phiên tập trung & việc học đã hoàn thành', W / 2, 1222);

      // Soft non-zero encouragement pill
      drawRoundedRect(ctx, 136, 1340, 808, 120, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e4e4e7';
      ctx.font = '500 26px Inter, system-ui, sans-serif';
      ctx.fillText('Giữ nhịp học đều đặn mỗi ngày — đi chậm mà chắc!', W / 2, 1410);
    } else if (showMastered) {
      // Only mastered cards > 0 (0 timed study hours -> NEVER show 0!)
      drawRoundedRect(ctx, 96, 920, 888, 380, 40);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.36)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#6ee7b7';
      ctx.font = '700 28px Inter, system-ui, sans-serif';
      ctx.fillText(stats.masteredScopeLabel, W / 2, 1006);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 104px Inter, system-ui, sans-serif';
      ctx.fillText(`${stats.masteredDisplayCount} thẻ`, W / 2, 1138);

      ctx.fillStyle = '#d4d4d8';
      ctx.font = '500 26px Inter, system-ui, sans-serif';
      const ruleLines = wrapCanvasText(ctx, stats.masteredRuleFriendly, 780);
      ruleLines.slice(0, 2).forEach((line, i) => {
        ctx.fillText(line, W / 2, 1216 + i * 36);
      });
    }
  } else {
    // Empty week -> Warm encouragement, NEVER boast zeros!
    drawRoundedRect(ctx, 96, 880, 888, 540, 40);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#a5b4fc';
    ctx.font = '700 28px Inter, system-ui, sans-serif';
    ctx.fillText('NHẮN NHỦ NHẸ TỪ BẠN ĐỒNG HÀNH', W / 2, 972);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 54px Inter, system-ui, sans-serif';
    ctx.fillText(stats.encouragementHeadline, W / 2, 1068);

    ctx.fillStyle = '#e4e4e7';
    ctx.font = '500 34px Inter, system-ui, sans-serif';
    const bodyLines = wrapCanvasText(ctx, stats.encouragementBody, 760);
    bodyLines.slice(0, 4).forEach((line, idx) => {
      ctx.fillText(line, W / 2, 1166 + idx * 52);
    });
  }

  // Footer watermark (strictly no email / no task / no subject)
  drawRoundedRect(ctx, 96, 1650, 888, 150, 32);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px Inter, system-ui, sans-serif';
  ctx.fillText('PathFlow AI · Học đều, sống thoáng', W / 2, 1712);

  ctx.fillStyle = '#34d399';
  ctx.font = '700 30px Inter, system-ui, sans-serif';
  ctx.fillText(stats.watermark, W / 2, 1766);

  ctx.textAlign = 'start';
  return canvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Không thể xuất ảnh PNG từ Canvas.'));
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const [, base64] = dataUrl.split(',');
      const bin = atob(base64 || '');
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      resolve(new Blob([bytes], { type: 'image/png' }));
    } catch (err) {
      reject(err);
    }
  });
}

export async function downloadWeeklyStoryPng(
  canvas: HTMLCanvasElement,
  filename: string
): Promise<void> {
  const blob = await canvasToPngBlob(canvas);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export type WeeklyShareResult =
  | { status: 'shared' }
  | { status: 'cancelled' }
  | { status: 'downloaded_fallback' };

/**
 * Shares the 9:16 PNG via native mobile Web Share API when supported.
 * Cancelling the native share sheet (AbortError) returns { status: 'cancelled' } silently with NO error.
 * Falls back to direct PNG download on desktop / browsers without file sharing.
 */
export async function shareWeeklyStoryCard(params: {
  canvas: HTMLCanvasElement;
  filename: string;
  title?: string;
  text?: string;
  nav?: Pick<Navigator, 'share' | 'canShare'>;
}): Promise<WeeklyShareResult> {
  const {
    canvas,
    filename,
    title = 'Thẻ tuần PathFlow AI',
    text = 'Nhịp học tuần này cùng PathFlow AI — pathflower.vercel.app',
  } = params;
  const nav = params.nav ?? (typeof navigator !== 'undefined' ? navigator : undefined);

  const blob = await canvasToPngBlob(canvas);
  const file =
    typeof File !== 'undefined'
      ? new File([blob], filename, { type: 'image/png' })
      : null;

  if (nav && typeof nav.share === 'function') {
    const canShareFile =
      Boolean(file) &&
      (typeof nav.canShare !== 'function' || nav.canShare({ files: [file!] }));

    if (canShareFile && file) {
      try {
        await nav.share({
          files: [file],
          title,
          text,
        });
        return { status: 'shared' };
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return { status: 'cancelled' };
        }
        // Any non-abort share error falls back cleanly to downloading the PNG
      }
    }
  }

  await downloadWeeklyStoryPng(canvas, filename);
  return { status: 'downloaded_fallback' };
}
