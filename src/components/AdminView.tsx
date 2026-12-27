import React, { useEffect, useMemo, useState } from 'react';
import { AdminFocusRoomsCard } from './AdminFocusRoomsCard';
import { AdminFeedbackInboxCard } from './AdminFeedbackInboxCard';
import {
  ShieldCheck,
  Users,
  Map,
  CalendarClock,
  Megaphone,
  Search,
  RefreshCw,
  Ban,
  CheckCircle2,
  Trash2,
  Crown,
  Mail,
  Phone,
  Loader2,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  Wallet,
  Gift,
  Trees,
  FlaskConical,
  Coins,
} from 'lucide-react';
import {
  AccountRole,
  AdminUserSummary,
  PlanTier,
  SystemAnnouncement,
  UserAccount,
} from '../types';
import { addDays, getTodayKey } from '../utils/date';
import { loadDemoOrders } from './UpgradeModal';
import {
  computeCoreProductFunnelRows,
  computeFunnelConversionRows,
  CoreFunnelEventName,
  loadFunnelMetrics,
  resetFunnelMetrics,
} from '../utils/analytics';
import { getCloudAccessToken, isSupabaseConfigured } from '../services/supabaseClient';
import {
  adminDeleteCloudUserWorkspace,
  adminGrantCloudUserPerks,
  adminUpdateCloudUser,
  fetchAllCloudUsersForAdmin,
  saveCloudAnnouncement,
} from '../services/cloudService';
import {
  ISLAND_PETS_CATALOG,
  TREE_SPECIES_CATALOG,
  unlockGardenSpecies,
  unlockIslandPet,
} from '../utils/focusGarden';
import {
  adminDeleteLocalUser,
  adminUpdateLocalUser,
  fetchLocalUsersForAdmin,
  saveLocalAnnouncement,
} from '../utils/accounts';
import { ACCENT_STYLES, USER_MODE_META } from '../utils/styles';

