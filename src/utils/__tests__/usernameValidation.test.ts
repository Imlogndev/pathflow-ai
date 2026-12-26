import { describe, expect, it } from 'vitest';
import {
  RESERVED_USERNAMES,
  buildUniqueFallbackUsername,
  normalizeUsernameInput,
  validateUsername,
} from '../usernameValidation';

describe('V14 @username Validation & Normalization', () => {
  it('normalizes whitespace, leading @ symbols, and uppercase letters', () => {
    expect(normalizeUsernameInput('  @@Long.Dev_01  ')).toBe('long.dev_01');
    expect(normalizeUsernameInput('PathFlow_User')).toBe('pathflow_user');
  });

  it('accepts valid handles (3..24 chars, a-z 0-9 _ ., starting with letter/digit)', () => {
    for (const candidate of [
      'abc',
      'long.dev_22',
      '2026_student',
      '@Minh.Anh_99',
      'a'.repeat(24),
    ]) {
      const res = validateUsername(candidate);
      expect(res.ok).toBe(true);
    }
  });

  it('rejects too short (<3), too long (>24), invalid chars, starting symbol, consecutive dots, or trailing dot', () => {
    expect(validateUsername('ab')).toMatchObject({ ok: false, code: 'INVALID_LENGTH' });
    expect(validateUsername('a'.repeat(25))).toMatchObject({
      ok: false,
      code: 'INVALID_LENGTH',
    });
    expect(validateUsername('_leading_underscore')).toMatchObject({
      ok: false,
      code: 'INVALID_FORMAT',
    });
    expect(validateUsername('.leading.dot')).toMatchObject({
      ok: false,
      code: 'INVALID_FORMAT',
    });
    expect(validateUsername('two..dots')).toMatchObject({
      ok: false,
      code: 'INVALID_FORMAT',
    });
    expect(validateUsername('trailing.dot.')).toMatchObject({
      ok: false,
      code: 'INVALID_FORMAT',
    });
    expect(validateUsername('has-hyphen')).toMatchObject({
      ok: false,
      code: 'INVALID_FORMAT',
    });
    expect(validateUsername('tiếng_việt')).toMatchObject({
      ok: false,
      code: 'INVALID_FORMAT',
    });
    expect(validateUsername('has space')).toMatchObject({
      ok: false,
      code: 'INVALID_FORMAT',
    });
  });

  it('blocks all 14 reserved system slugs regardless of case or leading @', () => {
    const expectedReserved = [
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
    ];
    for (const slug of expectedReserved) {
      expect(RESERVED_USERNAMES.has(slug)).toBe(true);
      expect(validateUsername(slug)).toMatchObject({ ok: false, code: 'RESERVED' });
      expect(validateUsername(`@${slug.toUpperCase()}`)).toMatchObject({
        ok: false,
        code: 'RESERVED',
      });
    }
  });

  it('builds a valid collision-safe fallback username', () => {
    const fb1 = buildUniqueFallbackUsername('admin', '9f12a34b-5678');
    expect(validateUsername(fb1).ok).toBe(true);
    expect(fb1).toBe('user_9f12a');

    const fb2 = buildUniqueFallbackUsername('Nguyen.Long', 'ab12cd34');
    expect(validateUsername(fb2).ok).toBe(true);
    expect(fb2).toBe('nguyen.long_ab12c');
  });
});
