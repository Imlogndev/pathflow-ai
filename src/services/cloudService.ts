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
  createCleanNewCloudWorkspaceData,
  createCustomUserWorkspaceData,
} from '../data/seedData';
import { getPublicAppOrigin } from '../config/appConfig';
import { supabase, supabaseAnonKey, supabaseUrl } from './supabaseClient';
import { saveConflictBackup } from '../utils/cloudConflictBackup';
import { loadAccountWorkspace } from '../utils/accounts';
import { isValidAvatarDataUrl } from '../utils/avatarUpload';
import {
  buildUniqueFallbackUsername,
  validateUsername,
} from '../utils/usernameValidation';
import {
  CLOUD_BOOT_TIMEOUT_MS,
  CLOUD_GET_SESSION_TIMEOUT_MS,
  saveLastCloudAccount,
  withTimeout,
} from '../utils/cloudBoot';

export function isConfirmedDeletedAuthUserError(
  err: { status?: number; message?: string } | null | undefined
): boolean {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  if (msg.includes('failed to fetch') || msg.includes('network')) return false;
  if (typeof err.status === 'number' && err.status >= 500) return false;
  if (
    msg.includes('user from sub claim in jwt does not exist') ||
    msg.includes('user not found') ||
    msg.includes('invalid jwt')
  ) {
    return true;
  }
  return err.status === 401 || err.status === 403 || err.status === 404;
}

const SYNTHETIC_DOMAIN = 'users.pathflower.app';

export function identifierToAuthEmail(identifier: string): {
  authEmail: string;
  username: string;
  isRealEmail: boolean;
} {
  const trimmed = identifier.trim().toLowerCase();
  if (trimmed.includes('@')) {
    return {
      authEmail: trimmed,
      username: trimmed.split('@')[0] || 'user',
      isRealEmail: !trimmed.endsWith(`@${SYNTHETIC_DOMAIN}`),
    };
  }
  const cleanUser = trimmed.replace(/[^a-z0-9._-]/g, '');
  return {
    authEmail: `${cleanUser}@${SYNTHETIC_DOMAIN}`,
    username: cleanUser,
    isRealEmail: false,
  };
}

export interface CloudRegisterPayload {
  identifier: string; // Username hoặc Email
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
}

interface WorkspaceRow {
  user_id: string;
  username?: string;
  email?: string;
  phone?: string;
  display_name: string;
  role_title: string;
  avatar_color: string;
  role?: string;
  plan_tier?: string;
  plan_expires_at?: string | null;
  is_banned?: boolean;
  data: Partial<AppData>;
  created_at: string;
  updated_at?: string;
}

const VALID_COLORS: AccentColor[] = [
  'indigo',
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
];

function normalizeAvatarColor(raw?: string): AccentColor {
  return VALID_COLORS.includes(raw as AccentColor) ? (raw as AccentColor) : 'indigo';
}

function mapCloudAccount(
  userId: string,
  authEmail: string,
  row?: Partial<WorkspaceRow>,
  meta?: Record<string, string | undefined>
): UserAccount {
  const isSynthetic = authEmail.toLowerCase().endsWith(`@${SYNTHETIC_DOMAIN}`);
  const fallbackUsername = authEmail.split('@')[0] || 'user';
  const username = row?.username?.trim() || meta?.username || fallbackUsername;
  const resolvedRole: AccountRole = row?.role === 'admin' ? 'admin' : 'user';

  return {
    id: userId,
    username,
    displayName:
      row?.display_name?.trim() ||
      meta?.display_name ||
      meta?.full_name ||
      meta?.name ||
      username,
    roleTitle: row?.role_title?.trim() || meta?.role_title || 'Thành viên PathFlow',
    passwordHash: 'cloud_auth',
    avatarColor: normalizeAvatarColor(row?.avatar_color || meta?.avatar_color),
    avatarUrl: isValidAvatarDataUrl(row?.data?.profile?.avatarUrl)
      ? row?.data?.profile?.avatarUrl
      : undefined,
    role: resolvedRole,
    planTier: row?.plan_tier === 'pro' || resolvedRole === 'admin' ? 'pro' : 'free',
    planExpiresAt: row?.plan_expires_at ? String(row.plan_expires_at).slice(0, 10) : undefined,
    isBanned: Boolean(row?.is_banned),
    email: row?.email || (isSynthetic ? '' : authEmail),
    createdAt: row?.created_at ?? new Date().toISOString(),
  };
}

export function mergeGardenTreesById(existing: unknown[], incoming: unknown[]): unknown[] {
  const byId = new Map<string, unknown>();
  const addAll = (arr: unknown[]) => {
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as { id?: unknown; plantedAt?: unknown };
      const key =
        typeof rec.id === 'string' && rec.id.trim()
          ? rec.id.trim()
          : JSON.stringify(item);
      if (!byId.has(key)) {
        byId.set(key, item);
      }
    }
  };
  addAll(incoming);
  addAll(existing);
  return Array.from(byId.values())
    .sort((a, b) => {
      const ta = String((a as { plantedAt?: string }).plantedAt ?? '');
      const tb = String((b as { plantedAt?: string }).plantedAt ?? '');
      return tb.localeCompare(ta);
    })
    .slice(0, 60);
}

