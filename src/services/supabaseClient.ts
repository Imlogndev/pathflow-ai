import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CLOUD_FETCH_TIMEOUT_MS, createFetchWithTimeout } from '../utils/cloudBoot';

export const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
export const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const timeoutFetch =
  typeof globalThis.fetch === 'function'
    ? createFetchWithTimeout(globalThis.fetch.bind(globalThis), CLOUD_FETCH_TIMEOUT_MS)
    : undefined;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      ...(timeoutFetch ? { global: { fetch: timeoutFetch } } : {}),
    })
  : null;

export async function getCloudAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
