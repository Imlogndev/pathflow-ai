import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const ALLOWED_EVENTS = new Set([
  'landing_view',
  'wizard_start',
  'wizard_complete',
  'auth_signup',
  'auto_schedule',
  'quick_command',
  'focus_complete',
  'upgrade_open',
  'study_pack_created',
  'study_pack_shared',
  'study_pack_published',
  'study_pack_cloned',
]);

/**
 * PathFlow Product Telemetry & Investor Metrics Endpoint
 * - POST /api/telemetry : Persists anonymized funnel/retention events to public.analytics_events.
 * - GET  /api/telemetry : Admin-only (JWT verified) live Investor Metrics (DAU, WAU, Pro, MRR, Cache Hits).
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnon) {
    return res.status(200).json({ ok: true, mode: 'local-only' });
  }

  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (req.method === 'POST') {
    const body = (req.body ?? {}) as {
      event?: string;
      sessionId?: string;
      userMode?: string;
      metadata?: Record<string, unknown>;
    };

    const eventName = String(body.event || '').trim();
    if (!ALLOWED_EVENTS.has(eventName)) {
      return res.status(400).json({ error: 'Unsupported telemetry event.' });
    }

    const sb = createClient(
      supabaseUrl,
      supabaseAnon,
      token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : undefined
    );

    let userId: string | null = null;
    if (token) {
      const { data } = await sb.auth.getUser(token).catch(() => ({ data: { user: null } }));
      userId = data.user?.id ?? null;
    }

    try {
      const { error } = await sb.from('analytics_events').insert({
        event_name: eventName,
        user_id: userId,
        session_id: String(body.sessionId || '').slice(0, 64),
        user_mode: body.userMode ? String(body.userMode).slice(0, 24) : null,
        metadata: body.metadata && typeof body.metadata === 'object' ? body.metadata : {},
      });

      if (error) {
        return res.status(202).json({
          ok: true,
          persisted: false,
          hint: 'Apply supabase/v8_investor_production.sql to persist server telemetry.',
        });
      }

      return res.status(201).json({ ok: true, persisted: true });
    } catch {
      return res.status(202).json({ ok: true, persisted: false });
    }
  }

  if (req.method === 'GET') {
    if (!token) {
      return res.status(401).json({ error: 'Admin authorization required.' });
    }

    const sb = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: userRes, error: authErr } = await sb.auth.getUser(token);
    if (authErr || !userRes.user) {
      return res.status(401).json({ error: 'Invalid session token.' });
    }

    const { data: rpcData, error: rpcErr } = await sb.rpc('get_investor_metrics');
    if (!rpcErr && rpcData) {
      return res.status(200).json({
        ok: true,
        source: 'postgres-v8',
        metrics: rpcData,
      });
    }

    // Graceful fallback before v8_investor_production.sql is applied
    return res.status(200).json({
      ok: true,
      source: 'migration-pending',
      message: 'Chạy file supabase/v8_investor_production.sql trong Supabase SQL Editor để bật thống kê Investor Metrics thời gian thực.',
      metrics: null,
    });
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
