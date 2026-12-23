import { getCloudAccessToken } from './supabaseClient';

export interface ServerAiRequest {
  action:
    | 'coach'
    | 'generate-roadmap'
    | 'analyze-import'
    | 'generate-recall'
    | 'generate-exercises'
    | 'study-pack'
    | 'study-chat';
  model?: string;
  systemInstruction?: string;
  prompt: string;
  imageBase64?: string;
  imageMimeType?: string;
}

let cachedServerStatus: { configured: boolean; model: string } | null = null;

export async function checkServerAiStatus(): Promise<{
  configured: boolean;
  model: string;
}> {
  if (cachedServerStatus) return cachedServerStatus;
  try {
    const res = await fetch('/api/ai', { method: 'GET' });
    if (!res.ok) {
      cachedServerStatus = { configured: false, model: 'gemini-3.8-flash' };
      return cachedServerStatus;
    }
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      cachedServerStatus = { configured: false, model: 'gemini-3.8-flash' };
      return cachedServerStatus;
    }
    const json = (await res.json()) as { configured?: boolean; model?: string };
    cachedServerStatus = {
      configured: Boolean(json.configured),
      model: json.model || 'gemini-3.8-flash',
    };
    return cachedServerStatus;
  } catch {
    cachedServerStatus = { configured: false, model: 'gemini-3.8-flash' };
    return cachedServerStatus;
  }
}

// Strictly higher than Vercel maxDuration (30s) so the client never aborts before the server finishes
export const CLIENT_AI_TIMEOUT_MS = 35_000;

export async function callServerAi(
  payload: ServerAiRequest
): Promise<
  | { ok: true; text: string; cached?: boolean; isGuest?: boolean; guestRemaining?: number }
  | {
      ok: false;
      error: string;
      unavailable?: boolean;
      quotaExceeded?: boolean;
      isGuest?: boolean;
    }
> {
  try {
    const token = await getCloudAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CLIENT_AI_TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch('/api/ai', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return { ok: false, error: 'Server AI chưa sẵn sàng ở môi trường cục bộ.', unavailable: true };
    }

    const json = (await res.json()) as {
      text?: string;
      error?: string;
      quotaExceeded?: boolean;
      cached?: boolean;
      isGuest?: boolean;
      guestRemaining?: number;
    };
    if (!res.ok || !json.text) {
      return {
        ok: false,
        error: json.error || `HTTP ${res.status}`,
        unavailable: res.status === 404 || res.status === 503,
        quotaExceeded: res.status === 429 || Boolean(json.quotaExceeded),
        isGuest: Boolean(json.isGuest),
      };
    }

    return {
      ok: true,
      text: json.text,
      cached: Boolean(json.cached),
      isGuest: Boolean(json.isGuest),
      guestRemaining:
        typeof json.guestRemaining === 'number' ? json.guestRemaining : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không kết nối được /api/ai',
      unavailable: true,
    };
  }
}
