import React, { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  Coffee,
  Users,
  Film,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { TimelineBlock } from '../types';
import {
  formatMinutesToTime,
  formatShortDateVi,
  parseTimeToMinutes,
} from '../utils/date';
import { insertHangoutAndReschedule } from '../utils/scheduler';
import { Modal } from './Modal';

interface HangoutModalProps {
  open: boolean;
  defaultDate: string;
  allBlocks: TimelineBlock[];
  onClose: () => void;
  onConfirm: (payload: {
    date: string;
    title: string;
    description?: string;
    startMinute: number;
    durationMinutes: number;
  }) => void;
}

const HANGOUT_PRESETS = [
  {
    label: 'Cà phê / Ăn uống bạn bè',
    title: 'Đi cà phê / ăn uống cùng bạn bè',
    start: 18 * 60 + 30,
    duration: 150,
    icon: Coffee,
  },
  {
    label: 'Hẹn hò người yêu',
    title: 'Hẹn hò cùng người yêu',
    start: 18 * 60,
    duration: 210,
    icon: Heart,
  },
  {
    label: 'Gia đình / Người thân thăm',
    title: 'Đón tiếp & ăn cơm cùng gia đình / người thân',
    start: 15 * 60,
    duration: 180,
    icon: Users,
  },
  {
    label: 'Xem phim / Giải trí / Chill',
    title: 'Đi chơi, xem phim & thư giãn',
    start: 19 * 60 + 30,
    duration: 150,
    icon: Film,
  },
];

const DURATION_OPTIONS = [90, 120, 150, 180, 240];

export const HangoutModal: React.FC<HangoutModalProps> = ({
  open,
  defaultDate,
  allBlocks,
  onClose,
  onConfirm,
}) => {
  const [date, setDate] = useState(defaultDate);
  const [title, setTitle] = useState('Đi cà phê / ăn uống cùng bạn bè');
  const [startTime, setStartTime] = useState('18:30');
  const [duration, setDuration] = useState(150);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate(defaultDate);
    setTitle('Đi cà phê / ăn uống cùng bạn bè');
    setStartTime('18:30');
    setDuration(150);
    setNote('');
  }, [open, defaultDate]);

  const startMinute = parseTimeToMinutes(startTime);

  const preview = useMemo(() => {
    if (!open) return null;
    return insertHangoutAndReschedule(allBlocks, {
      date,
      title,
      description: note,
      startMinute,
      durationMinutes: duration,
    });
  }, [open, allBlocks, date, title, note, startMinute, duration]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onConfirm({
      date,
      title: title.trim(),
      description: note.trim() || undefined,
      startMinute,
      durationMinutes: duration,
    });
  };

  return (
    <Modal
      open={open}
      title="Có kèo đi chơi / Gặp gỡ đột xuất"
      subtitle="Đừng gò bó — thêm kèo đi chơi và hệ thống sẽ tự động dời các việc linh hoạt sang ngày trống tiếp theo."
      onClose={onClose}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Quick presets */}
        <div>
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
            Chọn nhanh tình huống:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {HANGOUT_PRESETS.map((preset) => {
              const Icon = preset.icon;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setTitle(preset.title);
                    setStartTime(formatMinutesToTime(preset.start));
                    setDuration(preset.duration);
                  }}
                  className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 hover:border-pink-400 dark:hover:border-pink-500/60 text-left flex items-center gap-2 transition-colors"
                >
                  <Icon className="w-4 h-4 text-pink-500 shrink-0" />
                  <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Nội dung cuộc hẹn *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Đi ăn lẩu với nhóm bạn, Hẹn hò, Đón người thân..."
            className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-pink-500/30"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Ngày
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Bắt đầu
            </label>
            <input
              type="time"
              required
              step={900}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Thời lượng (phút)
            </label>
            <input
              type="number"
              min={30}
              max={600}
              step={15}
              value={duration}
              onChange={(e) => setDuration(Math.max(30, Number(e.target.value)))}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-400 mr-1">Nhanh:</span>
          {DURATION_OPTIONS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setDuration(mins)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                duration === mins
                  ? 'border-pink-600 bg-pink-600 text-white'
                  : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              {mins / 60}g
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Ghi chú (tuỳ chọn)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Địa điểm, ai đi cùng..."
            className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
          />
        </div>

        {/* Live smart reschedule preview */}
        {preview && (
          <div className="space-y-2">
            {preview.fixedConflicts.length > 0 && (
              <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-200 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Lưu ý trùng lịch cố định (không thể tự dời):
                </p>
                {preview.fixedConflicts.map((fc) => (
                  <p key={fc.id} className="text-[11px] pl-5">
                    • {formatMinutesToTime(fc.startMinute)}–
                    {formatMinutesToTime(fc.startMinute + fc.durationMinutes)}: {fc.title}
                  </p>
                ))}
              </div>
            )}

            {preview.movedBlocks.length > 0 ? (
              <div className="p-3 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 text-xs text-indigo-900 dark:text-indigo-200 space-y-1.5">
                <p className="font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  Không lo vỡ lịch — các việc sau sẽ tự dời gọn sang ngày tiếp theo:
                </p>
                {preview.movedBlocks.map((mb) => (
                  <p key={mb.id} className="text-[11px] pl-5 flex items-center gap-1.5 flex-wrap">
                    <span className="font-medium">{mb.title}</span>
                    <ArrowRight className="w-3 h-3 text-indigo-500 shrink-0" />
                    <span className="font-semibold">
                      {formatShortDateVi(mb.toDate)} lúc {formatMinutesToTime(mb.toStartMinute)}
                    </span>
                  </p>
                ))}
              </div>
            ) : (
              preview.fixedConflicts.length === 0 && (
                <div className="p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/20 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Khung giờ này đang trống sẵn — cứ chốt kèo đi chơi thoải mái nhé!</span>
                </div>
              )
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Huỷ
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-pink-600 text-white hover:bg-pink-700 transition-colors inline-flex items-center gap-1.5"
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Chốt kèo &amp; Tự động sắp lại lịch</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
