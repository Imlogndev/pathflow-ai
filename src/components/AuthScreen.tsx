import React, { useEffect, useState } from 'react';
import {
  LogIn,
  UserPlus,
  ArrowRight,
  ArrowLeft,
  Shield,
  Users,
  Cloud,
  Loader2,
  MailCheck,
  KeyRound,
  Gift,
  Eye,
  EyeOff,
  Mail,
  Lock,
  BookOpen,
  Video,
  Trees,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { AppData, FocusStyle, UserAccount, UserMode } from '../types';
import { PathFlowLogo } from './PathFlowLogo';
import { StudyRoomBackdropSvg } from './StudyRoomBackdropSvg';
import {
  loginWithCredentials,
  registerNewAccount,
  setActiveSession,
} from '../utils/accounts';
import { isSupabaseConfigured } from '../services/supabaseClient';
import {
  checkGoogleOAuthStatus,
  consumeOAuthCallbackError,
  getSupabaseOAuthCallbackUrl,
  GoogleOAuthStatus,
  sendPasswordResetEmail,
  signInCloudAccount,
  signInWithGoogleOAuth,
  signUpCloudAccount,
} from '../services/cloudService';
import { ACCENT_STYLES, FOCUS_STYLE_META, USER_MODE_META } from '../utils/styles';

const PROFESSION_GROUPS: {
  group: string;
  items: { label: string; defaultMode: UserMode }[];
}[] = [
  {
    group: 'Công nghệ & Kỹ thuật',
    items: [
      { label: 'Lập trình viên / Kỹ sư phần mềm', defaultMode: 'professional' },
      { label: 'Data / AI Engineer', defaultMode: 'professional' },
      { label: 'Thiết kế UI/UX & Đồ họa', defaultMode: 'professional' },
      { label: 'QA / Tester / DevOps', defaultMode: 'professional' },
      { label: 'Kỹ sư Cơ khí / Điện tử / Xây dựng', defaultMode: 'professional' },
    ],
  },
  {
    group: 'Kinh doanh & Văn phòng',
    items: [
      { label: 'Nhân viên văn phòng / Hành chính', defaultMode: 'professional' },
      { label: 'Marketing / Truyền thông', defaultMode: 'professional' },
      { label: 'Kinh doanh / Sales', defaultMode: 'professional' },
      { label: 'Tài chính / Kế toán / Ngân hàng', defaultMode: 'professional' },
      { label: 'Nhân sự (HR) / Tuyển dụng', defaultMode: 'professional' },
      { label: 'Quản lý dự án (PM / BA / PO)', defaultMode: 'professional' },
    ],
  },
  {
    group: 'Học tập & Giáo dục',
    items: [
      { label: 'Sinh viên Đại học / Cao đẳng', defaultMode: 'student' },
      { label: 'Học sinh THPT / Luyện thi', defaultMode: 'student' },
      { label: 'Giáo viên / Giảng viên', defaultMode: 'professional' },
      { label: 'Học viên cao học / Nghiên cứu sinh', defaultMode: 'student' },
    ],
  },
  {
    group: 'Tự do, Sáng tạo & Kinh doanh riêng',
    items: [
      { label: 'Freelancer / Làm việc tự do', defaultMode: 'freelancer' },
      { label: 'Content Creator / Tổ chức sự kiện', defaultMode: 'freelancer' },
      { label: 'Chủ doanh nghiệp / Kinh doanh riêng', defaultMode: 'freelancer' },
    ],
  },
  {
    group: 'Y tế, Pháp lý & Dịch vụ',
    items: [
      { label: 'Bác sĩ / Điều dưỡng / Dược sĩ', defaultMode: 'professional' },
      { label: 'Luật sư / Chuyên viên pháp chế', defaultMode: 'professional' },
      { label: 'Dịch vụ / Nhà hàng / Khách sạn', defaultMode: 'professional' },
    ],
  },
];

const GoogleLogoMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.99-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.29 6.61l3.99 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
    />
  </svg>
);

