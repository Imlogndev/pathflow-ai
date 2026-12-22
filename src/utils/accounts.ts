import {
  AccentColor,
  AccountRole,
  AdminUserSummary,
  AppData,
  FocusStyle,
  PlanTier,
  SystemAnnouncement,
  UserAccount,
  UserMode,
} from '../types';
import {
  createCustomUserWorkspaceData,
  createDemoWorkspaceData,
} from '../data/seedData';
import { createId } from './date';
import { isGuestAccount } from './guestMode';

export function shouldUseCloudSync(
  isCloud: boolean,
  account: UserAccount | null | undefined
): boolean {
  return Boolean(isCloud && account && !isGuestAccount(account));
}

export function shouldSubscribePresence(
  account: UserAccount | null | undefined
): boolean {
  return Boolean(account && !isGuestAccount(account));
}

const ACCOUNTS_KEY = 'pathflow_accounts_v2';
const SESSION_KEY = 'pathflow_session_v2';
const WORKSPACE_PREFIX = 'pathflow_ws_v2_';
const ANNOUNCEMENT_KEY = 'pathflow_announcement_v2';

const AVATAR_COLORS: AccentColor[] = [
  'indigo',
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
];

function simpleHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `h_${(hash >>> 0).toString(16)}`;
}

export function ensureDefaultAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback below
  }

  // Create default Demo + Admin local accounts ready for immediate login
  const adminAccount: UserAccount = {
    id: 'acc_admin',
    username: 'admin',
    displayName: 'Quản trị viên PathFlow',
    roleTitle: 'Admin · Quản trị hệ thống',
    passwordHash: simpleHash('admin123'),
    avatarColor: 'rose',
    role: 'admin',
    createdAt: new Date().toISOString(),
  };

  const demoAccount: UserAccount = {
    id: 'acc_demo',
    username: 'demo',
    displayName: 'Tài khoản Demo',
    roleTitle: 'Thành viên trải nghiệm',
    passwordHash: simpleHash('123456'),
    avatarColor: 'indigo',
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([adminAccount, demoAccount]));
  saveAccountWorkspace(
    adminAccount.id,
    createCustomUserWorkspaceData({
      displayName: adminAccount.displayName,
      roleTitle: adminAccount.roleTitle,
      userMode: 'professional',
      focusStyle: 'balanced',
      targetShiftsPerWeek: 0,
      initialGoalTitle: 'Quản trị & Phát triển nền tảng PathFlow',
      initialGoalCategory: 'Công việc & Sự nghiệp',
    })
  );
  saveAccountWorkspace(demoAccount.id, createDemoWorkspaceData());
  return [adminAccount, demoAccount];
}

export function getAccounts(): UserAccount[] {
  return ensureDefaultAccounts();
}

export function getActiveSessionAccount(): UserAccount | null {
  const accounts = ensureDefaultAccounts();
  const activeId = localStorage.getItem(SESSION_KEY);
  if (!activeId) return null;
  return accounts.find((a) => a.id === activeId) ?? null;
}

export function setActiveSession(accountId: string | null): void {
  if (!accountId) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, accountId);
  }
}

export function loginWithCredentials(
  username: string,
  password: string
): { ok: true; account: UserAccount } | { ok: false; error: string } {
  const accounts = ensureDefaultAccounts();
  const normalized = username.trim().toLowerCase();
  const found = accounts.find((a) => a.username === normalized);
  if (!found) {
    return { ok: false, error: 'Không tìm thấy tên đăng nhập này.' };
  }
  if (found.isBanned) {
    return { ok: false, error: 'Tài khoản này đã bị tạm khoá bởi Quản trị viên.' };
  }
  if (found.passwordHash !== simpleHash(password)) {
    return { ok: false, error: 'Mật khẩu chưa chính xác.' };
  }
  setActiveSession(found.id);
  return { ok: true, account: found };
}

export interface RegisterPayload {
  username: string;
  password: string;
  displayName: string;
  roleTitle: string;
  userMode?: UserMode;
  focusStyle: FocusStyle;
  targetShiftsPerWeek: number;
  workStartMinute?: number;
  workEndMinute?: number;
  workingDays?: number[];
  initialGoalTitle: string;
  initialGoalCategory: string;
}

export function registerNewAccount(
  payload: RegisterPayload
): { ok: true; account: UserAccount } | { ok: false; error: string } {
  const accounts = ensureDefaultAccounts();
  const normalized = payload.username.trim().toLowerCase().replace(/\s+/g, '');

  if (normalized.length < 3) {
    return { ok: false, error: 'Tên đăng nhập phải có ít nhất 3 ký tự.' };
  }
  if (payload.password.length < 4) {
    return { ok: false, error: 'Mật khẩu phải có ít nhất 4 ký tự.' };
  }
  if (accounts.some((a) => a.username === normalized)) {
    return { ok: false, error: 'Tên đăng nhập này đã được sử dụng.' };
  }

  const newAccount: UserAccount = {
    id: createId('acc'),
    username: normalized,
    displayName: payload.displayName.trim() || normalized,
    roleTitle: payload.roleTitle.trim() || 'Thành viên PathFlow',
    passwordHash: simpleHash(payload.password),
    avatarColor: AVATAR_COLORS[accounts.length % AVATAR_COLORS.length],
    createdAt: new Date().toISOString(),
  };

  const nextAccounts = [...accounts, newAccount];
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(nextAccounts));

  const ws = createCustomUserWorkspaceData({
    displayName: newAccount.displayName,
    roleTitle: newAccount.roleTitle,
    userMode: payload.userMode,
    focusStyle: payload.focusStyle,
    targetShiftsPerWeek: payload.targetShiftsPerWeek,
    workStartMinute: payload.workStartMinute,
    workEndMinute: payload.workEndMinute,
    workingDays: payload.workingDays,
    initialGoalTitle: payload.initialGoalTitle,
    initialGoalCategory: payload.initialGoalCategory,
  });
  saveAccountWorkspace(newAccount.id, ws);
  setActiveSession(newAccount.id);

  return { ok: true, account: newAccount };
}

