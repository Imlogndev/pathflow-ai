import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_TOKENS_PER_WINDOW = 12;
const ROOM_CODE_REGEX = /^POD-[A-Z0-9]{4,16}$/;

const rateBuckets = new Map<string, number[]>();

function checkRateLimit(userId: string, nowMs = Date.now()): { ok: boolean; retryAfterSec: number } {
  const recent = (rateBuckets.get(userId) ?? []).filter((ts) => nowMs - ts < RATE_WINDOW_MS);
  if (recent.length >= MAX_TOKENS_PER_WINDOW) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (nowMs - oldest)) / 1000));
    rateBuckets.set(userId, recent);
    return { ok: false, retryAfterSec };
  }
  recent.push(nowMs);
  rateBuckets.set(userId, recent);
  return { ok: true, retryAfterSec: 0 };
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

/**
 * Zero-dependency LiveKit HS256 JWT minter compliant with LiveKit Cloud AccessToken specification.
 */
export function signLiveKitAccessToken(params: {
  apiKey: string;
  apiSecret: string;
  identity: string;
  name: string;
  roomCode: string;
  canPublish: boolean;
  ttlSeconds?: number;
  nowSec?: number;
}): string {
  const now = params.nowSec ?? Math.floor(Date.now() / 1000);
  const ttl = Math.max(60, Math.min(7200, params.ttlSeconds ?? 3600));
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    iss: params.apiKey,
    sub: params.identity,
    name: params.name.slice(0, 48),
    nbf: now - 5,
    exp: now + ttl,
    jti: `${params.identity}_${now}_${crypto.randomBytes(4).toString('hex')}`,
    video: {
      roomJoin: true,
      room: params.roomCode,
      canPublish: params.canPublish,
      canSubscribe: true,
      canPublishData: false,
    },
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const sig = crypto
    .createHmac('sha256', params.apiSecret)
    .update(signingInput)
    .digest();

  return `${signingInput}.${base64UrlEncode(sig)}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  // 1. Require valid Supabase JWT (strictly blocks Guest Mode & anonymous spam)
  const authHeader = req.headers.authorization;
  const bearer =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!bearer) {
    return res.status(401).json({
      ok: false,
      code: 'AUTH_REQUIRED',
      error: 'Hãy đăng nhập tài khoản miễn phí để bật hoặc xem Camera/Mic trong phòng học.',
    });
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
      configured: false,
      error: 'Máy chủ xác thực chưa sẵn sàng.',
    });
  }

  const sb = createClient(supabaseUrl, supabaseAnon, {
    global: { headers: { Authorization: `Bearer ${bearer}` } },
  });

  const { data: userRes, error: authErr } = await sb.auth.getUser(bearer);
  if (authErr || !userRes?.user) {
    return res.status(401).json({
      ok: false,
      code: 'INVALID_SESSION',
      error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
    });
  }

  const user = userRes.user;

  // 2. Check LiveKit server env vars — return graceful 503 if not yet configured
  const livekitUrl = (process.env.LIVEKIT_URL || '').trim();
  const livekitApiKey = (process.env.LIVEKIT_API_KEY || '').trim();
  const livekitApiSecret = (process.env.LIVEKIT_API_SECRET || '').trim();

  if (!livekitUrl || !livekitApiKey || !livekitApiSecret) {
    return res.status(503).json({
      ok: false,
      configured: false,
      code: 'LIVEKIT_NOT_CONFIGURED',
      error:
        'Camera/Mic LiveKit chưa được gắn khóa trên máy chủ — đồng hồ chung, Chat, Lộ trình và Ghi chú vẫn hoạt động bình thường!',
    });
  }

  // 3. Validate request body
  const body = (req.body ?? {}) as { roomCode?: string; publish?: boolean; displayName?: string };
  const roomCode = String(body.roomCode || '').trim().toUpperCase();
  if (!ROOM_CODE_REGEX.test(roomCode)) {
    return res.status(400).json({ ok: false, error: 'Mã phòng không hợp lệ.' });
  }

  // 4. Verify account is not banned
  const { data: wsRow } = await sb
    .from('user_workspaces')
    .select('display_name, is_banned')
    .eq('user_id', user.id)
    .maybeSingle();

  if (wsRow?.is_banned) {
    return res.status(403).json({
      ok: false,
      error: 'Tài khoản đang bị tạm khóa quyền sử dụng phòng học trực tiếp.',
    });
  }

  // 5. Rate-limit token minting per user
  const rl = checkRateLimit(user.id);
  if (!rl.ok) {
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    return res.status(429).json({
      ok: false,
      error: `Bạn bật/tắt kết nối quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
    });
  }

  const displayName =
    String(wsRow?.display_name || body.displayName || user.email?.split('@')[0] || 'Học viên')
      .trim()
      .slice(0, 48);

  const token = signLiveKitAccessToken({
    apiKey: livekitApiKey,
    apiSecret: livekitApiSecret,
    identity: user.id,
    name: displayName,
    roomCode,
    canPublish: Boolean(body.publish),
    ttlSeconds: 3600,
  });

  return res.status(200).json({
    ok: true,
    configured: true,
    url: livekitUrl,
    token,
    roomCode,
    canPublish: Boolean(body.publish),
  });
}
