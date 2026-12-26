export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 24;

export const RESERVED_USERNAMES = new Set<string>([
  'admin',
  'support',
  'pathflow',
  'api',
  'auth',
  'login',
  'register',
  'terms',
  'privacy',
  'delete-account',
  'share',
  'pack',
  'guest',
  'khach_trai_nghiem',
]);

export type UsernameValidationErrorCode =
  | 'INVALID_LENGTH'
  | 'INVALID_FORMAT'
  | 'RESERVED';

export type UsernameValidationResult =
  | { ok: true; username: string }
  | { ok: false; code: UsernameValidationErrorCode; error: string };

const USERNAME_REGEX = /^[a-z0-9][a-z0-9_.]{2,23}$/;

/**
 * Strips whitespace & leading '@' characters and converts to lowercase.
 */
export function normalizeUsernameInput(raw: string): string {
  return String(raw ?? '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();
}

/**
 * Pure validator matching Postgres RPC `public.update_my_username`:
 * - lowercase a-z, 0-9, '_', '.'
 * - length 3..24
 * - starts with a-z or 0-9
 * - no consecutive '..' and no trailing '.'
 * - blocks reserved system slugs
 */
export function validateUsername(raw: string): UsernameValidationResult {
  const clean = normalizeUsernameInput(raw);

  if (clean.length < USERNAME_MIN_LENGTH || clean.length > USERNAME_MAX_LENGTH) {
    return {
      ok: false,
      code: 'INVALID_LENGTH',
      error: `Tên @ cần từ ${USERNAME_MIN_LENGTH} đến ${USERNAME_MAX_LENGTH} ký tự.`,
    };
  }

  if (RESERVED_USERNAMES.has(clean)) {
    return {
      ok: false,
      code: 'RESERVED',
      error: 'Tên @ này thuộc hệ thống PathFlow, vui lòng chọn tên khác.',
    };
  }

  if (!USERNAME_REGEX.test(clean) || clean.includes('..') || clean.endsWith('.')) {
    return {
      ok: false,
      code: 'INVALID_FORMAT',
      error:
        'Chỉ dùng chữ thường a-z, số 0-9, dấu "_" hoặc "." (bắt đầu bằng chữ/số, không có ".." và không kết thúc bằng ".").',
    };
  }

  return { ok: true, username: clean };
}

/**
 * Generates a collision-safe handle when a brand-new Cloud/Google user's email
 * prefix collides with an existing username in user_workspaces.
 */
export function buildUniqueFallbackUsername(baseRaw: string, userId: string): string {
  const baseClean = normalizeUsernameInput(baseRaw)
    .replace(/[^a-z0-9_.]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^[._]+/, '')
    .replace(/\.+$/, '');
  const safeBase =
    baseClean.length >= 2 && !RESERVED_USERNAMES.has(baseClean)
      ? baseClean.slice(0, 17)
      : 'user';
  const suffix =
    String(userId ?? '')
      .replace(/[^a-z0-9]/gi, '')
      .toLowerCase()
      .slice(0, 5) || '1001';
  return `${safeBase}_${suffix}`.slice(0, USERNAME_MAX_LENGTH);
}
