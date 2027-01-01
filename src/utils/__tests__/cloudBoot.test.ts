import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  LAST_CLOUD_ACCOUNT_KEY,
  createFetchWithTimeout,
  hasPotentialCloudSession,
  loadCachedCloudFallback,
  loadLastCloudAccount,
  saveLastCloudAccount,
  withTimeout,
} from '../cloudBoot';
import { UserAccount } from '../../types';
import { createDemoWorkspaceData } from '../../data/seedData';

function installMemoryStorage() {
  const map = new Map<string, string>();
  const store: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
  };
  vi.stubGlobal('localStorage', store);
  return map;
}

const sampleCloudAccount: UserAccount = {
  id: 'usr_cloud_1',
  username: 'alice',
  displayName: 'Alice',
  roleTitle: 'Student',
  passwordHash: 'cloud_auth',
  avatarColor: 'emerald',
  role: 'user',
  planTier: 'free',
  email: 'alice@example.com',
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('cloudBoot timeout & zero-wait helpers', () => {
  beforeEach(() => {
    installMemoryStorage();
    vi.stubGlobal('window', {
      location: { search: '', hash: '' },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('resolves fast promises and rejects stalled promises via withTimeout', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 100, 'fast')).resolves.toBe('ok');

    vi.useFakeTimers();
    const stalled = new Promise<string>(() => {});
    const p = withTimeout(stalled, 50, 'stalled');
    vi.advanceTimersByTime(60);
    await expect(p).rejects.toThrow('Timeout (stalled) after 50ms');
  });

  it('aborts stalled fetch calls via createFetchWithTimeout and passes through fast calls', async () => {
    const fastFetch = vi.fn(async () => new Response('hello', { status: 200 }));
    const wrappedFast = createFetchWithTimeout(fastFetch as unknown as typeof fetch, 200);
    const res = await wrappedFast('https://example.test/ok');
    expect(res.status).toBe(200);
    expect(fastFetch).toHaveBeenCalledTimes(1);

    const stalledFetch = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new Error('Aborted by timeout'));
        });
      });
    });
    const wrappedSlow = createFetchWithTimeout(stalledFetch as unknown as typeof fetch, 25);
    await expect(wrappedSlow('https://example.test/slow')).rejects.toThrow('Aborted by timeout');
  });

  it('detects potential Cloud sessions only when URL callback or sb-*-auth-token is present', () => {
    expect(hasPotentialCloudSession()).toBe(false);

    localStorage.setItem('sb-bosotsathwmudctzqttx-auth-token', 'null');
    expect(hasPotentialCloudSession()).toBe(false);

    localStorage.setItem('sb-bosotsathwmudctzqttx-auth-token', '{}');
    expect(hasPotentialCloudSession()).toBe(false);

    localStorage.setItem(
      'sb-bosotsathwmudctzqttx-auth-token',
      JSON.stringify({ access_token: 'tok_123' })
    );
    expect(hasPotentialCloudSession()).toBe(true);

    localStorage.clear();
    expect(hasPotentialCloudSession()).toBe(false);

    vi.stubGlobal('window', { location: { search: '?code=pkce_123', hash: '' } });
    expect(hasPotentialCloudSession()).toBe(true);

    vi.stubGlobal('window', { location: { search: '', hash: '#access_token=xyz' } });
    expect(hasPotentialCloudSession()).toBe(true);
  });

  it('persists last Cloud account metadata safely and refuses fallback without cached workspace', () => {
    saveLastCloudAccount(sampleCloudAccount);
    expect(loadLastCloudAccount()?.id).toBe('usr_cloud_1');
    // Without pathflow_ws_v2_<id> in storage, fallback MUST return null (never invent starter data)
    expect(loadCachedCloudFallback()).toBeNull();

    // Once real workspace snapshot exists locally, fallback returns it
    localStorage.setItem(
      `pathflow_ws_v2_${sampleCloudAccount.id}`,
      JSON.stringify(createDemoWorkspaceData())
    );
    const cached = loadCachedCloudFallback();
    expect(cached).not.toBeNull();
    expect(cached?.account.id).toBe('usr_cloud_1');

    // Clearing removes snapshot
    saveLastCloudAccount(null);
    expect(localStorage.getItem(LAST_CLOUD_ACCOUNT_KEY)).toBeNull();
    expect(loadCachedCloudFallback()).toBeNull();
  });

  it('wires timeout fetch in supabaseClient and recovery controls in App.tsx', () => {
    const clientSrc = readFileSync(resolve(process.cwd(), 'src/services/supabaseClient.ts'), 'utf8');
    expect(clientSrc).toContain('createFetchWithTimeout');
    expect(clientSrc).toContain('CLOUD_FETCH_TIMEOUT_MS');

    const cloudSrc = readFileSync(resolve(process.cwd(), 'src/services/cloudService.ts'), 'utf8');
    expect(cloudSrc).toContain('CLOUD_BOOT_TIMEOUT_MS');
    expect(cloudSrc).toContain('CLOUD_GET_SESSION_TIMEOUT_MS');

    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('hasPotentialCloudSession');
    expect(appSrc).toContain('Thử kết nối lại');
    expect(appSrc).toContain('Mở bản trên máy / Tiếp tục');
  });
});
