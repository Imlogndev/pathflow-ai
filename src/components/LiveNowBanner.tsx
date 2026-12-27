import React, { useEffect, useState } from 'react';
import { Play, Clock, Mic, Sparkles, Brain, CheckCircle2, TrendingUp } from 'lucide-react';
import { TimelineBlock } from '../types';
import { formatDurationVi, formatMinutesToTime, getTodayKey } from '../utils/date';

interface LiveNowBannerProps {
  blocks: TimelineBlock[];
  onOpenSanctuary: (taskTitle?: string, minutes?: number) => void;
  onOpenVoiceReplanner: () => void;
  completedToday?: number;
  totalToday?: number;
  totalTodayMinutes?: number;
  roadmapPercent?: number;
  dueFlashcardsCount?: number;
  onOpenSrsReview?: () => void;
}

export const LiveNowBanner: React.FC<LiveNowBannerProps> = ({
  blocks,
  onOpenSanctuary,
  onOpenVoiceReplanner,
  completedToday = 0,
  totalToday = 0,
  totalTodayMinutes = 0,
  roadmapPercent = 0,
  dueFlashcardsCount = 0,
  onOpenSrsReview,
}) => {
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  const today = getTodayKey();
  const todayBlocks = blocks
    .filter((b) => b.date === today && !b.completed)
    .sort((a, b) => a.startMinute - b.startMinute);

  const activeBlock = todayBlocks.find(
    (b) =>
      nowMinutes >= b.startMinute &&
      nowMinutes < b.startMinute + b.durationMinutes
  );
  const nextBlock = !activeBlock
    ? todayBlocks.find((b) => b.startMinute > nowMinutes)
    : null;

  const activePercent = activeBlock
    ? Math.min(
        100,
        Math.max(
          5,
          Math.round(
            ((nowMinutes - activeBlock.startMinute) / activeBlock.durationMinutes) * 100
          )
        )
      )
    : 0;

  return (
    <section className="pf-live-banner relative h-full overflow-hidden rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-slate-950 via-indigo-950 to-zinc-900 text-white p-5 sm:p-6 shadow-lg shadow-indigo-500/10 flex flex-col justify-between gap-5">
      {/* Soft ambient aurora glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-indigo-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-10 w-48 h-48 rounded-full bg-emerald-500/15 blur-3xl"
      />

      <div className="relative space-y-2.5">
        {activeBlock ? (
          <>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[11px] font-semibold text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>
                ĐANG DIỄN RA · {formatMinutesToTime(activeBlock.startMinute)}–
                {formatMinutesToTime(
                  activeBlock.startMinute + activeBlock.durationMinutes
                )}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight leading-snug">
              {activeBlock.title}
            </h2>
            <div className="max-w-md h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-[width] duration-500"
                style={{ width: `${activePercent}%` }}
              />
            </div>
          </>
        ) : nextBlock ? (
          <>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/25 text-[11px] font-semibold text-indigo-200">
              <Clock className="w-3.5 h-3.5" />
              <span>
                CÒN {nextBlock.startMinute - nowMinutes} PHÚT NỮA (
                {formatMinutesToTime(nextBlock.startMinute)})
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight leading-snug">
              Sắp tới: {nextBlock.title}
            </h2>
            <p className="text-xs text-slate-300 max-w-lg leading-relaxed">
              Chuẩn bị nước uống, bật nhạc nền Focus Sanctuary và bắt đầu đúng nhịp sinh học để đạt trạng thái Flow sâu.
            </p>
          </>
        ) : (
          <>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/25 text-[11px] font-semibold text-amber-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>KHÔNG GIAN TẬP TRUNG ĐẮM CHÌM</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight leading-snug">
              Hôm nay đã gọn gàng — sẵn sàng cho 1 phiên Flow hoặc thư giãn?
            </h2>
            <p className="text-xs text-slate-300 max-w-lg leading-relaxed">
              Bật Phòng Focus Đắm Chìm kèm âm thanh mưa rơi / Brown Noise để trồng thêm cây trên Đảo Năng Lượng, hoặc nói 1 câu để AI sắp lại lịch.
            </p>
          </>
        )}
      </div>

      {/* Bottom: Compact Live Pulse Stats + Dual Action Buttons */}
      <div className="relative space-y-3.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/8 border border-white/10 text-slate-200 tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Hôm nay: <strong>{completedToday}/{totalToday}</strong> việc
              {totalTodayMinutes > 0 ? ` (${formatDurationVi(totalTodayMinutes)})` : ''}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/8 border border-white/10 text-slate-200 tabular-nums">
            <TrendingUp className="w-3.5 h-3.5 text-indigo-300" />
            <span>
              Lộ trình: <strong>{roadmapPercent}%</strong>
            </span>
          </span>
          {onOpenSrsReview && (
            <button
              type="button"
              onClick={onOpenSrsReview}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/25 text-violet-200 transition-colors"
            >
              <Brain className="w-3.5 h-3.5" />
              <span>
                Ôn SM-2{dueFlashcardsCount > 0 ? ` (${dueFlashcardsCount})` : ''}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onOpenSanctuary(
                activeBlock?.title || nextBlock?.title,
                activeBlock?.durationMinutes || nextBlock?.durationMinutes || 50
              )
            }
            className="pf-cta-lift pf-pressable px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-500 hover:bg-indigo-400 text-white shadow-md shadow-indigo-500/30 inline-flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Phòng Focus Đắm Chìm</span>
          </button>
          <button
            type="button"
            onClick={onOpenVoiceReplanner}
            className="pf-pressable px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/15 text-white inline-flex items-center gap-1.5"
          >
            <Mic className="w-3.5 h-3.5 text-amber-300" />
            <span>AI Đổi lịch (Giọng nói)</span>
          </button>
        </div>
      </div>
    </section>
  );
};
