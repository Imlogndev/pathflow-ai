import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FEEDBACK_PER_WINDOW = 5;

const VALID_CATEGORIES = new Set(['bug', 'feature', 'ux', 'other']);
const VALID_MOODS = new Set(['love', 'good', 'confused', 'frustrated']);

const rateBuckets = new Map<string, number[]>();

export interface SanitizedFeedbackRow {
  category: 'bug' | 'feature' | 'ux' | 'other';
  mood: 'love' | 'good' | 'confused' | 'frustrated';
  message: string;
  contact: string | null;
  page_tab: string;
  viewport: 'mobile' | 'desktop';
}

export function validateFeedbackBody(
  raw: unknown
): { ok: true; data: SanitizedFeedbackRow } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Dữ liệu góp ý không hợp lệ.' };
  }

  const input = raw as Record<string, unknown>;
  const category = String(input.category ?? '').trim();
  if (!VALID_CATEGORIES.has(category)) {
    return { ok: false, error: 'Loại góp ý không hợp lệ.' };
  }

  const moodRaw = String(input.mood ?? 'good').trim();
  const mood = (VALID_MOODS.has(moodRaw) ? moodRaw : 'good') as SanitizedFeedbackRow['mood'];

  const message = typeof input.message === 'string' ? input.message.trim() : '';
  if (message.length < 5) {
    return { ok: false, error: 'Nội dung góp ý cần ít nhất 5 ký tự.' };
  }
  if (message.length > 1000) {
    return { ok: false, error: 'Nội dung góp ý tối đa 1.000 ký tự.' };
  }

  const contactRaw = typeof input.contact === 'string' ? input.contact.trim() : '';
  if (contactRaw.length > 120) {
    return { ok: false, error: 'Thông tin liên hệ tối đa 120 ký tự.' };
  }

  const pageTabRaw = typeof (input.pageTab ?? input.page_tab) === 'string'
    ? String(input.pageTab ?? input.page_tab)
    : 'unknown';
  const page_tab =
    pageTabRaw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 48) || 'unknown';

  const viewport: 'mobile' | 'desktop' = input.viewport === 'mobile' ? 'mobile' : 'desktop';

  return {
    ok: true,
    data: {
      category: category as SanitizedFeedbackRow['category'],
      mood,
      message,
      contact: contactRaw || null,
      page_tab,
      viewport,
    },
  };
}

export function checkFeedbackRateLimit(
  key: string,
  nowMs = Date.now(),
  buckets: Map<string, number[]> = rateBuckets,
  limit = MAX_FEEDBACK_PER_WINDOW,
  windowMs = RATE_WINDOW_MS
): { ok: boolean; remaining: number; retryAfterSec: number } {
  // Periodic pruning if map grows large across warm serverless invocations
  if (buckets.size > 1000) {
    for (const [k, timestamps] of buckets.entries()) {
      const alive = timestamps.filter((ts) => nowMs - ts < windowMs);
      if (alive.length === 0) buckets.delete(k);
      else buckets.set(k, alive);
    }
  }

  const recent = (buckets.get(key) ?? []).filter((ts) => nowMs - ts < windowMs);
  if (recent.length >= limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (nowMs - oldest)) / 1000));
    buckets.set(key, recent);
    return { ok: false, remaining: 0, retryAfterSec };
  }
  recent.push(nowMs);
  buckets.set(key, recent);
  return { ok: true, remaining: Math.max(0, limit - recent.length), retryAfterSec: 0 };
}

function getClientIp(req: VercelRequest): string {
  const xff = req.headers['x-forwarded-for'];
  const first = Array.isArray(xff) ? xff[0] : xff;
  if (first && typeof first === 'string') {
    const ip = first.split(',')[0]?.trim();
    if (ip) return ip;
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  return 'unknown';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  // 1. Validate & sanitize payload (strict whitelist — drops any unexpected fields)
  const parsed = validateFeedbackBody(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ ok: false, error: parsed.error });
  }

  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const supabaseAnon = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!supabaseUrl || !supabaseAnon) {
    return res.status(503).json({
      ok: false,
      error: 'Dịch vụ tiếp nhận góp ý chưa sẵn sàng trên máy chủ.',
    });
  }

  // 2. Optionally verify Supabase JWT (NEVER trust client-supplied userId)
  const authHeader = req.headers.authorization;
  const bearer =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  let verifiedUserId: string | null = null;
  let sb = createClient(supabaseUrl, supabaseAnon);

  if (bearer) {
    const authedSb = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: `Bearer ${bearer}` } },
    });
    const { data: userRes, error: authErr } = await authedSb.auth.getUser(bearer);
    if (!authErr && userRes?.user?.id) {
      verifiedUserId = userRes.user.id;
      sb = authedSb;
    }
  }

  // 3. Anti-spam sliding-window rate limit (5 submissions / 15 min per user or IP)
  const ip = getClientIp(req);
  const rateKey = verifiedUserId ? `uid:${verifiedUserId}` : `ip:${ip}`;
  const rl = checkFeedbackRateLimit(rateKey);
  if (!rl.ok) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    return res.status(429).json({
      ok: false,
      error: `Bạn gửi góp ý quá nhanh. Vui lòng thử lại sau ${Math.ceil(rl.retryAfterSec / 60)} phút nhé.`,
    });
  }

  // 4. Insert with return=minimal (no .select(), since anon/non-admin have INSERT-only RLS)
  const { error: insertError } = await sb.from('user_feedback').insert({
    category: parsed.data.category,
    mood: parsed.data.mood,
    message: parsed.data.message,
    contact: parsed.data.contact,
    page_tab: parsed.data.page_tab,
    viewport: parsed.data.viewport,
    user_id: verifiedUserId,
    status: 'new',
    admin_note: null,
  });

  if (insertError) {
    return res.status(500).json({
      ok: false,
      error: 'Không thể lưu góp ý lúc này. Bạn vui lòng thử lại sau ít phút.',
    });
  }

  return res.status(201).json({
    ok: true,
    remaining: rl.remaining,
  });
}
