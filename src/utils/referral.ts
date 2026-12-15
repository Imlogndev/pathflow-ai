import { addDays, getTodayKey } from './date';

const PENDING_REF_KEY = 'pathflow_pending_referral_v1';
const CLAIMED_REF_PREFIX = 'pathflow_claimed_referral_';

export const REFERRAL_BONUS_POINTS = 200;
export const REFERRAL_PRO_TRIAL_DAYS = 7;

export function generateReferralCode(username: string): string {
  const clean = username
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) % 1000;
  }
  const suffix = String(Math.abs(hash)).padStart(3, '0');
  return `PF-${clean || 'USER'}${suffix}`;
}

export function buildReferralInviteUrl(username: string): string {
  const code = generateReferralCode(username);
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://pathflower.vercel.app';
  return `${origin}/?ref=${encodeURIComponent(code)}`;
}

export function captureReferralFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref')?.trim().toUpperCase();
    if (ref && /^PF-[A-Z0-9]{3,16}$/.test(ref)) {
      localStorage.setItem(PENDING_REF_KEY, ref);
      return ref;
    }
    return localStorage.getItem(PENDING_REF_KEY);
  } catch {
    return null;
  }
}

export function getPendingReferralCode(): string | null {
  try {
    return localStorage.getItem(PENDING_REF_KEY);
  } catch {
    return null;
  }
}

export function clearPendingReferralCode(): void {
  try {
    localStorage.removeItem(PENDING_REF_KEY);
  } catch {
    // ignore
  }
}

export function hasUserClaimedReferral(userId: string): boolean {
  try {
    return Boolean(localStorage.getItem(`${CLAIMED_REF_PREFIX}${userId}`));
  } catch {
    return false;
  }
}

export function validateAndClaimReferral(
  userId: string,
  ownUsername: string,
  rawCode: string,
  currentExpiresAt?: string
):
  | {
      ok: true;
      code: string;
      bonusPoints: number;
      nextPlanExpiresAt: string;
    }
  | { ok: false; error: string } {
  const code = rawCode.trim().toUpperCase();
  if (!/^PF-[A-Z0-9]{3,16}$/.test(code)) {
    return {
      ok: false,
      error: 'Mã giới thiệu không hợp lệ (định dạng đúng: PF-XXXXXX).',
    };
  }
  const ownCode = generateReferralCode(ownUsername);
  if (code === ownCode) {
    return {
      ok: false,
      error: 'Bạn không thể tự nhập mã giới thiệu của chính mình.',
    };
  }
  if (hasUserClaimedReferral(userId)) {
    return {
      ok: false,
      error: 'Tài khoản này đã nhận thưởng giới thiệu trước đó rồi.',
    };
  }

  const today = getTodayKey();
  const baseDate =
    currentExpiresAt && currentExpiresAt > today ? currentExpiresAt : today;
  const nextPlanExpiresAt = addDays(baseDate, REFERRAL_PRO_TRIAL_DAYS);

  try {
    localStorage.setItem(`${CLAIMED_REF_PREFIX}${userId}`, code);
    localStorage.removeItem(PENDING_REF_KEY);
  } catch {
    // ignore storage limits
  }

  return {
    ok: true,
    code,
    bonusPoints: REFERRAL_BONUS_POINTS,
    nextPlanExpiresAt,
  };
}
