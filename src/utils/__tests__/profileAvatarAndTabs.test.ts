import { describe, expect, it } from 'vitest';
import {
  AVATAR_MAX_DATA_URL_LENGTH,
  AVATAR_MAX_INPUT_BYTES,
  computeSquareCropRect,
  isValidAvatarDataUrl,
  PROFILE_TABS,
  resolveProfileTab,
  validateAvatarFile,
} from '../avatarUpload';

describe('Profile Avatar Upload & 4-Tab Navigation', () => {
  it('exposes exactly 4 ProfileView tabs and resolves valid/invalid tab ids safely', () => {
    expect(PROFILE_TABS.map((t) => t.id)).toEqual([
      'profile',
      'schedule',
      'notifications',
      'backup',
    ]);
    expect(resolveProfileTab('backup')).toBe('backup');
    expect(resolveProfileTab('schedule')).toBe('schedule');
    expect(resolveProfileTab('notifications')).toBe('notifications');
    expect(resolveProfileTab('profile')).toBe('profile');
    expect(resolveProfileTab('unknown-tab')).toBe('profile');
    expect(resolveProfileTab(null)).toBe('profile');
  });

  it('validates allowed avatar image formats (JPG/PNG/WebP) and enforces 5MB size cap', () => {
    expect(validateAvatarFile({ type: 'image/jpeg', size: 250_000 })).toEqual({ ok: true });
    expect(validateAvatarFile({ type: 'image/png', size: 1_200_000 })).toEqual({ ok: true });
    expect(validateAvatarFile({ type: 'image/webp', size: 512_000 })).toEqual({ ok: true });

    const svgRejected = validateAvatarFile({ type: 'image/svg+xml', size: 1024 });
    expect(svgRejected.ok).toBe(false);

    const pdfRejected = validateAvatarFile({ type: 'application/pdf', size: 1024 });
    expect(pdfRejected.ok).toBe(false);

    const tooLarge = validateAvatarFile({
      type: 'image/jpeg',
      size: AVATAR_MAX_INPUT_BYTES + 1,
    });
    expect(tooLarge.ok).toBe(false);

    const empty = validateAvatarFile({ type: 'image/png', size: 0 });
    expect(empty.ok).toBe(false);
  });

  it('computes exact center-square crop rectangles for landscape, portrait, and square images', () => {
    expect(computeSquareCropRect(1200, 800)).toEqual({ sx: 200, sy: 0, size: 800 });
    expect(computeSquareCropRect(600, 1000)).toEqual({ sx: 0, sy: 200, size: 600 });
    expect(computeSquareCropRect(512, 512)).toEqual({ sx: 0, sy: 0, size: 512 });
  });

  it('validates safe compressed image data URLs and blocks scripts, external URLs, or oversized payloads', () => {
    const validWebp = `data:image/webp;base64,${'A'.repeat(64)}`;
    const validJpeg = `data:image/jpeg;base64,${'B'.repeat(64)}`;
    expect(isValidAvatarDataUrl(validWebp)).toBe(true);
    expect(isValidAvatarDataUrl(validJpeg)).toBe(true);

    expect(isValidAvatarDataUrl('javascript:alert(1)')).toBe(false);
    expect(isValidAvatarDataUrl('https://evil.example/avatar.png')).toBe(false);
    expect(isValidAvatarDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(
      isValidAvatarDataUrl(`data:image/webp;base64,${'A'.repeat(AVATAR_MAX_DATA_URL_LENGTH)}`)
    ).toBe(false);
  });
});
