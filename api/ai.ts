import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash } from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

interface AiRequestBody {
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

const FREE_DAILY_AI_LIMIT = 5;
const GUEST_DAILY_AI_LIMIT = 2;
const MAX_PROMPT_CHARS = 28000;
const MAX_IMAGE_BASE64_CHARS = 8_000_000; // ~6MB binary
export const TOTAL_SERVER_BUDGET_MS = 28_000;
const RESPONSE_RESERVE_MS = 600;

export function sanitizeAiLogMessage(raw: string): string {
  return String(raw || 'Unknown Gemini error')
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
}

export function getCandidateModelsForAction(
  action: string | undefined,
  requestedModel?: string,
  defaultEnvModel?: string
): string[] {
  const defaultFastActions = action === 'study-pack' || action === 'study-chat';
  if (defaultFastActions) {
    if (requestedModel && ALLOWED_MODELS.has(requestedModel) && requestedModel !== 'gemini-3.5-flash-lite') {
      return [requestedModel, 'gemini-3.5-flash-lite'];
    }
    // Retry gemini-3.5-flash-lite (fast ~5-7s) within the strict <30s server budget
    return ['gemini-3.5-flash-lite', 'gemini-3.5-flash-lite'];
  }
  const chosen = requestedModel || defaultEnvModel || 'gemini-3.8-flash';
  const primaryModel = ALLOWED_MODELS.has(chosen) ? chosen : 'gemini-3.5-flash-lite';
  return primaryModel === 'gemini-3.5-flash-lite'
    ? ['gemini-3.5-flash-lite', 'gemini-3.8-flash']
    : [primaryModel, 'gemini-3.5-flash-lite'];
}

export function getThinkingLevelForModel(model: string): 'minimal' | 'low' {
  // gemini-3.8-flash rejects THINKING_LEVEL_MINIMAL (HTTP 400); only gemini-3.5-flash-lite supports minimal
  return model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';
}

export function computeModelAttemptBudgetMs(
  remainingMs: number,
  attemptIndex: number,
  totalAttempts: number
): number {
  const usable = remainingMs - RESPONSE_RESERVE_MS;
  if (usable < 1500) return 0;
  if (totalAttempts <= 1 || attemptIndex >= totalAttempts - 1) {
    return Math.max(1500, usable);
  }
  return Math.max(1500, Math.min(14_500, Math.floor(usable * 0.55)));
}

const ALLOWED_ACTIONS = new Set([
  'coach',
  'generate-roadmap',
  'analyze-import',
  'generate-recall',
  'generate-exercises',
  'study-pack',
  'study-chat',
]);

const CACHEABLE_ACTIONS = new Set(['study-pack', 'generate-recall', 'generate-exercises']);

const ALLOWED_MODELS = new Set([
  'gemini-3.8-flash',
  'gemini-4-argon',
  'gemini-3.5-flash-lite',
]);

// Fast warm-instance caches (backed by PostgreSQL when SUPABASE_SERVICE_ROLE_KEY + V8 tables exist)
const guestIpQuotaMap = new Map<string, { date: string; count: number }>();
const memoryResponseCache = new Map<string, { text: string; model: string; savedAt: number }>();

function getLocalTodayKey(): string {
  // Align quota day boundary with Vietnam local midnight (UTC+7)
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function getHashedClientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  const rawIp =
    typeof fwd === 'string' && fwd.trim()
      ? fwd.split(',')[0].trim()
      : Array.isArray(fwd) && fwd[0]
      ? fwd[0].trim()
      : typeof req.headers['x-real-ip'] === 'string' && req.headers['x-real-ip'].trim()
      ? req.headers['x-real-ip'].trim()
      : 'unknown-guest';
  // Privacy-safe: never store raw IP addresses, only salted SHA-256 hash
  return sha256Hex(`pf_ip_v8:${rawIp}`).slice(0, 32);
}

function getServiceSupabase() {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey);
}

