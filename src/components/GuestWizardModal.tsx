import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  GraduationCap,
  Briefcase,
  Laptop,
  CheckCircle2,
  Zap,
  CalendarClock,
} from 'lucide-react';
import { AppData, Chronotype, UserAccount, UserMode } from '../types';
import { COMMUNITY_ROADMAP_TEMPLATES } from '../data/communityTemplates';
import {
  buildGuestWorkspaceFromWizard,
  BusyPreset,
  saveGuestSession,
} from '../utils/guestMode';
import { Modal } from './Modal';

interface GuestWizardModalProps {
  open: boolean;
  onClose: () => void;
  onCompleteGuest: (account: UserAccount, data: AppData, summaryText: string) => void;
}

const QUICK_TEMPLATES = COMMUNITY_ROADMAP_TEMPLATES.slice(0, 4);

export const GuestWizardModal: React.FC<GuestWizardModalProps> = ({
  open,
  onClose,
  onCompleteGuest,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState('');
  const [userMode, setUserMode] = useState<UserMode>('student');
  const [templateId, setTemplateId] = useState(QUICK_TEMPLATES[0]?.id ?? '');
  const [customGoalTitle, setCustomGoalTitle] = useState('');
  const [chronotype, setChronotype] = useState<Chronotype>('day-balanced');
  const [busyPreset, setBusyPreset] = useState<BusyPreset>('morning-classes');

  const handleSelectMode = (mode: UserMode) => {
    setUserMode(mode);
    if (mode === 'professional') setBusyPreset('office-9to5');
    else if (mode === 'student') setBusyPreset('morning-classes');
    else setBusyPreset('flexible-shifts');
  };

  const handleGenerateAndEnter = () => {
    const built = buildGuestWorkspaceFromWizard({
      displayName: displayName.trim() || 'Bạn mới',
      userMode,
      chronotype,
      busyPreset,
      templateId,
      customGoalTitle,
    });
    saveGuestSession(built.account, built.data);
    onCompleteGuest(
      built.account,
      built.data,
      `Đã tạo nhanh ${built.summary.blocksGenerated} khung giờ tuần này (${built.summary.spacedReviews} phiên Spaced +24h) cho "${built.summary.roadmapTitle}"!`
    );
    setStep(1);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Trải nghiệm PathFlow AI trong 30 giây"
      subtitle="Không cần đăng ký trước — trả lời nhanh 2 câu để AI dựng ngay Timeline 7 ngày khoa học cho bạn"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Progress Steps */}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                step >= n ? 'bg-indigo-600' : 'bg-zinc-200 dark:bg-zinc-800'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                1. Bạn đang ở giai đoạn nào?
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'student', label: 'Sinh viên', sub: 'Học & Làm thêm', icon: GraduationCap },
                    { id: 'professional', label: 'Đi làm', sub: 'Hành chính & KPI', icon: Briefcase },
                    { id: 'freelancer', label: 'Freelancer', sub: 'Dự án linh hoạt', icon: Laptop },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = userMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectMode(item.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 ring-1 ring-indigo-500/30'
                          : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mb-1.5" />
                      <p className="text-xs font-semibold">{item.label}</p>
                      <p className="text-[10px] text-zinc-500">{item.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                Chọn 1 lộ trình mẫu để AI rải thử vào lịch (hoặc gõ mục tiêu riêng):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUICK_TEMPLATES.map((tpl) => {
                  const active = templateId === tpl.id && !customGoalTitle.trim();
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setTemplateId(tpl.id);
                        setCustomGoalTitle('');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/10'
                          : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                        {tpl.category}
                      </span>
                      <p className="text-xs font-semibold line-clamp-2 mt-0.5">{tpl.title}</p>
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={customGoalTitle}
                onChange={(e) => setCustomGoalTitle(e.target.value)}
                placeholder="Hoặc nhập mục tiêu riêng của bạn (VD: Ôn thi cuối kỳ, Học React...)"
                className="mt-2.5 w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
              >
                Tiếp tục (Bước 2/3)
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                2. Bạn tỉnh táo &amp; tập trung tốt nhất vào lúc nào?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'early-bird', emoji: '🌅', label: 'Chim sớm', sub: 'Đỉnh 07:30–11:00' },
                    { id: 'day-balanced', emoji: '☀️', label: 'Cân bằng', sub: 'Đỉnh 09:00 & 14:30' },
                    { id: 'night-owl', emoji: '🦉', label: 'Cú đêm', sub: 'Đỉnh 19:30–22:30' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setChronotype(c.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      chronotype === c.id
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <span className="text-base">{c.emoji}</span>
                    <p className="text-xs font-semibold mt-1">{c.label}</p>
                    <p className="text-[10px] text-zinc-500">{c.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                Lịch bận cố định hiện tại của bạn:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'morning-classes', label: 'Học sáng T2/T4/T6', sub: 'Chừa chiều/tối linh hoạt' },
                    { id: 'office-9to5', label: 'Hành chính 8:30–17:30', sub: 'Học tối & cuối tuần' },
                    { id: 'flexible-shifts', label: 'Ca linh hoạt / Tự do', sub: 'Xếp tự động quanh ca' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setBusyPreset(p.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      busyPreset === p.id
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <p className="text-xs font-semibold">{p.label}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">{p.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Tên gọi của bạn (tuỳ chọn):
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="VD: Minh, Lan..."
                className="w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Quay lại
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
              >
                Xem bản tối ưu (Bước 3/3)
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-4 h-4" />
                <span>AI đã sẵn sàng dựng không gian cá nhân cho {displayName.trim() || 'bạn'}!</span>
              </div>
              <ul className="space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  Tự xếp <strong>7 ngày Timeline linh hoạt theo sức bạn</strong> (gợi ý nhịp 25/5, 50/10 hoặc 90/20 + chừa khoảng thở nghỉ ngơi)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  Tự chèn <strong>phiên ôn ngắt quãng Spaced +24h</strong> &amp; chừa buổi đi chơi cuối tuần
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  Đính kèm sẵn <strong>Lộ trình học &amp; Flashcard SM-2</strong> để bấm Học ngay lập tức
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Chỉnh lại
              </button>
              <button
                type="button"
                onClick={handleGenerateAndEnter}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 inline-flex items-center gap-1.5"
              >
                <Zap className="w-4 h-4" />
                <CalendarClock className="w-4 h-4" />
                Mở Timeline 7 ngày của tôi ngay!
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