interface AuthScreenProps {
  accounts: UserAccount[];
  onAuthenticated: (
    account: UserAccount,
    cloudData?: AppData,
    cloudUpdatedAt?: string | null
  ) => void;
  initialMode?: 'login' | 'register';
  onBackToLanding?: () => void;
  onEnterGuestMode?: () => void;
  onOpenLegalPage?: (slug: 'privacy' | 'terms' | 'delete-account') => void;
  incomingReferralCode?: string | null;
  pendingTemplateTitle?: string | null;
  onTryTemplateAsGuest?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  accounts,
  onAuthenticated,
  initialMode = 'login',
  onBackToLanding,
  onEnterGuestMode,
  onOpenLegalPage,
  incomingReferralCode,
  pendingTemplateTitle,
  onTryTemplateAsGuest,
}) => {
  const isCloud = isSupabaseConfigured;
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  // Password visibility toggles
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);

  // Live Google OAuth provider check
  const [googleStatus, setGoogleStatus] = useState<GoogleOAuthStatus>({
    enabled: false,
    checked: false,
    callbackUrl: getSupabaseOAuthCallbackUrl(),
  });

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState(isCloud ? '' : 'demo');
  const [loginPass, setLoginPass] = useState(isCloud ? '' : '123456');

  // Register fields
  const [regUserMode, setRegUserMode] = useState<UserMode>('student');
  const [regIdentifier, setRegIdentifier] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regProfessionSelect, setRegProfessionSelect] = useState(
    'Sinh viên Đại học / Cao đẳng'
  );
  const [regCustomProfession, setRegCustomProfession] = useState('');
  const [regFocusStyle, setRegFocusStyle] = useState<FocusStyle>('balanced');
  const [regShifts, setRegShifts] = useState(4);
  const [regWorkStart, setRegWorkStart] = useState(8 * 60 + 30);
  const [regWorkEnd, setRegWorkEnd] = useState(17 * 60 + 30);
  const [regWorkingDays, setRegWorkingDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [regGoalTitle, setRegGoalTitle] = useState('');

  useEffect(() => {
    const callbackErr = consumeOAuthCallbackError();
    if (callbackErr) {
      setError(callbackErr);
    }
    if (!isCloud) return;
    let active = true;
    checkGoogleOAuthStatus().then((status) => {
      if (active) setGoogleStatus(status);
    });
    return () => {
      active = false;
    };
  }, [isCloud]);

  const resolvedRoleTitle =
    regProfessionSelect === '__other__'
      ? regCustomProfession.trim() || 'Thành viên PathFlow'
      : regProfessionSelect;

  const handleSelectProfession = (value: string) => {
    setRegProfessionSelect(value);
    for (const grp of PROFESSION_GROUPS) {
      const found = grp.items.find((it) => it.label === value);
      if (found) {
        setRegUserMode(found.defaultMode);
        break;
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (isCloud) {
      setSubmitting(true);
      try {
        const res = await signInCloudAccount(loginIdentifier, loginPass);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthenticated(res.account, res.data, res.updatedAt);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const res = loginWithCredentials(loginIdentifier, loginPass);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onAuthenticated(res.account);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (isCloud) {
      setSubmitting(true);
      try {
        const res = await signUpCloudAccount({
          identifier: regIdentifier,
          password: regPassword,
          displayName: regDisplayName || regIdentifier.split('@')[0],
          roleTitle: resolvedRoleTitle,
          userMode: regUserMode,
          focusStyle: regFocusStyle,
          targetShiftsPerWeek: regShifts,
          workStartMinute: regWorkStart,
          workEndMinute: regWorkEnd,
          workingDays: regWorkingDays,
          initialGoalTitle:
            regGoalTitle ||
            (regUserMode === 'student'
              ? 'Lộ trình học tập cá nhân'
              : 'Kế hoạch Công việc & Phát triển sự nghiệp'),
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        if (res.needsEmailConfirmation) {
          setInfoMessage(res.message);
          setMode('login');
          setLoginIdentifier(regIdentifier);
          setLoginPass('');
          return;
        }
        onAuthenticated(res.account, res.data, res.updatedAt);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const res = registerNewAccount({
      username: regIdentifier,
      password: regPassword,
      displayName: regDisplayName || regIdentifier,
      roleTitle: resolvedRoleTitle,
      userMode: regUserMode,
      focusStyle: regFocusStyle,
      targetShiftsPerWeek: regShifts,
      workStartMinute: regWorkStart,
      workEndMinute: regWorkEnd,
      workingDays: regWorkingDays,
      initialGoalTitle:
        regGoalTitle ||
        (regUserMode === 'student'
          ? 'Lộ trình học tập cá nhân'
          : 'Kế hoạch Công việc & Phát triển sự nghiệp'),
      initialGoalCategory: regUserMode === 'student' ? 'Học tập' : 'Công việc & Sự nghiệp',
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onAuthenticated(res.account);
  };

  const handleQuickEnter = (account: UserAccount) => {
    setActiveSession(account.id);
    onAuthenticated(account);
  };

  const handleGoogleLogin = async () => {
    setError('');
    setInfoMessage('');
    if (!isCloud) {
      setError('Đăng nhập Google yêu cầu chế độ Cloud Sync.');
      return;
    }
    setOauthLoading(true);
    try {
      const res = await signInWithGoogleOAuth();
      if (!res.ok) {
        if (res.code === 'PROVIDER_DISABLED') {
          setGoogleStatus((prev) => ({
            ...prev,
            enabled: false,
            checked: true,
            callbackUrl: res.callbackUrl || prev.callbackUrl,
          }));
          return;
        }
        setError(res.error);
      }
    } finally {
      setOauthLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const res = await sendPasswordResetEmail(forgotEmail);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfoMessage(res.message);
      setForgotEmail('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-x-clip bg-[#FAFAFB] dark:bg-[#090D16] text-zinc-900 dark:text-zinc-100 flex flex-col justify-center p-3 sm:p-6 lg:p-8">
      {/* Subtle Brand Mesh (Indigo -> Teal -> Emerald) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(ellipse 65% 50% at 15% 10%, rgba(99,102,241,0.12), transparent 65%), radial-gradient(ellipse 55% 45% at 85% 90%, rgba(16,185,129,0.10), transparent 65%)',
        }}
      />

      <main className="w-full max-w-5xl mx-auto pf-view-enter">
        {/* Top Minimal Strip */}
        <div className="flex items-center justify-between gap-3 mb-3.5 px-1">
          <div className="flex items-center gap-2.5">
            <PathFlowLogo size={32} className="shadow-sm rounded-xl shrink-0" />
            <span className="text-sm font-bold tracking-tight text-zinc-950 dark:text-white">
              PathFlow AI
            </span>
          </div>
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-white dark:bg-white/[0.06] border border-zinc-200/90 dark:border-white/12 shadow-2xs transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Trang giới thiệu</span>
            </button>
          )}
        </div>

        {/* Unified Split-Screen Card */}
        <div className="rounded-3xl border border-zinc-200/90 dark:border-white/12 bg-white dark:bg-[#0F1624] shadow-[0_24px_70px_-28px_rgba(11,18,32,0.20)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* MOBILE TOP MOOD BANNER (~120px) — Cà phê mưa fading smoothly into form */}
          <div className="lg:hidden relative h-[120px] bg-[#0B1220] overflow-hidden">
            <StudyRoomBackdropSvg
              themeId="rain-cafe"
              phase="focus"
              className="absolute inset-0 w-full h-full object-cover opacity-85"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#0B1220]/40 via-[#0B1220]/78 via-72% to-white dark:to-[#0F1624]"
            />
            <div className="relative z-10 h-full px-5 pb-7 flex flex-col justify-end">
              <span className="inline-flex items-center gap-1.5 w-fit px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#0B1220]/75 border border-white/15 text-emerald-300 mb-1.5">
                <Cloud className="w-3 h-3" />
                {isCloud ? 'Đồng bộ Cloud an toàn' : 'Chế độ cục bộ'}
              </span>
              <p className="text-sm font-bold text-white drop-shadow-xs leading-snug">
                Không gian học tập trung · Cà phê mưa 24/7
              </p>
            </div>
          </div>

          {/* DESKTOP LEFT MOOD PANEL (Obsidian #0B1220 + Cà phê mưa SVG + smooth right fade) */}
          <div className="hidden lg:flex lg:col-span-5 relative bg-[#0B1220] text-white p-8 flex-col justify-between gap-7 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
            {/* Reusable Rain Cafe SVG Mood Backdrop */}
            <StudyRoomBackdropSvg
              themeId="rain-cafe"
              phase="focus"
              className="absolute inset-0 w-full h-full object-cover opacity-50 scale-[1.03]"
            />
            {/* Smooth Dark Obsidian Gradient melting toward right edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(105deg, rgba(11,18,32,0.58) 0%, rgba(11,18,32,0.82) 55%, rgba(11,18,32,0.97) 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 80% 50% at 10% 0%, rgba(99,102,241,0.28), transparent 60%), radial-gradient(ellipse 70% 45% at 90% 100%, rgba(16,185,129,0.22), transparent 65%)',
              }}
            />

            <div className="relative z-10 space-y-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-emerald-300 backdrop-blur-sm">
                <Cloud className="w-3.5 h-3.5" />
                <span>{isCloud ? 'Đồng bộ Cloud an toàn' : 'Chế độ cục bộ'}</span>
              </div>

              <div className="space-y-2.5">
                <h1 className="text-2xl font-bold tracking-tight leading-[1.22]">
                  Một không gian — đồng bộ mọi lịch học, việc làm &amp; đời sống.
                </h1>
                <p className="text-[13px] leading-relaxed text-zinc-300">
                  Mọi lộ trình, thẻ ôn SM-2, Ghi chú phòng học và Đảo Cây được lưu riêng tư, mở
                  liền mạch trên máy tính lẫn điện thoại.
                </p>
              </div>

              {/* 3 Real V12 Highlights */}
              <div className="space-y-3 pt-1">
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#0B1220]/70 border border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xs">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0">
                    <Video className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Phòng học chung 24/7 Cam/Mic</p>
                    <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed">
                      6 vibe từ GenZ đến Cổ điển, Cam/Mic bật khi cần, Chat &amp; Ghi chú tự lưu Cloud.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#0B1220]/70 border border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xs">
                  <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-400/30 text-teal-300 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Ôn thi AI từ PDF</p>
                    <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed">
                      Tạo Flashcard SM-2 kèm số trang trích dẫn và tự rải lịch ôn đều trước ngày thi.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#0B1220]/70 border border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xs">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
                    <Trees className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Đảo Cây &amp; Đồng hồ 24h</p>
                    <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed">
                      Trồng cây độc bản sau mỗi phiên tập trung thật, quản lý cả ngày trên mặt đồng hồ 24h.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {isCloud ? (
              <div className="relative z-10 pt-5 border-t border-white/12 flex items-center gap-2.5 text-[11px] text-zinc-300">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Dữ liệu riêng tư · Không quảng cáo · Toàn quyền tải bản sao lưu hoặc xóa tài khoản.
                </span>
              </div>
            ) : (
              <div className="relative z-10 space-y-2.5 pt-4 border-t border-white/12">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                  <Users className="w-3.5 h-3.5 text-teal-400" />
                  <span>Tài khoản đã có trên máy này ({accounts.length})</span>
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {accounts.map((acc) => {
                    const st = ACCENT_STYLES[acc.avatarColor] || ACCENT_STYLES.indigo;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => handleQuickEnter(acc)}
                        className="w-full p-2.5 rounded-xl border border-white/12 bg-white/[0.06] hover:bg-white/[0.12] hover:border-teal-400/60 transition-all flex items-center justify-between gap-2.5 text-left group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg ${st.dot} text-white font-semibold text-xs flex items-center justify-center shrink-0`}
                          >
                            {acc.displayName.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {acc.displayName}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              @{acc.username} · {acc.roleTitle}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-teal-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Clean Crisp Light/Dark Auth Form Panel */}
          <div className="lg:col-span-7 p-5 sm:p-8 lg:p-9 bg-white dark:bg-[#0F1624]">
            {/* Segmented Mode Switcher */}
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="inline-flex rounded-xl border border-zinc-200 dark:border-white/12 bg-zinc-100/90 dark:bg-[#0B1220] p-1">
                <button
                  type="button"
                  data-testid="auth-mode-login"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfoMessage('');
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    mode === 'login'
                      ? 'bg-white dark:bg-white/12 text-zinc-950 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Đăng nhập</span>
                </button>
                <button
                  type="button"
                  data-testid="auth-mode-register"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setInfoMessage('');
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    mode === 'register'
                      ? 'bg-white dark:bg-white/12 text-zinc-950 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tạo tài khoản</span>
                </button>
              </div>
            </div>

            {incomingReferralCode && mode === 'register' && (
              <div className="mb-5 px-3.5 py-2.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50/80 dark:bg-teal-500/10 text-xs text-teal-900 dark:text-teal-200 flex items-center gap-2">
                <Gift className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>
                  Mã giới thiệu <strong>{incomingReferralCode}</strong> đang được ghi nhận — tạo
                  tài khoản miễn phí để đồng bộ lộ trình &amp; học cùng bạn bè!
                </span>
              </div>
            )}

            {/* Heading */}
            {mode !== 'forgot' && (
              <div className="mb-5">
                <h2 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-white">
                  {mode === 'login' ? 'Chào mừng trở lại' : 'Tạo không gian PathFlow'}
                </h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  {mode === 'login'
                    ? googleStatus.checked && googleStatus.enabled
                      ? 'Tiếp tục nhanh bằng Google hoặc đăng nhập bằng tài khoản của bạn.'
                      : 'Đăng nhập bằng tên đăng nhập hoặc Email của bạn.'
                    : 'Miễn phí khởi tạo lộ trình và đồng bộ dữ liệu trên mọi thiết bị.'}
                </p>
              </div>
            )}

            {/* Selected Template Notice + Try in Guest Mode option */}
            {pendingTemplateTitle && mode !== 'forgot' && (
              <div
                data-testid="auth-pending-template-banner"
                className="mb-4 rounded-xl border border-teal-200 dark:border-teal-500/40 bg-teal-50/70 dark:bg-teal-950/30 p-3.5 space-y-2.5"
              >
                <div className="text-xs text-teal-950 dark:text-teal-100 leading-relaxed">
                  Đang chọn mẫu: <strong>{pendingTemplateTitle}</strong>. Đăng ký hoặc đăng nhập để
                  thêm ngay vào tài khoản của bạn.
                </div>
                {onTryTemplateAsGuest && (
                  <button
                    type="button"
                    data-testid="auth-try-template-guest-btn"
                    onClick={onTryTemplateAsGuest}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold border border-teal-300 dark:border-teal-500/50 bg-white dark:bg-[#0B1220] text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-500/15 transition-colors"
                  >
                    Dùng thử ngay ở Chế độ Khách (không ghi đè lịch hiện có)
                  </button>
                )}
              </div>
            )}

            {/* Google Sign-In Block — ONLY rendered when Supabase Google OAuth provider is enabled */}
            {isCloud && mode !== 'forgot' && googleStatus.checked && googleStatus.enabled && (
              <div className="mb-5">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={oauthLoading || submitting}
                  className="group relative w-full h-12 px-4 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#0B1220] hover:bg-zinc-50 dark:hover:bg-white/[0.06] shadow-2xs transition-all flex items-center justify-between gap-3 disabled:opacity-60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-zinc-50 dark:bg-white/10 border border-zinc-200/70 dark:border-white/10 flex items-center justify-center shrink-0">
                      {oauthLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                      ) : (
                        <GoogleLogoMark className="w-4 h-4" />
                      )}
                    </span>
                    <span className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                      {oauthLoading
                        ? 'Đang kết nối Google...'
                        : mode === 'register'
                        ? 'Đăng ký nhanh với Google'
                        : 'Tiếp tục với Google'}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    1 chạm
                  </span>
                </button>

                <div className="relative my-5 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-zinc-200 dark:border-white/10" />
                  </div>
                  <span className="relative bg-white dark:bg-[#0F1624] px-3 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    hoặc dùng Email / Tên đăng nhập
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                data-testid="auth-error-alert"
                className="mb-4 px-3.5 py-3 rounded-xl border border-rose-200 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-500/10 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="mb-4 px-3.5 py-3 rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2"
              >
                <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            {mode === 'forgot' ? (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-white flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    Đặt lại mật khẩu qua Email
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                    Nhập địa chỉ Email đã đăng ký. Hệ thống sẽ gửi liên kết xác minh để bạn tự tạo
                    mật khẩu mới.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="pf-forgot-email"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    Email của bạn
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="pf-forgot-email"
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="ban@example.com"
                      className="w-full h-12 pl-10 pr-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 h-12 rounded-xl bg-gradient-to-r from-[#4F46E5] via-[#0D9488] to-[#059669] hover:brightness-105 text-white text-xs font-bold transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Gửi liên kết đặt lại mật khẩu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="h-12 px-4 rounded-xl border border-zinc-300 dark:border-white/15 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-white/10"
                  >
                    Quay lại
                  </button>
                </div>
              </form>
            ) : mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="pf-login-identifier"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    Tên đăng nhập hoặc Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="pf-login-identifier"
                      data-testid="auth-login-identifier"
                      type="text"
                      required
                      autoComplete="username"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="vd: ten_dang_nhap hoặc email@example.com"
                      className="w-full h-12 pl-10 pr-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="pf-login-password"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Mật khẩu
                    </label>
                    {isCloud && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError('');
                          setInfoMessage('');
                          if (loginIdentifier.includes('@')) {
                            setForgotEmail(loginIdentifier);
                          }
                        }}
                        className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline py-1"
                      >
                        Quên mật khẩu?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="pf-login-password"
                      data-testid="auth-login-password"
                      type={showLoginPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginPass}
                      onChange={(e) => setLoginPass(e.target.value)}
                      placeholder="Nhập mật khẩu của bạn"
                      className="w-full h-12 pl-10 pr-12 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      aria-label={showLoginPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-lg"
                    >
                      {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  data-testid="auth-login-submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl text-sm font-bold bg-gradient-to-r from-[#4F46E5] via-[#0D9488] to-[#059669] hover:brightness-105 text-white shadow-md shadow-teal-600/20 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Đăng nhập vào không gian</span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>

                <p className="text-center text-xs text-zinc-600 dark:text-zinc-400 pt-1">
                  Chưa có tài khoản?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setInfoMessage('');
                    }}
                    className="font-bold text-teal-700 dark:text-teal-300 hover:underline"
                  >
                    Tạo miễn phí ngay
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="pf-reg-name"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Họ tên hiển thị *
                    </label>
                    <input
                      id="pf-reg-name"
                      data-testid="auth-reg-name"
                      type="text"
                      required
                      value={regDisplayName}
                      onChange={(e) => setRegDisplayName(e.target.value)}
                      placeholder="VD: Minh Anh"
                      className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pf-reg-profession"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Nghề nghiệp / Vai trò
                    </label>
                    <select
                      id="pf-reg-profession"
                      value={regProfessionSelect}
                      onChange={(e) => handleSelectProfession(e.target.value)}
                      className="w-full h-12 px-3 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                    >
                      {PROFESSION_GROUPS.map((grp) => (
                        <optgroup key={grp.group} label={grp.group}>
                          {grp.items.map((item) => (
                            <option key={item.label} value={item.label}>
                              {item.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                      <option value="__other__">Khác (Tự nhập nghề nghiệp...)</option>
                    </select>
                  </div>
                </div>

                {regProfessionSelect === '__other__' && (
                  <div>
                    <label
                      htmlFor="pf-reg-custom-prof"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Nhập nghề nghiệp / lĩnh vực của bạn
                    </label>
                    <input
                      id="pf-reg-custom-prof"
                      type="text"
                      required
                      value={regCustomProfession}
                      onChange={(e) => setRegCustomProfession(e.target.value)}
                      placeholder="VD: Chuyên viên Logistics, Kiến trúc sư nội thất..."
                      className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="pf-reg-identifier"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      Tên đăng nhập hoặc Email *
                    </label>
                    <input
                      id="pf-reg-identifier"
                      data-testid="auth-reg-identifier"
                      type="text"
                      required
                      autoComplete="username"
                      value={regIdentifier}
                      onChange={(e) => setRegIdentifier(e.target.value)}
                      placeholder="vd: ten_dang_nhap hoặc email"
                      className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pf-reg-password"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      {isCloud ? 'Mật khẩu (tối thiểu 6 ký tự) *' : 'Mật khẩu (tối thiểu 4 ký tự) *'}
                    </label>
                    <div className="relative">
                      <input
                        id="pf-reg-password"
                        data-testid="auth-reg-password"
                        type={showRegPass ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        minLength={isCloud ? 6 : 4}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full h-12 pl-3.5 pr-12 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPass((v) => !v)}
                        aria-label={showRegPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-lg"
                      >
                        {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Chế độ lịch trình phù hợp
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(['professional', 'student', 'freelancer'] as const).map((m) => {
                      const meta = USER_MODE_META[m];
                      const selected = regUserMode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setRegUserMode(m)}
                          className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-all ${
                            selected
                              ? 'border-teal-600 dark:border-teal-400 bg-teal-50/80 dark:bg-teal-500/15'
                              : 'border-zinc-200 dark:border-white/12 bg-white dark:bg-[#0B1220] hover:border-zinc-300 dark:hover:border-white/25'
                          }`}
                        >
                          <p
                            className={`text-xs font-semibold ${
                              selected
                                ? 'text-teal-800 dark:text-teal-200'
                                : 'text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            {meta.label}
                          </p>
                          <p className="text-[10px] mt-0.5 text-zinc-600 dark:text-zinc-400">
                            {meta.badge}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Phong cách cân bằng cuộc sống
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(['balanced', 'study-first', 'income-first'] as const).map((style) => {
                      const meta = FOCUS_STYLE_META[style];
                      const selected = regFocusStyle === style;
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() => {
                            setRegFocusStyle(style);
                            setRegShifts(
                              style === 'study-first' ? 3 : style === 'balanced' ? 4 : 6
                            );
                          }}
                          className={`min-h-[44px] p-2.5 rounded-xl border text-left transition-all ${
                            selected
                              ? 'border-teal-600 dark:border-teal-400 bg-teal-50/80 dark:bg-teal-500/15'
                              : 'border-zinc-200 dark:border-white/12 bg-white dark:bg-[#0B1220] hover:border-zinc-300 dark:hover:border-white/25'
                          }`}
                        >
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {meta.label}
                          </p>
                          <p className="text-[10px] text-zinc-600 dark:text-zinc-400 mt-0.5">
                            {meta.recommendedShifts}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {regUserMode !== 'student' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Khung giờ làm việc chính
                      </label>
                      <select
                        value={`${regWorkStart}-${regWorkEnd}`}
                        onChange={(e) => {
                          const [s, en] = e.target.value.split('-').map(Number);
                          setRegWorkStart(s);
                          setRegWorkEnd(en);
                        }}
                        className="w-full h-12 px-3 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220]"
                      >
                        <option value={`${8 * 60}-${17 * 60}`}>08:00 – 17:00 (Hành chính sớm)</option>
                        <option value={`${8 * 60 + 30}-${17 * 60 + 30}`}>
                          08:30 – 17:30 (Hành chính chuẩn)
                        </option>
                        <option value={`${9 * 60}-${18 * 60}`}>09:00 – 18:00 (Tech / Agency)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Ngày làm việc trong tuần
                      </label>
                      <select
                        value={regWorkingDays.length === 6 ? 'mon-sat' : 'mon-fri'}
                        onChange={(e) =>
                          setRegWorkingDays(
                            e.target.value === 'mon-sat' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5]
                          )
                        }
                        className="w-full h-12 px-3 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220]"
                      >
                        <option value="mon-fri">Thứ 2 – Thứ 6 (Nghỉ T7 &amp; CN)</option>
                        <option value="mon-sat">Thứ 2 – Thứ 7 (Nghỉ Chủ nhật)</option>
                      </select>
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className={regUserMode === 'student' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                    <label
                      htmlFor="pf-reg-goal"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                    >
                      {regUserMode === 'student'
                        ? 'Mục tiêu lộ trình học đầu tiên'
                        : 'Dự án trọng tâm / Mục tiêu phát triển'}
                    </label>
                    <input
                      id="pf-reg-goal"
                      type="text"
                      value={regGoalTitle}
                      onChange={(e) => setRegGoalTitle(e.target.value)}
                      placeholder={
                        regUserMode === 'student'
                          ? 'VD: IELTS 7.0, Học kỳ CNTT, Thiết kế UI/UX...'
                          : 'VD: Hoàn thành KPI, Học AI ứng dụng, Lên Senior...'
                      }
                      className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                    />
                  </div>
                  {regUserMode === 'student' && (
                    <div>
                      <label
                        htmlFor="pf-reg-shifts"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                      >
                        Số ca làm/tuần
                      </label>
                      <input
                        id="pf-reg-shifts"
                        type="number"
                        min={0}
                        max={10}
                        value={regShifts}
                        onChange={(e) => setRegShifts(Number(e.target.value))}
                        className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0B1220] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  data-testid="auth-reg-submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl text-sm font-bold bg-gradient-to-r from-[#4F46E5] via-[#0D9488] to-[#059669] hover:brightness-105 text-white shadow-md shadow-teal-600/20 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Tạo tài khoản &amp; Khởi tạo lộ trình</span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}

            {/* Direct Guest Mode Shortcut at Bottom of Form */}
            {onEnterGuestMode && (
              <div className="mt-5 pt-4 border-t border-zinc-200/80 dark:border-white/10">
                <button
                  type="button"
                  data-testid="auth-guest-mode-btn"
                  onClick={onEnterGuestMode}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-white/12 bg-zinc-50 hover:bg-zinc-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] text-xs font-semibold text-zinc-800 dark:text-zinc-100 inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Zap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Dùng thử không cần tài khoản →</span>
                </button>
              </div>
            )}

            <p className="mt-4 pt-3 border-t border-zinc-100 dark:border-white/10 text-center text-[11px] text-zinc-500 dark:text-zinc-400">
              Tiếp tục đồng nghĩa bạn đồng ý với{' '}
              <a
                href="/terms"
                onClick={(e) => {
                  if (onOpenLegalPage) {
                    e.preventDefault();
                    onOpenLegalPage('terms');
                  }
                }}
                className="underline hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                Điều khoản sử dụng
              </a>{' '}
              &amp;{' '}
              <a
                href="/privacy"
                onClick={(e) => {
                  if (onOpenLegalPage) {
                    e.preventDefault();
                    onOpenLegalPage('privacy');
                  }
                }}
                className="underline hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                Chính sách bảo mật
              </a>
              .
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
