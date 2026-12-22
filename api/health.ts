import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

/**
 * PathFlow Production System Health & Uptime Endpoint
 * GET /api/health — used by uptime monitors, Admin Health Panel, and technical due diligence.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const startedAt = Date.now();
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const paymentLive = Boolean(
    process.env.VIETQR_BANK_ID?.trim() &&
      process.env.VIETQR_ACCOUNT_NO?.trim() &&
      process.env.SEPAY_WEBHOOK_SECRET?.trim()
  );
  const telegramConfigured = Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());

  let databaseStatus: 'ok' | 'unconfigured' | 'degraded' = 'unconfigured';
  let v8TablesReady = false;
  let dbLatencyMs: number | null = null;

  if (supabaseUrl && supabaseAnon) {
    const dbStart = Date.now();
    try {
      // Run gateway ping & V8 schema probe in parallel to halve health check latency
      const sb = createClient(supabaseUrl, supabaseAnon);
      const [pingRes, v8Probe] = await Promise.all([
        fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/`, {
          method: 'GET',
          headers: { apikey: supabaseAnon },
        }),
        sb.from('study_packs').select('id').limit(1),
      ]);
      dbLatencyMs = Date.now() - dbStart;
      databaseStatus = pingRes.status < 500 ? 'ok' : 'degraded';
      v8TablesReady = !v8Probe.error;
    } catch {
      dbLatencyMs = Date.now() - dbStart;
      databaseStatus = 'degraded';
    }
  }

  const overallOk = databaseStatus !== 'degraded';
  return res.status(overallOk ? 200 : 503).json({
    status: overallOk ? 'healthy' : 'degraded',
    version: '8.0.0',
    timestamp: new Date().toISOString(),
    latencyMs: Date.now() - startedAt,
    services: {
      database: {
        status: databaseStatus,
        latencyMs: dbLatencyMs,
        v8SchemaReady: v8TablesReady,
      },
      ai: {
        status: geminiConfigured ? 'configured' : 'missing-key',
        defaultModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        guestDailyLimit: 2,
        cacheEnabled: true,
      },
      payments: {
        mode: paymentLive ? 'live-vietqr' : 'sandbox-demo',
      },
      notifications: {
        telegram: telegramConfigured ? 'live' : 'preview',
      },
    },
  });
}
