import React, { useEffect, useState } from 'react';
import {
  LogIn,
  UserPlus,
  ArrowRight,
  ArrowLeft,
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
  AlertCircle,
  Zap,
  Sparkles,
  BookOpen,
  Trees,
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
  consumeOAuthCallbackError,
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
  }, []);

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
      setError(
        'Đăng nhập bằng Google cần kết nối Cloud — bạn có thể đăng nhập trực tiếp bằng tài khoản bên dưới hoặc chọn Dùng thử ngay.'
      );
      return;
    }
    setOauthLoading(true);
    try {
      const res = await signInWithGoogleOAuth();
      if (!res.ok) {
        if (res.code === 'PROVIDER_DISABLED') {
          setError(
            'Đăng nhập bằng Google đang tạm bảo trì — bạn vui lòng đăng nhập bằng Email/Mật khẩu hoặc bấm Dùng thử không cần tài khoản bên dưới.'
          );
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
    <div className="min-h-screen w-full bg-white dark:bg-[#090D16] text-zinc-900 dark:text-zinc-100 flex flex-col lg:flex-row overflow-x-clip">
      {/* =================================================================
          MOBILE TOP MOOD BANNER (140px vivid Rain Cafe, edge-to-edge)
          ================================================================= */}
      <div
        data-testid="auth-mobile-mood-banner"
        className="lg:hidden relative w-full h-[140px] bg-[#0B1220] overflow-hidden shrink-0"
      >
        <StudyRoomBackdropSvg
          themeId="rain-cafe"
          phase="focus"
          className="absolute inset-0 w-full h-full object-cover opacity-95"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0B1220]/50 via-transparent via-58% to-white dark:to-[#090D16]"
        />
        <div className="relative z-10 h-full px-4 pt-3 pb-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PathFlowLogo size={30} className="shadow-md rounded-xl shrink-0" />
              <span className="text-sm font-bold tracking-tight text-white drop-shadow-xs">
                PathFlow AI
              </span>
            </div>
            {onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-[#0B1220]/65 hover:bg-[#0B1220]/85 border border-white/20 backdrop-blur-md transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Trang giới thiệu</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0B1220]/80 border border-white/20 text-emerald-300 shadow-xs backdrop-blur-sm">
              <Cloud className="w-3 h-3" />
              {isCloud ? 'Đồng bộ Cloud an toàn' : 'Chế độ cục bộ'}
            </span>
          </div>
        </div>
      </div>

      {/* =================================================================
          DESKTOP LEFT VISUAL STAGE (55% width, full height, bright vivid art)
          ================================================================= */}
      <aside
        aria-label="Không gian Cà phê mưa PathFlow AI"
        data-testid="auth-desktop-mood-panel"
        className="hidden lg:flex lg:w-[55%] min-h-screen relative overflow-hidden bg-[#0B1220] text-white flex-col justify-between p-10 xl:p-12 shrink-0"
      >
        {/* Bright, Unobstructed Rain Cafe Illustration */}
        <StudyRoomBackdropSvg
          themeId="rain-cafe"
          phase="focus"
          className="absolute inset-0 w-full h-full object-cover opacity-95"
        />

        {/* Light top & bottom vignettes ONLY — keep the middle window & lamp vividly visible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#0B1220]/70 via-[#0B1220]/25 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#0B1220]/92 via-[#0B1220]/45 to-transparent"
        />
        {/* Soft melt along the right edge into the light/dark form column */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-r from-transparent to-white dark:to-[#090D16]"
        />

        {/* Top-Left Brand Lockup */}
        <div className="relative z-10 flex items-center justify-between gap-4 pr-12">
          <div className="flex items-center gap-3">
            <PathFlowLogo size={38} className="shadow-lg rounded-2xl shrink-0" />
            <div>
              <span className="block text-base font-bold tracking-tight text-white drop-shadow-xs">
                PathFlow AI
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                <Cloud className="w-3 h-3" />
                {isCloud ? 'Đồng bộ Cloud an toàn' : 'Chế độ cục bộ'}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom-Left Compact 2-Line Slogan + 3 Minimal Frosted Pills (Zero artwork clutter) */}
        <div className="relative z-10 max-w-xl space-y-4 pr-10">
          <h1 className="text-[28px] xl:text-[32px] font-bold tracking-tight leading-[1.2] text-white drop-shadow-sm">
            Học sâu, đi làm gọn —
            <span className="block bg-gradient-to-r from-[#818CF8] via-[#2DD4BF] to-[#34D399] bg-clip-text text-transparent">
              vẫn trọn khoảng thở mỗi ngày.
            </span>
          </h1>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0B1220]/70 border border-white/18 text-white backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
              Phòng học 24/7
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0B1220]/70 border border-white/18 text-white backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              <BookOpen className="w-3.5 h-3.5 text-teal-300" />
              Ôn thi PDF · SM-2
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0B1220]/70 border border-white/18 text-white backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              <Trees className="w-3.5 h-3.5 text-emerald-300" />
              Đảo Cây &amp; Đồng hồ 24h
            </span>
          </div>

          {!isCloud && accounts.length > 0 && (
            <div className="pt-3 border-t border-white/15 space-y-2">
              <p className="text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-teal-300" />
                Vào nhanh tài khoản trên máy ({accounts.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {accounts.slice(0, 3).map((acc) => {
                  const st = ACCENT_STYLES[acc.avatarColor] || ACCENT_STYLES.indigo;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleQuickEnter(acc)}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#0B1220]/75 hover:bg-[#0B1220]/95 border border-white/18 text-xs font-semibold text-white transition-colors backdrop-blur-md"
                    >
                      <span
                        className={`w-6 h-6 rounded-lg ${st.dot} text-white text-[10px] font-bold flex items-center justify-center`}
                      >
                        {acc.displayName.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="max-w-[110px] truncate">{acc.displayName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* =================================================================
          RIGHT AUTH COLUMN (45% Desktop, full width Mobile)
          ================================================================= */}
      <div className="w-full lg:w-[45%] flex-1 flex flex-col justify-between px-5 sm:px-8 lg:px-12 py-4 sm:py-6 lg:py-8 bg-white dark:bg-[#090D16]">
        {/* Desktop Top-Right Back Pill */}
        <div className="hidden lg:flex items-center justify-end">
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-zinc-100/80 dark:bg-white/[0.06] hover:bg-zinc-200/70 dark:hover:bg-white/12 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Trang giới thiệu</span>
            </button>
          )}
        </div>

        {/* Centered Spacious Form Column */}
        <main className="w-full max-w-md mx-auto my-auto py-2 lg:py-6 pf-view-enter">
          {/* Segmented Mode Switcher */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="inline-flex rounded-xl border border-zinc-200 dark:border-white/12 bg-zinc-100/90 dark:bg-[#0F1624] p-1">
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
            <div className="mb-4 px-3.5 py-2.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50/80 dark:bg-teal-500/10 text-xs text-teal-900 dark:text-teal-200 flex items-center gap-2">
              <Gift className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>
                Mã giới thiệu <strong>{incomingReferralCode}</strong> đang được ghi nhận — tạo tài
                khoản miễn phí để đồng bộ lộ trình &amp; học cùng bạn bè!
              </span>
            </div>
          )}

          {/* Heading */}
          {mode !== 'forgot' && (
            <div className="mb-5">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                {mode === 'login' ? 'Chào mừng trở lại' : 'Tạo không gian PathFlow'}
              </h2>
              <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 mt-1">
                {mode === 'login'
                  ? 'Tiếp tục nhanh bằng Google hoặc đăng nhập bằng tài khoản của bạn.'
                  : 'Miễn phí khởi tạo lộ trình và đồng bộ dữ liệu trên mọi thiết bị.'}
              </p>
            </div>
          )}

          {/* Selected Template Banner */}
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

          {/* Restored Google OAuth Sign-In Button (48px, official colors) */}
          {mode !== 'forgot' && (
            <div className="mb-5">
              <button
                type="button"
                data-testid="auth-google-btn"
                onClick={handleGoogleLogin}
                disabled={oauthLoading || submitting}
                className="w-full h-12 px-4 rounded-xl border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] hover:bg-zinc-50 dark:hover:bg-white/[0.08] hover:border-zinc-400 dark:hover:border-white/25 shadow-2xs transition-all flex items-center justify-center gap-3 disabled:opacity-60"
              >
                {oauthLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
                ) : (
                  <GoogleLogoMark className="w-5 h-5 shrink-0" />
                )}
                <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                  {oauthLoading
                    ? 'Đang kết nối Google...'
                    : mode === 'register'
                    ? 'Tiếp tục với Google'
                    : 'Tiếp tục với Google'}
                </span>
              </button>

              <div className="relative my-5 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-zinc-200 dark:border-white/12" />
                </div>
                <span className="relative bg-white dark:bg-[#090D16] px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  HOẶC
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
                    className="w-full h-12 pl-10 pr-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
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
                  Email hoặc Tên đăng nhập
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
                    placeholder="vd: email@example.com hoặc ten_dang_nhap"
                    className="w-full h-12 pl-10 pr-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600 transition-colors"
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
                    className="w-full h-12 pl-10 pr-12 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600 transition-colors"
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
                    className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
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
                    className="w-full h-12 px-3 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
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
                    className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pf-reg-identifier"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                  >
                    Email hoặc Tên đăng nhập *
                  </label>
                  <input
                    id="pf-reg-identifier"
                    data-testid="auth-reg-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={regIdentifier}
                    onChange={(e) => setRegIdentifier(e.target.value)}
                    placeholder="vd: email hoặc ten_dang_nhap"
                    className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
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
                      className="w-full h-12 pl-3.5 pr-12 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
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
                            : 'border-zinc-200 dark:border-white/12 bg-white dark:bg-[#0F1624] hover:border-zinc-300 dark:hover:border-white/25'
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
                            : 'border-zinc-200 dark:border-white/12 bg-white dark:bg-[#0F1624] hover:border-zinc-300 dark:hover:border-white/25'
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
                      className="w-full h-12 px-3 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624]"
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
                      className="w-full h-12 px-3 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624]"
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
                    className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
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
                      className="w-full h-12 px-3.5 rounded-xl text-sm border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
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

          {/* Direct Guest Mode Shortcut */}
          {onEnterGuestMode && (
            <div className="mt-4 pt-4 border-t border-zinc-200/80 dark:border-white/10">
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

          <p className="mt-4 text-center text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Dữ liệu riêng tư · Không quảng cáo. Tiếp tục đồng nghĩa đồng ý với{' '}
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
        </main>

        <div className="hidden lg:block h-4" aria-hidden="true" />
      </div>
    </div>
  );
};
