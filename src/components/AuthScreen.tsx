import React, { useState } from 'react';
import {
  Sparkles,
  LogIn,
  UserPlus,
  ArrowRight,
  CheckCircle2,
  Shield,
  Users,
  Cloud,
  Loader2,
  MailCheck,
} from 'lucide-react';
import { AppData, FocusStyle, UserAccount, UserMode } from '../types';
import {
  loginWithCredentials,
  registerNewAccount,
  setActiveSession,
} from '../utils/accounts';
import { isSupabaseConfigured } from '../services/supabaseClient';
import {
  signInCloudAccount,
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

const OWNER_EMAIL = 'manh0984709045@gmail.com';

interface AuthScreenProps {
  accounts: UserAccount[];
  onAuthenticated: (account: UserAccount, cloudData?: AppData) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  accounts,
  onAuthenticated,
}) => {
  const isCloud = isSupabaseConfigured;
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState(isCloud ? '' : 'se21a01');
  const [loginPass, setLoginPass] = useState(isCloud ? '' : '123456');

  // Register fields
  const [regUserMode, setRegUserMode] = useState<UserMode>('professional');
  const [regIdentifier, setRegIdentifier] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regProfessionSelect, setRegProfessionSelect] = useState(
    'Nhân viên văn phòng / Hành chính'
  );
  const [regCustomProfession, setRegCustomProfession] = useState('');
  const [regFocusStyle, setRegFocusStyle] = useState<FocusStyle>('balanced');
  const [regShifts, setRegShifts] = useState(4);
  const [regWorkStart, setRegWorkStart] = useState(8 * 60 + 30);
  const [regWorkEnd, setRegWorkEnd] = useState(17 * 60 + 30);
  const [regWorkingDays, setRegWorkingDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [regGoalTitle, setRegGoalTitle] = useState('');
  const [useSE21Template, setUseSE21Template] = useState(false);

  const isOwnerPrivateEmail =
    regIdentifier.trim().toLowerCase() === OWNER_EMAIL;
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

    if (isCloud) {
      setSubmitting(true);
      try {
        const res = await signUpCloudAccount({
          email: regIdentifier,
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
          useSE21Template: isOwnerPrivateEmail && useSE21Template,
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

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left value proposition + Cloud Status / Local Switcher */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center shadow-sm shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-semibold tracking-tight leading-tight">
                    PathFlow
                  </h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Hoạch định mục tiêu &amp; Lịch trình thông minh
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 ${
                  isCloud
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                }`}
              >
                <Cloud className="w-3 h-3 shrink-0" />
                {isCloud ? 'Cloud Sync' : 'Chế độ cục bộ'}
              </span>
            </div>

            <div className="space-y-3 pt-3">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Không gian quản trị thời gian cá nhân toàn diện
              </p>
              <ul className="space-y-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-zinc-800 dark:text-zinc-200 font-medium">
                      Lộ trình &amp; Mục tiêu rõ ràng:
                    </strong>{' '}
                    Hoạch định dự án, KPI công việc hoặc lộ trình học tập theo từng giai đoạn, đính kèm tài liệu và theo dõi tiến độ trực quan.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-zinc-800 dark:text-zinc-200 font-medium">
                      Tối ưu lịch trình bằng AI:
                    </strong>{' '}
                    Chuyển hoá nhanh lịch làm việc, thời khóa biểu từ ảnh hoặc văn bản thành timeline hằng ngày cân bằng giữa hiệu suất và nghỉ ngơi.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-zinc-800 dark:text-zinc-200 font-medium">
                      Đồng bộ liền mạch đa thiết bị:
                    </strong>{' '}
                    {isCloud
                      ? 'Truy cập không gian làm việc cá nhân mọi lúc trên cả máy tính và điện thoại với hạ tầng đám mây ổn định.'
                      : 'Lưu trữ nhanh trên trình duyệt, hỗ trợ sao lưu JSON và sẵn sàng mở rộng đồng bộ đám mây.'}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {isCloud ? (
            <div className="p-4 rounded-xl border border-emerald-200/70 dark:border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-1.5">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 shrink-0" />
                Không gian bảo mật &amp; riêng tư
              </p>
              <p className="text-[11px] text-emerald-700/90 dark:text-emerald-300/80 leading-relaxed">
                Mỗi tài khoản sở hữu dữ liệu độc lập và được bảo vệ an toàn. Đăng ký miễn phí bằng Email để bắt đầu lập kế hoạch và trải nghiệm trợ lý AI ngay hôm nay.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                <Users className="w-3.5 h-3.5 text-indigo-500" />
                <span>Tài khoản đã có trên máy này ({accounts.length})</span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {accounts.map((acc) => {
                  const st = ACCENT_STYLES[acc.avatarColor] || ACCENT_STYLES.indigo;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleQuickEnter(acc)}
                      className="w-full p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 hover:border-indigo-400 dark:hover:border-indigo-500 transition-all flex items-center justify-between gap-2.5 text-left group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg ${st.dot} text-white font-semibold text-xs flex items-center justify-center shrink-0`}
                        >
                          {acc.displayName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {acc.displayName}
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                            @{acc.username} · {acc.roleTitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-indigo-500 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
                <Shield className="w-3 h-3" />
                Tài khoản mẫu SE21A01: <code>se21a01</code> / <code>123456</code>
              </p>
            </div>
          )}
        </div>

        {/* Right Auth Form */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-6">
          <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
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
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === 'register'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Tạo tài khoản mới</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {infoMessage && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
              <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Đăng nhập không gian cá nhân
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {isCloud
                    ? 'Nhập Email và mật khẩu đã đăng ký để đồng bộ dữ liệu của bạn.'
                    : 'Nhập tên đăng nhập và mật khẩu để truy cập lộ trình và lịch riêng của bạn.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {isCloud ? 'Email' : 'Tên đăng nhập'}
                </label>
                <input
                  type={isCloud ? 'email' : 'text'}
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder={isCloud ? 'ban@example.com' : 'vd: se21a01'}
                  className="w-full px-3.5 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3.5 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg text-sm font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Đăng nhập ngay</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Tạo tài khoản &amp; lộ trình riêng của bạn
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  AI sẽ khởi tạo ngay một không gian cân bằng theo đúng phong cách sống bạn chọn.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Họ tên hiển thị *
                  </label>
                  <input
                    type="text"
                    required
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder="VD: Minh Anh"
                    className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Nghề nghiệp / Vai trò
                  </label>
                  <select
                    value={regProfessionSelect}
                    onChange={(e) => handleSelectProfession(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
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
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Nhập nghề nghiệp / lĩnh vực của bạn
                  </label>
                  <input
                    type="text"
                    required
                    value={regCustomProfession}
                    onChange={(e) => setRegCustomProfession(e.target.value)}
                    placeholder="VD: Chuyên viên Logistics, Kiến trúc sư nội thất..."
                    className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {isCloud ? 'Email *' : 'Tên đăng nhập *'}
                  </label>
                  <input
                    type={isCloud ? 'email' : 'text'}
                    required
                    value={regIdentifier}
                    onChange={(e) => setRegIdentifier(e.target.value)}
                    placeholder={isCloud ? 'ban@example.com' : 'vd: minhanh01'}
                    className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {isCloud ? 'Mật khẩu (tối thiểu 6 ký tự) *' : 'Mật khẩu (tối thiểu 4 ký tự) *'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={isCloud ? 6 : 4}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Bạn đang là... (AI sẽ tự thiết lập khung Timeline phù hợp)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['professional', 'student', 'freelancer'] as const).map((m) => {
                    const meta = USER_MODE_META[m];
                    const selected = regUserMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setRegUserMode(m);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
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
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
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
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                            : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {meta.label}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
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
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Khung giờ làm việc chính
                    </label>
                    <select
                      value={`${regWorkStart}-${regWorkEnd}`}
                      onChange={(e) => {
                        const [s, en] = e.target.value.split('-').map(Number);
                        setRegWorkStart(s);
                        setRegWorkEnd(en);
                      }}
                      className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                    >
                      <option value={`${8 * 60}-${17 * 60}`}>08:00 – 17:00 (Hành chính sớm)</option>
                      <option value={`${8 * 60 + 30}-${17 * 60 + 30}`}>
                        08:30 – 17:30 (Hành chính chuẩn)
                      </option>
                      <option value={`${9 * 60}-${18 * 60}`}>09:00 – 18:00 (Tech / Agency)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Ngày làm việc trong tuần
                    </label>
                    <select
                      value={regWorkingDays.length === 6 ? 'mon-sat' : 'mon-fri'}
                      onChange={(e) =>
                        setRegWorkingDays(
                          e.target.value === 'mon-sat' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5]
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                    >
                      <option value="mon-fri">Thứ 2 – Thứ 6 (Nghỉ T7 &amp; CN)</option>
                      <option value="mon-sat">Thứ 2 – Thứ 7 (Nghỉ Chủ nhật)</option>
                    </select>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={regUserMode === 'student' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {regUserMode === 'student'
                      ? 'Mục tiêu lộ trình học đầu tiên'
                      : 'Dự án trọng tâm / Mục tiêu phát triển đầu tiên'}
                  </label>
                  <input
                    type="text"
                    value={regGoalTitle}
                    onChange={(e) => setRegGoalTitle(e.target.value)}
                    placeholder={
                      regUserMode === 'student'
                        ? 'VD: IELTS 7.0, Học kỳ CNTT, Thiết kế UI/UX...'
                        : 'VD: Hoàn thành KPI Q4, Học AI ứng dụng công việc, Lên Senior...'
                    }
                    className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                {regUserMode === 'student' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Số ca làm/tuần
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={regShifts}
                      onChange={(e) => setRegShifts(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                )}
              </div>

              {isCloud && isOwnerPrivateEmail && (
                <label className="flex items-center gap-2 text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/25 px-3 py-2 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useSE21Template}
                    onChange={(e) => setUseSE21Template(e.target.checked)}
                    className="rounded border-zinc-300"
                  />
                  <span>
                    [Riêng tư] Nạp sẵn bộ lịch cá nhân SE21A01 + 3 ca làm + sự kiện định kỳ tháng
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Tạo tài khoản &amp; Khởi tạo lộ trình</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
