import React, { useEffect, useRef, useState } from 'react';
import { useTravelingPill } from '../hooks/useTravelingPill';
import {
  AtSign,
  Camera,
  Check,
  Plus,
  Trash2,
  RefreshCw,
  Calendar,
  Briefcase,
  Sparkles,
  GraduationCap,
  Sliders,
  UserCircle2,
  Mail,
  MessageSquarePlus,
  Phone,
  Globe,
  ExternalLink,
  ShieldCheck,
  Brain,
  Heart,
  Bell,
  Send,
  Monitor,
  CalendarSync,
  Loader2,
  Smartphone,
  Moon,
  Download,
  Upload,
  AlertTriangle,
} from 'lucide-react';
import {
  AccentColor,
  AppData,
  Chronotype,
  FocusStyle,
  FixedWeeklyEvent,
  MonthlyRecurringEvent,
  SocialLinks,
  TimelineBlock,
  UserAccount,
  UserHabitProfile,
  UserLifestyleProfile,
  UserMode,
  WorkShiftTemplate,
} from '../types';
import {
  createId,
  DAY_OPTIONS,
  formatMinutesToTime,
  parseTimeToMinutes,
} from '../utils/date';
import { ACCENT_STYLES, FOCUS_STYLE_META, USER_MODE_META } from '../utils/styles';
import { SCHOOL_STANDARD_PRESETS } from '../utils/planLimits';
import {
  analyzeUserCompletionHabits,
  CHRONOTYPE_META,
  getEffectiveHabits,
} from '../utils/habits';
import { buildDailyDigestText } from '../utils/digestFormatter';
import { getTodayKey } from '../utils/date';
import { getDueFlashcards } from '../utils/srs';
import { Roadmap } from '../types';
import {
  buildPublicProfileUrl,
  getDefaultPublicProfileSettings,
} from '../utils/publicProfile';
import { isNativeStoreApp } from '../utils/platform';
import { requestNativeNotificationPermission } from '../utils/nativeBridge';
import { isAnalyticsOptedOut, setAnalyticsOptOut } from '../utils/analytics';

import { parseBackupFileText } from '../utils/storage';
import {
  ConflictBackupEntry,
  downloadBackupSnapshot,
  loadConflictBackups,
} from '../utils/cloudConflictBackup';
import {
  PROFILE_TABS,
  ProfileTabId,
  processAvatarFileToDataUrl,
  resolveProfileTab,
} from '../utils/avatarUpload';
import { isGuestAccount } from '../utils/guestMode';
import {
  normalizeUsernameInput,
  USERNAME_MAX_LENGTH,
  validateUsername,
} from '../utils/usernameValidation';
import { UserAvatar } from './UserAvatar';

const GlassSwitch: React.FC<{
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  tone?: 'indigo' | 'emerald';
  size?: 'sm' | 'md';
  testId?: string;
}> = ({ checked, onToggle, ariaLabel, tone = 'indigo', size = 'sm', testId }) => {
  const trackClass = size === 'md' ? 'h-6 w-11' : 'h-5 w-9';
  const thumbClass = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const translateClass =
    size === 'md'
      ? checked
        ? 'translate-x-6'
        : 'translate-x-1'
      : checked
      ? 'translate-x-[18px]'
      : 'translate-x-0.5';
  const activeBg = tone === 'emerald' ? 'bg-emerald-600' : 'bg-indigo-600';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      data-testid={testId}
      onClick={onToggle}
      className={`pf-glass-switch relative inline-flex ${trackClass} shrink-0 items-center rounded-full ${
        checked ? activeBg : 'bg-zinc-300 dark:bg-zinc-700'
      }`}
    >
      <span
        className={`pf-switch-thumb inline-block ${thumbClass} transform rounded-full ${translateClass}`}
      />
    </button>
  );
};

interface ProfileViewProps {
  account: UserAccount;
  appData?: AppData;
  profile: UserLifestyleProfile;
  roadmaps?: Roadmap[];
  timelineBlocks?: TimelineBlock[];
  requestedTab?: { tab: ProfileTabId; nonce: number } | null;
  onUpdateAccount: (patch: Partial<UserAccount>) => void;
  onChangeUsername?: (
    newUsername: string
  ) => Promise<{ ok: boolean; username?: string; error?: string }>;
  onUpdateProfile: (next: UserLifestyleProfile) => void;
  onAutoGenerateWeek: (forceMonthlyEvent: boolean) => void;
  onExportJson?: () => void;
  onRestoreData?: (nextData: AppData) => void;
  onExportCalendarIcs?: () => void;
  onGoToSmartImport?: () => void;
  onOpenLegalPage?: (slug: 'privacy' | 'terms' | 'delete-account') => void;
  onOpenFeedback?: () => void;
  onOpenPublicProfile?: (username: string) => void;
  onSyncPublicProfile?: (nextProfile: UserLifestyleProfile) => void;
  onNotify?: (text: string, type?: 'success' | 'error') => void;
}

const AVATAR_COLORS: AccentColor[] = [
  'indigo',
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
];

