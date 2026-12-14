import { AccentColor, AppData, FocusStyle, UserAccount, UserMode } from '../types';
import {
  createCustomUserWorkspaceData,
  createSE21A01WorkspaceData,
} from '../data/seedData';
import { createId } from './date';

const ACCOUNTS_KEY = 'pathflow_accounts_v2';
const SESSION_KEY = 'pathflow_session_v2';
const WORKSPACE_PREFIX = 'pathflow_ws_v2_';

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

  // Create default SE21A01 template account ready for immediate login
  const se21Account: UserAccount = {
    id: 'acc_se21a01',
    username: 'se21a01',
    displayName: 'Sinh viên SE21A01',
    roleTitle: 'CNTT · Lớp SE21A01 · Tổ chức giải Liên Quân',
    passwordHash: simpleHash('123456'),
    avatarColor: 'indigo',
    createdAt: new Date().toISOString(),
    isTemplateSE21: true,
  };

  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([se21Account]));
  const ws = createSE21A01WorkspaceData();
  saveAccountWorkspace(se21Account.id, ws);
  return [se21Account];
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
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
        };
      }
    }
  } catch {
    // fallback below
  }

  const fresh = account.isTemplateSE21
    ? createSE21A01WorkspaceData()
    : createCustomUserWorkspaceData({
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
