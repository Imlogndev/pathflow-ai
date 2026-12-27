import React, { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  CalendarRange,
  CheckCircle2,
  Sparkles,
  Repeat,
  ShieldCheck,
} from 'lucide-react';
import { StudyProtocolId, TermScheduleConfig, UserLifestyleProfile } from '../types';
import { STUDY_PROTOCOLS } from '../data/scienceMethods';
import { addDays, daysBetween, formatShortDateVi, getTodayKey } from '../utils/date';
import { Modal } from './Modal';

interface TermPlannerModalProps {
  open: boolean;
  profile: UserLifestyleProfile;
  onClose: () => void;
  onConfirm: (payload: {
    termConfig: TermScheduleConfig;
    studyMethod: StudyProtocolId;
    enableSpacedRepetition: boolean;
    generateFullTerm: boolean;
    fromDate: string;
  }) => void;
}

export const TermPlannerModal: React.FC<TermPlannerModalProps> = ({
  open,
  profile,
  onClose,
  onConfirm,
}) => {
  const today = getTodayKey();
  const [termName, setTermName] = useState(profile.termConfig?.termName ?? 'Học kỳ mới');
  const [termStartDate, setTermStartDate] = useState(
    profile.termConfig?.termStartDate ?? today
  );
  const [termEndDate, setTermEndDate] = useState(
    profile.termConfig?.termEndDate ?? addDays(today, 112)
  );
  const [studyMethod, setStudyMethod] = useState<StudyProtocolId>(
    profile.studyMethod ?? 'ultradian-90'
  );
  const [enableSpacedRepetition, setEnableSpacedRepetition] = useState<boolean>(
    profile.enableSpacedRepetition !== false
  );

  useEffect(() => {
    if (!open) return;
    setTermName(profile.termConfig?.termName ?? 'Học kỳ mới');
    const st = profile.termConfig?.termStartDate ?? today;
    setTermStartDate(st);
    setTermEndDate(profile.termConfig?.termEndDate ?? addDays(st, 112));
    setStudyMethod(profile.studyMethod ?? 'ultradian-90');
    setEnableSpacedRepetition(profile.enableSpacedRepetition !== false);
  }, [open, profile, today]);

  const previewStats = useMemo(() => {
    const start = termStartDate || today;
    const end = termEndDate && termEndDate >= start ? termEndDate : addDays(start, 84);
    const totalDaysFromToday = Math.max(7, daysBetween(today, end) + 1);
    const totalWeeks = Math.min(26, Math.ceil(totalDaysFromToday / 7));
    const preTermDays = start > today ? daysBetween(today, start) : 0;
    const preTermWeeks = preTermDays > 0 ? Math.ceil(preTermDays / 7) : 0;
    const termDays = Math.max(7, daysBetween(start, end) + 1);
    const examWeeks = termDays >= 28 ? 2 : 0;
    const activeWeeks = Math.max(1, totalWeeks - preTermWeeks - examWeeks);
    return {
      start,
      end,
      totalWeeks,
      preTermDays,
      preTermWeeks,
      activeWeeks,
      examWeeks,
    };
  }, [termStartDate, termEndDate, today]);

  const handleSubmit = (generateFullTerm: boolean) => {
    const safeStart = termStartDate || today;
    const safeEnd =
      termEndDate && termEndDate >= safeStart ? termEndDate : addDays(safeStart, 84);
    const examStartDate =
      daysBetween(safeStart, safeEnd) >= 28 ? addDays(safeEnd, -14) : undefined;

    onConfirm({
      termConfig: {
        termName: termName.trim() || 'Học kỳ mới',
        termStartDate: safeStart,
        termEndDate: safeEnd,
        examStartDate,
      },
      studyMethod,
      enableSpacedRepetition,
      generateFullTerm,
      fromDate: today,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Lập lộ trình & Thời khóa biểu cả kỳ (Chuẩn khoa học)"
      subtitle="Tự động phân giai đoạn từ hôm nay → trước ngày khai giảng → chính khóa → nước rút ôn thi"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Term Range Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Tên học kỳ / Kế hoạch
            </label>
            <input
              type="text"
              value={termName}
              onChange={(e) => setTermName(e.target.value)}
              placeholder="VD: Học kỳ 1 / Kế hoạch Quý 1"
              className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Ngày bắt đầu lịch cố định *
            </label>
            <input
              type="date"
              value={termStartDate}
              onChange={(e) => {
                setTermStartDate(e.target.value);
                if (e.target.value && termEndDate < e.target.value) {
                  setTermEndDate(addDays(e.target.value, 112));
                }
              }}
              className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Ngày kết thúc kỳ *
            </label>
            <input
              type="date"
              value={termEndDate}
              onChange={(e) => setTermEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        {/* Quick duration presets */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-zinc-500 dark:text-zinc-400">Độ dài kỳ nhanh:</span>
          {[
            { label: '8 tuần (2 tháng)', days: 56 },
            { label: '12 tuần (3 tháng)', days: 84 },
            { label: '16 tuần (1 học kỳ chuẩn)', days: 112 },
            { label: '20 tuần (5 tháng)', days: 140 },
          ].map((preset) => (
            <button
              key={preset.days}
              type="button"
              onClick={() => setTermEndDate(addDays(termStartDate || today, preset.days))}
              className="px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Visual Phase Preview */}
        <div className="p-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
              <CalendarRange className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Cấu trúc {previewStats.totalWeeks} tuần từ Hôm nay ({formatShortDateVi(today)}) →{' '}
              {formatShortDateVi(previewStats.end)}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="p-2.5 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-amber-200/70 dark:border-amber-500/30">
              <p className="font-semibold text-amber-700 dark:text-amber-300">
                1. Chạy đà (Trước khai giảng)
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 mt-0.5">
                {previewStats.preTermDays > 0
                  ? `${previewStats.preTermDays} ngày (~${previewStats.preTermWeeks} tuần) · Chưa xếp tiết trên lớp, ưu tiên Priming & nghỉ thoáng`
                  : 'Đã bắt đầu kỳ học chính thức'}
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-indigo-200/70 dark:border-indigo-500/30">
              <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                2. Chính khóa ({formatShortDateVi(previewStats.start)})
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 mt-0.5">
                ~{previewStats.activeWeeks} tuần · Khóa lịch cố định + học đan xen &amp; giữ Quy tắc 70%
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-rose-200/70 dark:border-rose-500/30">
              <p className="font-semibold text-rose-700 dark:text-rose-300">
                3. Nước rút Ôn thi
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 mt-0.5">
                {previewStats.examWeeks > 0
                  ? `${previewStats.examWeeks} tuần cuối · Tăng Practice Testing & bảo vệ giấc ngủ 7–8h`
                  : 'Tích hợp ôn tập cuối giai đoạn'}
              </p>
            </div>
          </div>
        </div>

        {/* Scientific Study Protocol Picker */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
            <Brain className="w-4 h-4 text-violet-500" />
            Chọn phương pháp học khoa học tối ưu cho Timeline
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {STUDY_PROTOCOLS.map((proto) => {
              const active = studyMethod === proto.id;
              return (
                <button
                  key={proto.id}
                  type="button"
                  onClick={() => setStudyMethod(proto.id)}
                  className={`p-3 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 ring-1 ring-indigo-500/30'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-xs font-semibold ${
                        active
                          ? 'text-indigo-700 dark:text-indigo-300'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {proto.name}
                    </p>
                    {active && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                  </div>
                  <p className="text-[10px] font-medium text-violet-600 dark:text-violet-400 mt-0.5">
                    {proto.citation}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-snug">
                    {proto.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Spaced Repetition Toggle */}
        <label className="flex items-start gap-2.5 p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-pointer">
          <input
            type="checkbox"
            checked={enableSpacedRepetition}
            onChange={(e) => setEnableSpacedRepetition(e.target.checked)}
            className="mt-0.5 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
          />
          <div className="text-xs">
            <p className="font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Tự động chèn phiên Ôn ngắt quãng (+24h Active Recall)
            </p>
            <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
              Dựa trên nghiên cứu Cepeda et al. (2006) &amp; Mazza et al. (2016): tự động thêm phiên ôn 30 phút vào ngày hôm sau (sau 1 đêm ngủ củng cố trí nhớ) giúp nhớ lâu gấp đôi mà không cần học nhồi.
            </p>
          </div>
        </label>

        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>
            Mọi khung giờ bạn đã tự thêm thủ công (như kèo đi chơi, hẹn cá nhân) đều được giữ nguyên 100%, không bị ghi đè.
          </span>
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            Huỷ
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            className="px-3.5 py-2 rounded-xl text-xs font-medium border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70"
          >
            Lưu cấu hình &amp; Xếp tuần này
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Xếp toàn bộ từ Hôm nay → Hết kỳ ({previewStats.totalWeeks} tuần)</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
