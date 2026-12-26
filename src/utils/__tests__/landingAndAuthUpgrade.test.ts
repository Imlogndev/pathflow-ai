import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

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
});
