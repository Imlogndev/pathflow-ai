/**
 * Centralized PathFlow AI App Identity & Store Configuration.
 * Change VITE_APP_URL on Vercel later to switch to a custom domain (e.g. https://pathflow.io.vn) in 1 minute.
 */
const DEFAULT_APP_URL = 'https://pathflower.vercel.app';

export function sanitizeAppUrl(raw?: string | null): string {
  const cleaned = (raw ?? '').trim().replace(/\/+$/, '');
  return cleaned || DEFAULT_APP_URL;
}

export const APP_CONFIG = {
  appName: 'PathFlow AI',
  appId: 'app.pathflow.ai',
  version: '4.0.0',
  appUrl: sanitizeAppUrl(
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_APP_URL
      : undefined
  ),
  supportEmail: 'support@pathflow.ai',
  legalPaths: {
    privacy: '/privacy',
    terms: '/terms',
    deleteAccount: '/delete-account',
  },
} as const;

export function getPublicAppOrigin(): string {
  if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
    return window.location.origin;
  }
  return APP_CONFIG.appUrl;
}