export function hydrateSyncedExtrasToLocal(userId: string, extras?: AppData['syncedExtras']): void {
  if (!extras || typeof localStorage === 'undefined') return;
  let changed = false;
  try {
    if (Array.isArray(extras.gardenTrees) && extras.gardenTrees.length > 0) {
      const key = `pathflow_focus_garden_v1_${userId}`;
      const existingRaw = localStorage.getItem(key);
      const existing = existingRaw ? (JSON.parse(existingRaw) as unknown[]) : [];
      const merged = mergeGardenTreesById(Array.isArray(existing) ? existing : [], extras.gardenTrees);
      localStorage.setItem(key, JSON.stringify(merged));
      changed = true;
    }
    if (extras.gardenUnlocks) {
      const key = `pathflow_garden_unlocks_v1_${userId}`;
      const existingRaw = localStorage.getItem(key);
      const existing = existingRaw ? (JSON.parse(existingRaw) as { unlockedSpecies?: string[]; unlockedPets?: string[] }) : {};
      const merged = {
        unlockedSpecies: Array.from(new Set([...(existing.unlockedSpecies ?? []), ...(extras.gardenUnlocks.unlockedSpecies ?? [])])),
        unlockedPets: Array.from(new Set([...(existing.unlockedPets ?? []), ...(extras.gardenUnlocks.unlockedPets ?? [])])),
      };
      localStorage.setItem(key, JSON.stringify(merged));
      changed = true;
    }
    if (extras.customTree && !localStorage.getItem(`pathflow_custom_tree_v1_${userId}`)) {
      localStorage.setItem(`pathflow_custom_tree_v1_${userId}`, JSON.stringify(extras.customTree));
      changed = true;
    }
    if (Array.isArray(extras.savedCustomTrees) && extras.savedCustomTrees.length > 0) {
      if (!localStorage.getItem(`pathflow_saved_custom_trees_v1_${userId}`)) {
        localStorage.setItem(`pathflow_saved_custom_trees_v1_${userId}`, JSON.stringify(extras.savedCustomTrees));
        changed = true;
      }
    }
    if (Array.isArray(extras.friends) && extras.friends.length > 0) {
      if (!localStorage.getItem(`pathflow_friends_v1_${userId}`)) {
        localStorage.setItem(`pathflow_friends_v1_${userId}`, JSON.stringify(extras.friends));
      }
    }
    if (Array.isArray(extras.roomNotes) && extras.roomNotes.length > 0) {
      const notesKey = `pathflow_focus_room_notes_v1_${userId}`;
      const existingRaw = localStorage.getItem(notesKey);
      const existing = existingRaw ? (JSON.parse(existingRaw) as { id?: string }[]) : [];
      const seen = new Set(existing.map((n) => n.id));
      const merged = [
        ...existing,
        ...extras.roomNotes.filter((n) => n?.id && !seen.has(n.id)),
      ].slice(0, 80);
      localStorage.setItem(notesKey, JSON.stringify(merged));
    }
    if (changed && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pathflow:garden-updated'));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function collectLocalExtrasForCloud(userId: string): AppData['syncedExtras'] | undefined {
  if (typeof localStorage === 'undefined') return undefined;
  try {
    const parse = <T,>(key: string): T | undefined => {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : undefined;
    };
    const gardenTrees = parse<unknown[]>(`pathflow_focus_garden_v1_${userId}`);
    const gardenUnlocks = parse<{ unlockedSpecies: string[]; unlockedPets: string[] }>(`pathflow_garden_unlocks_v1_${userId}`);
    const customTree = parse<unknown>(`pathflow_custom_tree_v1_${userId}`);
    const savedCustomTrees = parse<unknown[]>(`pathflow_saved_custom_trees_v1_${userId}`);
    const friends = parse<unknown[]>(`pathflow_friends_v1_${userId}`);
    const roomNotes = parse<NonNullable<AppData['syncedExtras']>['roomNotes']>(
      `pathflow_focus_room_notes_v1_${userId}`
    );
    return {
      gardenTrees: Array.isArray(gardenTrees) ? gardenTrees.slice(0, 60) : undefined,
      gardenUnlocks,
      customTree,
      savedCustomTrees: Array.isArray(savedCustomTrees) ? savedCustomTrees.slice(0, 12) : undefined,
      friends: Array.isArray(friends) ? friends.slice(0, 100) : undefined,
      roomNotes: Array.isArray(roomNotes) ? roomNotes.slice(0, 80) : undefined,
    };
  } catch {
    return undefined;
  }
}

function hydrateWorkspaceData(raw: Partial<AppData> | undefined, account: UserAccount): AppData {
  if (raw && raw.profile && Array.isArray(raw.roadmaps) && Array.isArray(raw.timelineBlocks)) {
    hydrateSyncedExtrasToLocal(account.id, raw.syncedExtras);
    const profile = {
      ...raw.profile,
      contact: {
        email: raw.profile.contact?.email || account.email || '',
        phone: raw.profile.contact?.phone || '',
        bio: raw.profile.contact?.bio || '',
        socialLinks: raw.profile.contact?.socialLinks || {},
      },
    };
    return {
      version: raw.version ?? 2,
      profile,
      roadmaps: raw.roadmaps,
      timelineBlocks: raw.timelineBlocks,
      aiSettings: raw.aiSettings ?? {
        geminiApiKey: '',
        model: 'gemini-3.8-flash',
      },
      aiMessages: Array.isArray(raw.aiMessages) ? raw.aiMessages : [],
      aiUsage: raw.aiUsage,
      rewards: raw.rewards,
      syncedExtras: raw.syncedExtras,
      theme: raw.theme === 'dark' ? 'dark' : 'light',
    };
  }
  const fresh = createCustomUserWorkspaceData({
    displayName: account.displayName,
    roleTitle: account.roleTitle,
    focusStyle: 'balanced',
    targetShiftsPerWeek: 4,
    initialGoalTitle: 'Kế hoạch Công việc & Phát triển cá nhân',
    initialGoalCategory: 'Công việc & Sự nghiệp',
  });
  fresh.profile.contact = {
    email: account.email || '',
    phone: '',
    bio: '',
    socialLinks: {},
  };
  return fresh;
}

export type CloudSaveResult =
  | { status: 'saved'; updatedAt: string }
  | {
      status: 'conflict';
      remoteUpdatedAt: string | null;
      remoteData: AppData;
      remoteAccount: UserAccount;
    }
  | { status: 'error'; message: string; code?: string };

let inflightCloudSessionPromise: Promise<{
  account: UserAccount;
  data: AppData;
  updatedAt: string | null;
  banned?: boolean;
} | null> | null = null;

export async function fetchActiveCloudSession(): Promise<{
  account: UserAccount;
  data: AppData;
  updatedAt: string | null;
  banned?: boolean;
} | null> {
  if (!supabase) return null;
  if (inflightCloudSessionPromise) return inflightCloudSessionPromise;
  inflightCloudSessionPromise = withTimeout(
    fetchActiveCloudSessionInternal(),
    CLOUD_BOOT_TIMEOUT_MS,
    'fetchActiveCloudSession'
  )
    .catch((err) => {
      console.warn('Cloud session boot timed out or failed:', err);
      return null;
    })
    .finally(() => {
      inflightCloudSessionPromise = null;
    });
  return inflightCloudSessionPromise;
}

async function fetchActiveCloudSessionInternal(): Promise<{
  account: UserAccount;
  data: AppData;
  updatedAt: string | null;
  banned?: boolean;
} | null> {
  if (!supabase) return null;
  const {
    data: { session },
  } = await withTimeout(
    supabase.auth.getSession(),
    CLOUD_GET_SESSION_TIMEOUT_MS,
    'supabase.auth.getSession'
  );

  if (!session?.user) return null;
  const user = session.user;
  const authEmail = user.email ?? `user@${SYNTHETIC_DOMAIN}`;
  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;

  const { data: row, error: rowErr } = await supabase
    .from('user_workspaces')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle<WorkspaceRow>();

  // CRITICAL: Never overwrite existing cloud workspace with starterData on a transient DB/network error!
  if (rowErr) {
    console.error('Không thể tải workspace từ Cloud:', rowErr.message);
    return null;
  }

  if (row?.is_banned) {
    await supabase.auth.signOut();
    return null;
  }

  const account = mapCloudAccount(user.id, authEmail, row ?? undefined, meta);

  if (row) {
    return {
      account,
      data: hydrateWorkspaceData(row.data, account),
      updatedAt: row.updated_at ? String(row.updated_at) : null,
    };
  }

  const starterData = createCleanNewCloudWorkspaceData({
    displayName: account.displayName,
    roleTitle: account.roleTitle,
    userMode: (meta.user_mode as UserMode) || 'professional',
    focusStyle: (meta.focus_style as FocusStyle) || 'balanced',
    targetShiftsPerWeek: Number(meta.target_shifts) || 0,
    workStartMinute: Number(meta.work_start) || 8 * 60 + 30,
    workEndMinute: Number(meta.work_end) || 17 * 60 + 30,
    initialGoalTitle: meta.initial_goal || '',
    initialGoalCategory: meta.user_mode === 'student' ? 'Học tập' : 'Công việc & Sự nghiệp',
  });

  starterData.profile.contact = {
    email: account.email || '',
    phone: '',
    bio: '',
    socialLinks: {},
  };

  const initRes = await saveCloudWorkspace(account, starterData, { expectedUpdatedAt: null });
  if (initRes.status === 'conflict') {
    return {
      account: initRes.remoteAccount,
      data: initRes.remoteData,
      updatedAt: initRes.remoteUpdatedAt,
    };
  }
  if (
    initRes.status === 'error' &&
    (initRes.code === '23503' || initRes.message.includes('user_workspaces_user_id_fkey'))
  ) {
    // Only sign out if server confirms Auth user no longer exists (never on network errors or 409 conflict)
    const { error: verifyErr } = await supabase.auth.getUser();
    if (isConfirmedDeletedAuthUserError(verifyErr)) {
      try {
        const localCached = loadAccountWorkspace(account);
        saveConflictBackup(account.id, {
          replacedSource: 'local',
          reason: 'stale-auth-session-backup',
          remoteUpdatedAt: null,
          data: localCached,
        });
      } catch {
        // ignore backup error
      }
      await supabase.auth.signOut({ scope: 'local' });
      return null;
    }
    return null;
  }
  return {
    account,
    data: starterData,
    updatedAt: initRes.status === 'saved' ? initRes.updatedAt : null,
  };
}

export async function signInCloudAccount(
  identifier: string,
  password: string
): Promise<
  | { ok: true; account: UserAccount; data: AppData; updatedAt: string | null }
  | { ok: false; error: string }
> {
  if (!supabase) {
    return { ok: false, error: 'Chưa cấu hình kết nối Supabase.' };
  }

  const { authEmail } = identifierToAuthEmail(identifier);
  if (!authEmail || authEmail.startsWith('@')) {
    return { ok: false, error: 'Vui lòng nhập tên đăng nhập hoặc Email hợp lệ.' };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: authEmail,
    password,
  });

  if (error) {
    return {
      ok: false,
      error:
        error.message === 'Invalid login credentials'
          ? 'Tài khoản hoặc mật khẩu chưa chính xác.'
          : error.message === 'Email not confirmed'
          ? 'Tài khoản chưa xác nhận Email. Quản trị viên cần tắt "Confirm email" trong Supabase Auth để dùng đăng nhập nhanh bằng tài khoản.'
          : error.message,
    };
  }

  const loaded = await fetchActiveCloudSession();
  if (!loaded) {
    return {
      ok: false,
      error: 'Tài khoản đang bị tạm khoá hoặc chưa thể tải dữ liệu từ Cloud.',
    };
  }
  return {
    ok: true,
    account: loaded.account,
    data: loaded.data,
    updatedAt: loaded.updatedAt,
  };
}

export interface GoogleOAuthStatus {
  enabled: boolean;
  checked: boolean;
  callbackUrl: string;
}

let cachedGoogleOAuthStatus: GoogleOAuthStatus | null = null;

export function getSupabaseOAuthCallbackUrl(): string {
  const clean = supabaseUrl.replace(/\/+$/, '');
  return clean ? `${clean}/auth/v1/callback` : '';
}

export async function checkGoogleOAuthStatus(forceRefresh = false): Promise<GoogleOAuthStatus> {
  const callbackUrl = getSupabaseOAuthCallbackUrl();
  if (!supabase || !supabaseUrl || !supabaseAnonKey) {
    return { enabled: false, checked: true, callbackUrl };
  }
  if (cachedGoogleOAuthStatus && !forceRefresh) {
    return cachedGoogleOAuthStatus;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;

  try {
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/settings`, {
      method: 'GET',
      headers: {
        apikey: supabaseAnonKey,
        Accept: 'application/json',
      },
      signal: controller?.signal,
    });
    if (!res.ok) {
      return { enabled: false, checked: false, callbackUrl };
    }
    const json = (await res.json()) as { external?: Record<string, boolean> };
    const status: GoogleOAuthStatus = {
      enabled: Boolean(json?.external?.google),
      checked: true,
      callbackUrl,
    };
    cachedGoogleOAuthStatus = status;
    return status;
  } catch {
    return { enabled: false, checked: false, callbackUrl };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function consumeOAuthCallbackError(): string | null {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  const hashStr = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  const hashParams = new URLSearchParams(hashStr);

  const errCode = searchParams.get('error') || hashParams.get('error');
  const errDesc =
    searchParams.get('error_description') || hashParams.get('error_description') || '';

  if (!errCode) return null;

  // Clean OAuth error parameters from the URL bar
  try {
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    window.history.replaceState({}, document.title, cleanUrl);
  } catch {
    // ignore
  }

  const lower = `${errCode} ${errDesc}`.toLowerCase();
  if (lower.includes('access_denied') || lower.includes('cancel')) {
    return 'Bạn đã hủy bước xác thực Google. Bạn có thể thử lại hoặc đăng nhập bằng Email bên dưới.';
  }
  if (lower.includes('provider') || lower.includes('unsupported')) {
    return 'Cổng đăng nhập Google trên máy chủ Cloud chưa được bật (Google OAuth Provider).';
  }
  return errDesc
    ? `Không thể hoàn tất đăng nhập Google: ${decodeURIComponent(errDesc.replace(/\+/g, ' '))}`
    : 'Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.';
}

export async function signInWithGoogleOAuth(): Promise<
  | { ok: true }
  | { ok: false; code?: 'PROVIDER_DISABLED' | 'UNCONFIGURED' | 'OAUTH_ERROR'; callbackUrl?: string; error: string }
> {
  if (!supabase) {
    return {
      ok: false,
      code: 'UNCONFIGURED',
      error: 'Chưa cấu hình kết nối Supabase Cloud.',
    };
  }

  // Pre-flight check so the browser NEVER redirects to Supabase's raw 400 JSON error screen
  const status = await checkGoogleOAuthStatus(true);
  if (status.checked && !status.enabled) {
    return {
      ok: false,
      code: 'PROVIDER_DISABLED',
      callbackUrl: status.callbackUrl,
      error:
        'Đăng nhập Google (OAuth 2.0) chưa được bật trên máy chủ Supabase. Quản trị viên cần bật Google Provider và dán Client ID / Client Secret trong Supabase Dashboard.',
    };
  }

  const redirectTo = `${getPublicAppOrigin()}/`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    const isProviderErr =
      error.message.toLowerCase().includes('provider') ||
      error.message.toLowerCase().includes('unsupported');
    return {
      ok: false,
      code: isProviderErr ? 'PROVIDER_DISABLED' : 'OAUTH_ERROR',
      callbackUrl: status.callbackUrl,
      error: isProviderErr
        ? 'Đăng nhập Google (OAuth 2.0) chưa được bật trên máy chủ Supabase.'
        : error.message,
    };
  }

  if (data?.url && typeof window !== 'undefined') {
    window.location.assign(data.url);
    return { ok: true };
  }

  return {
    ok: false,
    code: 'OAUTH_ERROR',
    error: 'Không thể khởi tạo phiên xác thực Google. Vui lòng thử lại.',
  };
}

export async function sendPasswordResetEmail(
  email: string
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  if (!supabase) {
    return { ok: false, error: 'Tính năng đặt lại mật khẩu qua Email yêu cầu chế độ Cloud.' };
  }
  const clean = email.trim().toLowerCase();
  if (!clean.includes('@')) {
    return {
      ok: false,
      error: 'Vui lòng nhập đúng địa chỉ Email đã dùng khi đăng ký tài khoản.',
    };
  }
  const redirectTo = getPublicAppOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(clean, {
    redirectTo,
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  return {
    ok: true,
    message: `Đã gửi liên kết đặt lại mật khẩu tới ${clean}. Hãy kiểm tra hộp thư (kể cả mục Spam/Quảng cáo) và bấm vào link để tạo mật khẩu mới!`,
  };
}

export async function updateAccountPassword(
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase) {
    return { ok: false, error: 'Chưa kết nối Supabase Cloud.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'Mật khẩu mới cần tối thiểu 6 ký tự.' };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteCurrentCloudAccount(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!supabase) {
    return { ok: false, message: 'Chưa kết nối Supabase Cloud.' };
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    return {
      ok: false,
      message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để xóa tài khoản.',
    };
  }
  try {
    const res = await fetch('/api/account', {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      message?: string;
      error?: string;
    };
    if (!res.ok || !json.ok) {
      return {
        ok: false,
        message: json.error || 'Không thể xóa tài khoản lúc này. Vui lòng thử lại.',
      };
    }
    await supabase.auth.signOut();
    return {
      ok: true,
      message: json.message || 'Đã xóa vĩnh viễn tài khoản và toàn bộ dữ liệu trên Cloud.',
    };
  } catch {
    return {
      ok: false,
      message: 'Lỗi kết nối máy chủ khi yêu cầu xóa tài khoản.',
    };
  }
}

export async function signUpCloudAccount(
  payload: CloudRegisterPayload
): Promise<
  | {
      ok: true;
      account: UserAccount;
      data: AppData;
      updatedAt: string | null;
      needsEmailConfirmation?: false;
    }
  | { ok: true; needsEmailConfirmation: true; message: string }
  | { ok: false; error: string }
> {
  if (!supabase) {
    return { ok: false, error: 'Chưa cấu hình kết nối Supabase.' };
  }

  const { authEmail, username, isRealEmail } = identifierToAuthEmail(payload.identifier);
  if (username.length < 3) {
    return { ok: false, error: 'Tên đăng nhập phải có ít nhất 3 ký tự (chữ/số, không dấu).' };
  }
  if (payload.password.length < 6) {
    return { ok: false, error: 'Mật khẩu cần tối thiểu 6 ký tự.' };
  }

  const avatarColor = VALID_COLORS[Math.floor(Math.random() * VALID_COLORS.length)];
  const redirectOrigin = getPublicAppOrigin();

  const { data: authData, error } = await supabase.auth.signUp({
    email: authEmail,
    password: payload.password,
    options: {
      emailRedirectTo: redirectOrigin,
      data: {
        username,
        display_name: payload.displayName.trim() || username,
        role_title: payload.roleTitle.trim() || 'Thành viên PathFlow',
        avatar_color: avatarColor,
        user_mode: payload.userMode ?? 'professional',
        focus_style: payload.focusStyle,
        target_shifts: String(payload.targetShiftsPerWeek),
        work_start: String(payload.workStartMinute ?? 8 * 60 + 30),
        work_end: String(payload.workEndMinute ?? 17 * 60 + 30),
        initial_goal: payload.initialGoalTitle.trim() || 'Kế hoạch Công việc & Phát triển cá nhân',
      },
    },
  });

  if (error) {
    return {
      ok: false,
      error: error.message.toLowerCase().includes('already registered')
        ? 'Tên đăng nhập / Email này đã có người sử dụng.'
        : error.message,
    };
  }

  if (!authData.session || !authData.user) {
    return {
      ok: true,
      needsEmailConfirmation: true,
      message: isRealEmail
        ? 'Đăng ký thành công! Vui lòng mở hộp thư Email để xác nhận rồi đăng nhập.'
        : 'Tài khoản đã được tạo nhưng Supabase đang bật "Confirm email". Quản trị viên hãy tắt "Confirm email" trong Supabase Authentication → Providers → Email để cho phép đăng ký bằng Tên đăng nhập vào dùng ngay!',
    };
  }

  const account = mapCloudAccount(authData.user.id, authEmail, undefined, {
    username,
    display_name: payload.displayName.trim() || username,
    role_title: payload.roleTitle.trim() || 'Thành viên PathFlow',
    avatar_color: avatarColor,
  });

  const starterData = createCleanNewCloudWorkspaceData({
    displayName: account.displayName,
    roleTitle: account.roleTitle,
    userMode: payload.userMode,
    focusStyle: payload.focusStyle,
    targetShiftsPerWeek: payload.targetShiftsPerWeek,
    workStartMinute: payload.workStartMinute,
    workEndMinute: payload.workEndMinute,
    workingDays: payload.workingDays,
    initialGoalTitle: payload.initialGoalTitle || '',
    initialGoalCategory:
      payload.userMode === 'student' ? 'Học tập' : 'Công việc & Sự nghiệp',
  });

  starterData.profile.contact = {
    email: isRealEmail ? authEmail : '',
    phone: '',
    bio: '',
    socialLinks: {},
  };

  const initRes = await saveCloudWorkspace(account, starterData, { expectedUpdatedAt: null });
  if (initRes.status === 'conflict') {
    return {
      ok: true,
      account: initRes.remoteAccount,
      data: initRes.remoteData,
      updatedAt: initRes.remoteUpdatedAt,
    };
  }
  return {
    ok: true,
    account,
    data: starterData,
    updatedAt: initRes.status === 'saved' ? initRes.updatedAt : null,
  };
}

export async function syncCloudPublicProfile(
  userId: string,
  username: string,
  snapshot: unknown | null
): Promise<void> {
  if (!supabase || !userId || !username) return;
  try {
    await supabase.from('public_profiles').upsert(
      {
        username: username.trim().toLowerCase(),
        user_id: userId,
        is_public: Boolean(snapshot),
        payload: snapshot ?? {},
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // non-fatal background sync
  }
}

export async function signOutCloudAccount(): Promise<void> {
  saveLastCloudAccount(null);
  if (!supabase) return;
  await withTimeout(supabase.auth.signOut(), 4000, 'signOut').catch(() => {
    // ignore offline signOut timeout
  });
}

export async function updateCloudUsername(
  newUsername: string
): Promise<
  | { ok: true; username: string; unchanged: boolean; updatedAt: string | null }
  | { ok: false; code?: string; error: string }
> {
  const checked = validateUsername(newUsername);
  if (!checked.ok) {
    return { ok: false, code: checked.code, error: checked.error };
  }
  if (!supabase) {
    return { ok: false, code: 'UNCONFIGURED', error: 'Chưa kết nối máy chủ Cloud.' };
  }

  const { data, error } = await supabase.rpc('update_my_username', {
    p_new_username: checked.username,
  });

  if (error) {
    return {
      ok: false,
      code: error.code,
      error: 'Không thể đổi tên @ lúc này. Vui lòng thử lại sau.',
    };
  }

  const payload = (data ?? {}) as {
    ok?: boolean;
    username?: string;
    unchanged?: boolean;
    updated_at?: string | null;
    code?: string;
    error?: string;
  };

  if (!payload.ok || !payload.username) {
    return {
      ok: false,
      code: payload.code,
      error: payload.error || 'Tên @ không hợp lệ hoặc đã có người sử dụng.',
    };
  }

  return {
    ok: true,
    username: payload.username,
    unchanged: Boolean(payload.unchanged),
    updatedAt: payload.updated_at ? String(payload.updated_at) : null,
  };
}

async function fetchRemoteWorkspaceForConflict(
  account: UserAccount
): Promise<
  | { remoteUpdatedAt: string | null; remoteData: AppData; remoteAccount: UserAccount }
  | null
> {
  if (!supabase) return null;
  const { data: row, error } = await supabase
    .from('user_workspaces')
    .select('*')
    .eq('user_id', account.id)
    .maybeSingle<WorkspaceRow>();
  if (error || !row) return null;
  const authEmail = account.email || `${account.username}@${SYNTHETIC_DOMAIN}`;
  const remoteAccount = mapCloudAccount(account.id, authEmail, row);
  return {
    remoteUpdatedAt: row.updated_at ? String(row.updated_at) : null,
    remoteData: hydrateWorkspaceData(row.data, remoteAccount),
    remoteAccount,
  };
}

export async function fetchCloudWorkspaceIfNewer(
  account: UserAccount,
  knownUpdatedAt: string | null
): Promise<
  | { hasUpdate: false }
  | { hasUpdate: true; remoteUpdatedAt: string | null; remoteData: AppData; remoteAccount: UserAccount }
> {
  if (!supabase) return { hasUpdate: false };
  try {
    const { data: row, error } = await supabase
      .from('user_workspaces')
      .select('*')
      .eq('user_id', account.id)
      .maybeSingle<WorkspaceRow>();
    if (error || !row) return { hasUpdate: false };
    const remoteUpdatedAt = row.updated_at ? String(row.updated_at) : null;
    if (knownUpdatedAt && remoteUpdatedAt && remoteUpdatedAt === knownUpdatedAt) {
      return { hasUpdate: false };
    }
    const authEmail = account.email || `${account.username}@${SYNTHETIC_DOMAIN}`;
    const remoteAccount = mapCloudAccount(account.id, authEmail, row);
    return {
      hasUpdate: true,
      remoteUpdatedAt,
      remoteData: hydrateWorkspaceData(row.data, remoteAccount),
      remoteAccount,
    };
  } catch {
    return { hasUpdate: false };
  }
}

export async function saveCloudWorkspace(
  account: UserAccount,
  data: AppData,
  options?: { expectedUpdatedAt?: string | null }
): Promise<CloudSaveResult> {
  if (!supabase) return { status: 'error', message: 'Chưa cấu hình kết nối Supabase.' };
  // Optimize JSONB payload size: keep latest 60 AI messages & cap extracted text per resource
  const compactRoadmaps = data.roadmaps.map((rm) => ({
    ...rm,
    milestones: rm.milestones.map((ms) => ({
      ...ms,
      lessons: ms.lessons.map((ls) => ({
        ...ls,
        resources: ls.resources?.map((res) =>
          res.content && res.content.length > 12000
            ? { ...res, content: res.content.slice(0, 12000) }
            : res
        ),
      })),
    })),
  }));

  const syncedExtras = collectLocalExtrasForCloud(account.id) ?? data.syncedExtras;
  const sanitizedData: AppData = {
    ...data,
    profile: {
      ...data.profile,
      avatarUrl: isValidAvatarDataUrl(account.avatarUrl) ? account.avatarUrl : undefined,
    },
    roadmaps: compactRoadmaps,
    aiMessages: data.aiMessages.slice(-60),
    syncedExtras,
    aiSettings: {
      ...data.aiSettings,
      geminiApiKey: '',
    },
  };

  const updatePayload = {
    username: account.username,
    email: data.profile.contact?.email || account.email || '',
    phone: data.profile.contact?.phone || '',
    display_name: account.displayName,
    role_title: account.roleTitle,
    avatar_color: account.avatarColor,
    data: sanitizedData,
  };

  const expectedUpdatedAt = options?.expectedUpdatedAt?.trim() || null;

  if (expectedUpdatedAt) {
    // Conditional UPDATE guarded by exact loaded updated_at (optimistic locking)
    const { data: rows, error } = await supabase
      .from('user_workspaces')
      .update(updatePayload)
      .eq('user_id', account.id)
      .eq('updated_at', expectedUpdatedAt)
      .select('updated_at');

    if (error) {
      console.error('Lỗi đồng bộ Cloud:', error.message);
      return { status: 'error', message: error.message };
    }

    if (Array.isArray(rows) && rows.length === 1 && rows[0]?.updated_at) {
      return { status: 'saved', updatedAt: String(rows[0].updated_at) };
    }

    // 0 rows matched -> another tab/device updated user_workspaces since we loaded it
    const remote = await fetchRemoteWorkspaceForConflict(account);
    if (remote) {
      return { status: 'conflict', ...remote };
    }
    return {
      status: 'error',
      message: 'Phát hiện thay đổi trên Cloud nhưng không thể tải phiên bản mới nhất.',
    };
  }

  // Brand-new workspace creation: INSERT only (never blind upsert)
  const { data: insertedRows, error: insertErr } = await supabase
    .from('user_workspaces')
    .insert({ user_id: account.id, ...updatePayload })
    .select('updated_at');

  if (!insertErr && Array.isArray(insertedRows) && insertedRows.length === 1 && insertedRows[0]?.updated_at) {
    return { status: 'saved', updatedAt: String(insertedRows[0].updated_at) };
  }

  if (insertErr?.code === '23505') {
    const remote = await fetchRemoteWorkspaceForConflict(account);
    if (remote) {
      return { status: 'conflict', ...remote };
    }
    // Username collision on brand-new user signup (e.g. two emails sharing local-part):
    // retry once with a collision-safe suffix so Google/Email signup never fails.
    const fallbackUsername = buildUniqueFallbackUsername(account.username, account.id);
    if (fallbackUsername !== updatePayload.username) {
      const { data: retryRows, error: retryErr } = await supabase
        .from('user_workspaces')
        .insert({ user_id: account.id, ...updatePayload, username: fallbackUsername })
        .select('updated_at');
      if (!retryErr && Array.isArray(retryRows) && retryRows.length === 1 && retryRows[0]?.updated_at) {
        account.username = fallbackUsername;
        return { status: 'saved', updatedAt: String(retryRows[0].updated_at) };
      }
    }
  }

  console.error('Lỗi khởi tạo Cloud workspace:', insertErr?.message || 'Unknown error');
  return {
    status: 'error',
    message: insertErr?.message || 'Không thể lưu dữ liệu Cloud.',
    code: insertErr?.code,
  };
}

export async function uploadStudyFileToCloud(
  userId: string,
  file: File
): Promise<{ url: string; fileName: string } | null> {
  if (!supabase) return null;
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('File vượt quá giới hạn 15MB.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${userId}/${Date.now()}_${safeName}`;

  const { error } = await supabase.storage
    .from('study-resources')
    .upload(path, file, {
      upsert: false,
      contentType: file.type || undefined,
    });

  if (error) {
    throw new Error(`Lỗi upload file lên Cloud: ${error.message}`);
  }

  const { data } = supabase.storage.from('study-resources').getPublicUrl(path);
  return { url: data.publicUrl, fileName: file.name };
}

// =========================================================================
// Admin Cloud APIs (protected by Supabase RLS `public.is_admin()`)
// =========================================================================

export async function fetchAllCloudUsersForAdmin(): Promise<AdminUserSummary[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('user_workspaces')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !Array.isArray(data)) {
    throw new Error(error?.message || 'Không thể tải danh sách người dùng.');
  }

  return (data as WorkspaceRow[]).map((row) => {
    const ws = row.data ?? {};
    return {
      userId: row.user_id,
      username: row.username || row.display_name || 'user',
      displayName: row.display_name || row.username || 'Thành viên',
      roleTitle: row.role_title || 'Thành viên PathFlow',
      avatarColor: normalizeAvatarColor(row.avatar_color),
      role: row.role === 'admin' ? 'admin' : 'user',
      planTier: row.plan_tier === 'pro' || row.role === 'admin' ? 'pro' : 'free',
      planExpiresAt: row.plan_expires_at ? String(row.plan_expires_at).slice(0, 10) : undefined,
      isBanned: Boolean(row.is_banned),
      email: row.email || ws.profile?.contact?.email || '',
      phone: row.phone || ws.profile?.contact?.phone || '',
      socialLinks: ws.profile?.contact?.socialLinks,
      userMode: ws.profile?.userMode ?? 'student',
      roadmapsCount: Array.isArray(ws.roadmaps) ? ws.roadmaps.length : 0,
      timelineBlocksCount: Array.isArray(ws.timelineBlocks)
        ? ws.timelineBlocks.length
        : 0,
      points: typeof ws.rewards?.points === 'number' ? ws.rewards.points : 0,
      isTester: Boolean(ws.rewards?.isTester),
      unlockedAllGarden: Boolean(ws.rewards?.unlockedAllGarden),
      createdAt: row.created_at,
      updatedAt: row.updated_at || row.created_at,
    };
  });
}

export async function adminUpdateCloudUser(
  userId: string,
  patch: {
    role?: AccountRole;
    isBanned?: boolean;
    planTier?: PlanTier;
    planExpiresAt?: string | null;
  }
): Promise<void> {
  if (!supabase) return;
  const updateBody: Record<string, unknown> = {};
  if (patch.role !== undefined) updateBody.role = patch.role;
  if (patch.isBanned !== undefined) updateBody.is_banned = patch.isBanned;
  if (patch.planTier !== undefined) updateBody.plan_tier = patch.planTier;
  if (patch.planExpiresAt !== undefined) updateBody.plan_expires_at = patch.planExpiresAt;

  const { error } = await supabase
    .from('user_workspaces')
    .update(updateBody)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function adminGrantCloudUserPerks(
  userId: string,
  grant: {
    addPoints?: number;
    unlockAllGarden?: boolean;
    isTester?: boolean;
    planTier?: PlanTier;
    planExpiresAt?: string | null;
    note?: string;
  }
): Promise<{ points: number; isTester: boolean; unlockedAllGarden: boolean }> {
  if (!supabase) {
    throw new Error('Chưa kết nối Supabase Cloud.');
  }
  const { data: row, error: fetchErr } = await supabase
    .from('user_workspaces')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle<WorkspaceRow>();

  if (fetchErr || !row) {
    throw new Error(fetchErr?.message || 'Không tìm thấy hồ sơ người dùng trên Cloud.');
  }

  const ws = (row.data ?? {}) as Partial<AppData>;
  const curRewards = ws.rewards ?? {
    points: 0,
    totalEarned: 0,
    streakDays: 0,
    catalog: [],
    history: [],
  };

  const deltaPts = Math.round(grant.addPoints || 0);
  const nextPoints = Math.max(0, (curRewards.points ?? 0) + deltaPts);
  const nextTotalEarned =
    deltaPts > 0 ? (curRewards.totalEarned ?? 0) + deltaPts : curRewards.totalEarned ?? 0;
  const nextUnlockAll =
    grant.unlockAllGarden !== undefined
      ? grant.unlockAllGarden
      : Boolean(curRewards.unlockedAllGarden);
  const nextTester =
    grant.isTester !== undefined ? grant.isTester : Boolean(curRewards.isTester);

  const historyAdditions = [];
  if (deltaPts !== 0) {
    historyAdditions.push({
      id: `adm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: (deltaPts > 0 ? 'earn' : 'redeem') as 'earn' | 'redeem',
      title: grant.note || `Admin cấp ${deltaPts > 0 ? '+' : ''}${deltaPts} điểm thưởng`,
      points: deltaPts,
      createdAt: new Date().toISOString(),
    });
  }
  if (grant.unlockAllGarden) {
    historyAdditions.push({
      id: `adm_g_${Date.now()}`,
      type: 'earn' as const,
      title: 'Admin mở khóa toàn bộ Giống cây hiếm & Thú cưng Đảo Năng Lượng',
      points: 0,
      createdAt: new Date().toISOString(),
    });
  }

  const nextData = {
    ...ws,
    rewards: {
      ...curRewards,
      points: nextPoints,
      totalEarned: nextTotalEarned,
      unlockedAllGarden: nextUnlockAll,
      isTester: nextTester,
      history: [...historyAdditions, ...(curRewards.history ?? [])].slice(0, 50),
    },
  };

  const updateBody: Record<string, unknown> = { data: nextData };
  if (grant.planTier !== undefined) updateBody.plan_tier = grant.planTier;
  if (grant.planExpiresAt !== undefined) updateBody.plan_expires_at = grant.planExpiresAt;

  const { error: updErr } = await supabase
    .from('user_workspaces')
    .update(updateBody)
    .eq('user_id', userId);

  if (updErr) {
    throw new Error(updErr.message);
  }

  return {
    points: nextPoints,
    isTester: nextTester,
    unlockedAllGarden: nextUnlockAll,
  };
}

export async function adminDeleteCloudUserWorkspace(userId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('user_workspaces')
    .delete()
    .eq('user_id', userId);
  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchCloudAnnouncement(): Promise<SystemAnnouncement | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('system_announcements')
    .select('*')
    .eq('id', 'global')
    .maybeSingle<{
      id: string;
      message: string;
      level: 'info' | 'warning' | 'success';
      active: boolean;
      updated_at: string;
      updated_by?: string;
    }>();

  if (error || !data) return null;
  return {
    id: data.id,
    message: data.message,
    level: data.level || 'info',
    active: Boolean(data.active),
    updatedAt: data.updated_at,
    updatedBy: data.updated_by,
  };
}

export async function saveCloudAnnouncement(
  ann: SystemAnnouncement
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('system_announcements').upsert(
    {
      id: 'global',
      message: ann.message,
      level: ann.level,
      active: ann.active,
      updated_by: ann.updatedBy || 'Admin',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  if (error) {
    throw new Error(error.message);
  }
}