interface AdminViewProps {
  currentAccount: UserAccount;
  announcement: SystemAnnouncement | null;
  onAnnouncementUpdated: (ann: SystemAnnouncement) => void;
  onSelfGrantPoints?: (deltaPoints: number, unlockAllGarden?: boolean, isTester?: boolean) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  currentAccount,
  announcement,
  onAnnouncementUpdated,
  onSelfGrantPoints,
  onNotify,
}) => {
  const isCloud = isSupabaseConfigured;
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [grantTargetId, setGrantTargetId] = useState<string | null>(null);
  const [customPointsInput, setCustomPointsInput] = useState<string>('500');
  const [grantBusy, setGrantBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'banned'>('all');

  // Broadcast announcement state
  const [annMessage, setAnnMessage] = useState(announcement?.message ?? '');
  const [annLevel, setAnnLevel] = useState<'info' | 'warning' | 'success'>(
    announcement?.level ?? 'info'
  );
  const [annActive, setAnnActive] = useState(Boolean(announcement?.active));
  const [savingAnn, setSavingAnn] = useState(false);
  const [funnelStore, setFunnelStore] = useState(() => loadFunnelMetrics());
  const funnelRows = useMemo(
    () => computeFunnelConversionRows(funnelStore),
    [funnelStore]
  );

  // V8 Live System Health (/api/health) & Server Investor Metrics (/api/telemetry)
  const [sysHealth, setSysHealth] = useState<{
    status: string;
    version: string;
    services?: {
      database?: { status: string; latencyMs: number | null; v8SchemaReady: boolean };
      ai?: { status: string; defaultModel: string; cacheEnabled: boolean };
      payments?: { mode: string };
      notifications?: { telegram: string };
    };
  } | null>(null);
  const [investorMetrics, setInvestorMetrics] = useState<{
    totalUsers: number;
    proUsers: number;
    dau: number;
    wau: number;
    totalStudyPacks: number;
    publicStudyPacks: number;
    aiCacheHits: number;
    paidRevenueVnd: number;
  } | null>(null);
  const [serverFunnelCounts, setServerFunnelCounts] = useState<
    Partial<Record<CoreFunnelEventName, number>> | null
  >(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.status) setSysHealth(res);
      })
      .catch(() => {});

    void getCloudAccessToken().then((token) => {
      if (!token) return;
      fetch('/api/telemetry', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (res?.metrics) setInvestorMetrics(res.metrics);
          if (res?.funnelCounts) setServerFunnelCounts(res.funnelCounts);
        })
        .catch(() => {});
    });
  }, []);

  useEffect(() => {
    if (!announcement) return;
    setAnnMessage(announcement.message);
    setAnnLevel(announcement.level);
    setAnnActive(announcement.active);
  }, [announcement]);

  const loadUsers = async () => {
    setLoading(true);
    setLoadError('');
    try {
      if (isCloud) {
        const list = await fetchAllCloudUsersForAdmin();
        setUsers(list);
      } else {
        setUsers(fetchLocalUsersForAdmin());
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Không tải được danh sách người dùng. Hãy chắc chắn bạn đã chạy file supabase/admin_upgrade.sql trong SQL Editor.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [isCloud]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === 'admin' && u.role !== 'admin') return false;
      if (roleFilter === 'banned' && !u.isBanned) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.roleTitle.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        (u.phone ?? '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const demoOrders = useMemo(() => loadDemoOrders(), [users]);
  const saasMetrics = useMemo(() => {
    const proUsers = users.filter((u) => u.planTier === 'pro').length;
    const conversionPct =
      users.length > 0 ? Math.round((proUsers / users.length) * 100) : 0;
    const demoRevenueVnd = demoOrders.reduce((s, o) => s + o.amountVnd, 0);
    const estTermRevenueVnd = Math.max(demoRevenueVnd, proUsers * 89000);
    return { proUsers, conversionPct, demoRevenueVnd, estTermRevenueVnd };
  }, [users, demoOrders]);

  const stats = useMemo(() => {
    const totalUsers = users.length;
    const totalRoadmaps = users.reduce((s, u) => s + u.roadmapsCount, 0);
    const totalBlocks = users.reduce((s, u) => s + u.timelineBlocksCount, 0);
    const professionals = users.filter((u) => u.userMode === 'professional').length;
    const students = users.filter((u) => u.userMode === 'student').length;
    const freelancers = users.filter((u) => u.userMode === 'freelancer').length;
    return {
      totalUsers,
      totalRoadmaps,
      totalBlocks,
      professionals,
      students,
      freelancers,
    };
  }, [users]);

  const handleToggleRole = async (target: AdminUserSummary) => {
    if (target.userId === currentAccount.id) {
      onNotify('Không thể tự hạ quyền tài khoản Admin đang đăng nhập.', 'error');
      return;
    }
    const nextRole: AccountRole = target.role === 'admin' ? 'user' : 'admin';
    try {
      if (isCloud) {
        await adminUpdateCloudUser(target.userId, { role: nextRole });
      } else {
        adminUpdateLocalUser(target.userId, { role: nextRole });
      }
      setUsers((prev) =>
        prev.map((u) => (u.userId === target.userId ? { ...u, role: nextRole } : u))
      );
      onNotify(
        nextRole === 'admin'
          ? `Đã cấp quyền Admin cho ${target.displayName}.`
          : `Đã chuyển ${target.displayName} về tài khoản User thường.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật quyền.', 'error');
    }
  };

  const handleTogglePlan = async (target: AdminUserSummary) => {
    const nextPlan: PlanTier = target.planTier === 'pro' ? 'free' : 'pro';
    const nextExpiry = nextPlan === 'pro' ? addDays(getTodayKey(), 120) : null;
    try {
      if (isCloud) {
        await adminUpdateCloudUser(target.userId, {
          planTier: nextPlan,
          planExpiresAt: nextExpiry,
        });
      } else {
        adminUpdateLocalUser(target.userId, {
          planTier: nextPlan,
          planExpiresAt: nextExpiry,
        });
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.userId === target.userId
            ? { ...u, planTier: nextPlan, planExpiresAt: nextExpiry ?? undefined }
            : u
        )
      );
      onNotify(
        nextPlan === 'pro'
          ? `Đã kích hoạt gói PathFlow Pro (4 tháng, đến ${nextExpiry}) cho ${target.displayName}!`
          : `Đã chuyển ${target.displayName} về gói Free.`
      );
    } catch (err) {
      onNotify(
        err instanceof Error
          ? `${err.message} (Hãy chạy supabase/pro_plan_upgrade.sql trong SQL Editor nếu chưa chạy)`
          : 'Lỗi cập nhật gói Pro.',
        'error'
      );
    }
  };

  const handleAdminGrantPerks = async (
    target: AdminUserSummary,
    opts: {
      addPoints?: number;
      unlockAllGarden?: boolean;
      isTester?: boolean;
      proDays?: number | 'lifetime' | 'free';
      label: string;
    }
  ) => {
    setGrantBusy(true);
    try {
      let planTier: PlanTier | undefined;
      let planExpiresAt: string | null | undefined;
      if (opts.proDays === 'free') {
        planTier = 'free';
        planExpiresAt = null;
      } else if (opts.proDays === 'lifetime') {
        planTier = 'pro';
        planExpiresAt = null;
      } else if (typeof opts.proDays === 'number' && opts.proDays > 0) {
        planTier = 'pro';
        const exp = new Date();
        exp.setDate(exp.getDate() + opts.proDays);
        planExpiresAt = exp.toISOString().slice(0, 10);
      }

      if (isCloud) {
        const res = await adminGrantCloudUserPerks(target.userId, {
          addPoints: opts.addPoints,
          unlockAllGarden: opts.unlockAllGarden,
          isTester: opts.isTester,
          planTier,
          planExpiresAt,
          note: `Admin cấp: ${opts.label}`,
        });
        setUsers((prev) =>
          prev.map((u) =>
            u.userId === target.userId
              ? {
                  ...u,
                  points: res.points,
                  isTester: res.isTester,
                  unlockedAllGarden: res.unlockedAllGarden,
                  planTier: planTier ?? u.planTier,
                  planExpiresAt:
                    planExpiresAt === null
                      ? undefined
                      : planExpiresAt ?? u.planExpiresAt,
                }
              : u
          )
        );
      } else {
        if (planTier !== undefined) {
          adminUpdateLocalUser(target.userId, {
            planTier,
            planExpiresAt: planExpiresAt ?? undefined,
          });
        }
        if (opts.unlockAllGarden) {
          for (const sp of TREE_SPECIES_CATALOG) unlockGardenSpecies(target.userId, sp.id);
          for (const pet of ISLAND_PETS_CATALOG) unlockIslandPet(target.userId, pet.id);
        }
        setUsers((prev) =>
          prev.map((u) =>
            u.userId === target.userId
              ? {
                  ...u,
                  points: Math.max(0, (u.points ?? 0) + (opts.addPoints ?? 0)),
                  isTester: opts.isTester ?? u.isTester,
                  unlockedAllGarden: opts.unlockAllGarden ?? u.unlockedAllGarden,
                  planTier: planTier ?? u.planTier,
                }
              : u
          )
        );
      }

      if (target.userId === currentAccount.id) {
        if (opts.unlockAllGarden) {
          for (const sp of TREE_SPECIES_CATALOG) unlockGardenSpecies(currentAccount.id, sp.id);
          for (const pet of ISLAND_PETS_CATALOG) unlockIslandPet(currentAccount.id, pet.id);
        }
        onSelfGrantPoints?.(opts.addPoints ?? 0, opts.unlockAllGarden, opts.isTester);
      }

      onNotify(`Đã cấp "${opts.label}" cho ${target.displayName} (@${target.username})!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi khi cấp quyền/quà.', 'error');
    } finally {
      setGrantBusy(false);
    }
  };

  const handleToggleBan = async (target: AdminUserSummary) => {
    if (target.userId === currentAccount.id) {
      onNotify('Không thể tự khoá tài khoản đang đăng nhập.', 'error');
      return;
    }
    const nextBanned = !target.isBanned;
    try {
      if (isCloud) {
        await adminUpdateCloudUser(target.userId, { isBanned: nextBanned });
      } else {
        adminUpdateLocalUser(target.userId, { isBanned: nextBanned });
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.userId === target.userId ? { ...u, isBanned: nextBanned } : u
        )
      );
      onNotify(
        nextBanned
          ? `Đã khoá tài khoản ${target.displayName}.`
          : `Đã mở khoá tài khoản ${target.displayName}.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái.', 'error');
    }
  };

  const handleDeleteUser = async (target: AdminUserSummary) => {
    if (target.userId === currentAccount.id) {
      onNotify('Không thể xoá tài khoản đang đăng nhập.', 'error');
      return;
    }
    if (
      !window.confirm(
        `Xoá dữ liệu không gian làm việc của "${target.displayName}" (@${target.username})? Hành động này không thể hoàn tác.`
      )
    ) {
      return;
    }
    try {
      if (isCloud) {
        await adminDeleteCloudUserWorkspace(target.userId);
      } else {
        adminDeleteLocalUser(target.userId);
      }
      setUsers((prev) => prev.filter((u) => u.userId !== target.userId));
      onNotify(`Đã xoá dữ liệu của ${target.displayName}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi xoá dữ liệu.', 'error');
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAnn(true);
    const nextAnn: SystemAnnouncement = {
      id: 'global',
      message: annMessage.trim(),
      level: annLevel,
      active: annActive && Boolean(annMessage.trim()),
      updatedAt: new Date().toISOString(),
      updatedBy: currentAccount.displayName,
    };
    try {
      if (isCloud) {
        await saveCloudAnnouncement(nextAnn);
      } else {
        saveLocalAnnouncement(nextAnn);
      }
      onAnnouncementUpdated(nextAnn);
      onNotify(
        nextAnn.active
          ? 'Đã phát thông báo toàn hệ thống cho mọi người dùng.'
          : 'Đã tắt thông báo toàn hệ thống.'
      );
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Không lưu được thông báo. Hãy chạy file supabase/admin_upgrade.sql.',
        'error'
      );
    } finally {
      setSavingAnn(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Trang Quản trị viên ({isCloud ? 'Supabase Cloud' : 'Local'})</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
            Quản trị hệ thống PathFlow
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Theo dõi thống kê toàn nền tảng, quản lý tài khoản người dùng, phân quyền và phát thông báo toàn hệ thống.
          </p>
        </div>

        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {/* V8 System Health & Live Investor Metrics Bar */}
      {(sysHealth || investorMetrics) && (
        <section className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/60 via-white to-emerald-50/40 dark:from-indigo-950/30 dark:via-zinc-900/80 dark:to-emerald-950/20 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                V8 Production Health &amp; Investor Telemetry
              </p>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                Trạng thái hạ tầng &amp; Chỉ số gọi vốn thời gian thực
              </h2>
            </div>
            {sysHealth && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="px-2 py-0.5 rounded-full font-semibold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  DB: {sysHealth.services?.database?.status ?? 'ok'}
                  {typeof sysHealth.services?.database?.latencyMs === 'number'
                    ? ` (${sysHealth.services.database.latencyMs}ms)`
                    : ''}
                </span>
                <span className="px-2 py-0.5 rounded-full font-semibold bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                  AI Cache: {sysHealth.services?.ai?.cacheEnabled ? 'ON' : 'OFF'}
                </span>
                <span className="px-2 py-0.5 rounded-full font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                  V8 SQL: {sysHealth.services?.database?.v8SchemaReady ? 'Ready' : 'Chưa chạy SQL V8'}
                </span>
                <span className="px-2 py-0.5 rounded-full font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  Pay: {sysHealth.services?.payments?.mode ?? 'sandbox'}
                </span>
              </div>
            )}
          </div>

          {investorMetrics && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-white/90 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500">DAU / WAU thật</p>
                <p className="text-lg font-bold tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {investorMetrics.dau} / {investorMetrics.wau}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white/90 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500">Bộ Ôn Thi (Công khai)</p>
                <p className="text-lg font-bold tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {investorMetrics.totalStudyPacks} ({investorMetrics.publicStudyPacks})
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white/90 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500">Lượt AI Cache tiết kiệm</p>
                <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {investorMetrics.aiCacheHits}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white/90 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500">Doanh thu đã xác thực</p>
                <p className="text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                  {investorMetrics.paidRevenueVnd.toLocaleString('vi-VN')}đ
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* System KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Tổng tài khoản</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100 mt-2">
            {stats.totalUsers}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {stats.professionals} Đi làm · {stats.students} Sinh viên · {stats.freelancers} Freelancer
          </p>
        </div>

        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Tổng lộ trình &amp; dự án</span>
            <Map className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100 mt-2">
            {stats.totalRoadmaps}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">Đang được theo dõi toàn app</p>
        </div>

        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Tổng khung giờ Timeline</span>
            <CalendarClock className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100 mt-2">
            {stats.totalBlocks}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">Khối thời gian đã lên lịch</p>
        </div>

        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Trạng thái thông báo</span>
            <Megaphone className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-2">
            {announcement?.active ? 'Đang bật' : 'Đang tắt'}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">Banner hiển thị cho toàn bộ user</p>
        </div>
      </div>

      {/* SaaS Revenue & VietQR Orders Analytics (Demo / Live) */}
      <section className="rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/15 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Tổng quan Kinh doanh SaaS &amp; Đơn hàng VietQR (Demo / Live)
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Theo dõi tỷ lệ chuyển đổi Free → Pro, ước tính doanh thu học kỳ và nhật ký kích hoạt Webhook <code>/api/payment</code>.
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
            VietQR Sandbox Ready
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-white/90 dark:bg-zinc-900/80 border border-zinc-200/70 dark:border-zinc-800">
            <p className="text-[11px] text-zinc-500">Tài khoản Pro / Tỷ lệ chuyển đổi</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              {saasMetrics.proUsers}{' '}
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                ({saasMetrics.conversionPct}% tổng user)
              </span>
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/90 dark:bg-zinc-900/80 border border-zinc-200/70 dark:border-zinc-800">
            <p className="text-[11px] text-zinc-500 flex items-center gap-1">
              <Wallet className="w-3 h-3 text-emerald-500" /> Doanh thu ước tính (Gói Học kỳ 89k)
            </p>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              {saasMetrics.estTermRevenueVnd.toLocaleString('vi-VN')}đ
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/90 dark:bg-zinc-900/80 border border-zinc-200/70 dark:border-zinc-800">
            <p className="text-[11px] text-zinc-500">Đơn Sandbox Demo đã test</p>
            <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
              {demoOrders.length} đơn ({saasMetrics.demoRevenueVnd.toLocaleString('vi-VN')}đ)
            </p>
          </div>
        </div>

        {demoOrders.length > 0 && (
          <div className="rounded-lg bg-white/80 dark:bg-zinc-900/70 border border-zinc-200/70 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {demoOrders.slice(0, 5).map((ord) => (
              <div key={ord.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                    {ord.orderCode}
                  </code>
                  <span className="text-zinc-600 dark:text-zinc-300">@{ord.username}</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {ord.planCode === 'pro-semester' ? 'Pro Học kỳ' : 'Pro Tháng'}
                  </span>
                </div>
                <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  +{ord.amountVnd.toLocaleString('vi-VN')}đ
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Growth & Store Funnel Analytics (Privacy-Safe, Zero PII) */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              Phễu chuyển đổi sản phẩm (7 bước cốt lõi · Zero PII)
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              {serverFunnelCounts
                ? 'Nguồn: Supabase analytics_events (phiên ẩn danh 30 ngày gần nhất) — hiển thị rõ tỷ lệ chuyển đổi & điểm rơi bỏ cuộc từng bước.'
                : 'Nguồn: Bộ đếm cục bộ (sẽ tự đồng bộ từ Supabase analytics_events khi có dữ liệu cloud).'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFunnelStore(loadFunnelMetrics())}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Làm mới
            </button>
            <button
              type="button"
              onClick={() => {
                resetFunnelMetrics();
                setFunnelStore(loadFunnelMetrics());
                onNotify('Đã đặt lại bộ đếm phễu chuyển đổi cục bộ.');
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
            >
              Đặt lại
            </button>
          </div>
        </div>

        {/* 7-Step Conversion & Drop-Off Table */}
        {(() => {
          const coreRows = computeCoreProductFunnelRows(
            serverFunnelCounts ?? funnelStore.counts
          );
          const biggestDropStep = coreRows
            .slice(1)
            .reduce(
              (worst, row) => (row.dropOffPct > (worst?.dropOffPct ?? -1) ? row : worst),
              null as (typeof coreRows)[number] | null
            );

          return (
            <div className="overflow-x-auto rounded-xl border border-zinc-200/80 dark:border-zinc-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-zinc-50 dark:bg-zinc-950/80 text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 border-b border-zinc-200/80 dark:border-zinc-800">
                    <th className="py-2.5 px-3 font-semibold">Bước phễu</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Phiên ẩn danh</th>
                    <th className="py-2.5 px-3 font-semibold">Tiến độ từ đầu phễu</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Chuyển đổi bước trước</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Rơi rụng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/80">
                  {coreRows.map((row, idx) => {
                    const isBottleneck =
                      biggestDropStep &&
                      biggestDropStep.key === row.key &&
                      row.dropOffPct > 0;
                    return (
                      <tr
                        key={row.key}
                        className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                                {row.label}
                              </p>
                              <p className="text-[10px] text-zinc-400 font-mono">
                                {row.key} · {row.stage}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                          {row.count}
                        </td>
                        <td className="py-2.5 px-3 min-w-[150px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-indigo-500 transition-[width]"
                                style={{ width: `${Math.max(row.count > 0 ? 4 : 0, row.conversionFromTopPct)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold tabular-nums text-zinc-600 dark:text-zinc-300 w-9 text-right">
                              {row.conversionFromTopPct}%
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                          {idx === 0 ? '—' : `${row.stepConversionPct}%`}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {idx === 0 ? (
                            <span className="text-zinc-400">—</span>
                          ) : (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isBottleneck
                                  ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                              }`}
                            >
                              -{row.dropOffPct}%
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {funnelRows.map((row) => (
            <div
              key={row.key}
              className="p-3 rounded-xl border border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {row.stage}
                </span>
                <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {row.count}
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate">
                {row.label}
              </p>
              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-[width]"
                  style={{ width: `${Math.max(4, row.percentOfMax)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official Focus Rooms Management (Admin) */}
      <AdminFocusRoomsCard currentAccount={currentAccount} onNotify={onNotify} />

      {/* User Feedback Inbox (Admin) */}
      <AdminFeedbackInboxCard onNotify={onNotify} />

      {/* Global Announcement Control */}
      <form
        onSubmit={handleSaveAnnouncement}
        className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Thông báo toàn hệ thống (Broadcast Banner)
            </h2>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={annActive}
              onChange={(e) => setAnnActive(e.target.checked)}
              className="rounded border-zinc-300"
            />
            <span>Hiển thị cho mọi người dùng</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={annMessage}
            onChange={(e) => setAnnMessage(e.target.value)}
            placeholder="VD: PathFlow vừa cập nhật chế độ Timeline cho người đi làm & hồ sơ liên kết MXH!"
            className="sm:col-span-7 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
          />
          <select
            value={annLevel}
            onChange={(e) =>
              setAnnLevel(e.target.value as 'info' | 'warning' | 'success')
            }
            className="sm:col-span-2 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
          >
            <option value="info">Thông tin</option>
            <option value="success">Cập nhật mới</option>
            <option value="warning">Lưu ý / Bảo trì</option>
          </select>
          <button
            type="submit"
            disabled={savingAnn}
            className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60"
          >
            {savingAnn && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Lưu &amp; Phát thông báo</span>
          </button>
        </div>
      </form>

      {/* Users Management Table */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Danh sách người dùng ({filteredUsers.length}/{users.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Quản lý quyền Admin, trạng thái hoạt động và thông tin liên hệ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên, email, SĐT..."
                className="pl-8 pr-3 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 w-52"
              />
            </div>

            <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-0.5">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'admin', label: 'Admin' },
                  { id: 'banned', label: 'Đang khoá' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRoleFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                    roleFilter === f.id
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loadError && (
          <div className="m-4 p-3.5 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
            <span>Đang tải danh sách tài khoản...</span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-xs text-zinc-400">
            Không tìm thấy tài khoản nào phù hợp.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {filteredUsers.map((u) => {
              const av = ACCENT_STYLES[u.avatarColor] || ACCENT_STYLES.indigo;
              const isSelf = u.userId === currentAccount.id;
              return (
                <div
                  key={u.userId}
                  className="px-5 py-3.5 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl ${av.dot} text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5`}
                    >
                      {u.displayName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {u.displayName}
                        </span>
                        <span className="text-xs text-zinc-400">@{u.username}</span>
                        {u.role === 'admin' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300">
                            Admin
                          </span>
                        )}
                        {u.isTester && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-cyan-100 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300">
                            Tester QA
                          </span>
                        )}
                        {u.unlockedAllGarden && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                            Full Đảo Cây
                          </span>
                        )}
                        {typeof u.points === 'number' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 tabular-nums">
                            {u.points.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                        {u.planTier === 'pro' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                            PRO{u.planExpiresAt ? ` · ${u.planExpiresAt}` : ''}
                          </span>
                        )}
                        {u.isBanned && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300">
                            Đã khoá
                          </span>
                        )}
                        {isSelf && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                            Bạn
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {u.roleTitle} · {USER_MODE_META[u.userMode]?.label ?? 'Thành viên'} ·{' '}
                        {u.roadmapsCount} lộ trình · {u.timelineBlocksCount} khung giờ
                      </p>

                      {(u.email || u.phone) && (
                        <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-zinc-500">
                          {u.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {u.email}
                            </span>
                          )}
                          {u.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {u.phone}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Admin controls */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setGrantTargetId((prev) => (prev === u.userId ? null : u.userId))
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                        grantTargetId === u.userId
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                      }`}
                    >
                      <Gift className="w-3 h-3" />
                      <span>Cấp quyền &amp; Quà</span>
                    </button>

                    {!isSelf && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleTogglePlan(u)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border ${
                            u.planTier === 'pro'
                              ? 'border-amber-300 bg-amber-50/70 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100/70'
                              : 'border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>{u.planTier === 'pro' ? 'Hạ Free' : 'Kích hoạt Pro'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleRole(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          <Crown className="w-3 h-3 text-amber-500" />
                          <span>{u.role === 'admin' ? 'Hạ User' : 'Cấp Admin'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBan(u)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border ${
                            u.isBanned
                              ? 'border-emerald-300 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                              : 'border-amber-300 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                          }`}
                        >
                          {u.isBanned ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Mở khoá</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3 h-3" />
                              <span>Khoá</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
                          title="Xoá dữ liệu người dùng"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                  </div>

                  {/* Expandable Admin Grant Center Drawer */}
                  {grantTargetId === u.userId && (
                    <div className="mt-3 p-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/25 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                          <Gift className="w-3.5 h-3.5" />
                          Cấp đặc quyền &amp; vật phẩm cho {u.displayName} (@{u.username})
                        </p>
                        <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                          Hiện có: {(u.points ?? 0).toLocaleString('vi-VN')} điểm
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={grantBusy}
                          onClick={() =>
                            handleAdminGrantPerks(u, {
                              proDays: 30,
                              label: 'PathFlow Pro (+30 ngày)',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 hover:bg-amber-200/80 inline-flex items-center gap-1"
                        >
                          <Crown className="w-3 h-3" /> Pro +30 ngày
                        </button>
                        <button
                          type="button"
                          disabled={grantBusy}
                          onClick={() =>
                            handleAdminGrantPerks(u, {
                              proDays: 'lifetime',
                              label: 'PathFlow Pro Vĩnh viễn',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-500 text-white hover:bg-amber-600 inline-flex items-center gap-1"
                        >
                          <Crown className="w-3 h-3" /> Pro Vĩnh viễn
                        </button>
                        <button
                          type="button"
                          disabled={grantBusy}
                          onClick={() =>
                            handleAdminGrantPerks(u, {
                              unlockAllGarden: true,
                              label: 'Mở khóa toàn bộ 9 giống cây & 3 thú cưng',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center gap-1"
                        >
                          <Trees className="w-3 h-3" /> Mở Full Cây &amp; Thú cưng
                        </button>
                        <button
                          type="button"
                          disabled={grantBusy}
                          onClick={() =>
                            handleAdminGrantPerks(u, {
                              isTester: !u.isTester,
                              unlockAllGarden: !u.isTester ? true : undefined,
                              proDays: !u.isTester ? 'lifetime' : undefined,
                              label: !u.isTester
                                ? 'Quyền Tester QA (Mở khóa toàn bộ hệ thống)'
                                : 'Gỡ quyền Tester QA',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-cyan-600 text-white hover:bg-cyan-700 inline-flex items-center gap-1"
                        >
                          <FlaskConical className="w-3 h-3" />
                          {u.isTester ? 'Gỡ Tester QA' : 'Cấp Tester QA (Mở toàn bộ)'}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-indigo-200/60 dark:border-indigo-500/20">
                        <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1 mr-1">
                          <Coins className="w-3.5 h-3.5 text-amber-500" />
                          Cấp điểm thưởng:
                        </span>
                        {[500, 1500, 5000].map((pts) => (
                          <button
                            key={pts}
                            type="button"
                            disabled={grantBusy}
                            onClick={() =>
                              handleAdminGrantPerks(u, {
                                addPoints: pts,
                                label: `+${pts.toLocaleString('vi-VN')} điểm thưởng`,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:border-indigo-400"
                          >
                            +{pts}đ
                          </button>
                        ))}
                        <input
                          type="number"
                          value={customPointsInput}
                          onChange={(e) => setCustomPointsInput(e.target.value)}
                          className="w-20 px-2 py-1 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-center"
                          placeholder="Điểm"
                        />
                        <button
                          type="button"
                          disabled={grantBusy}
                          onClick={() => {
                            const val = Math.round(Number(customPointsInput) || 0);
                            if (!val) return;
                            handleAdminGrantPerks(u, {
                              addPoints: val,
                              label: `${val > 0 ? '+' : ''}${val.toLocaleString('vi-VN')} điểm thưởng`,
                            });
                          }}
                          className="px-3 py-1 rounded-lg text-[11px] font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                        >
                          Cấp điểm
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