export function loadAccountWorkspace(account: UserAccount): AppData {
  try {
    const raw = localStorage.getItem(`${WORKSPACE_PREFIX}${account.id}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppData>;
      if (
        parsed.profile &&
        Array.isArray(parsed.roadmaps) &&
        Array.isArray(parsed.timelineBlocks)
      ) {
        return {
          version: parsed.version ?? 2,
          profile: parsed.profile,
          roadmaps: parsed.roadmaps,
          timelineBlocks: parsed.timelineBlocks,
          aiSettings: parsed.aiSettings ?? {
            geminiApiKey: '',
            model: 'gemini-3.8-flash',
          },
          aiMessages: Array.isArray(parsed.aiMessages) ? parsed.aiMessages : [],
          aiUsage: parsed.aiUsage,
          rewards: parsed.rewards,
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
        };
      }
    }
  } catch {
    // fallback below
  }

  const fresh = createCustomUserWorkspaceData({
    displayName: account.displayName,
    roleTitle: account.roleTitle,
    focusStyle: 'balanced',
    targetShiftsPerWeek: 4,
    initialGoalTitle: 'Lộ trình học tập cá nhân',
    initialGoalCategory: 'Học tập',
  });
  saveAccountWorkspace(account.id, fresh);
  return fresh;
}

export function saveAccountWorkspace(accountId: string, data: AppData): void {
  try {
    localStorage.setItem(`${WORKSPACE_PREFIX}${accountId}`, JSON.stringify(data));
  } catch (err) {
    console.error('Không thể lưu dữ liệu tài khoản:', err);
  }
}

export function updateLocalAccountMeta(updated: UserAccount): void {
  const accounts = ensureDefaultAccounts().map((a) =>
    a.id === updated.id ? { ...a, ...updated } : a
  );
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function fetchLocalUsersForAdmin(): AdminUserSummary[] {
  const accounts = ensureDefaultAccounts();
  return accounts.map((acc) => {
    const ws = loadAccountWorkspace(acc);
    return {
      userId: acc.id,
      username: acc.username,
      displayName: acc.displayName,
      roleTitle: acc.roleTitle,
      avatarColor: acc.avatarColor,
      role: acc.role === 'admin' || acc.username === 'admin' ? 'admin' : 'user',
      planTier:
        acc.planTier === 'pro' || acc.role === 'admin' || acc.username === 'admin'
          ? 'pro'
          : 'free',
      planExpiresAt: acc.planExpiresAt,
      isBanned: Boolean(acc.isBanned),
      email: ws.profile.contact?.email || acc.email || '',
      phone: ws.profile.contact?.phone || '',
      socialLinks: ws.profile.contact?.socialLinks,
      userMode: ws.profile.userMode ?? 'student',
      roadmapsCount: ws.roadmaps.length,
      timelineBlocksCount: ws.timelineBlocks.length,
      createdAt: acc.createdAt,
      updatedAt: acc.createdAt,
    };
  });
}

export function adminUpdateLocalUser(
  userId: string,
  patch: {
    role?: AccountRole;
    isBanned?: boolean;
    planTier?: PlanTier;
    planExpiresAt?: string | null;
  }
): void {
  const accounts = ensureDefaultAccounts().map((a) =>
    a.id === userId
      ? {
          ...a,
          role: patch.role ?? a.role,
          isBanned: patch.isBanned ?? a.isBanned,
          planTier: patch.planTier ?? a.planTier,
          planExpiresAt:
            patch.planExpiresAt === null
              ? undefined
              : patch.planExpiresAt ?? a.planExpiresAt,
        }
      : a
  );
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function adminDeleteLocalUser(userId: string): void {
  const accounts = ensureDefaultAccounts().filter((a) => a.id !== userId);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  localStorage.removeItem(`${WORKSPACE_PREFIX}${userId}`);
}

export function loadLocalAnnouncement(): SystemAnnouncement | null {
  try {
    const raw = localStorage.getItem(ANNOUNCEMENT_KEY);
    return raw ? (JSON.parse(raw) as SystemAnnouncement) : null;
  } catch {
    return null;
  }
}

export function saveLocalAnnouncement(ann: SystemAnnouncement): void {
  localStorage.setItem(ANNOUNCEMENT_KEY, JSON.stringify(ann));
}
