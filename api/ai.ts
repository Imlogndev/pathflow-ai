import type { VercelRequest, VercelResponse } from '@vercel/node';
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

const ALLOWED_MODELS = new Set([
  'gemini-3.8-flash',
  'gemini-4-argon',
  'gemini-3.5-flash-lite',
]);

// Lightweight per-instance IP quota map for Guest 2-try live AI experience
const guestIpQuotaMap = new Map<string, { date: string; count: number }>();

function getClientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  if (Array.isArray(fwd) && fwd[0]) {
    return fwd[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  return 'unknown-guest';
}

function checkGuestIpQuota(req: VercelRequest): {
  allowed: boolean;
  remainingAfter: number;
  record: () => void;
} {
  const today = new Date().toISOString().slice(0, 10);
  const ip = getClientIp(req);
  const cur = guestIpQuotaMap.get(ip);
  const used = cur && cur.date === today ? cur.count : 0;
  if (used >= GUEST_DAILY_AI_LIMIT) {
    return { allowed: false, remainingAfter: 0, record: () => {} };
  }
  return {
    allowed: true,
    remainingAfter: Math.max(0, GUEST_DAILY_AI_LIMIT - (used + 1)),
    record: () => {
      // Prevent unbounded memory growth across warm serverless invocations
      if (guestIpQuotaMap.size > 2000) {
        guestIpQuotaMap.clear();
      }
      guestIpQuotaMap.set(ip, { date: today, count: used + 1 });
    },
  };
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
  // Allow Guests (no Bearer token) up to GUEST_DAILY_AI_LIMIT (2 live tries/day by IP)
  // so students experience real Gemini magic before creating an account!
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const guestCheck = checkGuestIpQuota(req);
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
      recordUsage: async () => {
        guestCheck.record();
      },
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return { authorized: false };
  }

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

    const today = new Date().toISOString().slice(0, 10);
    const isAdmin = row.role === 'admin';
    const isPro =
      isAdmin ||
      (row.plan_tier === 'pro' &&
        (!row.plan_expires_at || String(row.plan_expires_at).slice(0, 10) >= today));

    const usedToday = row.ai_usage_date === today ? Number(row.ai_usage_count || 0) : 0;

    if (!isPro && usedToday >= FREE_DAILY_AI_LIMIT) {
      return { authorized: true, quotaExceeded: true, userId, isPro: false };
    }

    return {
      authorized: true,
      userId,
      isPro,
      recordUsage: async () => {
        try {
          await sb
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
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'GET') {
    return res.status(200).json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
      guestDailyLimit: GUEST_DAILY_AI_LIMIT,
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

  const authState = await verifyAndCheckQuota(req);
  if (!authState.authorized) {
    return res.status(401).json({
      error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại để sử dụng Gemini AI Cloud.',
    });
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

  const body = (req.body ?? {}) as Partial<AiRequestBody>;
  if (!body.prompt || typeof body.prompt !== 'string') {
    return res.status(400).json({ error: 'Thiếu nội dung prompt.' });
  }

  const defaultFastActions = body.action === 'study-pack' || body.action === 'study-chat';
  const requestedModel =
    body.model ||
    (defaultFastActions ? 'gemini-3.5-flash-lite' : process.env.GEMINI_MODEL || 'gemini-3.8-flash');
  const primaryModel = ALLOWED_MODELS.has(requestedModel)
    ? requestedModel
    : 'gemini-3.5-flash-lite';

  // Fast, current Gemini failover chain tuned to stay well within Vercel maxDuration (30s)
  const candidateModels =
    defaultFastActions
      ? ['gemini-3.5-flash-lite']
      : primaryModel === 'gemini-3.5-flash-lite'
      ? ['gemini-3.5-flash-lite', 'gemini-3.8-flash']
      : [primaryModel, 'gemini-3.5-flash-lite'];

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

  for (const model of candidateModels) {
    try {
      const isLast = model === candidateModels[candidateModels.length - 1];
      const interaction = await withTimeout(
        client.interactions.create(
          {
            model,
            system_instruction: body.systemInstruction,
            input: inputPayload,
            store: false,
            generation_config: {
              thinking_level: model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low',
              max_output_tokens: defaultFastActions ? 2200 : undefined,
            },
          },
          {
            timeout_ms: isLast ? 24000 : 12000,
          }
        ),
        isLast ? 25500 : 13000
      );

      const text = (interaction.output_text ?? '').trim();
      if (text) {
        if (authState.recordUsage) {
          await authState.recordUsage();
        }
        return res.status(200).json({
          text,
          model,
          isGuest: Boolean(authState.isGuest),
          guestRemaining: authState.guestRemainingAfter,
        });
      }
      lastError = 'Gemini trả về nội dung trống.';
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Lỗi máy chủ Gemini API';
    }
  }

  return res.status(502).json({ error: lastError });
}
