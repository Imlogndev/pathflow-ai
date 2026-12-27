import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CalendarClock,
  GraduationCap,
  Laptop,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AppData, Chronotype, UserAccount, UserMode } from '../types';
import { COMMUNITY_ROADMAP_TEMPLATES } from '../data/communityTemplates';
import {
  buildGuestWorkspaceFromWizard,
  BusyPreset,
  DailyStudyBudget,
  loadGuestSession,
  mergeOnboardingIntoExistingWorkspace,
  saveGuestSession,
} from '../utils/guestMode';
import { Modal } from './Modal';

interface GuestWizardModalProps {
  open: boolean;
  onClose: () => void;
  onCompleteGuest: (account: UserAccount, data: AppData, summaryText: string) => void;
  /** Optional: when opened for an already logged-in clean Cloud account, merges onto targetData without touching Guest session */
  targetAccount?: UserAccount | null;
  targetData?: AppData | null;
}

const QUICK_TEMPLATES = COMMUNITY_ROADMAP_TEMPLATES.slice(0, 4);

export const GuestWizardModal: React.FC<GuestWizardModalProps> = ({
  open,
  onClose,
  onCompleteGuest,
  targetAccount = null,
  targetData = null,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState('');
  const [userMode, setUserMode] = useState<UserMode>('student');
  const [templateId, setTemplateId] = useState(QUICK_TEMPLATES[0]?.id ?? '');
  const [customGoalTitle, setCustomGoalTitle] = useState('');
  const [dailyStudyBudget, setDailyStudyBudget] = useState<DailyStudyBudget>('steady');
  const [chronotype, setChronotype] = useState<Chronotype>('day-balanced');
  const [busyPreset, setBusyPreset] = useState<BusyPreset>('morning-classes');
  const [existingConfirmOpen, setExistingConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setExistingConfirmOpen(false);
    }
  }, [open]);

  const handleSelectMode = (mode: UserMode) => {
    setUserMode(mode);
    if (mode === 'professional') setBusyPreset('office-9to5');
    else if (mode === 'student') setBusyPreset('morning-classes');
    else setBusyPreset('flexible-shifts');
  };

  const getExistingGuestWithSchedule = () => {
    if (targetAccount && targetData) {
      if (targetData.timelineBlocks.length > 0 || targetData.roadmaps.length > 0) {
        return { account: targetAccount, data: targetData };
      }
      return null;
    }
    const existing = loadGuestSession();
    if (
      existing &&
      (existing.data.timelineBlocks.length > 0 || existing.data.roadmaps.length > 0)
    ) {
      return existing;
    }
    return null;
  };

  const applyNewOrConfirm = (isSkip = false) => {
    const existing = getExistingGuestWithSchedule();
    if (existing) {
      if (isSkip) {
        // Skipping when schedule already exists -> open existing workspace intact, NEVER overwrite!
        onCompleteGuest(
          existing.account,
          existing.data,
          'Đã mở lại lịch hiện có của bạn (không thay đổi dữ liệu cũ).'
        );
        onClose();
        return;
      }
      setExistingConfirmOpen(true);
      return;
    }

    if (targetAccount && targetData) {
      const merged = mergeOnboardingIntoExistingWorkspace(
        targetData,
        {
          displayName: displayName.trim() || targetAccount.displayName,
          userMode,
          chronotype,
          busyPreset,
          dailyStudyBudget,
          templateId,
          customGoalTitle,
        },
        'add-to-free-slots'
      );
      onCompleteGuest(
        targetAccount,
        merged.data,
        `Đã tạo nhanh ${merged.addedBlocksCount} khung giờ tuần này cho "${merged.addedRoadmapTitle || 'lộ trình mới'}"!`
      );
      setStep(1);
      onClose();
      return;
    }

    const built = buildGuestWorkspaceFromWizard({
      displayName: displayName.trim() || 'Bạn mới',
      userMode,
      chronotype,
      busyPreset,
      dailyStudyBudget,
      templateId,
      customGoalTitle,
    });
    saveGuestSession(built.account, built.data);
    onCompleteGuest(
      built.account,
      built.data,
      isSkip
        ? `Đã mở nhanh không gian dùng thử (${built.summary.blocksGenerated} khung giờ gợi ý) — bạn có thể tùy chỉnh bất cứ lúc nào!`
        : `Đã tạo nhanh ${built.summary.blocksGenerated} khung giờ tuần này (${built.summary.spacedReviews} phiên Spaced +24h) cho "${built.summary.roadmapTitle}"!`
    );
    setStep(1);
    onClose();
  };

  const handleSafeMergeExisting = (strategy: 'add-to-free-slots' | 'habits-only') => {
    const existing = getExistingGuestWithSchedule();
    if (!existing) {
      setExistingConfirmOpen(false);
      applyNewOrConfirm(false);
      return;
    }
    const merged = mergeOnboardingIntoExistingWorkspace(
      existing.data,
      {
        displayName: displayName.trim() || existing.account.displayName,
        userMode,
        chronotype,
        busyPreset,
        dailyStudyBudget,
        templateId,
        customGoalTitle,
      },
      strategy
    );
    if (!targetAccount) {
      saveGuestSession(existing.account, merged.data);
    }
    onCompleteGuest(
      existing.account,
      merged.data,
      strategy === 'habits-only'
        ? 'Đã cập nhật khung giờ tỉnh táo & quỹ giờ học — giữ nguyên 100% lịch cũ của bạn!'
        : `Đã giữ nguyên lịch cũ và thêm ${merged.addedBlocksCount} khung giờ mới vào các khoảng trống!`
    );
    setExistingConfirmOpen(false);
    setStep(1);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thiết lập nhanh 3 câu (30 giây)"
      subtitle="Trả lời tối đa 3 câu ngắn — bạn có thể Quay lại hoặc Bỏ qua ở bất kỳ bước nào"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Progress bar (3 steps) */}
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

        {/* Non-overwrite safety confirmation if user ALREADY has an existing schedule */}
        {existingConfirmOpen ? (
          <div
            data-testid="onboarding-existing-schedule-guard"
            className="space-y-4 p-4 rounded-2xl border border-amber-300/80 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/25"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Bạn đang có lịch sẵn trên máy — không ghi đè lịch cũ
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Để bảo vệ dữ liệu đang có, hãy chọn cách áp dụng thiết lập 3 câu này:
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                data-testid="onboarding-merge-free-slots-btn"
                onClick={() => handleSafeMergeExisting('add-to-free-slots')}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold text-left flex items-center justify-between gap-2"
              >
                <span>Giữ lịch cũ &amp; chỉ thêm mục tiêu mới vào khung giờ trống</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                data-testid="onboarding-keep-schedule-only-habits-btn"
                onClick={() => handleSafeMergeExisting('habits-only')}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 text-xs font-semibold text-left"
              >
                Giữ nguyên lịch hiện tại (chỉ cập nhật quỹ giờ &amp; khung tỉnh táo)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setExistingConfirmOpen(false)}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại chỉnh câu trả lời
            </button>
          </div>
        ) : (
          <>
            {/* STEP 1 / 3: Mục tiêu */}
            {step === 1 && (
              <div data-testid="onboarding-step-1" className="space-y-4">
                <div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                    Câu 1/3 · Mục tiêu chính của bạn là gì?
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'student', label: 'Sinh viên', sub: 'Học & Làm thêm', icon: GraduationCap },
                        { id: 'professional', label: 'Đi làm', sub: 'Hành chính', icon: Briefcase },
                        { id: 'freelancer', label: 'Tự do', sub: 'Linh hoạt', icon: Laptop },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;
                      const active = userMode === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectMode(item.id)}
                          className={`p-2.5 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] ${
                            active
                              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 ring-1 ring-indigo-500/30'
                              : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mb-1" />
                          <p className="text-xs font-semibold">{item.label}</p>
                          <p className="text-[10px] text-zinc-500">{item.sub}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Chọn 1 lộ trình mẫu hoặc nhập mục tiêu riêng:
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
                    placeholder="Hoặc gõ mục tiêu riêng (VD: Ôn thi cuối kỳ, Học IELTS...)"
                    className="mt-2 w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="onboarding-skip-btn"
                    onClick={() => applyNewOrConfirm(true)}
                    className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    Bỏ qua
                  </button>
                  <button
                    type="button"
                    data-testid="onboarding-next-btn"
                    onClick={() => setStep(2)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
                  >
                    Tiếp tục (Bước 2/3)
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 / 3: Quỹ giờ rảnh & lịch bận */}
            {step === 2 && (
              <div data-testid="onboarding-step-2" className="space-y-4">
                <div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                    Câu 2/3 · Mỗi ngày bạn dành được bao nhiêu thời gian cho mục tiêu?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'light',
                          label: 'Nhẹ nhàng',
                          sub: '~1 giờ/ngày · nhịp 25/5',
                        },
                        {
                          id: 'steady',
                          label: 'Đều đặn',
                          sub: '~2–3 giờ/ngày · nhịp 50/10',
                        },
                        {
                          id: 'intensive',
                          label: 'Tăng tốc',
                          sub: '~4 giờ/ngày · nhịp 90/20',
                        },
                      ] as { id: DailyStudyBudget; label: string; sub: string }[]
                    ).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        data-testid={`onboarding-budget-${b.id}`}
                        onClick={() => setDailyStudyBudget(b.id)}
                        className={`p-3 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] ${
                          dailyStudyBudget === b.id
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 ring-1 ring-indigo-500/30'
                            : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                        }`}
                      >
                        <p className="text-xs font-bold">{b.label}</p>
                        <p className="text-[10px] text-zinc-500 mt-0.5">{b.sub}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Lịch bận cố định cần né:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'morning-classes', label: 'Học sáng T2/T4/T6', sub: 'Chừa chiều & tối' },
                        { id: 'office-9to5', label: 'Hành chính 8:30–17:30', sub: 'Học tối & cuối tuần' },
                        { id: 'flexible-shifts', label: 'Linh hoạt / Tự do', sub: 'Xếp đều cả tuần' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setBusyPreset(p.id)}
                        className={`p-2.5 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] ${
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

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="onboarding-back-btn"
                      onClick={() => setStep(1)}
                      className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 inline-flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Quay lại
                    </button>
                    <button
                      type="button"
                      data-testid="onboarding-skip-btn"
                      onClick={() => applyNewOrConfirm(true)}
                      className="min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                    >
                      Bỏ qua
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid="onboarding-next-btn"
                    onClick={() => setStep(3)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
                  >
                    Tiếp tục (Bước 3/3)
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 / 3: Khung giờ tỉnh táo + Hoàn tất */}
            {step === 3 && (
              <div data-testid="onboarding-step-3" className="space-y-4">
                <div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                    Câu 3/3 · Bạn tỉnh táo &amp; học vào nhất vào khung giờ nào?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'early-bird', emoji: '🌅', label: 'Sáng sớm', sub: 'Ưu tiên 07:00–11:30' },
                        { id: 'day-balanced', emoji: '☀️', label: 'Cân bằng', sub: 'Sáng & đầu chiều' },
                        { id: 'night-owl', emoji: '🦉', label: 'Buổi tối', sub: 'Ưu tiên 19:00–23:00' },
                      ] as const
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        data-testid={`onboarding-chrono-${c.id}`}
                        onClick={() => setChronotype(c.id)}
                        className={`p-3 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] ${
                          chronotype === c.id
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 ring-1 ring-indigo-500/30'
                            : 'border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        <span className="text-base">{c.emoji}</span>
                        <p className="text-xs font-bold mt-1">{c.label}</p>
                        <p className="text-[10px] text-zinc-500">{c.sub}</p>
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

                <div className="p-3 rounded-xl border border-indigo-200/70 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 text-[11px] text-zinc-600 dark:text-zinc-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>
                    Lịch 7 ngày sẽ xếp việc khó đúng khung giờ bạn tỉnh táo nhất, chừa giờ nghỉ &amp; ôn ngắt quãng Spaced +24h.
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="onboarding-back-btn"
                      onClick={() => setStep(2)}
                      className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 inline-flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Quay lại
                    </button>
                    <button
                      type="button"
                      data-testid="onboarding-skip-btn"
                      onClick={() => applyNewOrConfirm(true)}
                      className="min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                    >
                      Bỏ qua
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid="onboarding-finish-btn"
                    onClick={() => applyNewOrConfirm(false)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 inline-flex items-center gap-1.5"
                  >
                    <Zap className="w-4 h-4" />
                    <CalendarClock className="w-4 h-4" />
                    Mở Timeline 7 ngày của tôi ngay!
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};
