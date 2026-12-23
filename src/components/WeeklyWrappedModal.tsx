import React, { useMemo } from 'react';
import { Download, Sparkles, Brain, Heart, Briefcase, BookOpen } from 'lucide-react';
import { TimelineBlock, UserAccount, UserLifestyleProfile } from '../types';
import { formatDurationVi, formatShortDateVi, getWeekDates } from '../utils/date';
import { getTotalShields, loadStreakFreezeState } from '../utils/streakFreeze';
import { calculatePillarBreakdown } from '../utils/scheduler';
import { getStudyProtocolMeta } from '../data/scienceMethods';
import { Modal } from './Modal';

interface WeeklyWrappedModalProps {
  open: boolean;
  onClose: () => void;
  account: UserAccount;
  profile: UserLifestyleProfile;
  blocks: TimelineBlock[];
  selectedDate: string;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const WeeklyWrappedModal: React.FC<WeeklyWrappedModalProps> = ({
  open,
  onClose,
  account,
  profile,
  blocks,
  selectedDate,
  onNotify,
}) => {
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const weekSet = useMemo(() => new Set(weekDates), [weekDates]);
  const weekBlocks = useMemo(
    () => blocks.filter((b) => weekSet.has(b.date)),
    [blocks, weekSet]
  );
  const breakdown = useMemo(
    () => calculatePillarBreakdown(blocks, weekDates, profile),
    [blocks, weekDates, profile]
  );

  const protocol = getStudyProtocolMeta(profile.studyMethod);
  const socialCount = weekBlocks.filter((b) => b.category === 'social').length;
  const srsCount = weekBlocks.filter((b) => b.scienceTag?.includes('Spaced')).length;
  const completedCount = weekBlocks.filter((b) => b.completed).length;

  const badgeTitle =
    breakdown.balanceScore >= 85
      ? 'Bậc thầy Cân bằng 4 Trụ cột'
      : breakdown.balanceScore >= 70
      ? 'Nhịp học & sống bền vững'
      : 'Đang tối ưu hóa năng lượng';

  const handleDownloadStoryPng = (aspect: 'feed' | 'story916' = 'story916') => {
    const isVerticalStory = aspect === 'story916';
    const W = 1080;
    const H = isVerticalStory ? 1920 : 1350;
    const yOffset = isVerticalStory ? 180 : 0;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#09090b');
    bg.addColorStop(0.5, '#1e1b4b');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative glow circles
    const glow1 = ctx.createRadialGradient(880, 220 + yOffset * 0.4, 20, 880, 220 + yOffset * 0.4, 420);
    glow1.addColorStop(0, 'rgba(99, 102, 241, 0.38)');
    glow1.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(200, H - 260, 20, 200, H - 260, 400);
    glow2.addColorStop(0, 'rgba(236, 72, 153, 0.28)');
    glow2.addColorStop(1, 'rgba(236, 72, 153, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // Header badge
    ctx.fillStyle = '#a5b4fc';
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    ctx.fillText('PATHFLOW AI · WEEKLY WRAPPED', 84, 110 + yOffset);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 58px Inter, system-ui, sans-serif';
    ctx.fillText(`Tuần của ${account.displayName}`, 84, 190 + yOffset);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '500 28px Inter, system-ui, sans-serif';
    ctx.fillText(
      `${formatShortDateVi(weekDates[0])} → ${formatShortDateVi(weekDates[6])} · ${protocol.shortLabel}`,
      84,
      244 + yOffset
    );

    // Score card box
    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    drawRoundedRect(84, 300 + yOffset, 912, 250, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#c7d2fe';
    ctx.font = '600 26px Inter, system-ui, sans-serif';
    ctx.fillText('ĐIỂM CÂN BẰNG 4 TRỤ CỘT', 130, 368 + yOffset);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 112px Inter, system-ui, sans-serif';
    ctx.fillText(`${breakdown.balanceScore}`, 130, 488 + yOffset);
    ctx.fillStyle = '#71717a';
    ctx.font = '600 44px Inter, system-ui, sans-serif';
    ctx.fillText('/100', 295, 484 + yOffset);

    ctx.fillStyle = '#34d399';
    ctx.font = '600 30px Inter, system-ui, sans-serif';
    ctx.fillText(badgeTitle, 450, 445 + yOffset);
    ctx.fillStyle = '#d4d4d8';
    ctx.font = '400 24px Inter, system-ui, sans-serif';
    ctx.fillText(`Quy tắc 70% · ${completedCount}/${weekBlocks.length} khung giờ hoàn thành`, 450, 492 + yOffset);

    // 4 Stat Tiles (2x2)
    const tiles = [
      {
        label: 'HỌC TẬP & PHÁT TRIỂN',
        value: formatDurationVi(breakdown.minutes.study),
        sub: `${srsCount} phiên Spaced +24h`,
        color: '#818cf8',
      },
      {
        label: 'CÔNG VIỆC & THU NHẬP',
        value: formatDurationVi(breakdown.minutes.income),
        sub: `${breakdown.shiftsScheduled} ca làm / phiên việc`,
        color: '#34d399',
      },
      {
        label: 'SINH HOẠT & ĐI CHƠI',
        value: formatDurationVi(breakdown.minutes.life),
        sub: `${socialCount} buổi hẹn hò / đi chơi`,
        color: '#f472b6',
      },
      {
        label: 'NGHỈ NGƠI PHỤC HỒI',
        value: formatDurationVi(breakdown.minutes.rest),
        sub: 'Power Nap 20p & Sleep Anchor',
        color: '#38bdf8',
      },
    ];

    tiles.forEach((tile, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 84 + col * 472;
      const y = 595 + yOffset + row * (isVerticalStory ? 280 : 255);

      drawRoundedRect(x, y, 440, isVerticalStory ? 245 : 225, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = tile.color;
      ctx.font = '700 22px Inter, system-ui, sans-serif';
      ctx.fillText(tile.label, x + 36, y + 60);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 54px Inter, system-ui, sans-serif';
      ctx.fillText(tile.value, x + 36, y + 140);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '500 23px Inter, system-ui, sans-serif';
      ctx.fillText(tile.sub, x + 36, y + 194);
    });

    if (isVerticalStory) {
      drawRoundedRect(84, 1380, 912, 160, 28);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
      ctx.stroke();

      ctx.fillStyle = '#6ee7b7';
      ctx.font = '700 24px Inter, system-ui, sans-serif';
      ctx.fillText('NHỊP HỌC & SỐNG KHOA HỌC', 128, 1440);
      ctx.fillStyle = '#f4f4f5';
      ctx.font = '500 26px Inter, system-ui, sans-serif';
      ctx.fillText('Học môn khó vào giờ đỉnh năng lượng · Đi chơi không áy náy', 128, 1495);
    }

    // Footer viral watermark
    const footerY = isVerticalStory ? 1620 : 1140;
    drawRoundedRect(84, footerY, 912, 130, 24);
    ctx.fillStyle = 'rgba(79, 70, 229, 0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    ctx.fillText('Lập lịch chuẩn khoa học · Vẫn đủ giờ đi chơi', 124, footerY + 55);
    ctx.fillStyle = '#a5b4fc';
    ctx.font = '700 26px Inter, system-ui, sans-serif';
    ctx.fillText('pathflower.vercel.app', 124, footerY + 100);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `pathflow-weekly-wrapped-${isVerticalStory ? '9x16-story' : '4x5'}-${weekDates[0]}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onNotify(
      isVerticalStory
        ? 'Đã tải ảnh Story dọc 9:16 (1080×1920) — đăng thẳng TikTok / Instagram / FB Story!'
        : 'Đã tải ảnh Feed 4:5 (1080×1350) — sẵn sàng đăng Threads / Facebook!'
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Weekly Wrapped · Tổng kết tuần của bạn"
      subtitle={`${formatShortDateVi(weekDates[0])} → ${formatShortDateVi(weekDates[6])}`}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Preview Card */}
        <div className="rounded-2xl p-5 bg-gradient-to-br from-zinc-950 via-indigo-950 to-slate-900 text-white border border-indigo-500/30 shadow-xl space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                PathFlow AI · Weekly Wrapped
              </p>
              <h3 className="text-lg font-bold mt-1">Tuần của {account.displayName}</h3>
              <p className="text-[11px] text-zinc-400">
                {formatShortDateVi(weekDates[0])} → {formatShortDateVi(weekDates[6])} · {protocol.shortLabel}
              </p>
            </div>
            <div className="text-right px-3 py-1.5 rounded-xl bg-white/10 border border-white/10">
              <p className="text-2xl font-bold tabular-nums leading-none">
                {breakdown.balanceScore}
                <span className="text-xs font-normal text-zinc-400">/100</span>
              </p>
              <p className="text-[10px] text-emerald-300 mt-1 font-medium">{badgeTitle}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-[10px] font-semibold text-indigo-300 flex items-center gap-1">
                <BookOpen className="w-3 h-3" /> HỌC TẬP
              </p>
              <p className="text-base font-bold mt-1">{formatDurationVi(breakdown.minutes.study)}</p>
              <p className="text-[10px] text-zinc-400 mt-0.5">{srsCount} phiên Spaced +24h</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-[10px] font-semibold text-emerald-300 flex items-center gap-1">
                <Briefcase className="w-3 h-3" /> CÔNG VIỆC
              </p>
              <p className="text-base font-bold mt-1">{formatDurationVi(breakdown.minutes.income)}</p>
              <p className="text-[10px] text-zinc-400 mt-0.5">{breakdown.shiftsScheduled} ca làm / phiên việc</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-[10px] font-semibold text-pink-300 flex items-center gap-1">
                <Heart className="w-3 h-3" /> ĐỜI SỐNG &amp; ĐI CHƠI
              </p>
              <p className="text-base font-bold mt-1">{formatDurationVi(breakdown.minutes.life)}</p>
              <p className="text-[10px] text-zinc-400 mt-0.5">{socialCount} buổi hẹn hò / đi chơi</p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-[10px] font-semibold text-sky-300 flex items-center gap-1">
                <Brain className="w-3 h-3" /> NGHỈ NGƠI
              </p>
              <p className="text-base font-bold mt-1">{formatDurationVi(breakdown.minutes.rest)}</p>
              <p className="text-[10px] text-zinc-400 mt-0.5">
                Power Nap 20p · 🛡️ {getTotalShields(loadStreakFreezeState(account.id))} Khiên giữ chuỗi
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-indigo-200">
            <span>Lập lịch chuẩn khoa học · Không toxic productivity</span>
            <span className="font-semibold text-white">pathflower.vercel.app</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => handleDownloadStoryPng('feed')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Feed 4:5 (1080×1350)</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadStoryPng('story916')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Story dọc 9:16 (1080×1920)</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
