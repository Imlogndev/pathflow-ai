import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  EXTERNAL_VIBES,
  EXTERNAL_VIBE_STORAGE_KEY,
  loadExternalVibe,
  saveExternalVibe,
} from '../externalVibe';

describe('LandingPage & AuthScreen V12 brand upgrade & truthful copy guard', () => {
  const landingSrc = readFileSync(
    resolve(process.cwd(), 'src/components/LandingPage.tsx'),
    'utf8'
  );
  const authSrc = readFileSync(
    resolve(process.cwd(), 'src/components/AuthScreen.tsx'),
    'utf8'
  );

  it('removes exaggerated, technical, and unlaunched claims across LandingPage and AuthScreen', () => {
    const forbidden = [
      '0.5s',
      'Miễn phí mãi mãi',
      'RLS',
      'OAuth 2.0',
      'PKCE',
      'Phổ biến nhất',
      '29.000đ',
      '69.000đ',
      '199.000đ',
      'VietQR',
      'Telegram',
      'Chrome Extension',
      'Android',
    ];
    for (const phrase of forbidden) {
      expect(landingSrc).not.toContain(phrase);
      expect(authSrc).not.toContain(phrase);
    }
  });

  it('marks Pro as coming soon without payment CTA and preserves core anchors, 2-col hero, 4-card Bento Grid & 3-tab showcase', () => {
    expect(landingSrc).toContain('Sắp ra mắt · Hiện miễn phí trải nghiệm');
    expect(landingSrc).toContain('Học sâu, đi làm gọn');
    expect(landingSrc).toContain('landing-hero-split');
    expect(landingSrc).toContain('landing-hero-visual');
    expect(landingSrc).toContain('landing-bento-grid');
    expect(landingSrc).toContain('id="system"');
    expect(landingSrc).toContain('id="how"');
    expect(landingSrc).toContain('id="templates"');
    expect(landingSrc).toContain('id="pricing"');
    expect(landingSrc).toContain('<main>');
    expect(landingSrc).toContain('StudyRoomBackdropSvg');
    expect(landingSrc).toContain('landing-preview-tab-${t.id}');
    expect(landingSrc).toContain("id: 'timeline'");
    expect(landingSrc).toContain("id: 'studio'");
    expect(landingSrc).toContain("id: 'focus'");
    // PR interactive demo controls
    expect(landingSrc).toContain('hero-room-vibe-');
    expect(landingSrc).toContain('hero-cheer-btn');
    expect(landingSrc).toContain('preview-sm2-');
    expect(landingSrc).toContain('preview-story-916-card');
    expect(landingSrc).toContain('pathflower.vercel.app/@tenban');
  });

  it('keeps AuthScreen full-screen split-screen mood SVG, restored Google login, <main> landmark, a11y labels, and Guest shortcut', () => {
    expect(authSrc).toContain('<main');
    expect(authSrc).toContain('auth-desktop-mood-panel');
    expect(authSrc).toContain('auth-mobile-mood-banner');
    expect(authSrc).toContain('StudyRoomBackdropSvg');
    expect(authSrc).toContain('themeId="rain-cafe"');
    expect(authSrc).toContain('auth-google-btn');
    expect(authSrc).toContain('Tiếp tục với Google');
    expect(authSrc).toContain('signInWithGoogleOAuth');
    expect(authSrc).not.toContain('showGoogleSetupPanel');
    expect(authSrc).toContain('Dùng thử không cần tài khoản →');
    expect(authSrc).toContain('auth-guest-mode-btn');
    expect(authSrc).toContain("aria-label={showLoginPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}");
    expect(authSrc).toContain("aria-label={showRegPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}");
  });

  it('defaults external pages to Matcha palette, persists 3 vibes in sessionStorage, and removes generic purple AI gradients', () => {
    expect(EXTERNAL_VIBES.matcha.bg).toBe('#E7EFE2');
    expect(EXTERNAL_VIBES.matcha.card).toBe('#F6FAF2');
    expect(EXTERNAL_VIBES.matcha.border).toBe('#C7D9BF');
    expect(EXTERNAL_VIBES.matcha.text).toBe('#16261D');
    expect(EXTERNAL_VIBES.matcha.muted).toBe('#4A6151');
    expect(EXTERNAL_VIBES.matcha.accent).toBe('#2F7A50');
    expect(EXTERNAL_VIBES.matcha.darkPanel).toBe('#102119');

    // No generic purple-indigo AI gradients left on LandingPage or AuthScreen
    expect(landingSrc).not.toContain('from-[#4F46E5]');
    expect(landingSrc).not.toContain('from-[#6366F1]');
    expect(authSrc).not.toContain('from-[#4F46E5]');
    expect(authSrc).not.toContain('from-[#6366F1]');

    // Verify 3-vibe switcher + sessionStorage persistence
    expect(landingSrc).toContain('landing-vibe-switcher-desktop');
    expect(landingSrc).toContain('landing-vibe-switcher-mobile');

    const store = new Map<string, string>();
    const prevWin = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    };
    try {
      expect(loadExternalVibe()).toBe('matcha');
      saveExternalVibe('sakura');
      expect(store.get(EXTERNAL_VIBE_STORAGE_KEY)).toBe('sakura');
      expect(loadExternalVibe()).toBe('sakura');
      saveExternalVibe('lofi-night');
      expect(loadExternalVibe()).toBe('lofi-night');
    } finally {
      (globalThis as { window?: unknown }).window = prevWin;
    }
  });
});
