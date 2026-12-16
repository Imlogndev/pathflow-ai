export type RuntimePlatform = 'web' | 'pwa' | 'android-native' | 'ios-native';

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

function getCapacitorGlobal(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function detectRuntimePlatform(): RuntimePlatform {
  const cap = getCapacitorGlobal();
  if (cap?.isNativePlatform?.()) {
    const p = cap.getPlatform?.();
    if (p === 'ios') return 'ios-native';
    return 'android-native';
  }
  if (typeof window !== 'undefined') {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return 'pwa';
  }
  return 'web';
}

export function isNativeStoreApp(): boolean {
  const p = detectRuntimePlatform();
  return p === 'android-native' || p === 'ios-native';
}

/**
 * Store Billing Policy Compliance:
 * Google Play & Apple App Store forbid external bank-transfer/VietQR checkout buttons
 * inside native app binaries for digital subscriptions.
 * External VietQR checkout is ONLY allowed on Web/PWA.
 */
export function canShowExternalWebCheckout(): boolean {
  return !isNativeStoreApp();
}
