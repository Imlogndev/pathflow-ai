import React, { useEffect, useState } from 'react';
import {
  Sparkles,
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
  Calendar,
  BookOpen,
  Headphones,
  Check,
  Copy,
  RefreshCw,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';
import { AppData, FocusStyle, UserAccount, UserMode } from '../types';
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
  onAuthenticated: (account: UserAccount, cloudData?: AppData) => void;
  initialMode?: 'login' | 'register';
  onBackToLanding?: () => void;
  incomingReferralCode?: string | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  accounts,
  onAuthenticated,
  initialMode = 'login',
  onBackToLanding,
  incomingReferralCode,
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
  const [showGoogleSetupPanel, setShowGoogleSetupPanel] = useState(false);
  const [showAdminGuide, setShowAdminGuide] = useState(false);
  const [checkingGoogle, setCheckingGoogle] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState(isCloud ? '' : 'demo');
  const [loginPass, setLoginPass] = useState(isCloud ? '' : '123456');

  // Register fields
  const [regUserMode, setRegUserMode] = useState<UserMode>('professional');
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

  const handleCopyText = async (value: string, key: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // ignore clipboard fallback
    }
  };

  const handleRecheckGoogleStatus = async () => {
    setCheckingGoogle(true);
    setError('');
    try {
      const fresh = await checkGoogleOAuthStatus(true);
      setGoogleStatus(fresh);
      if (fresh.enabled) {
        setShowGoogleSetupPanel(false);
        setInfoMessage('Cổng Google OAuth đã sẵn sàng! Bạn có thể bấm "Tiếp tục với Google" ngay bây giờ.');
      }
    } finally {
      setCheckingGoogle(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setShowGoogleSetupPanel(false);

    if (isCloud) {
      setSubmitting(true);
      try {
        const res = await signInCloudAccount(loginIdentifier, loginPass);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthenticated(res.account, res.data);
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
    setShowGoogleSetupPanel(false);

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
        onAuthenticated(res.account, res.data);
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
          setShowGoogleSetupPanel(true);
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

  const siteOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://pathflower.vercel.app';

  return (
    <div className="min-h-screen relative overflow-x-clip bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 flex flex-col justify-center p-4 sm:p-6 lg:p-8">
      {/* Subtle Aurora Mesh Backdrop matching LandingPage */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(ellipse 65% 50% at 15% 10%, rgba(99,102,241,0.12), transparent 65%), radial-gradient(ellipse 55% 45% at 85% 90%, rgba(16,185,129,0.10), transparent 65%)',
        }}
      />

      <div className="w-full max-w-5xl mx-auto">
        {/* Top Minimal Navigation Strip */}
        <div className="flex items-center justify-between gap-3 mb-4 px-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold tracking-tight">PathFlow AI</span>
          </div>
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white bg-white/80 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800 shadow-2xs transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Trang giới thiệu</span>
            </button>
          )}
        </div>

        {/* Unified 2-Column Editorial Card */}
        <div className="rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-[0_24px_70px_-28px_rgba(15,23,42,0.18)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT: Dark Obsidian Brand Showcase Panel */}
          <div className="lg:col-span-5 relative bg-zinc-950 text-white p-7 sm:p-8 flex flex-col justify-between gap-8 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-90"
              style={{
                background:
                  'radial-gradient(ellipse 80% 55% at 0% 0%, rgba(99,102,241,0.30), transparent 65%), radial-gradient(ellipse 70% 50% at 100% 100%, rgba(16,185,129,0.22), transparent 65%)',
              }}
            />

            <div className="relative z-10 space-y-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-emerald-300 backdrop-blur-sm">
                <Cloud className="w-3.5 h-3.5" />
                <span>{isCloud ? 'Cloud Sync · Bảo mật RLS' : 'Chế độ cục bộ'}</span>
              </div>

              <div className="space-y-2.5">
                <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-[1.2]">
                  Một không gian — đồng bộ mọi lịch học, việc làm &amp; đời sống.
                </h1>
                <p className="text-xs sm:text-[13px] leading-relaxed text-zinc-400">
                  Mọi lộ trình, thẻ nhớ SM-2 và nhịp tập trung của bạn được lưu riêng tư, mở liền mạch trên máy tính lẫn điện thoại.
                </p>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-start gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/25 text-indigo-300 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">AI Xếp Lịch 0.5s</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                      Tự động cân bằng 4 trụ cột Học · Làm · Đi chơi · Nghỉ ngơi khi có kèo đột xuất.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/25 text-sky-300 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">Phòng Ôn Thi AI từ PDF</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                      Tóm tắt bài giảng, vẽ Mindmap, tạo đề thi thử bấm giờ &amp; Flashcard SM-2.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/25 text-emerald-300 flex items-center justify-center shrink-0">
                    <Headphones className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">Phòng Focus &amp; Đảo Cây 2D</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                      Nhạc Piano &amp; Tiếng Mưa thư giãn, trồng cây vào đảo theo từng phiên tập trung thật.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {isCloud ? (
              <div className="relative z-10 pt-5 border-t border-white/10 flex items-center gap-2.5 text-[11px] text-zinc-400">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Xác thực chuẩn <strong className="text-zinc-200 font-medium">OAuth 2.0 PKCE</strong> · Dữ liệu cách ly riêng tư từng tài khoản.
                </span>
              </div>
            ) : (
              <div className="relative z-10 space-y-2.5 pt-4 border-t border-white/10">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                  <Users className="w-3.5 h-3.5 text-indigo-400" />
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
                        className="w-full p-2.5 rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] hover:border-indigo-400/60 transition-all flex items-center justify-between gap-2.5 text-left group"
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
                        <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-indigo-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Clean Crisp Auth Panel */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-9 bg-white dark:bg-zinc-900">
            {/* Segmented Mode Switcher */}
            <div className="flex items-center justify-between gap-3 mb-6">
              <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfoMessage('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    mode === 'login'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Đăng nhập</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setInfoMessage('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    mode === 'register'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tạo tài khoản</span>
                </button>
              </div>
            </div>

            {incomingReferralCode && mode === 'register' && (
              <div className="mb-5 px-3.5 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10 text-xs text-indigo-800 dark:text-indigo-200 flex items-center gap-2">
                <Gift className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>
                  Mã giới thiệu <strong>{incomingReferralCode}</strong> đang được áp dụng — tặng ngay{' '}
                  <strong>7 ngày Pro + 200 điểm thưởng</strong>!
                </span>
              </div>
            )}

            {/* Header Heading */}
            {mode !== 'forgot' && (
              <div className="mb-5">
                <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
                  {mode === 'login' ? 'Chào mừng trở lại' : 'Tạo không gian PathFlow'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {mode === 'login'
                    ? 'Tiếp tục nhanh bằng Google hoặc đăng nhập bằng tài khoản của bạn.'
                    : 'Miễn phí khởi tạo lộ trình và đồng bộ dữ liệu trên mọi thiết bị.'}
                </p>
              </div>
            )}

            {/* Flagship Official-Style Google Sign-In Block */}
            {isCloud && mode !== 'forgot' && (
              <div className="mb-5">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={oauthLoading || submitting}
                  className="group relative w-full h-12 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-600 shadow-2xs hover:shadow-sm transition-all flex items-center justify-between gap-3 disabled:opacity-60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center shrink-0">
                      {oauthLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                      ) : (
                        <GoogleLogoMark className="w-4 h-4" />
                      )}
                    </span>
                    <span className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                      {oauthLoading
                        ? 'Đang kết nối Google OAuth...'
                        : mode === 'register'
                        ? 'Đăng ký nhanh với Google'
                        : 'Tiếp tục với Google'}
                    </span>
                  </div>

                  {googleStatus.checked ? (
                    googleStatus.enabled ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        1 chạm
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/25 shrink-0">
                        Chờ kích hoạt
                      </span>
                    )
                  ) : (
                    <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-transform group-hover:translate-x-0.5 shrink-0" />
                  )}
                </button>

                {/* Graceful inline panel when Supabase Google Provider is not yet enabled (NEVER crashes to JSON 400 page) */}
                {showGoogleSetupPanel && (
                  <div className="mt-3 rounded-2xl border border-amber-200/90 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-3 text-xs">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="space-y-1 min-w-0">
                        <p className="font-semibold text-amber-950 dark:text-amber-100">
                          Cổng đăng nhập Google chưa được kích hoạt trên máy chủ Cloud
                        </p>
                        <p className="text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-200/80">
                          Bạn có thể đăng nhập hoặc tạo tài khoản ngay bằng{' '}
                          <strong>Email / Tên đăng nhập</strong> bên dưới — dữ liệu vẫn đồng bộ Cloud đầy đủ.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setShowAdminGuide((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-500/30 text-[11px] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <span>Hướng dẫn bật Google Login (Admin · 2 phút)</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            showAdminGuide ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={handleRecheckGoogleStatus}
                        disabled={checkingGoogle}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-500/15 transition-colors disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${checkingGoogle ? 'animate-spin' : ''}`}
                        />
                        <span>Kiểm tra lại</span>
                      </button>
                    </div>

                    {showAdminGuide && (
                      <div className="pt-2 border-t border-amber-200/70 dark:border-amber-500/20 space-y-2.5 text-[11px] text-amber-900/90 dark:text-amber-100/85">
                        <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                          <li>
                            Vào <strong>Google Cloud Console → APIs &amp; Services → Credentials</strong> → Tạo{' '}
                            <strong>OAuth 2.0 Client ID (Web application)</strong>.
                          </li>
                          <li>
                            Thêm đúng <strong>Authorized redirect URI</strong> bên dưới vào Google Cloud:
                          </li>
                        </ol>

                        {googleStatus.callbackUrl && (
                          <div className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-zinc-700">
                            <code className="text-[10px] font-mono text-zinc-700 dark:text-zinc-200 truncate flex-1">
                              {googleStatus.callbackUrl}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopyText(googleStatus.callbackUrl, 'callback')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-semibold shrink-0"
                            >
                              {copiedField === 'callback' ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  Đã chép
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  Sao chép
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        <p className="leading-relaxed">
                          3. Mở <strong>Supabase Dashboard → Authentication → Sign In / Providers → Google</strong>, bật{' '}
                          <strong>Enable Sign in with Google</strong>, dán <strong>Client ID</strong> &amp;{' '}
                          <strong>Client Secret</strong>, đồng thời đảm bảo <strong>Site URL</strong> là{' '}
                          <code className="px-1 py-0.5 rounded bg-white/80 dark:bg-zinc-900 font-mono text-[10px]">
                            {siteOrigin}
                          </code>{' '}
                          rồi bấm <strong>Save</strong>.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="relative my-5 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-zinc-200 dark:border-zinc-800" />
                  </div>
                  <span className="relative bg-white dark:bg-zinc-900 px-3 text-[11px] font-medium text-zinc-400">
                    hoặc dùng Email / Tên đăng nhập
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            {mode === 'forgot' ? (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <KeyRound className="w-4.5 h-4.5 text-indigo-500" />
                    Đặt lại mật khẩu qua Email
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    Nhập địa chỉ Email đã đăng ký. Hệ thống sẽ gửi liên kết xác minh để bạn tự tạo mật khẩu mới.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Email của bạn
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="ban@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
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
                    className="h-11 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  >
                    Quay lại
                  </button>
                </div>
              </form>
            ) : mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Tên đăng nhập hoặc Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="vd: ten_dang_nhap hoặc email@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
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
                        className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Quên mật khẩu?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showLoginPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginPass}
                      onChange={(e) => setLoginPass(e.target.value)}
                      placeholder="Nhập mật khẩu của bạn"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      aria-label={showLoginPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1"
                    >
                      {showLoginPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/20 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Đăng nhập vào không gian</span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>

                <p className="text-center text-xs text-zinc-500 dark:text-zinc-400 pt-1">
                  Chưa có tài khoản?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setInfoMessage('');
                    }}
                    className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Tạo miễn phí ngay
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Họ tên hiển thị *
                    </label>
                    <input
                      type="text"
                      required
                      value={regDisplayName}
                      onChange={(e) => setRegDisplayName(e.target.value)}
                      placeholder="VD: Minh Anh"
                      className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Nghề nghiệp / Vai trò
                    </label>
                    <select
                      value={regProfessionSelect}
                      onChange={(e) => handleSelectProfession(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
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
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Nhập nghề nghiệp / lĩnh vực của bạn
                    </label>
                    <input
                      type="text"
                      required
                      value={regCustomProfession}
                      onChange={(e) => setRegCustomProfession(e.target.value)}
                      placeholder="VD: Chuyên viên Logistics, Kiến trúc sư nội thất..."
                      className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Tên đăng nhập hoặc Email *
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={regIdentifier}
                      onChange={(e) => setRegIdentifier(e.target.value)}
                      placeholder="vd: ten_dang_nhap hoặc email"
                      className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      {isCloud ? 'Mật khẩu (tối thiểu 6 ký tự) *' : 'Mật khẩu (tối thiểu 4 ký tự) *'}
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPass ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        minLength={isCloud ? 6 : 4}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full pl-3 pr-9 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPass((v) => !v)}
                        aria-label={showRegPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1"
                      >
                        {showRegPass ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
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
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            selected
                              ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15'
                              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-300 dark:hover:border-zinc-700'
                          }`}
                        >
                          <p
                            className={`text-xs font-semibold ${
                              selected
                                ? 'text-indigo-700 dark:text-indigo-300'
                                : 'text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            {meta.label}
                          </p>
                          <p className="text-[10px] mt-0.5 text-zinc-500 dark:text-zinc-400">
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
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            selected
                              ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15'
                              : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                          }`}
                        >
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {meta.label}
                          </p>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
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
                        className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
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
                        className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                      >
                        <option value="mon-fri">Thứ 2 – Thứ 6 (Nghỉ T7 &amp; CN)</option>
                        <option value="mon-sat">Thứ 2 – Thứ 7 (Nghỉ Chủ nhật)</option>
                      </select>
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className={regUserMode === 'student' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      {regUserMode === 'student'
                        ? 'Mục tiêu lộ trình học đầu tiên'
                        : 'Dự án trọng tâm / Mục tiêu phát triển'}
                    </label>
                    <input
                      type="text"
                      value={regGoalTitle}
                      onChange={(e) => setRegGoalTitle(e.target.value)}
                      placeholder={
                        regUserMode === 'student'
                          ? 'VD: IELTS 7.0, Học kỳ CNTT, Thiết kế UI/UX...'
                          : 'VD: Hoàn thành KPI, Học AI ứng dụng, Lên Senior...'
                      }
                      className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                    />
                  </div>
                  {regUserMode === 'student' && (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Số ca làm/tuần
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={regShifts}
                        onChange={(e) => setRegShifts(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-500/20 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Tạo tài khoản &amp; Khởi tạo lộ trình</span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}

            <p className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 text-center text-[11px] text-zinc-400">
              Tiếp tục đồng nghĩa bạn đồng ý với{' '}
              <a href="/terms" className="underline hover:text-zinc-600 dark:hover:text-zinc-300">
                Điều khoản sử dụng
              </a>{' '}
              &amp;{' '}
              <a href="/privacy" className="underline hover:text-zinc-600 dark:hover:text-zinc-300">
                Chính sách bảo mật
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
