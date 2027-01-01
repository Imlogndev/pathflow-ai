import { AccentColor, AccountRole, AppData, UserAccount } from '../types';
import { loadAccountWorkspace } from './accounts';
import { loadCloudLastSyncedAt } from './cloudConflictBackup';
import { isGuestAccount } from './guestMode';

export const CLOUD_FETCH_TIMEOUT_MS = 10_000;
export const CLOUD_GET_SESSION_TIMEOUT_MS = 5_000;
export const CLOUD_BOOT_TIMEOUT_MS = 7_500;
export const CLOUD_BOOT_SLOW_HINT_MS = 2_500;
export const LAST_CLOUD_ACCOUNT_KEY = 'pathflow_last_cloud_account_v1';

const WORKSPACE_PREFIX = 'pathflow_ws_v2_';
const VALID_COLORS: AccentColor[] = ['indigo', 'emerald', 'sky', 'violet', 'amber', 'rose'];

export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout (${label}) after ${ms}ms`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function createFetchWithTimeout(
  baseFetch: typeof fetch,
  timeoutMs = CLOUD_FETCH_TIMEOUT_MS
): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const controller = new AbortController();
    const externalSignal = init?.signal;

    const onExternalAbort = () => {
      controller.abort(externalSignal?.reason);
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort(externalSignal.reason);
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const timer = setTimeout(() => {
      controller.abort(new Error(`Fetch timeout after ${timeoutMs}ms`));
    }, timeoutMs);

    try {
      return await baseFetch(input, {
        ...init,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  };
}

export function hasPotentialCloudSession(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const search = window.location.search || '';
    if (/(?:^|[?&])(code|token_hash|error_code)=/.test(search)) {
      return true;
    }

    const hash = window.location.hash || '';
    if (/(?:^|[#&])(access_token|refresh_token)=/.test(hash) || /type=recovery\b/.test(hash)) {
      return true;
    }
  } catch {
    // ignore location access errors
  }

  try {
    if (typeof localStorage === 'undefined') return false;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !/^sb-.*-auth-token$/.test(key)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const trimmed = raw.trim();
      if (!trimmed || trimmed === 'null' || trimmed === '{}') continue;
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          return true;
        }
      } catch {
        // ignore malformed token value
      }
    }
  } catch {
    // ignore storage access errors
  }

  return false;
}

export function saveLastCloudAccount(account: UserAccount | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (!account || isGuestAccount(account)) {
      localStorage.removeItem(LAST_CLOUD_ACCOUNT_KEY);
      return;
    }
    const safeSnapshot = {
      id: account.id,
      username: account.username,
      displayName: account.displayName,
      roleTitle: account.roleTitle,
      avatarColor: account.avatarColor,
      avatarUrl: account.avatarUrl,
      role: account.role,
      planTier: account.planTier,
      planExpiresAt: account.planExpiresAt,
      email: account.email,
      createdAt: account.createdAt,
    };
    localStorage.setItem(LAST_CLOUD_ACCOUNT_KEY, JSON.stringify(safeSnapshot));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLastCloudAccount(): UserAccount | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LAST_CLOUD_ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserAccount> | null;
    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      !parsed.id.trim() ||
      typeof parsed.username !== 'string' ||
      !parsed.username.trim() ||
      typeof parsed.displayName !== 'string' ||
      !parsed.displayName.trim()
    ) {
      return null;
    }
    const role: AccountRole = parsed.role === 'admin' ? 'admin' : 'user';
    const avatarColor: AccentColor = VALID_COLORS.includes(parsed.avatarColor as AccentColor)
      ? (parsed.avatarColor as AccentColor)
      : 'indigo';
    return {
      id: parsed.id,
      username: parsed.username,
      displayName: parsed.displayName,
      roleTitle: parsed.roleTitle || 'Thành viên PathFlow',
      passwordHash: 'cloud_auth',
      avatarColor,
      avatarUrl: parsed.avatarUrl,
      role,
      planTier: parsed.planTier === 'pro' || role === 'admin' ? 'pro' : 'free',
      planExpiresAt: parsed.planExpiresAt,
      email: parsed.email,
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function loadCachedCloudFallback(): {
  account: UserAccount;
  data: AppData;
  lastSyncedAt: string | null;
} | null {
  if (typeof localStorage === 'undefined') return null;
  const account = loadLastCloudAccount();
  if (!account) return null;
  try {
    const rawWs = localStorage.getItem(`${WORKSPACE_PREFIX}${account.id}`);
    if (!rawWs) return null;
    return {
      account,
      data: loadAccountWorkspace(account),
      lastSyncedAt: loadCloudLastSyncedAt(account.id),
    };
  } catch {
    return null;
  }
}
