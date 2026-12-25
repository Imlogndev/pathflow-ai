import React, { useMemo, useState } from 'react';
import { BookOpen, Clock, Download, Info, Share2, Sparkles } from 'lucide-react';
import { Roadmap, TimelineBlock, UserAccount, UserLifestyleProfile } from '../types';
import { getWeekDates } from '../utils/date';
import { loadFocusGarden } from '../utils/focusGarden';
import { loadStudyPacks } from '../services/studyStudioService';
import {
  computeWeeklyStoryStats,
  downloadWeeklyStoryPng,
  renderWeeklyStoryCanvas,
  shareWeeklyStoryCard,
} from '../utils/weeklyStoryCard';
import { IslandPetAvatar } from './IslandPetAvatar';
import { Modal } from './Modal';

interface WeeklyWrappedModalProps {
  open: boolean;
  onClose: () => void;
  account: UserAccount;
  profile: UserLifestyleProfile;
  blocks: TimelineBlock[];
  roadmaps?: Roadmap[];
  selectedDate: string;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const WeeklyWrappedModal: React.FC<WeeklyWrappedModalProps> = ({
  open,
  onClose,
  account,
  profile,
  blocks,
  roadmaps = [],
  selectedDate,
  onNotify,
}) => {
  const [busyAction, setBusyAction] = useState<'download' | 'share' | null>(null);

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  const stats = useMemo(() => {
    const studyPacks = loadStudyPacks(account.id);
    const gardenTrees = loadFocusGarden(account.id);
    return computeWeeklyStoryStats({
      blocks,
      roadmaps,
      studyPacks,
      gardenTrees,
      profile,
      weekDates,
    });
  }, [account.id, blocks, roadmaps, profile, weekDates]);

  const filename = `pathflow-weekly-9x16-${stats.weekStart || selectedDate}.png`;

  const handleDownload = async () => {
    if (busyAction) return;
    setBusyAction('download');
    try {
      const canvas = renderWeeklyStoryCanvas(stats);
      await downloadWeeklyStoryPng(canvas, filename);
      onNotify('Đã tải ảnh Thẻ tuần 9:16 (1080×1920) về máy!');
    } catch {
      onNotify('Không thể tạo ảnh lúc này, bạn thử lại nhé.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    if (busyAction) return;
    setBusyAction('share');
    try {
      const canvas = renderWeeklyStoryCanvas(stats);
      const result = await shareWeeklyStoryCard({
        canvas,
        filename,
        title: `Thẻ tuần PathFlow (${stats.weekRangeLabel})`,
        text: stats.hasWeeklyActivity
          ? `Tuần này cùng ${stats.petName} (Cấp ${stats.petStage}) trên PathFlow AI — pathflower.vercel.app`
          : `Bắt đầu tuần mới cùng ${stats.petName} trên PathFlow AI — pathflower.vercel.app`,
      });
      if (result.status === 'shared') {
        onNotify('Đã chia sẻ Thẻ tuần 9:16!');
      } else if (result.status === 'downloaded_fallback') {
        onNotify('Đã tải ảnh PNG 9:16 (trình duyệt này chưa hỗ trợ chia sẻ file trực tiếp).');
      }
      // result.status === 'cancelled' -> user dismissed share sheet: stay completely silent, NO error!
    } catch {
      onNotify('Không thể chia sẻ ảnh lúc này, bạn hãy dùng nút Tải ảnh nhé.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thẻ tuần 9:16 · Weekly Wrapped"
      subtitle={stats.weekRangeLabel}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {/* 9:16 Story Preview Frame (privacy-safe: zero tasks, schedules, subjects, or email) */}
        <div
          data-testid="weekly-story-card-preview"
          className="mx-auto w-full max-w-[300px] aspect-[9/16] rounded-3xl p-5 bg-gradient-to-b from-[#090d1a] via-[#131836] to-[#071a19] text-white border border-indigo-400/30 shadow-2xl flex flex-col justify-between relative overflow-hidden"
        >
          {/* Ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-indigo-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-14 -left-12 w-44 h-44 rounded-full bg-emerald-500/20 blur-3xl"
          />

          {/* Top header */}
          <div className="relative text-center space-y-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold tracking-wider text-indigo-200 uppercase">
              <Sparkles className="w-3 h-3" />
              PathFlow AI · 9:16
            </span>
            <h3 className="text-base font-extrabold tracking-tight">{stats.weekRangeLabel}</h3>
          </div>

          {/* Hero Companion Pet at real growth stage */}
          <div className="relative rounded-2xl bg-white/[0.06] border border-white/15 py-3.5 px-3 flex flex-col items-center text-center">
            <IslandPetAvatar
              petId={stats.petId}
              stage={stats.petStage}
              size={84}
              animate={false}
            />
            <p className="text-sm font-bold mt-1">{stats.petName}</p>
            <span className="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
              Cấp {stats.petStage} · {stats.petStageLabel}
            </span>
          </div>

          {/* Real Weekly Stats (only non-zero metrics shown) OR Empty-Week Encouragement */}
          {stats.hasWeeklyActivity ? (
            <div className="relative space-y-2.5">
              {stats.studyMinutes > 0 && (
                <div className="rounded-2xl bg-indigo-500/15 border border-indigo-400/30 px-3.5 py-3 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200 flex items-center justify-center gap-1">
                    <Clock className="w-3 h-3" />
                    Giờ học tuần này
                  </p>
                  <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                    {stats.studyTimeLabel}
                  </p>
                </div>
              )}

              {stats.masteredDisplayCount > 0 && (
                <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-3 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200 flex items-center justify-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    {stats.masteredScopeLabel}
                  </p>
                  <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                    {stats.masteredDisplayCount} thẻ
                  </p>
                  <p className="text-[10px] text-emerald-100/80 mt-1 leading-snug">
                    {stats.masteredRuleFriendly}
                  </p>
                </div>
              )}

              {stats.studyMinutes > 0 && stats.masteredDisplayCount === 0 && (
                <p className="text-[11px] text-center text-zinc-200/90 px-2">
                  Giữ nhịp học đều đặn mỗi ngày — đi chậm mà chắc!
                </p>
              )}
            </div>
          ) : (
            <div
              data-testid="weekly-story-empty-encouragement"
              className="relative rounded-2xl bg-white/[0.07] border border-indigo-400/30 px-4 py-4 text-center space-y-1.5"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                Nhắn nhủ từ bạn đồng hành
              </p>
              <p className="text-sm font-bold text-white">{stats.encouragementHeadline}</p>
              <p className="text-[11px] leading-relaxed text-zinc-200">
                {stats.encouragementBody}
              </p>
            </div>
          )}

          {/* Watermark footer */}
          <div className="relative rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2 text-center">
            <p className="text-[11px] font-semibold text-white">PathFlow AI · Học đều, sống thoáng</p>
            <p className="text-[10px] font-bold text-emerald-300">{stats.watermark}</p>
          </div>
        </div>

        {/* Technical SM-2 definition & privacy note (below preview, NOT on the card) */}
        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 px-3 py-2.5 text-[11px] text-zinc-600 dark:text-zinc-400 space-y-1">
          <p className="flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-indigo-500" />
            <span>{stats.masteredRuleTechnical}</span>
          </p>
          <p className="pl-5 text-zinc-500 dark:text-zinc-500">
            Thẻ chỉ hiển thị thú nuôi, giờ học và số thẻ đã thuộc — không chứa tên việc, lịch, tên môn hay email.
          </p>
        </div>

        {/* Actions: Share (mobile native + fallback) & Download PNG */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleShare()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            <Share2 className="w-4 h-4" />
            {busyAction === 'share' ? 'Đang mở...' : 'Chia sẻ 9:16'}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleDownload()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-60 text-zinc-800 dark:text-zinc-100 text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            {busyAction === 'download' ? 'Đang xuất...' : 'Tải ảnh PNG'}
          </button>
        </div>
      </div>
    </Modal>
  );
};
