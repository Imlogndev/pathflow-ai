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
  EXTERNAL_VIBE_LIST,
  EXTERNAL_VIBES,
  loadExternalVibe,
  saveExternalVibe,
  type ExternalVibeId,
} from '../utils/externalVibe';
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

const GOOGLE_LOGIN_MAINTENANCE = false;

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
  const [vibeId, setVibeId] = useState<ExternalVibeId>(() => loadExternalVibe());
  const vibe = EXTERNAL_VIBES[vibeId];

  const handleSelectExternalVibe = (next: ExternalVibeId) => {
    setVibeId(next);
    saveExternalVibe(next);
  };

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
    if (GOOGLE_LOGIN_MAINTENANCE) {
      setInfoMessage(
        'Đăng nhập bằng Google đang tạm bảo trì — bạn vui lòng đăng nhập bằng Email/Mật khẩu hoặc bấm Dùng thử không cần tài khoản bên dưới.'
      );
      return;
    }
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
    <div
      data-external-vibe={vibe.id}
      className="min-h-screen lg:h-screen lg:overflow-hidden w-full flex flex-col lg:flex-row overflow-x-clip transition-colors duration-200"
      style={{
        backgroundColor: vibe.bg,
        backgroundImage: vibe.bgPattern,
        backgroundSize: '100% 100%, 100% 100%, 22px 22px',
        color: vibe.text,
      }}
    >
      {/* =================================================================
          MOBILE TOP MOOD BANNER (140px vivid Rain Cafe, Deep Forest Night blend)
          ================================================================= */}
      <div
        data-testid="auth-mobile-mood-banner"
        className="lg:hidden relative w-full h-[140px] overflow-hidden shrink-0"
        style={{ backgroundColor: vibe.darkPanel }}
      >
        <StudyRoomBackdropSvg
          themeId="rain-cafe"
          phase="focus"
          className="absolute inset-0 w-full h-full object-cover opacity-95"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to bottom, ${vibe.darkPanel}80 0%, transparent 56%, ${vibe.bg} 100%)`,
          }}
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white border border-white/20 backdrop-blur-md transition-colors"
                style={{ backgroundColor: `${vibe.darkPanel}B8` }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Trang giới thiệu</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-white/20 text-emerald-300 shadow-xs backdrop-blur-sm"
              style={{ backgroundColor: `${vibe.darkPanel}CC` }}
            >
              <Cloud className="w-3 h-3" />
              {isCloud ? 'Đồng bộ Cloud an toàn' : 'Chế độ cục bộ'}
            </span>
          </div>
        </div>
      </div>

      {/* =================================================================
          DESKTOP LEFT VISUAL STAGE (55% width, Deep Forest Night + Rain Cafe)
          ================================================================= */}
      <aside
        aria-label="Không gian Cà phê mưa PathFlow AI"
        data-testid="auth-desktop-mood-panel"
        className="hidden lg:flex lg:w-[55%] lg:h-full relative overflow-hidden text-white flex-col justify-between p-10 xl:p-12 shrink-0"
        style={{ backgroundColor: vibe.darkPanel }}
      >
        <StudyRoomBackdropSvg
          themeId="rain-cafe"
          phase="focus"
          className="absolute inset-0 w-full h-full object-cover opacity-95"
        />

        {/* Warm Forest Night subtle tint & edge vignettes (middle artwork stays crisp & bright) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(135deg, ${vibe.darkPanel}50 0%, transparent 45%, ${vibe.darkPanelAlt}55 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-36"
          style={{
            background: `linear-gradient(to bottom, ${vibe.darkPanel}BA 0%, ${vibe.darkPanel}40 60%, transparent 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-64"
          style={{
            background: `linear-gradient(to top, ${vibe.darkPanel}F0 0%, ${vibe.darkPanel}78 55%, transparent 100%)`,
          }}
        />
        {/* Smooth right-edge fade into the active Matcha / Sakura / Lo-Fi canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-24"
          style={{
            background: `linear-gradient(to right, transparent 0%, ${vibe.bg} 100%)`,
          }}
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

        {/* Bottom-Left Compact 2-Line Slogan + 3 Minimal Frosted Pills */}
        <div className="relative z-10 max-w-xl space-y-4 pr-10">
          <h1 className="text-[28px] xl:text-[32px] font-bold tracking-tight leading-[1.2] text-white drop-shadow-sm">
            Học sâu, đi làm gọn —
            <span className="block text-emerald-300">vẫn trọn khoảng thở mỗi ngày.</span>
          </h1>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-white/18 text-white backdrop-blur-md"
              style={{ backgroundColor: `${vibe.darkPanel}B8` }}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Phòng học 24/7
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-white/18 text-white backdrop-blur-md"
              style={{ backgroundColor: `${vibe.darkPanel}B8` }}
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
              Ôn thi PDF · SM-2
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-white/18 text-white backdrop-blur-md"
              style={{ backgroundColor: `${vibe.darkPanel}B8` }}
            >
              <Trees className="w-3.5 h-3.5 text-amber-300" />
              Đảo Cây &amp; Đồng hồ 24h
            </span>
          </div>

          {!isCloud && accounts.length > 0 && (
            <div className="pt-3 border-t border-white/15 space-y-2">
              <p className="text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-300" />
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
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-white/18 text-xs font-semibold text-white transition-colors backdrop-blur-md hover:bg-white/15"
                      style={{ backgroundColor: `${vibe.darkPanel}C8` }}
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
          RIGHT AUTH COLUMN (45% Desktop, full width Mobile — Matcha/Sakura/Lo-Fi)
          ================================================================= */}
      <div
        data-testid="auth-right-column"
        className="w-full lg:w-[45%] lg:h-full lg:overflow-y-auto flex-1 flex flex-col justify-start px-5 sm:px-8 lg:px-12 py-4 sm:py-6"
      >
        {/* Desktop Top-Right Vibe Switcher + Back Pill */}
        <div
          data-testid="auth-desktop-topbar"
          className="hidden lg:flex items-center justify-between gap-2 shrink-0 pb-2"
        >
          <div
            role="group"
            aria-label="Đổi giao diện"
            className="inline-flex items-center p-1 rounded-full border gap-0.5"
            style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
          >
            {EXTERNAL_VIBE_LIST.map((item) => {
              const active = item.id === vibeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Giao diện ${item.label}`}
                  aria-pressed={active}
                  onClick={() => handleSelectExternalVibe(item.id)}
                  className="min-h-[34px] px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-[transform,opacity,background-color,border-color]"
                  style={
                    active
                      ? { backgroundColor: vibe.accent, color: vibe.accentFg }
                      : { color: vibe.muted }
                  }
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors hover:brightness-95"
              style={{
                backgroundColor: vibe.card,
                borderColor: vibe.border,
                color: vibe.text,
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Trang giới thiệu</span>
            </button>
          )}
        </div>

        {/* Centered Spacious Form Column (my-auto keeps top bar unclipped on short viewports) */}
        <main className="w-full max-w-md mx-auto my-auto py-3 lg:py-6 pf-view-enter">
          {/* Segmented Mode Switcher */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div
              className="inline-flex rounded-xl border p-1"
              style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
            >
              <button
                type="button"
                data-testid="auth-mode-login"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfoMessage('');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-[transform,opacity,background-color,border-color]"
                style={
                  mode === 'login'
                    ? { backgroundColor: vibe.card, color: vibe.text, boxShadow: '0 1px 2px rgba(0,0,0,0.06)' }
                    : { color: vibe.muted }
                }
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-[transform,opacity,background-color,border-color]"
                style={
                  mode === 'register'
                    ? { backgroundColor: vibe.card, color: vibe.text, boxShadow: '0 1px 2px rgba(0,0,0,0.06)' }
                    : { color: vibe.muted }
                }
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Tạo tài khoản</span>
              </button>
            </div>
          </div>

          {incomingReferralCode && mode === 'register' && (
            <div
              className="mb-4 px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-2"
              style={{
                backgroundColor: vibe.accentSoft,
                borderColor: vibe.border,
                color: vibe.text,
              }}
            >
              <Gift className="w-4 h-4 shrink-0" style={{ color: vibe.accent }} />
              <span>
                Mã giới thiệu <strong>{incomingReferralCode}</strong> đang được ghi nhận — tạo tài
                khoản miễn phí để đồng bộ lộ trình &amp; học cùng bạn bè!
              </span>
            </div>
          )}

          {/* Heading */}
          {mode !== 'forgot' && (
            <div className="mb-5">
              <h2 className="text-2xl font-bold tracking-tight">
                {mode === 'login' ? 'Chào mừng trở lại' : 'Tạo không gian PathFlow'}
              </h2>
              <p className="text-xs sm:text-[13px] mt-1" style={{ color: vibe.muted }}>
                {mode === 'login'
                  ? GOOGLE_LOGIN_MAINTENANCE
                    ? 'Đăng nhập bằng tài khoản của bạn hoặc dùng thử nhanh trên máy.'
                    : 'Tiếp tục nhanh bằng Google hoặc đăng nhập bằng tài khoản của bạn.'
                  : 'Miễn phí khởi tạo lộ trình và đồng bộ dữ liệu trên mọi thiết bị.'}
              </p>
            </div>
          )}

          {/* Selected Template Banner */}
          {pendingTemplateTitle && mode !== 'forgot' && (
            <div
              data-testid="auth-pending-template-banner"
              className="mb-4 rounded-xl border p-3.5 space-y-2.5"
              style={{
                backgroundColor: vibe.accentSoft,
                borderColor: vibe.border,
                color: vibe.text,
              }}
            >
              <div className="text-xs leading-relaxed">
                Đang chọn mẫu: <strong>{pendingTemplateTitle}</strong>. Đăng ký hoặc đăng nhập để
                thêm ngay vào tài khoản của bạn.
              </div>
              {onTryTemplateAsGuest && (
                <button
                  type="button"
                  data-testid="auth-try-template-guest-btn"
                  onClick={onTryTemplateAsGuest}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold border transition-colors hover:brightness-95"
                  style={{
                    backgroundColor: vibe.card,
                    borderColor: vibe.border,
                    color: vibe.accent,
                  }}
                >
                  Dùng thử ngay ở Chế độ Khách (không ghi đè lịch hiện có)
                </button>
              )}
            </div>
          )}

          {/* Google OAuth Sign-In Button (48px, official 4-color icon) */}
          {mode !== 'forgot' && (
            <div className="mb-5">
              <button
                type="button"
                data-testid="auth-google-btn"
                onClick={handleGoogleLogin}
                disabled={GOOGLE_LOGIN_MAINTENANCE || oauthLoading || submitting}
                aria-disabled={GOOGLE_LOGIN_MAINTENANCE}
                title={
                  GOOGLE_LOGIN_MAINTENANCE
                    ? 'Đăng nhập bằng Google đang tạm bảo trì'
                    : 'Tiếp tục với Google'
                }
                className="w-full h-12 px-4 rounded-xl border shadow-2xs transition-[transform,opacity,background-color,border-color] flex items-center justify-center gap-2.5 disabled:opacity-65 disabled:cursor-not-allowed hover:brightness-95"
                style={{
                  backgroundColor: vibe.card,
                  borderColor: vibe.border,
                  color: vibe.text,
                }}
              >
                {oauthLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: vibe.accent }} />
                ) : (
                  <GoogleLogoMark className="w-5 h-5 shrink-0" />
                )}
                <span className="text-sm font-semibold">
                  {oauthLoading ? 'Đang kết nối Google...' : 'Tiếp tục với Google'}
                </span>
                {GOOGLE_LOGIN_MAINTENANCE && (
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                    style={{
                      backgroundColor: vibe.cardMuted,
                      borderColor: vibe.border,
                      color: vibe.muted,
                    }}
                  >
                    Tạm bảo trì
                  </span>
                )}
              </button>

              <div className="relative my-5 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t" style={{ borderColor: vibe.border }} />
                </div>
                <span
                  className="relative px-3 text-[11px] font-bold uppercase tracking-wider"
                  style={{ backgroundColor: vibe.bg, color: vibe.muted }}
                >
                  HOẶC
                </span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              data-testid="auth-error-alert"
              className="mb-4 px-3.5 py-3 rounded-xl border border-rose-300 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-500/15 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mb-4 px-3.5 py-3 rounded-xl border text-xs flex items-start gap-2"
              style={{
                backgroundColor: vibe.accentSoft,
                borderColor: vibe.border,
                color: vibe.text,
              }}
            >
              <MailCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: vibe.accent }} />
              <span>{infoMessage}</span>
            </div>
          )}

          {mode === 'forgot' ? (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <KeyRound className="w-4 h-4" style={{ color: vibe.accent }} />
                  Đặt lại mật khẩu qua Email
                </h2>
                <p className="text-xs mt-1" style={{ color: vibe.muted }}>
                  Nhập địa chỉ Email đã đăng ký. Hệ thống sẽ gửi liên kết xác minh để bạn tự tạo
                  mật khẩu mới.
                </p>
              </div>
              <div>
                <label htmlFor="pf-forgot-email" className="block text-xs font-semibold mb-1.5">
                  Email của bạn
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: vibe.muted }}
                  />
                  <input
                    id="pf-forgot-email"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="ban@example.com"
                    className="w-full h-12 pl-10 pr-3.5 rounded-xl text-sm border focus:outline-none"
                    style={{
                      backgroundColor: vibe.card,
                      borderColor: vibe.border,
                      color: vibe.text,
                    }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-12 rounded-xl text-xs font-bold transition-[transform,opacity,background-color,border-color] inline-flex items-center justify-center gap-2 disabled:opacity-60 hover:brightness-95"
                  style={{ backgroundColor: vibe.accent, color: vibe.accentFg }}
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
                  className="h-12 px-4 rounded-xl border text-xs font-semibold"
                  style={{
                    backgroundColor: vibe.card,
                    borderColor: vibe.border,
                    color: vibe.text,
                  }}
                >
                  Quay lại
                </button>
              </div>
            </form>
          ) : mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="pf-login-identifier" className="block text-xs font-semibold mb-1.5">
                  Email hoặc Tên đăng nhập
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: vibe.muted }}
                  />
                  <input
                    id="pf-login-identifier"
                    data-testid="auth-login-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="vd: email@example.com hoặc ten_dang_nhap"
                    className="w-full h-12 pl-10 pr-3.5 rounded-xl text-sm border focus:outline-none transition-colors"
                    style={{
                      backgroundColor: vibe.card,
                      borderColor: vibe.border,
                      color: vibe.text,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="pf-login-password" className="block text-xs font-semibold">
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
                      className="text-xs font-semibold hover:underline py-1"
                      style={{ color: vibe.accent }}
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: vibe.muted }}
                  />
                  <input
                    id="pf-login-password"
                    data-testid="auth-login-password"
                    type={showLoginPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="Nhập mật khẩu của bạn"
                    className="w-full h-12 pl-10 pr-12 rounded-xl text-sm border focus:outline-none transition-colors"
                    style={{
                      backgroundColor: vibe.card,
                      borderColor: vibe.border,
                      color: vibe.text,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((v) => !v)}
                    aria-label={showLoginPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg"
                    style={{ color: vibe.muted }}
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                data-testid="auth-login-submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl text-sm font-bold shadow-md disabled:opacity-60 transition-[transform,opacity,background-color,border-color] flex items-center justify-center gap-2 hover:brightness-95"
                style={{
                  backgroundColor: vibe.accent,
                  color: vibe.accentFg,
                  boxShadow: `0 10px 24px -10px ${vibe.pillRing}`,
                }}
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
                  <label htmlFor="pf-reg-name" className="block text-xs font-semibold mb-1">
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
                    className="w-full h-12 px-3.5 rounded-xl text-sm border focus:outline-none"
                    style={{
                      backgroundColor: vibe.card,
                      borderColor: vibe.border,
                      color: vibe.text,
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="pf-reg-profession" className="block text-xs font-semibold mb-1">
                    Nghề nghiệp / Vai trò
                  </label>
                  <select
                    id="pf-reg-profession"
                    value={regProfessionSelect}
                    onChange={(e) => handleSelectProfession(e.target.value)}
                    className="w-full h-12 px-3 rounded-xl text-sm border focus:outline-none"
                    style={{
                      backgroundColor: vibe.card,
                      borderColor: vibe.border,
                      color: vibe.text,
                    }}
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
                  <label htmlFor="pf-reg-custom-prof" className="block text-xs font-semibold mb-1">
                    Nhập nghề nghiệp / lĩnh vực của bạn
                  </label>
                  <input
                    id="pf-reg-custom-prof"
                    type="text"
                    required
                    value={regCustomProfession}
                    onChange={(e) => setRegCustomProfession(e.target.value)}
                    placeholder="VD: Chuyên viên Logistics, Kiến trúc sư nội thất..."
                    className="w-full h-12 px-3.5 rounded-xl text-sm border focus:outline-none"
                    style={{
                      backgroundColor: vibe.card,
                      borderColor: vibe.border,
                      color: vibe.text,
                    }}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pf-reg-identifier" className="block text-xs font-semibold mb-1">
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
                    className="w-full h-12 px-3.5 rounded-xl text-sm border focus:outline-none"
                    style={{
                      backgroundColor: vibe.card,
                      borderColor: vibe.border,
                      color: vibe.text,
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="pf-reg-password" className="block text-xs font-semibold mb-1">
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
                      className="w-full h-12 pl-3.5 pr-12 rounded-xl text-sm border focus:outline-none"
                      style={{
                        backgroundColor: vibe.card,
                        borderColor: vibe.border,
                        color: vibe.text,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPass((v) => !v)}
                      aria-label={showRegPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg"
                      style={{ color: vibe.muted }}
                    >
                      {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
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
                        className="min-h-[44px] p-2.5 rounded-xl border text-left transition-[transform,opacity,background-color,border-color]"
                        style={
                          selected
                            ? { backgroundColor: vibe.accentSoft, borderColor: vibe.accent }
                            : { backgroundColor: vibe.card, borderColor: vibe.border }
                        }
                      >
                        <p
                          className="text-xs font-semibold"
                          style={{ color: selected ? vibe.accent : vibe.text }}
                        >
                          {meta.label}
                        </p>
                        <p className="text-[10px] mt-0.5" style={{ color: vibe.muted }}>
                          {meta.badge}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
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
                        className="min-h-[44px] p-2.5 rounded-xl border text-left transition-[transform,opacity,background-color,border-color]"
                        style={
                          selected
                            ? { backgroundColor: vibe.accentSoft, borderColor: vibe.accent }
                            : { backgroundColor: vibe.card, borderColor: vibe.border }
                        }
                      >
                        <p className="text-xs font-semibold">{meta.label}</p>
                        <p className="text-[10px] mt-0.5" style={{ color: vibe.muted }}>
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
                    <label className="block text-xs font-semibold mb-1">
                      Khung giờ làm việc chính
                    </label>
                    <select
                      value={`${regWorkStart}-${regWorkEnd}`}
                      onChange={(e) => {
                        const [s, en] = e.target.value.split('-').map(Number);
                        setRegWorkStart(s);
                        setRegWorkEnd(en);
                      }}
                      className="w-full h-12 px-3 rounded-xl text-sm border"
                      style={{
                        backgroundColor: vibe.card,
                        borderColor: vibe.border,
                        color: vibe.text,
                      }}
                    >
                      <option value={`${8 * 60}-${17 * 60}`}>08:00 – 17:00 (Hành chính sớm)</option>
                      <option value={`${8 * 60 + 30}-${17 * 60 + 30}`}>
                        08:30 – 17:30 (Hành chính chuẩn)
                      </option>
                      <option value={`${9 * 60}-${18 * 60}`}>09:00 – 18:00 (Tech / Agency)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Ngày làm việc trong tuần
                    </label>
                    <select
                      value={regWorkingDays.length === 6 ? 'mon-sat' : 'mon-fri'}
                      onChange={(e) =>
                        setRegWorkingDays(
                          e.target.value === 'mon-sat' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5]
                        )
                      }
                      className="w-full h-12 px-3 rounded-xl text-sm border"
                      style={{
                        backgroundColor: vibe.card,
                        borderColor: vibe.border,
                        color: vibe.text,
                      }}
                    >
                      <option value="mon-fri">Thứ 2 – Thứ 6 (Nghỉ T7 &amp; CN)</option>
                      <option value="mon-sat">Thứ 2 – Thứ 7 (Nghỉ Chủ nhật)</option>
                    </select>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={regUserMode === 'student' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                  <label htmlFor="pf-reg-goal" className="block text-xs font-semibold mb-1">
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
                    className="w-full h-12 px-3.5 rounded-xl text-sm border focus:outline-none"
                    style={{
                      backgroundColor: vibe.card,
                      borderColor: vibe.border,
                      color: vibe.text,
                    }}
                  />
                </div>
                {regUserMode === 'student' && (
                  <div>
                    <label htmlFor="pf-reg-shifts" className="block text-xs font-semibold mb-1">
                      Số ca làm/tuần
                    </label>
                    <input
                      id="pf-reg-shifts"
                      type="number"
                      min={0}
                      max={10}
                      value={regShifts}
                      onChange={(e) => setRegShifts(Number(e.target.value))}
                      className="w-full h-12 px-3.5 rounded-xl text-sm border focus:outline-none"
                      style={{
                        backgroundColor: vibe.card,
                        borderColor: vibe.border,
                        color: vibe.text,
                      }}
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                data-testid="auth-reg-submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl text-sm font-bold shadow-md disabled:opacity-60 transition-[transform,opacity,background-color,border-color] flex items-center justify-center gap-2 hover:brightness-95"
                style={{
                  backgroundColor: vibe.accent,
                  color: vibe.accentFg,
                  boxShadow: `0 10px 24px -10px ${vibe.pillRing}`,
                }}
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Tạo tài khoản &amp; Khởi tạo lộ trình</span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}

          {/* Direct Guest Mode Shortcut */}
          {onEnterGuestMode && (
            <div className="mt-4 pt-4 border-t" style={{ borderColor: vibe.border }}>
              <button
                type="button"
                data-testid="auth-guest-mode-btn"
                onClick={onEnterGuestMode}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-[transform,opacity,background-color,border-color] hover:brightness-95"
                style={{
                  backgroundColor: vibe.card,
                  borderColor: vibe.border,
                  color: vibe.text,
                }}
              >
                <Zap className="w-3.5 h-3.5" style={{ color: vibe.warmAccent }} />
                <span>Dùng thử không cần tài khoản →</span>
              </button>
            </div>
          )}

          <p className="mt-4 text-center text-[11px] leading-relaxed" style={{ color: vibe.muted }}>
            Dữ liệu riêng tư · Không quảng cáo. Tiếp tục đồng nghĩa đồng ý với{' '}
            <a
              href="/terms"
              onClick={(e) => {
                if (onOpenLegalPage) {
                  e.preventDefault();
                  onOpenLegalPage('terms');
                }
              }}
              className="underline"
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
              className="underline"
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