async function checkGuestIpQuota(req: VercelRequest): Promise<{
  allowed: boolean;
  remainingAfter: number;
  record: () => Promise<void>;
}> {
  const today = getLocalTodayKey();
  const ipHash = getHashedClientIp(req);
  const sbService = getServiceSupabase();

  // 1. Try persistent PostgreSQL rate-limit table first (survives Vercel cold starts!)
  if (sbService) {
    try {
      const { data, error } = await sbService
        .from('guest_rate_limits')
        .select('request_count')
        .eq('ip_hash', ipHash)
        .eq('usage_date', today)
        .maybeSingle();

      if (!error) {
        const used = Number(data?.request_count || 0);
        if (used >= GUEST_DAILY_AI_LIMIT) {
          return { allowed: false, remainingAfter: 0, record: async () => {} };
        }
        return {
          allowed: true,
          remainingAfter: Math.max(0, GUEST_DAILY_AI_LIMIT - (used + 1)),
          record: async () => {
            await sbService.from('guest_rate_limits').upsert(
              {
                ip_hash: ipHash,
                usage_date: today,
                request_count: used + 1,
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'ip_hash,usage_date' }
            );
          },
        };
      }
    } catch {
      // Fall through to in-memory limiter if V8 table not yet migrated
    }
  }

  // 2. Fallback: warm-instance in-memory limiter
  const cur = guestIpQuotaMap.get(ipHash);
  const used = cur && cur.date === today ? cur.count : 0;
  if (used >= GUEST_DAILY_AI_LIMIT) {
    return { allowed: false, remainingAfter: 0, record: async () => {} };
  }
  return {
    allowed: true,
    remainingAfter: Math.max(0, GUEST_DAILY_AI_LIMIT - (used + 1)),
    record: async () => {
      if (guestIpQuotaMap.size > 2000) guestIpQuotaMap.clear();
      guestIpQuotaMap.set(ipHash, { date: today, count: used + 1 });
    },
  };
}

async function lookupCachedResponse(
  contentHash: string
): Promise<{ text: string; model: string } | null> {
  const memHit = memoryResponseCache.get(contentHash);
  if (memHit && Date.now() - memHit.savedAt < 6 * 60 * 60 * 1000) {
    return { text: memHit.text, model: memHit.model };
  }

  const sbService = getServiceSupabase();
  if (!sbService) return null;

  try {
    const { data, error } = await sbService
      .from('ai_response_cache')
      .select('response_text, model, hit_count, expires_at')
      .eq('content_hash', contentHash)
      .maybeSingle();

    if (error || !data?.response_text) return null;
    if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) return null;

    // Increment hit count (awaited with safe catch so serverless doesn't drop it)
    try {
      await sbService
        .from('ai_response_cache')
        .update({ hit_count: Number(data.hit_count || 0) + 1 })
        .eq('content_hash', contentHash);
    } catch {
      // non-critical
    }

    memoryResponseCache.set(contentHash, {
      text: data.response_text,
      model: data.model || 'gemini-3.5-flash-lite',
      savedAt: Date.now(),
    });
    return { text: data.response_text, model: data.model || 'gemini-3.5-flash-lite' };
  } catch {
    return null;
  }
}

async function storeCachedResponse(
  contentHash: string,
  action: string,
  model: string,
  responseText: string
): Promise<void> {
  if (memoryResponseCache.size > 400) memoryResponseCache.clear();
  memoryResponseCache.set(contentHash, {
    text: responseText,
    model,
    savedAt: Date.now(),
  });

  const sbService = getServiceSupabase();
  if (!sbService) return;
  try {
    await sbService.from('ai_response_cache').upsert(
      {
        content_hash: contentHash,
        action,
        model,
        response_text: responseText,
        hit_count: 0,
        expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      },
      { onConflict: 'content_hash' }
    );
  } catch {
    // Ignore if V8 table not yet applied
  }
}