function normalizeExternalUrl(raw?: string): string {
  if (!raw) return '';
  const t = raw.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  account,
  appData,
  profile,
  roadmaps = [],
  timelineBlocks = [],
  requestedTab = null,
  onUpdateAccount,
  onChangeUsername,
  onUpdateProfile,
  onAutoGenerateWeek,
  onExportJson,
  onRestoreData,
  onExportCalendarIcs,
  onGoToSmartImport,
  onOpenLegalPage,
  onOpenFeedback,
  onOpenPublicProfile,
  onSyncPublicProfile,
  onNotify,
}) => {
  const [activeProfileTab, setActiveProfileTab] = useState<ProfileTabId>(() =>
    resolveProfileTab(requestedTab?.tab)
  );
  useEffect(() => {
    if (requestedTab) {
      setActiveProfileTab(resolveProfileTab(requestedTab.tab));
    }
  }, [requestedTab?.tab, requestedTab?.nonce]);

  const {
    containerRef: profileTabBarRef,
    setItemRef: setProfileTabRef,
    pillRect: profileTabPillRect,
  } = useTravelingPill<HTMLDivElement>(activeProfileTab);

  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const handleSelectAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarUploading(true);
    try {
      const res = await processAvatarFileToDataUrl(file);
      if (!res.ok) {
        onNotify?.(res.error, 'error');
        return;
      }
      onUpdateAccount({ avatarUrl: res.dataUrl });
      onNotify?.('Đã cập nhật ảnh đại diện mới (256×256px)!');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleRemoveAvatar = () => {
    onUpdateAccount({ avatarUrl: undefined });
    onNotify?.('Đã xóa ảnh đại diện — quay về chữ viết tắt.');
  };

  const isGuest = isGuestAccount(account);
  const [usernameDraft, setUsernameDraft] = useState(account.username);
  const [usernameSaving, setUsernameSaving] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [usernameSuccess, setUsernameSuccess] = useState<string | null>(null);

  useEffect(() => {
    setUsernameDraft(account.username);
    setUsernameError(null);
  }, [account.username]);

  const normalizedDraftUsername = normalizeUsernameInput(usernameDraft);
  const previewHandle = normalizedDraftUsername || account.username;
  const previewBioUrl = buildPublicProfileUrl(previewHandle);
  const isUsernameChanged = normalizedDraftUsername !== normalizeUsernameInput(account.username);

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest || usernameSaving || !onChangeUsername) return;
    setUsernameError(null);
    setUsernameSuccess(null);

    const checked = validateUsername(usernameDraft);
    if (!checked.ok) {
      setUsernameError(checked.error);
      return;
    }

    setUsernameSaving(true);
    try {
      const res = await onChangeUsername(checked.username);
      if (!res.ok) {
        setUsernameError(res.error || 'Không đổi được tên @ lúc này.');
        return;
      }
      const finalHandle = res.username || checked.username;
      setUsernameDraft(finalHandle);
      setUsernameSuccess(`Đã cập nhật thành @${finalHandle}`);
    } finally {
      setUsernameSaving(false);
    }
  };

  const [sendingDigest, setSendingDigest] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean>(
    () => !isAnalyticsOptedOut()
  );
  const [digestPreview, setDigestPreview] = useState<string | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [savedBackups, setSavedBackups] = useState<ConflictBackupEntry[]>(() =>
    loadConflictBackups(account.id)
  );
  const [pendingRestore, setPendingRestore] = useState<{
    fileName: string;
    data: AppData;
    roadmapCount: number;
    blockCount: number;
  } | null>(null);

  const handleSelectBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !appData) return;
    setBackupError(null);
    try {
      const text = await file.text();
      const parsed = parseBackupFileText(text, appData);
      if (!parsed.ok) {
        setPendingRestore(null);
        setBackupError(parsed.error);
        onNotify?.(parsed.error, 'error');
        return;
      }
      setPendingRestore({
        fileName: file.name,
        data: parsed.data,
        roadmapCount: parsed.summary.roadmapCount,
        blockCount: parsed.summary.blockCount,
      });
    } catch {
      const msg = 'Không thể đọc file đã chọn. Vui lòng thử lại với file sao lưu .json hợp lệ.';
      setPendingRestore(null);
      setBackupError(msg);
      onNotify?.(msg, 'error');
    }
  };

  const handleSendTestDigest = async () => {
    setSendingDigest(true);
    setDigestPreview(null);
    const todayKey = getTodayKey();
    const dueCount = getDueFlashcards(roadmaps, todayKey).length;
    const message = buildDailyDigestText({
      displayName: account.displayName,
      dateKey: todayKey,
      blocks: timelineBlocks,
      dueFlashcardsCount: dueCount,
    });
    try {
      const res = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: profile.notifications?.telegramChatId || '',
          message,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        mode?: string;
        message?: string;
        previewText?: string;
        error?: string;
      };
      if (!res.ok) {
        onNotify?.(json.error || 'Không gửi được bản tin Telegram.', 'error');
        return;
      }
      if (json.previewText) setDigestPreview(json.previewText);
      onNotify?.(json.message || 'Đã gửi bản tin nhắc lịch thành công!');
    } catch {
      setDigestPreview(message);
      onNotify?.('Đã tạo bản xem trước nhắc lịch sáng hôm nay.');
    } finally {
      setSendingDigest(false);
    }
  };
  const habits = getEffectiveHabits(profile);
  const learnedHabits = analyzeUserCompletionHabits(timelineBlocks);

  const updateHabits = (patch: Partial<UserHabitProfile>) => {
    onUpdateProfile({
      ...profile,
      habits: {
        ...habits,
        ...patch,
      },
    });
  };

  const toggleHabitDay = (field: 'exerciseDays' | 'preferredSocialDays', dow: number) => {
    const current = habits[field];
    const next = current.includes(dow)
      ? current.filter((d) => d !== dow)
      : [...current, dow];
    updateHabits({ [field]: next });
  };
  // New fixed weekly class/event form
  const [newFixedDay, setNewFixedDay] = useState(1);
  const [newFixedTitle, setNewFixedTitle] = useState('');
  const [newFixedSub, setNewFixedSub] = useState('');
  const [newFixedStart, setNewFixedStart] = useState('07:30');
  const [newFixedEnd, setNewFixedEnd] = useState('09:30');

  // New work shift form
  const [newShiftName, setNewShiftName] = useState('');
  const [newShiftStart, setNewShiftStart] = useState('18:00');
  const [newShiftEnd, setNewShiftEnd] = useState('21:30');

  // New monthly event form
  const [newMonthlyTitle, setNewMonthlyTitle] = useState('');
  const [newMonthlyDay, setNewMonthlyDay] = useState(0);
  const [newMonthlyWeek, setNewMonthlyWeek] = useState<1 | 2 | 3 | 4>(2);
  const [newMonthlyStart, setNewMonthlyStart] = useState('12:00');
  const [newMonthlyEnd, setNewMonthlyEnd] = useState('22:00');

  const handleAddFixed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFixedTitle.trim()) return;
    const start = parseTimeToMinutes(newFixedStart);
    const end = parseTimeToMinutes(newFixedEnd);
    const duration = Math.max(30, end - start);
    const item: FixedWeeklyEvent = {
      id: createId('cls'),
      dayOfWeek: newFixedDay,
      title: newFixedTitle.trim(),
      subtitle: newFixedSub.trim() || undefined,
      startMinute: start,
      durationMinutes: duration,
      category: 'school',
    };
    onUpdateProfile({
      ...profile,
      fixedWeeklyEvents: [...profile.fixedWeeklyEvents, item],
    });
    setNewFixedTitle('');
    setNewFixedSub('');
  };

  const handleAddShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShiftName.trim()) return;
    const start = parseTimeToMinutes(newShiftStart);
    const end = Math.max(start + 60, parseTimeToMinutes(newShiftEnd));
    const shift: WorkShiftTemplate = {
      id: createId('shift'),
      name: newShiftName.trim(),
      startMinute: start,
      endMinute: end,
      enabled: true,
    };
    onUpdateProfile({
      ...profile,
      workShifts: [...profile.workShifts, shift],
    });
    setNewShiftName('');
  };

  const handleAddMonthly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMonthlyTitle.trim()) return;
    const start = parseTimeToMinutes(newMonthlyStart);
    const end = Math.max(start + 60, parseTimeToMinutes(newMonthlyEnd));
    const ev: MonthlyRecurringEvent = {
      id: createId('me'),
      title: newMonthlyTitle.trim(),
      dayOfWeek: newMonthlyDay,
      weekOfMonth: newMonthlyWeek,
      startMinute: start,
      durationMinutes: end - start,
      category: 'event',
      enabled: true,
    };
    onUpdateProfile({
      ...profile,
      monthlyEvents: [...profile.monthlyEvents, ev],
    });
    setNewMonthlyTitle('');
  };

  const dayLabel = (dow: number) =>
    DAY_OPTIONS.find((d) => d.value === dow)?.label ?? '';

  const userMode: UserMode = profile.userMode ?? 'student';
  const workingDays = profile.workingDays ?? [1, 2, 3, 4, 5];
  const contact = profile.contact ?? {};
  const socials = contact.socialLinks ?? {};

  const updateContact = (patch: Partial<NonNullable<UserLifestyleProfile['contact']>>) => {
    onUpdateProfile({
      ...profile,
      contact: {
        ...contact,
        ...patch,
      },
    });
  };

  const updateSocial = (key: keyof SocialLinks, value: string) => {
    updateContact({
      socialLinks: {
        ...socials,
        [key]: value,
      },
    });
  };

  const toggleWorkingDay = (dow: number) => {
    const exists = workingDays.includes(dow);
    const nextDays = exists
      ? workingDays.filter((d) => d !== dow)
      : [...workingDays, dow];
    onUpdateProfile({
      ...profile,
      workingDays: nextDays,
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Tài khoản @{account.username} · Cá nhân hóa nhịp sống
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
            Hồ sơ &amp; Lịch cố định cá nhân
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Mỗi người có thời khóa biểu, ca làm và ưu tiên khác nhau — chỉnh tại đây để AI xếp lịch chuẩn nhất cho bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onOpenFeedback && (
            <button
              type="button"
              data-testid="profile-feedback-btn"
              onClick={onOpenFeedback}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-amber-500" />
              <span>Góp ý &amp; Báo lỗi</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onAutoGenerateWeek(false)}
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Áp dụng &amp; Xếp lịch cân bằng tuần này</span>
          </button>
        </div>
      </div>

      {/* 4-Tab Profile Navigation (2x2 clean grid on mobile >= 44px, horizontal pill bar on desktop) */}
      <div
        ref={profileTabBarRef}
        role="tablist"
        aria-label="Các mục cài đặt hồ sơ"
        data-testid="profile-tab-bar"
        className="relative grid grid-cols-2 sm:inline-flex sm:flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900/80"
      >
        {profileTabPillRect.ready && (
          <span
            aria-hidden="true"
            data-testid="profile-tab-traveling-pill"
            className={`pf-traveling-pill rounded-xl ${
              profileTabPillRect.animated ? 'pf-traveling-pill-animated' : ''
            }`}
            style={{
              width: `${profileTabPillRect.width}px`,
              height: `${profileTabPillRect.height}px`,
              transform: `translate3d(${profileTabPillRect.x}px, ${profileTabPillRect.y}px, 0)`,
            }}
          />
        )}
        {PROFILE_TABS.map((t) => {
          const active = activeProfileTab === t.id;
          return (
            <button
              key={t.id}
              ref={setProfileTabRef(t.id)}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`profile-tab-${t.id}`}
              onClick={() => setActiveProfileTab(t.id)}
              className={`relative z-10 min-h-[44px] sm:min-h-[38px] px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-colors text-center ${
                active
                  ? 'text-zinc-900 dark:text-zinc-50'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>

      {activeProfileTab === 'profile' && (
      <>
      {/* 0. Personal Profile, Contact (Gmail, Phone) & Social Links */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <button
                type="button"
                data-testid="profile-avatar-upload-btn"
                disabled={avatarUploading}
                onClick={() => avatarFileInputRef.current?.click()}
                aria-label="Đổi ảnh đại diện"
                title="Bấm để chọn ảnh đại diện (JPG, PNG, WebP — tự nén 256×256)"
                className="group relative block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
              >
                <UserAvatar
                  displayName={account.displayName}
                  avatarColor={account.avatarColor}
                  avatarUrl={account.avatarUrl}
                  className="w-14 h-14 rounded-2xl text-base shadow-sm"
                />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-2 border-white dark:border-zinc-900 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  {avatarUploading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Camera className="w-3 h-3" />
                  )}
                </span>
              </button>
              <input
                ref={avatarFileInputRef}
                data-testid="profile-avatar-file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleSelectAvatarFile}
                className="hidden"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {account.displayName}
                </h2>
                <span data-testid="profile-header-username" className="text-xs text-zinc-400">
                  @{account.username}
                </span>
                {account.role === 'admin' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-500/30">
                    <ShieldCheck className="w-3 h-3" />
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {account.roleTitle}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {account.avatarUrl ? 'Đổi ảnh đại diện' : 'Tải ảnh đại diện'}
                </button>
                {account.avatarUrl && (
                  <button
                    type="button"
                    data-testid="profile-avatar-remove-btn"
                    onClick={handleRemoveAvatar}
                    className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    Xóa ảnh
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-zinc-400 mr-1">Màu đại diện:</span>
            {AVATAR_COLORS.map((c) => {
              const st = ACCENT_STYLES[c];
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onUpdateAccount({ avatarColor: c })}
                  className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-transform ${
                    account.avatarColor === c
                      ? 'border-zinc-900 dark:border-white scale-110'
                      : 'border-transparent hover:scale-105'
                  }`}
                  title={st.label}
                >
                  <span className={`w-4 h-4 rounded-full ${st.dot}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Basic Info + Gmail + Phone */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <UserCircle2 className="w-4 h-4 text-indigo-500" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Thông tin tài khoản &amp; Liên hệ
            </h3>
          </div>

          {/* @username / Nickname / Link-in-Bio Handle */}
          <form
            onSubmit={handleSaveUsername}
            data-testid="profile-username-form"
            className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="profile-username-input"
                className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5"
              >
                <AtSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Tên @ (Nickname / Link-in-Bio)</span>
              </label>
              <span className="text-[11px] text-zinc-400">
                3–24 ký tự · a-z, 0-9, _ hoặc .
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-zinc-400"
                >
                  @
                </span>
                <input
                  id="profile-username-input"
                  data-testid="profile-username-input"
                  type="text"
                  value={usernameDraft}
                  maxLength={USERNAME_MAX_LENGTH}
                  disabled={isGuest || usernameSaving}
                  onChange={(e) => {
                    setUsernameDraft(e.target.value);
                    setUsernameError(null);
                    setUsernameSuccess(null);
                  }}
                  placeholder="ten_cua_ban"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="w-full h-11 pl-7 pr-3 rounded-xl text-sm font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-600"
                />
              </div>
              <button
                type="submit"
                data-testid="profile-username-save-btn"
                disabled={isGuest || usernameSaving || !isUsernameChanged || !normalizedDraftUsername}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
              >
                {usernameSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Đổi @</span>
                  </>
                )}
              </button>
            </div>

            {isGuest ? (
              <p
                data-testid="profile-username-guest-note"
                className="text-[11px] text-amber-700 dark:text-amber-300"
              >
                Đăng nhập để đặt tên @ riêng và tạo đường dẫn Link-in-Bio cá nhân.
              </p>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span data-testid="profile-username-preview" className="truncate">
                  Link-in-Bio:{' '}
                  <code className="font-mono text-emerald-700 dark:text-emerald-400">
                    {previewBioUrl.replace(/^https?:\/\//, '')}
                  </code>
                </span>
                <span>Chỉ đổi @handle hiển thị; Email/Google đăng nhập giữ nguyên.</span>
              </div>
            )}

            {usernameError && (
              <p
                role="alert"
                data-testid="profile-username-error"
                className="text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {usernameError}
              </p>
            )}
            {usernameSuccess && !usernameError && (
              <p
                role="status"
                data-testid="profile-username-success"
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
              >
                {usernameSuccess}
              </p>
            )}
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Họ tên hiển thị
              </label>
              <input
                type="text"
                value={account.displayName}
                onChange={(e) => onUpdateAccount({ displayName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Nghề nghiệp / Vai trò
              </label>
              <input
                type="text"
                value={account.roleTitle}
                onChange={(e) => onUpdateAccount({ roleTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1 flex items-center gap-1">
                <Mail className="w-3 h-3 text-rose-500" />
                Gmail / Email liên hệ
              </label>
              <input
                type="email"
                value={contact.email ?? ''}
                onChange={(e) => updateContact({ email: e.target.value })}
                placeholder="ban@gmail.com"
                className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1 flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-500" />
                Số điện thoại
              </label>
              <input
                type="tel"
                value={contact.phone ?? ''}
                onChange={(e) => updateContact({ phone: e.target.value })}
                placeholder="09xx xxx xxx"
                className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Giới thiệu ngắn (Bio)
            </label>
            <input
              type="text"
              value={contact.bio ?? ''}
              onChange={(e) => updateContact({ bio: e.target.value })}
              placeholder="VD: Đam mê công nghệ, tập trung phát triển sự nghiệp & cân bằng cuộc sống..."
              className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
        </div>

        {/* Social Links */}
        <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-sky-500" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Liên kết Mạng xã hội &amp; Hồ sơ trực tuyến
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                { key: 'facebook', label: 'Facebook', placeholder: 'facebook.com/username' },
                { key: 'zalo', label: 'Zalo (SĐT hoặc zalo.me/...)', placeholder: 'zalo.me/09xxxxxxxx' },
                { key: 'github', label: 'GitHub', placeholder: 'github.com/username' },
                { key: 'linkedin', label: 'LinkedIn', placeholder: 'linkedin.com/in/username' },
                { key: 'tiktok', label: 'TikTok / YouTube', placeholder: 'tiktok.com/@username' },
                { key: 'website', label: 'Website / Portfolio', placeholder: 'yourportfolio.com' },
              ] as const
            ).map((item) => (
              <div key={item.key}>
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  {item.label}
                </label>
                <input
                  type="text"
                  value={socials[item.key] ?? ''}
                  onChange={(e) => updateSocial(item.key, e.target.value)}
                  placeholder={item.placeholder}
                  className="w-full px-3 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                />
              </div>
            ))}
          </div>

          {/* Clickable Preview Chips for Connected Links */}
          {(contact.email ||
            contact.phone ||
            Object.values(socials).some((v) => Boolean(v?.trim()))) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:underline"
                >
                  <Mail className="w-3 h-3" />
                  {contact.email}
                </a>
              )}
              {contact.phone && (
                <a
                  href={`tel:${contact.phone}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:underline"
                >
                  <Phone className="w-3 h-3" />
                  {contact.phone}
                </a>
              )}
              {(
                [
                  { key: 'facebook', label: 'Facebook' },
                  { key: 'zalo', label: 'Zalo' },
                  { key: 'github', label: 'GitHub' },
                  { key: 'linkedin', label: 'LinkedIn' },
                  { key: 'tiktok', label: 'TikTok' },
                  { key: 'website', label: 'Website' },
                ] as const
              ).map(({ key, label }) => {
                const raw = socials[key]?.trim();
                if (!raw) return null;
                const href =
                  key === 'zalo' && /^\d{9,12}$/.test(raw)
                    ? `https://zalo.me/${raw}`
                    : normalizeExternalUrl(raw);
                return (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:underline"
                  >
                    <span>{label}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 0.5. University / Organization & Syllabus Standard (for tailored AI roadmaps & exam prep) */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-violet-500" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Trường học / Tổ chức &amp; Chuẩn đánh giá (Tuỳ chọn)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Giúp AI Cố vấn, tạo Lộ trình và bộ câu hỏi Active Recall bám sát chuẩn đào tạo, hình thức thi và tài liệu của nơi bạn đang học/làm việc.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Tên trường / Cơ sở đào tạo / Doanh nghiệp
            </label>
            <input
              type="text"
              value={profile.schoolName ?? ''}
              onChange={(e) =>
                onUpdateProfile({ ...profile, schoolName: e.target.value })
              }
              placeholder="VD: Tên trường đại học, trung tâm đào tạo hoặc công ty của bạn..."
              className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Chuẩn đánh giá &amp; hình thức thi / KPI
            </label>
            <input
              type="text"
              value={profile.syllabusStandard ?? ''}
              onChange={(e) =>
                onUpdateProfile({ ...profile, syllabusStandard: e.target.value })
              }
              placeholder="VD: Thi giữa kỳ + cuối kỳ, thực hành, đồ án hoặc KPI theo quý..."
              className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-400">Chọn nhanh chuẩn:</span>
          {SCHOOL_STANDARD_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onUpdateProfile({ ...profile, syllabusStandard: preset.value })
              }
              className={`px-2 py-1 rounded-md text-[11px] border transition-colors ${
                profile.syllabusStandard === preset.value
                  ? 'border-violet-500 bg-violet-50 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-medium'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-violet-400'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>
      </>
      )}

      {activeProfileTab === 'schedule' && (
      <>
      {/* 0.75. Personal Habits, Chronotype & Auto-Learning Engine */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-indigo-500" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Thói quen cá nhân &amp; Nhịp sinh học riêng của bạn
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Mỗi tài khoản có nhịp sống khác nhau — hệ thống tự xếp học tập, thể dục &amp; đi chơi theo đúng thói quen bạn chọn.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 shrink-0">
            <GlassSwitch
              checked={habits.autoAdaptFromHistory}
              ariaLabel="Tự học từ lịch sử hoàn thành"
              onToggle={() =>
                updateHabits({ autoAdaptFromHistory: !habits.autoAdaptFromHistory })
              }
            />
            <span
              className="cursor-pointer select-none"
              onClick={() =>
                updateHabits({ autoAdaptFromHistory: !habits.autoAdaptFromHistory })
              }
            >
              Tự học từ lịch sử hoàn thành
            </span>
          </div>
        </div>

        {/* Chronotype selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(['early-bird', 'day-balanced', 'night-owl'] as Chronotype[]).map((ct) => {
            const meta = CHRONOTYPE_META[ct];
            const active = habits.chronotype === ct;
            return (
              <button
                key={ct}
                type="button"
                onClick={() => updateHabits({ chronotype: ct })}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-300'
                }`}
              >
                <p
                  className={`text-xs font-semibold ${
                    active
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {meta.label}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-snug">
                  {meta.tagline}
                </p>
              </button>
            );
          })}
        </div>

        {/* Preferred study window, Exercise days, Social days */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Khung giờ học/tập trung ưa thích
            </label>
            <select
              value={habits.preferredStudyPeriod}
              onChange={(e) =>
                updateHabits({
                  preferredStudyPeriod: e.target.value as UserHabitProfile['preferredStudyPeriod'],
                })
              }
              className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            >
              <option value="auto">Tự động theo nhịp sinh học &amp; lịch sử</option>
              <option value="morning">Ưu tiên Buổi sáng (06:30–11:30)</option>
              <option value="afternoon">Ưu tiên Buổi chiều (14:00–17:30)</option>
              <option value="evening">Ưu tiên Buổi tối (19:30–22:30)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Ngày tập thể dục / sinh hoạt ({formatMinutesToTime(habits.exerciseTimeMinute)})
            </label>
            <div className="flex flex-wrap items-center gap-1">
              {DAY_OPTIONS.map((d) => {
                const on = habits.exerciseDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleHabitDay('exerciseDays', d.value)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium border ${
                      on
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-500'
                    }`}
                  >
                    {d.label.replace('Thứ ', 'T').replace('Chủ nhật', 'CN')}
                  </button>
                );
              })}
              <input
                type="time"
                value={formatMinutesToTime(habits.exerciseTimeMinute)}
                onChange={(e) =>
                  updateHabits({ exerciseTimeMinute: parseTimeToMinutes(e.target.value) })
                }
                className="ml-1 px-1.5 py-0.5 rounded-md text-[11px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1 flex items-center gap-1">
              <Heart className="w-3 h-3 text-pink-500" />
              Ngày ưu tiên đi chơi / hẹn hò
            </label>
            <div className="flex flex-wrap items-center gap-1">
              {DAY_OPTIONS.map((d) => {
                const on = habits.preferredSocialDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleHabitDay('preferredSocialDays', d.value)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium border ${
                      on
                        ? 'border-pink-500 bg-pink-50 dark:bg-pink-500/20 text-pink-700 dark:text-pink-300'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-500'
                    }`}
                  >
                    {d.label.replace('Thứ ', 'T').replace('Chủ nhật', 'CN')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Learned Habit Banner */}
        <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-300 flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              Phân tích hành vi thực tế ({learnedHabits.bestPeriodLabel}):{' '}
            </span>
            {learnedHabits.summary}
          </div>
        </div>
      </section>

      {/* 1. User Role Mode & Balance Style */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-5">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Chế độ lập lịch theo vai trò
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(['professional', 'student', 'freelancer'] as UserMode[]).map((m) => {
              const meta = USER_MODE_META[m];
              const active = userMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    onUpdateProfile({
                      ...profile,
                      userMode: m,
                      workStartMinute: profile.workStartMinute ?? 8 * 60 + 30,
                      workEndMinute: profile.workEndMinute ?? 17 * 60 + 30,
                      workingDays: profile.workingDays ?? [1, 2, 3, 4, 5],
                    })
                  }
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-indigo-700 dark:text-indigo-300'
                        : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {meta.label}
                  </p>
                  <p className="text-[11px] mt-1 text-zinc-500 dark:text-zinc-400">
                    {meta.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Office hours configuration for Working Professionals & Freelancers */}
        {userMode !== 'student' && (
          <div className="p-4 rounded-xl border border-sky-200/80 dark:border-sky-500/30 bg-sky-50/40 dark:bg-sky-950/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Khung giờ làm việc hành chính &amp; ngày làm việc
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  AI sẽ tự chia Deep Work buổi sáng, phối hợp/họp, nghỉ trưa, triển khai dự án chiều và chốt việc cuối ngày đúng khung này.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: '08:00–17:00', s: 8 * 60, e: 17 * 60 },
                  { label: '08:30–17:30', s: 8 * 60 + 30, e: 17 * 60 + 30 },
                  { label: '09:00–18:00', s: 9 * 60, e: 18 * 60 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        workStartMinute: preset.s,
                        workEndMinute: preset.e,
                      })
                    }
                    className="px-2 py-1 rounded-md text-[11px] font-medium border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-zinc-900 text-sky-700 dark:text-sky-300 hover:bg-sky-100/70"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Bắt đầu làm việc
                </label>
                <input
                  type="time"
                  value={formatMinutesToTime(profile.workStartMinute ?? 8 * 60 + 30)}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      workStartMinute: parseTimeToMinutes(e.target.value),
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Kết thúc làm việc
                </label>
                <input
                  type="time"
                  value={formatMinutesToTime(profile.workEndMinute ?? 17 * 60 + 30)}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      workEndMinute: parseTimeToMinutes(e.target.value),
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                />
              </div>
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Các ngày đi làm trong tuần
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DAY_OPTIONS.map((d) => {
                    const active = workingDays.includes(d.value);
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => toggleWorkingDay(d.value)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'border-sky-600 bg-sky-600 text-white'
                            : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1 border-t border-zinc-100 dark:border-zinc-800">
          <Sliders className="w-4 h-4 text-indigo-500" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Phong cách cân bằng 4 trụ cột
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['study-first', 'balanced', 'income-first'] as FocusStyle[]).map((style) => {
            const meta = FOCUS_STYLE_META[style];
            const active = profile.focusStyle === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    focusStyle: style,
                    targetShiftsPerWeek:
                      style === 'study-first' ? 3 : style === 'balanced' ? 4 : 6,
                  })
                }
                className={`p-3.5 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {meta.label}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                  {meta.shortDesc}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Số ca làm mục tiêu/tuần
            </label>
            <input
              type="number"
              min={0}
              max={10}
              value={profile.targetShiftsPerWeek}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  targetShiftsPerWeek: Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Thời gian di chuyển (phút)
            </label>
            <input
              type="number"
              min={0}
              max={90}
              step={5}
              value={profile.commuteMinutes}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  commuteMinutes: Math.max(0, Number(e.target.value)),
                })
              }
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Giờ thức dậy
            </label>
            <input
              type="time"
              value={formatMinutesToTime(profile.wakeTimeMinute)}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  wakeTimeMinute: parseTimeToMinutes(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Giờ đi ngủ
            </label>
            <input
              type="time"
              value={formatMinutesToTime(profile.sleepTimeMinute)}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  sleepTimeMinute: parseTimeToMinutes(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
            Ghi chú lối sống / mục tiêu để AI hiểu bạn hơn
          </label>
          <textarea
            rows={2}
            value={profile.lifeNote}
            onChange={(e) =>
              onUpdateProfile({ ...profile, lifeNote: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
          />
        </div>
      </section>

      {/* 2. Work Shifts + Monthly Special Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Work Shift Templates */}
        <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Khung ca làm việc ({profile.workShifts.length})
            </h2>
          </div>

          <div className="space-y-2">
            {profile.workShifts.map((shift) => (
              <div
                key={shift.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50"
              >
                <div className="flex items-center gap-2.5 text-xs">
                  <GlassSwitch
                    checked={shift.enabled}
                    ariaLabel={`Bật ca làm việc ${shift.name}`}
                    onToggle={() =>
                      onUpdateProfile({
                        ...profile,
                        workShifts: profile.workShifts.map((s) =>
                          s.id === shift.id ? { ...s, enabled: !s.enabled } : s
                        ),
                      })
                    }
                  />
                  <div
                    className="cursor-pointer select-none"
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        workShifts: profile.workShifts.map((s) =>
                          s.id === shift.id ? { ...s, enabled: !s.enabled } : s
                        ),
                      })
                    }
                  >
                    <p className="font-medium text-zinc-800 dark:text-zinc-100">
                      {shift.name}
                    </p>
                    <p className="text-[11px] tabular-nums text-zinc-500">
                      {formatMinutesToTime(shift.startMinute)} –{' '}
                      {formatMinutesToTime(shift.endMinute)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfile({
                      ...profile,
                      workShifts: profile.workShifts.filter((s) => s.id !== shift.id),
                    })
                  }
                  className="p-1 text-zinc-400 hover:text-rose-500"
                  title="Xoá ca"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddShift} className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
            <p className="text-[11px] font-medium text-zinc-500">Thêm khung ca làm mới</p>
            <input
              type="text"
              value={newShiftName}
              onChange={(e) => setNewShiftName(e.target.value)}
              placeholder="Tên ca (VD: Ca gãy, Ca đêm...)"
              className="w-full px-3 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={newShiftStart}
                onChange={(e) => setNewShiftStart(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <span className="text-xs text-zinc-400">→</span>
              <input
                type="time"
                value={newShiftEnd}
                onChange={(e) => setNewShiftEnd(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm
              </button>
            </div>
          </form>
        </section>

        {/* Monthly Recurring Events */}
        <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-rose-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Sự kiện định kỳ theo tháng ({profile.monthlyEvents.length})
            </h2>
          </div>

          <div className="space-y-2">
            {profile.monthlyEvents.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Chưa có sự kiện định kỳ theo tháng (VD: họp CLB, sự kiện chuyên môn, việc gia đình cuối tuần).
              </p>
            ) : (
              profile.monthlyEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-2 px-3 py-2.5 rounded-lg border border-rose-200/70 dark:border-rose-500/25 bg-rose-50/40 dark:bg-rose-950/20"
                >
                  <div className="flex items-start gap-2.5 text-xs">
                    <div className="pt-0.5 shrink-0">
                      <GlassSwitch
                        checked={ev.enabled}
                        ariaLabel={`Bật sự kiện ${ev.title}`}
                        onToggle={() =>
                          onUpdateProfile({
                            ...profile,
                            monthlyEvents: profile.monthlyEvents.map((m) =>
                              m.id === ev.id ? { ...m, enabled: !m.enabled } : m
                            ),
                          })
                        }
                      />
                    </div>
                    <div
                      className="cursor-pointer select-none"
                      onClick={() =>
                        onUpdateProfile({
                          ...profile,
                          monthlyEvents: profile.monthlyEvents.map((m) =>
                            m.id === ev.id ? { ...m, enabled: !m.enabled } : m
                          ),
                        })
                      }
                    >
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {ev.title}
                      </p>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
                        {dayLabel(ev.dayOfWeek)} tuần thứ {ev.weekOfMonth} trong tháng ·{' '}
                        {formatMinutesToTime(ev.startMinute)}–
                        {formatMinutesToTime(ev.startMinute + ev.durationMinutes)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        monthlyEvents: profile.monthlyEvents.filter((m) => m.id !== ev.id),
                      })
                    }
                    className="p-1 text-zinc-400 hover:text-rose-500"
                    title="Xoá sự kiện"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddMonthly} className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
            <p className="text-[11px] font-medium text-zinc-500">Thêm sự kiện định kỳ tháng</p>
            <input
              type="text"
              value={newMonthlyTitle}
              onChange={(e) => setNewMonthlyTitle(e.target.value)}
              placeholder="VD: Họp tổng kết tháng, Sự kiện cuối tuần, Workshop..."
              className="w-full px-3 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newMonthlyDay}
                onChange={(e) => setNewMonthlyDay(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                {DAY_OPTIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
              <select
                value={newMonthlyWeek}
                onChange={(e) =>
                  setNewMonthlyWeek(Number(e.target.value) as 1 | 2 | 3 | 4)
                }
                className="px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                <option value={1}>Tuần 1 đầu tháng</option>
                <option value={2}>Tuần 2 (giữa tháng)</option>
                <option value={3}>Tuần 3 (giữa tháng)</option>
                <option value={4}>Tuần 4 cuối tháng</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={newMonthlyStart}
                onChange={(e) => setNewMonthlyStart(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <span className="text-xs text-zinc-400">→</span>
              <input
                type="time"
                value={newMonthlyEnd}
                onChange={(e) => setNewMonthlyEnd(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* 3. Fixed Weekly Schedule (School Timetable / Classes) */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {userMode === 'student'
                ? `Thời khóa biểu / Lịch cố định hằng tuần (${profile.fixedWeeklyEvents.length} buổi)`
                : `Lịch họp định kỳ & Lịch cố định hằng tuần (${profile.fixedWeeklyEvents.length} buổi)`}
            </h2>
          </div>
        </div>

        {/* Grouped by day */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {DAY_OPTIONS.map((d) => {
            const list = profile.fixedWeeklyEvents
              .filter((ev) => ev.dayOfWeek === d.value)
              .sort((a, b) => a.startMinute - b.startMinute);

            return (
              <div
                key={d.value}
                className="p-3 rounded-xl border border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                    {d.label}
                  </span>
                  <span className="text-[11px] text-zinc-400">{list.length} buổi</span>
                </div>

                {list.length === 0 ? (
                  <p className="text-[11px] text-zinc-400 italic">Trống lịch cố định</p>
                ) : (
                  <div className="space-y-1.5">
                    {list.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {ev.title}
                          </p>
                          <p className="text-[11px] tabular-nums text-blue-600 dark:text-blue-400">
                            {formatMinutesToTime(ev.startMinute)}–
                            {formatMinutesToTime(ev.startMinute + ev.durationMinutes)}
                          </p>
                          {ev.subtitle && (
                            <p className="text-[10px] text-zinc-400 truncate">
                              {ev.subtitle}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProfile({
                              ...profile,
                              fixedWeeklyEvents: profile.fixedWeeklyEvents.filter(
                                (item) => item.id !== ev.id
                              ),
                            })
                          }
                          className="p-1 text-zinc-400 hover:text-rose-500 shrink-0"
                          title="Xoá buổi học"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add fixed weekly event form — clean 2-row responsive grid (never overlaps time inputs) */}
        <form
          onSubmit={handleAddFixed}
          className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3 min-w-0">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Thứ
              </label>
              <select
                value={newFixedDay}
                onChange={(e) => setNewFixedDay(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
              >
                {DAY_OPTIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5 min-w-0">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Tên môn / Lịch cố định *
              </label>
              <input
                type="text"
                required
                value={newFixedTitle}
                onChange={(e) => setNewFixedTitle(e.target.value)}
                placeholder={
                  userMode === 'student'
                    ? 'VD: Lập trình Web, Tiếng Anh chuyên ngành...'
                    : 'VD: Họp giao ban đầu tuần, 1-on-1, Review Sprint...'
                }
                className="w-full h-9 px-2.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div className="md:col-span-4 min-w-0">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Địa điểm / Ghi chú
              </label>
              <input
                type="text"
                value={newFixedSub}
                onChange={(e) => setNewFixedSub(e.target.value)}
                placeholder="VD: Phòng học / Online Google Meet"
                className="w-full h-9 px-2.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4 min-w-0">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Giờ bắt đầu
              </label>
              <input
                type="time"
                value={newFixedStart}
                onChange={(e) => setNewFixedStart(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 dark:[color-scheme:dark]"
              />
            </div>
            <div className="sm:col-span-4 min-w-0">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Giờ kết thúc
              </label>
              <input
                type="time"
                value={newFixedEnd}
                onChange={(e) => setNewFixedEnd(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 dark:[color-scheme:dark]"
              />
            </div>
            <div className="sm:col-span-4 min-w-0">
              <button
                type="submit"
                className="w-full h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Thêm lịch</span>
              </button>
            </div>
          </div>
        </form>
      </section>
      </>
      )}

      {activeProfileTab === 'notifications' && (
      <>
      {/* Retention Integrations: Telegram Daily Digest, Google Calendar 2-Way Bridge & Chrome Extension */}
      <section className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-500" />
              Nhắc việc thông minh, Telegram, Google Calendar &amp; Chrome Tab mới
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Giữ nhịp học &amp; làm việc hằng ngày không bỏ lỡ phiên Môn khó hay thẻ Flashcard SM-2 đến hạn.
            </p>
          </div>
        </div>

        {/* Native Android Local Notifications (Default OFF, explicit permission on toggle, Quiet Hours) */}
        {(() => {
          const isNative = isNativeStoreApp();
          const notif = profile.notifications ?? {};
          const nativeOn = Boolean(notif.nativeRemindersEnabled);
          const srsOn = notif.srsReminderEnabled ?? true;
          const srsHour = notif.srsReminderHour ?? 20;
          const quietOn = notif.quietHoursEnabled ?? true;
          const quietStart = notif.quietHoursStartMinute ?? profile.sleepTimeMinute ?? 23 * 60;
          const quietEnd = notif.quietHoursEndMinute ?? profile.wakeTimeMinute ?? 7 * 60;

          const handleToggleNativeReminders = async () => {
            if (nativeOn) {
              onUpdateProfile({
                ...profile,
                notifications: { ...notif, nativeRemindersEnabled: false },
              });
              onNotify?.('Đã tắt nhắc việc nền và hủy các lịch nhắc đang chờ.');
              return;
            }
            if (isNative) {
              const perm = await requestNativeNotificationPermission();
              if (perm !== 'granted') {
                onNotify?.(
                  'Quyền thông báo chưa được cấp. Hãy cho phép thông báo trong Cài đặt Android để bật nhắc việc.',
                  'error'
                );
                return;
              }
            }
            onUpdateProfile({
              ...profile,
              notifications: {
                ...notif,
                nativeRemindersEnabled: true,
                remindBlocksBeforeMinutes: notif.remindBlocksBeforeMinutes ?? 5,
                srsReminderEnabled: srsOn,
                srsReminderHour: srsHour,
                srsReminderMinute: notif.srsReminderMinute ?? 0,
                quietHoursEnabled: quietOn,
                quietHoursStartMinute: quietStart,
                quietHoursEndMinute: quietEnd,
              },
            });
            onNotify?.(
              isNative
                ? 'Đã bật nhắc việc thông minh (trước block 5 phút & gộp Flashcard SRS 1 lần/ngày)!'
                : 'Đã lưu cấu hình nhắc việc (sẽ tự hoạt động khi bạn mở trên ứng dụng Android).'
            );
          };

          return (
            <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-500/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-bold flex items-center gap-1.5 text-indigo-800 dark:text-indigo-200">
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    Nhắc việc nền thông minh (Android App)
                  </p>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    Nhắc trước mỗi block học/làm việc <strong>5 phút</strong> (chạm mở thẳng đúng việc trong Timeline) và gộp nhắc <strong>Flashcard SRS đến hạn 1 lần/ngày</strong>.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={nativeOn}
                  onClick={() => void handleToggleNativeReminders()}
                  className={`pf-glass-switch relative inline-flex h-6 w-11 shrink-0 items-center rounded-full ${
                    nativeOn ? 'bg-indigo-600' : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                >
                  <span
                    className={`pf-switch-thumb inline-block h-4 w-4 transform rounded-full ${
                      nativeOn ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {!isNative && (
                <p className="text-[11px] px-3 py-2 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-indigo-200/60 dark:border-indigo-500/20 text-zinc-600 dark:text-zinc-300">
                  ℹ️ Tính năng nhắc việc nền này hiện chỉ hoạt động trên <strong>ứng dụng Android</strong> (PathFlow App). Trên bản Web sẽ không gửi thông báo nền hay báo lỗi, nhưng bạn vẫn có thể cài sẵn để đồng bộ sang điện thoại.
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {/* SRS Bundled Reminder */}
                <div className="p-3 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-2">
                      <GlassSwitch
                        checked={srsOn}
                        ariaLabel="Nhắc Flashcard SRS (gộp 1 lần/ngày)"
                        onToggle={() =>
                          onUpdateProfile({
                            ...profile,
                            notifications: {
                              ...notif,
                              srsReminderEnabled: !srsOn,
                            },
                          })
                        }
                      />
                      <span
                        className="cursor-pointer select-none"
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            notifications: {
                              ...notif,
                              srsReminderEnabled: !srsOn,
                            },
                          })
                        }
                      >
                        Nhắc Flashcard SRS (gộp 1 lần/ngày)
                      </span>
                    </div>
                    <select
                      value={srsHour}
                      disabled={!srsOn}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          notifications: {
                            ...notif,
                            srsReminderHour: Number(e.target.value),
                            srsReminderMinute: 0,
                          },
                        })
                      }
                      className="px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs disabled:opacity-50"
                    >
                      <option value={8}>08:00</option>
                      <option value={12}>12:00</option>
                      <option value={19}>19:00</option>
                      <option value={20}>20:00</option>
                      <option value={21}>21:00</option>
                    </select>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Chỉ gửi 1 thông báo tổng hợp khi có thẻ đến hạn ôn, chạm vào để mở thẳng phiên ôn SM-2.
                  </p>
                </div>

                {/* Quiet Hours */}
                <div className="p-3 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-2">
                      <GlassSwitch
                        checked={quietOn}
                        ariaLabel="Giờ yên lặng (Quiet Hours)"
                        onToggle={() =>
                          onUpdateProfile({
                            ...profile,
                            notifications: {
                              ...notif,
                              quietHoursEnabled: !quietOn,
                            },
                          })
                        }
                      />
                      <span
                        className="inline-flex items-center gap-1.5 cursor-pointer select-none"
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            notifications: {
                              ...notif,
                              quietHoursEnabled: !quietOn,
                            },
                          })
                        }
                      >
                        <Moon className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Giờ yên lặng (Quiet Hours)</span>
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-300">
                    <span>Từ</span>
                    <input
                      type="time"
                      disabled={!quietOn}
                      value={formatMinutesToTime(quietStart)}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          notifications: {
                            ...notif,
                            quietHoursStartMinute: parseTimeToMinutes(e.target.value),
                          },
                        })
                      }
                      className="px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs disabled:opacity-50"
                    />
                    <span>đến</span>
                    <input
                      type="time"
                      disabled={!quietOn}
                      value={formatMinutesToTime(quietEnd)}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          notifications: {
                            ...notif,
                            quietHoursEndMinute: parseTimeToMinutes(e.target.value),
                          },
                        })
                      }
                      className="px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs disabled:opacity-50"
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Không bắn thông báo trong giờ ngủ/nghỉ để bảo vệ giấc ngủ.
                  </p>
                </div>
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Telegram Digest */}
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 space-y-3">
            <p className="text-xs font-semibold flex items-center gap-1.5 text-sky-700 dark:text-sky-300">
              <Send className="w-3.5 h-3.5" />
              Telegram Bot Nhắc lịch sáng
            </p>
            <div className="space-y-2">
              <input
                type="text"
                value={profile.notifications?.telegramChatId ?? ''}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    notifications: {
                      ...profile.notifications,
                      telegramChatId: e.target.value,
                    },
                  })
                }
                placeholder="Nhập Telegram Chat ID (lấy từ @userinfobot)"
                className="w-full px-3 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span>Giờ gửi bản tin sáng:</span>
                <select
                  value={profile.notifications?.dailyDigestHour ?? 7}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      notifications: {
                        ...profile.notifications,
                        dailyDigestHour: Number(e.target.value),
                      },
                    })
                  }
                  className="px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                >
                  <option value={6}>06:00 sáng</option>
                  <option value={7}>07:00 sáng</option>
                  <option value={8}>08:00 sáng</option>
                </select>
              </div>
              <button
                type="button"
                disabled={sendingDigest}
                onClick={handleSendTestDigest}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {sendingDigest ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Gửi thử tóm tắt hôm nay
              </button>
            </div>
          </div>

          {/* Google Calendar 2-Way Bridge */}
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 space-y-3 flex flex-col justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CalendarSync className="w-3.5 h-3.5" />
                Đồng bộ 2 chiều Google / Apple Calendar
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Chiều đi: Xuất toàn bộ lịch PathFlow kèm nhắc trước 15 phút sang Google/Apple Calendar. Chiều về: Nhập file <code>.ics</code> từ Google Calendar vào Smart Import để AI tự tránh trùng lịch họp.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {onExportCalendarIcs && (
                <button
                  type="button"
                  onClick={onExportCalendarIcs}
                  className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  Xuất sang Calendar (.ics)
                </button>
              )}
              {onGoToSmartImport && (
                <button
                  type="button"
                  onClick={onGoToSmartImport}
                  className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  Nhập từ Calendar (.ics)
                </button>
              )}
            </div>
          </div>

          {/* Chrome Extension Companion */}
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 space-y-3 flex flex-col justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300">
                <Monitor className="w-3.5 h-3.5" />
                Chrome Extension · New Tab Dashboard
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Mỗi lần mở tab mới trên Chrome/Edge sẽ hiển thị ngay đồng hồ Focus, lịch học hôm nay và lối tắt ôn Flashcard SM-2. Bộ cài Manifest V3 nằm sẵn trong thư mục <code>chrome-extension/</code> của mã nguồn.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                  Notification.requestPermission().then((perm) => {
                    onNotify?.(
                      perm === 'granted'
                        ? 'Đã bật thông báo nhắc phiên Focus trên trình duyệt!'
                        : 'Bạn chưa cấp quyền thông báo trình duyệt.'
                    );
                  });
                } else {
                  onNotify?.('Thông báo trình duyệt đang ở trạng thái sẵn sàng!');
                }
              }}
              className="w-full py-2 px-3 rounded-lg text-xs font-semibold border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 bg-white dark:bg-zinc-900 hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
            >
              Bật thông báo đẩy trình duyệt (Web Push)
            </button>
          </div>
        </div>

        {digestPreview && (
          <div className="p-3.5 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/60 dark:bg-sky-950/20 space-y-1.5">
            <p className="text-[11px] font-semibold text-sky-800 dark:text-sky-200">
              Xem trước bản tin Morning Digest (gắn <code>TELEGRAM_BOT_TOKEN</code> trên Vercel để gửi tự động):
            </p>
            <pre className="text-[11px] whitespace-pre-wrap font-sans text-zinc-700 dark:text-zinc-300">
              {digestPreview}
            </pre>
          </div>
        )}
      </section>
      </>
      )}

      {/* Public Study Profile / Link-in-Bio Opt-In Settings (shown in Tab 1: Hồ sơ & Link Bio) */}
      {activeProfileTab === 'profile' && (
      <section className="p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/50 via-white to-emerald-50/40 dark:from-indigo-950/20 dark:via-zinc-900 dark:to-emerald-950/15 space-y-4">
        {(() => {
          const pub = {
            ...getDefaultPublicProfileSettings(),
            ...(profile.publicProfile ?? {}),
          };
          const bioLink = buildPublicProfileUrl(account.username);
          const updatePub = (patch: Partial<typeof pub>) => {
            const nextPub = { ...pub, ...patch };
            const nextProfile: UserLifestyleProfile = {
              ...profile,
              publicProfile: nextPub,
            };
            onUpdateProfile(nextProfile);
            onSyncPublicProfile?.(nextProfile);
          };

          return (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-indigo-500" />
                    Trang Hồ Sơ Học Tập Công Khai (Link-in-Bio TikTok / IG)
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Mặc định <strong>TẮT</strong> để bảo vệ quyền riêng tư. Khi bật, bạn bè có thể xem Đảo Cây, Streak và sao chép 1 chạm các lộ trình bạn chọn chia sẻ (tuyệt đối không lộ email hay lịch cá nhân).
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 shrink-0">
                  <GlassSwitch
                    checked={pub.enabled}
                    ariaLabel="Bật hồ sơ học tập công khai"
                    onToggle={() => {
                      const nextEnabled = !pub.enabled;
                      updatePub({ enabled: nextEnabled });
                      onNotify?.(
                        nextEnabled
                          ? `Đã bật hồ sơ công khai tại ${bioLink}`
                          : 'Đã tắt hồ sơ công khai — trang của bạn đã chuyển sang riêng tư.'
                      );
                    }}
                  />
                  <span
                    className="text-xs font-semibold text-zinc-800 dark:text-zinc-100 cursor-pointer select-none"
                    onClick={() => {
                      const nextEnabled = !pub.enabled;
                      updatePub({ enabled: nextEnabled });
                      onNotify?.(
                        nextEnabled
                          ? `Đã bật hồ sơ công khai tại ${bioLink}`
                          : 'Đã tắt hồ sơ công khai — trang của bạn đã chuyển sang riêng tư.'
                      );
                    }}
                  >
                    {pub.enabled ? 'Đang công khai' : 'Đang riêng tư'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <code className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-indigo-600 dark:text-indigo-300 truncate">
                  {bioLink}
                </code>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(bioLink);
                        onNotify?.('Đã sao chép link Bio để dán lên TikTok / IG / Facebook!');
                      } catch {
                        onNotify?.(`Link Bio của bạn: ${bioLink}`);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    📋 Copy link Bio
                  </button>
                  {onOpenPublicProfile && (
                    <button
                      type="button"
                      onClick={() => onOpenPublicProfile(account.username)}
                      className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold whitespace-nowrap"
                    >
                      Xem trang ↗
                    </button>
                  )}
                </div>
              </div>

              {pub.enabled && (
                <div className="space-y-3 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                      Giới thiệu ngắn (Bio)
                    </label>
                    <input
                      type="text"
                      value={pub.bio}
                      onChange={(e) => updatePub({ bio: e.target.value })}
                      placeholder="VD: Đang ôn IELTS 7.5 & luyện thuật toán mỗi ngày..."
                      maxLength={180}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs">
                    {[
                      { key: 'showGarden' as const, label: 'Hiện Đảo Cây Độc Bản' },
                      { key: 'showStreak' as const, label: 'Hiện Chuỗi Streak & Giờ Focus' },
                      { key: 'showRoadmaps' as const, label: 'Cho phép sao chép Lộ trình' },
                    ].map((opt) => (
                      <div key={opt.key} className="inline-flex items-center gap-2">
                        <GlassSwitch
                          checked={pub[opt.key]}
                          tone="emerald"
                          ariaLabel={opt.label}
                          onToggle={() => updatePub({ [opt.key]: !pub[opt.key] })}
                        />
                        <span
                          className="text-zinc-700 dark:text-zinc-200 font-medium cursor-pointer select-none"
                          onClick={() => updatePub({ [opt.key]: !pub[opt.key] })}
                        >
                          {opt.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {pub.showRoadmaps && roadmaps.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                        Chọn lộ trình muốn chia sẻ công khai:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {roadmaps.map((rm) => {
                          const curIds = pub.sharedRoadmapIds ?? [];
                          const selected = curIds.includes(rm.id);
                          return (
                            <button
                              key={rm.id}
                              type="button"
                              onClick={() => {
                                const nextIds = selected
                                  ? curIds.filter((id) => id !== rm.id)
                                  : [...curIds, rm.id];
                                updatePub({ sharedRoadmapIds: nextIds });
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                selected
                                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                              }`}
                            >
                              {selected ? '✓ ' : '+ '}
                              {rm.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          );
        })()}
      </section>
      )}

      {activeProfileTab === 'backup' && (
      <>
      {/* Sao lưu dữ liệu (Export / Restore JSON với xác nhận & bản sao dự phòng) */}
      {(onExportJson || onRestoreData) && (
        <section
          className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4"
          data-testid="data-backup-section"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Download className="w-4 h-4 text-indigo-500" />
              Sao lưu dữ liệu
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tự quản lý bản sao lưu ngoại tuyến cho tài khoản này bằng file JSON.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {onExportJson && (
              <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-2">
                <button
                  type="button"
                  onClick={onExportJson}
                  data-testid="download-backup-btn"
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  Tải bản sao lưu
                </button>
                <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Lưu lịch, lộ trình, tiến độ bài học, hồ sơ, chuỗi streak, <strong>Đảo Cây &amp; Thú đồng hành (kèm câu tự viết)</strong> thành file JSON trên máy (không chứa khóa API; chưa gồm bộ ôn thi/flashcard SM-2).
                </p>
              </div>
            )}

            {onRestoreData && (
              <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-2">
                <button
                  type="button"
                  onClick={() => backupFileInputRef.current?.click()}
                  data-testid="restore-backup-btn"
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  Khôi phục từ file
                </button>
                <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Mở file JSON đã sao lưu để <strong>khôi phục</strong> lịch, lộ trình, tiến độ, hồ sơ, streak, Đảo Cây và Thú đồng hành (file sao lưu cũ không có cây sẽ giữ nguyên cây đang có; điểm thưởng &amp; khóa API giữ nguyên). Trước khi thay, app tự lưu bản sao dự phòng bên dưới.
                </p>
                <input
                  ref={backupFileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleSelectBackupFile}
                  className="hidden"
                  data-testid="restore-backup-input"
                />
              </div>
            )}
          </div>

          {backupError && (
            <div
              role="alert"
              data-testid="backup-error-alert"
              className="p-3 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50/80 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{backupError}</span>
            </div>
          )}

          {pendingRestore && (
            <div
              role="dialog"
              aria-label="Xác nhận khôi phục dữ liệu"
              data-testid="restore-confirm-box"
              className="p-4 rounded-xl border border-amber-300 dark:border-amber-600/60 bg-amber-50/80 dark:bg-amber-950/30 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-amber-900 dark:text-amber-200">
                    Xác nhận khôi phục từ file “{pendingRestore.fileName}”?
                  </p>
                  <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                    Hiện tại: <strong>{roadmaps.length} lộ trình · {timelineBlocks.length} khung giờ</strong> → Trong file:{' '}
                    <strong>{pendingRestore.roadmapCount} lộ trình · {pendingRestore.blockCount} khung giờ</strong>.
                    Lịch, lộ trình và tiến độ hiện tại sẽ bị thay thế (app sẽ tự lưu một bản sao dữ liệu hiện tại trên máy trước khi khôi phục).
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="confirm-restore-btn"
                  onClick={() => {
                    onRestoreData?.(pendingRestore.data);
                    setPendingRestore(null);
                    setBackupError(null);
                    setSavedBackups(loadConflictBackups(account.id));
                  }}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                >
                  Xác nhận khôi phục
                </button>
                <button
                  type="button"
                  data-testid="cancel-restore-btn"
                  onClick={() => setPendingRestore(null)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          {/* Bản sao dự phòng đã tự lưu trên máy (trước khi khôi phục hoặc khi có xung đột Cloud) */}
          {savedBackups.length > 0 && (
            <div
              className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800 space-y-2"
              data-testid="saved-local-backups-list"
            >
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Bản dự phòng đã lưu trên máy ({savedBackups.length})
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Dùng để lấy lại dữ liệu cũ nếu bạn đổi ý sau khi khôi phục hoặc xử lý xung đột Cloud.
              </p>
              <div className="space-y-1.5">
                {savedBackups.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-800 dark:text-zinc-100 truncate">
                        {b.reason === 'before-json-restore'
                          ? 'Trước khi khôi phục từ file'
                          : b.reason === 'guest-carryover-skipped'
                          ? 'Lịch Khách đã bỏ qua (bản sao dự phòng)'
                          : b.reason === 'before-guest-merge'
                          ? 'Trước khi gộp lịch Khách'
                          : b.replacedSource === 'remote'
                          ? 'Bản Cloud cũ (khi xử lý xung đột)'
                          : 'Bản trên máy cũ (khi xử lý xung đột)'}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {new Date(b.createdAt).toLocaleString('vi-VN')} · {b.data.roadmaps.length} lộ trình · {b.data.timelineBlocks.length} khung giờ
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onRestoreData && (
                        <button
                          type="button"
                          data-testid="recover-backup-btn"
                          onClick={() => {
                            onRestoreData(b.data);
                            setSavedBackups(loadConflictBackups(account.id));
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 bg-white dark:bg-zinc-900 hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                        >
                          Khôi phục bản này
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          downloadBackupSnapshot({
                            label: b.reason,
                            data: b.data,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        Tải JSON
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Anonymous Product Funnel Privacy Opt-Out (Zero PII) — inside Tab 4: Sao lưu & Riêng tư */}
      <section className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0 flex-1">
          <p className="text-xs font-bold flex items-center gap-1.5 text-zinc-900 dark:text-zinc-100">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            Đo lường phễu sử dụng ẩn danh (Zero PII)
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Chỉ ghi nhận sự kiện thao tác ẩn danh (VD: mở app, tạo lịch, tải PDF) kèm mã phiên ngẫu nhiên để cải thiện sản phẩm. <strong>Tuyệt đối không gửi</strong> tên công việc, nội dung PDF, ghi chú hay email. Tắt nút bên cạnh để dừng gửi ngay lập tức.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={analyticsEnabled}
          onClick={() => {
            const nextEnabled = !analyticsEnabled;
            setAnalyticsOptOut(!nextEnabled);
            setAnalyticsEnabled(nextEnabled);
            onNotify?.(
              nextEnabled
                ? 'Đã bật đo lường ẩn danh (Zero PII).'
                : 'Đã tắt đo lường ẩn danh — dừng gửi sự kiện ngay lập tức.'
            );
          }}
          className={`pf-glass-switch relative inline-flex h-6 w-11 shrink-0 items-center rounded-full ${
            analyticsEnabled ? 'bg-emerald-600' : 'bg-zinc-300 dark:bg-zinc-700'
          }`}
        >
          <span
            className={`pf-switch-thumb inline-block h-4 w-4 transform rounded-full ${
              analyticsEnabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </section>

      {/* Store & GDPR Privacy Compliance / Account Deletion */}
      {onOpenLegalPage && (
        <section className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Quyền riêng tư, Pháp lý &amp; Xóa tài khoản (GDPR / Store Policy)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Dữ liệu của bạn được bảo vệ riêng tư theo chuẩn RLS. Bạn có thể xem chính sách bảo mật hoặc yêu cầu xóa toàn bộ tài khoản bất cứ lúc nào.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLegalPage('privacy')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Chính sách quyền riêng tư
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalPage('terms')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Điều khoản
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalPage('delete-account')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
            >
              Xóa tài khoản &amp; dữ liệu
            </button>
          </div>
        </section>
      )}
      </>
      )}
    </div>
  );
};
