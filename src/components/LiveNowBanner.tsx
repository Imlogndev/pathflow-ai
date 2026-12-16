import React, { useEffect, useState } from 'react';
import { Play, Clock, Mic, Sparkles } from 'lucide-react';
import { TimelineBlock } from '../types';
import { formatMinutesToTime, getTodayKey } from '../utils/date';

interface LiveNowBannerProps {
  blocks: TimelineBlock[];
  onOpenSanctuary: (taskTitle?: string, minutes?: number) => void;
  onOpenVoiceReplanner: () => void;
}

export const LiveNowBanner: React.FC<LiveNowBannerProps> = ({
  blocks,
  onOpenSanctuary,
  onOpenVoiceReplanner,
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
    <section className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-r from-zinc-900 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 shadow-lg shadow-indigo-500/10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0 flex-1">
          {activeBlock ? (
            <>
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>
                  ĐANG DIỄN RA · {formatMinutesToTime(activeBlock.startMinute)}–
                  {formatMinutesToTime(
                    activeBlock.startMinute + activeBlock.durationMinutes
                  )}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold truncate">
                {activeBlock.title}
              </h2>
              <div className="max-w-md h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${activePercent}%` }}
                />
              </div>
            </>
          ) : nextBlock ? (
            <>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  CÒN {nextBlock.startMinute - nowMinutes} PHÚT NỮA (
                  {formatMinutesToTime(nextBlock.startMinute)})
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold truncate">
                Sắp tới: {nextBlock.title}
              </h2>
              <p className="text-xs text-zinc-300">
                Chuẩn bị nước uống, tắt thông báo điện thoại và bật nhạc nền Focus nhé!
              </p>
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>KHÔNG GIAN TẬP TRUNG ĐẮM CHÌM</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold">
                Hôm nay đã gọn gàng — sẵn sàng cho 1 phiên Flow hoặc thư giãn?
              </h2>
              <p className="text-xs text-zinc-300">
                Bật Phòng Focus Đắm Chìm kèm nhạc mưa rơi / Brown Noise hoặc nói 1 câu để AI sắp lại lịch.
              </p>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenVoiceReplanner}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/15 text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <Mic className="w-3.5 h-3.5 text-amber-300" />
            <span>AI Đổi lịch (Giọng nói)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenSanctuary(
                activeBlock?.title || nextBlock?.title,
                activeBlock?.durationMinutes || nextBlock?.durationMinutes || 50
              )
            }
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-500 hover:bg-indigo-400 text-white shadow-md shadow-indigo-500/30 inline-flex items-center gap-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Phòng Focus Đắm Chìm</span>
          </button>
        </div>
      </div>
    </section>
  );
};