async function verifyAndCheckQuota(req: VercelRequest): Promise<{
  authorized: boolean;
  isGuest?: boolean;
  guestRemainingAfter?: number;
  quotaExceeded?: boolean;
  userId?: string;
  isPro?: boolean;
  recordUsage?: () => Promise<void>;
}> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!url || !anonKey) return { authorized: true, isPro: true };

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const guestCheck = await checkGuestIpQuota(req);
    if (!guestCheck.allowed) {
      return {
        authorized: true,
        isGuest: true,
        guestRemainingAfter: 0,
        quotaExceeded: true,
      };
    }
    return {
      authorized: true,
      isGuest: true,
      guestRemainingAfter: guestCheck.remainingAfter,
      recordUsage: guestCheck.record,
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) return { authorized: false };

  const sb = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) {
    return { authorized: false };
  }

  const userId = data.user.id;
  try {
    const { data: row, error: rowErr } = await sb
      .from('user_workspaces')
      .select('role, plan_tier, plan_expires_at, ai_usage_date, ai_usage_count')
      .eq('user_id', userId)
      .maybeSingle();

    if (rowErr || !row) {
      return { authorized: true, userId, isPro: false };
    }

    const today = getLocalTodayKey();
    const isAdmin = row.role === 'admin';
    const isPro =
      isAdmin ||
      (row.plan_tier === 'pro' &&
        (!row.plan_expires_at || String(row.plan_expires_at).slice(0, 10) >= today));

    const usedToday = row.ai_usage_date === today ? Number(row.ai_usage_count || 0) : 0;

    if (!isPro && usedToday >= FREE_DAILY_AI_LIMIT) {
      return { authorized: true, quotaExceeded: true, userId, isPro: false };
    }

    const sbWriter = getServiceSupabase() ?? sb;
    return {
      authorized: true,
      userId,
      isPro,
      recordUsage: async () => {
        try {
          await sbWriter
            .from('user_workspaces')
            .update({
              ai_usage_date: today,
              ai_usage_count: usedToday + 1,
            })
            .eq('user_id', userId);
        } catch {
          // Ignore non-critical usage log error
        }
      },
    };
  } catch {
    return { authorized: true, userId, isPro: false };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const handlerStartMs = Date.now();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'GET') {
    return res.status(200).json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
      guestDailyLimit: GUEST_DAILY_AI_LIMIT,
      cacheEnabled: true,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY chưa được cấu hình trên máy chủ Vercel.',
    });
  }

  const body = (req.body ?? {}) as Partial<AiRequestBody>;
  if (!body.prompt || typeof body.prompt !== 'string') {
    return res.status(400).json({ error: 'Thiếu nội dung prompt.' });
  }
  if (body.action && !ALLOWED_ACTIONS.has(body.action)) {
    return res.status(400).json({ error: 'Tác vụ AI không hợp lệ.' });
  }
  if (body.prompt.length > MAX_PROMPT_CHARS) {
    return res.status(413).json({
      error: `Nội dung vượt quá giới hạn ${MAX_PROMPT_CHARS.toLocaleString()} ký tự.`,
    });
  }
  if (body.imageBase64 && body.imageBase64.length > MAX_IMAGE_BASE64_CHARS) {
    return res.status(413).json({ error: 'Ảnh tải lên vượt quá giới hạn 6MB.' });
  }

  // 1. Verify Auth & Quota FIRST (never leak cached responses to invalid tokens)
  const authState = await verifyAndCheckQuota(req);
  if (!authState.authorized) {
    return res.status(401).json({
      error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại để sử dụng Gemini AI Cloud.',
    });
  }

  // 2. Check SHA-256 Content-Hash Cache BEFORE consuming AI tokens (saves ~80% inference cost!)
  const isCacheable =
    Boolean(body.action && CACHEABLE_ACTIONS.has(body.action)) && !body.imageBase64;
  const contentHash = isCacheable
    ? sha256Hex(`${body.action}::${body.prompt.trim().toLowerCase().replace(/\s+/g, ' ')}`)
    : null;

  if (contentHash) {
    const cached = await lookupCachedResponse(contentHash);
    if (cached) {
      return res.status(200).json({
        text: cached.text,
        model: cached.model,
        cached: true,
      });
    }
  }

  if (authState.quotaExceeded) {
    return res.status(429).json({
      error: authState.isGuest
        ? `Bạn đã trải nghiệm đủ ${GUEST_DAILY_AI_LIMIT}/${GUEST_DAILY_AI_LIMIT} lượt Gemini AI thật miễn phí cho khách hôm nay. Tạo tài khoản Cloud miễn phí trong 10 giây để nhận thêm ${FREE_DAILY_AI_LIMIT} lượt/ngày!`
        : `Bạn đã dùng hết ${FREE_DAILY_AI_LIMIT} lượt Gemini AI Cloud miễn phí hôm nay. Nâng cấp PathFlow Pro Sinh viên (chỉ từ 29k/tháng) hoặc gắn Gemini API Key cá nhân để dùng không giới hạn!`,
      quotaExceeded: true,
      isGuest: Boolean(authState.isGuest),
    });
  }

  const defaultFastActions = body.action === 'study-pack' || body.action === 'study-chat';
  const candidateModels = getCandidateModelsForAction(
    body.action,
    body.model,
    process.env.GEMINI_MODEL
  );

  const inputPayload =
    body.imageBase64 && body.imageMimeType
      ? [
          { type: 'text' as const, text: body.prompt },
          {
            type: 'image' as const,
            data: body.imageBase64,
            mime_type: body.imageMimeType,
          },
        ]
      : body.prompt;

  const client = new GoogleGenAI({ apiKey });
  let lastError = 'Lỗi máy chủ Gemini API';

  const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
      promise
        .then((val) => {
          clearTimeout(timer);
          resolve(val);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });

  for (let i = 0; i < candidateModels.length; i++) {
    const model = candidateModels[i];
    const remainingMs = TOTAL_SERVER_BUDGET_MS - (Date.now() - handlerStartMs);
    const attemptBudgetMs = computeModelAttemptBudgetMs(
      remainingMs,
      i,
      candidateModels.length
    );
    if (attemptBudgetMs <= 0) {
      lastError = 'Hết ngân sách thời gian xử lý (30s).';
      break;
    }

    const attemptStartMs = Date.now();
    try {
      const sdkTimeoutMs = Math.max(1000, attemptBudgetMs - 400);
      const interaction = await withTimeout(
        client.interactions.create(
          {
            model,
            system_instruction: body.systemInstruction,
            input: inputPayload,
            store: false,
            generation_config: {
              thinking_level: getThinkingLevelForModel(model),
              max_output_tokens: defaultFastActions ? 2200 : undefined,
            },
          },
          {
            timeout_ms: sdkTimeoutMs,
          }
        ),
        attemptBudgetMs
      );

      const text = (interaction.output_text ?? '').trim();
      if (text) {
        if (authState.recordUsage) {
          await authState.recordUsage();
        }
        if (contentHash && body.action) {
          await storeCachedResponse(contentHash, body.action, model, text);
        }
        return res.status(200).json({
          text,
          model,
          fallbackUsed: i > 0,
          durationMs: Date.now() - handlerStartMs,
          cached: false,
          isGuest: Boolean(authState.isGuest),
          guestRemaining: authState.guestRemainingAfter,
        });
      }
      lastError = 'Gemini trả về nội dung trống.';
      console.error('[api/ai] empty response', {
        action: body.action || 'unknown',
        model,
        attempt: i + 1,
        durationMs: Date.now() - attemptStartMs,
        totalElapsedMs: Date.now() - handlerStartMs,
      });
    } catch (err) {
      const safeErr = sanitizeAiLogMessage(
        err instanceof Error ? err.message : 'Lỗi máy chủ Gemini API'
      );
      lastError = safeErr;
      console.error('[api/ai] attempt failed', {
        action: body.action || 'unknown',
        model,
        attempt: i + 1,
        durationMs: Date.now() - attemptStartMs,
        totalElapsedMs: Date.now() - handlerStartMs,
        error: safeErr,
      });
    }
  }

  return res.status(502).json({
    error: lastError,
    durationMs: Date.now() - handlerStartMs,
  });
}
