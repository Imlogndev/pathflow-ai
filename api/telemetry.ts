import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const CORE_FUNNEL_EVENTS = [
  'app_opened',
  'schedule_created',
  'first_task_completed',
  'pdf_uploaded',
  'flashcards_approved',
  'retained_d1',
  'retained_d7',
] as const;

const ALLOWED_EVENTS = new Set<string>([
  ...CORE_FUNNEL_EVENTS,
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

const ALLOWED_META_KEYS = new Set([
  'viewport',
  'platform',
  'source',
  'days_since_first_seen',
  'card_count_bucket',
  'step_version',
]);

function sanitizeServerMetadata(
  raw: unknown
): Record<string, string | number | boolean> {
  const safe: Record<string, string | number | boolean> = {};
  if (!raw || typeof raw !== 'object') return safe;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!ALLOWED_META_KEYS.has(k)) continue;
    if (typeof v === 'boolean') safe[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) safe[k] = Math.round(v);
    else if (typeof v === 'string') {
      const s = v.trim();
      if (s && s.length <= 32 && !/@|https?:\/\//i.test(s)) safe[k] = s;
    }
  }
  return safe;
}

/**
 * PathFlow Product Telemetry & Investor Metrics Endpoint
 * - POST /api/telemetry : Persists anonymized, zero-PII funnel/retention events to public.analytics_events.
 * - GET  /api/telemetry : Admin-only (JWT verified) live Investor Metrics + 30-day Product Funnel counts.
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

    try {
      const { error } = await sb.from('analytics_events').insert({
        event_name: eventName,
        user_id: null, // Strictly anonymous product funnel (zero PII linkage)
        session_id: String(body.sessionId || '').slice(0, 64),
        user_mode: null,
        metadata: sanitizeServerMetadata(body.metadata),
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

    // Aggregate 30-day distinct anonymous sessions per core funnel event (RLS enforces Admin-only SELECT)
    const sinceIso = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const funnelCounts: Record<string, number> = Object.fromEntries(
      CORE_FUNNEL_EVENTS.map((ev) => [ev, 0])
    );
    let funnelSource: 'supabase-30d' | 'unavailable' = 'unavailable';

    try {
      const { data: rows, error: evErr } = await sb
        .from('analytics_events')
        .select('event_name, session_id')
        .in('event_name', [...CORE_FUNNEL_EVENTS])
        .gte('created_at', sinceIso)
        .limit(5000);

      if (!evErr && Array.isArray(rows)) {
        const distinctByEvent = new Map<string, Set<string>>();
        for (const ev of CORE_FUNNEL_EVENTS) distinctByEvent.set(ev, new Set());
        for (const row of rows as { event_name: string; session_id?: string | null }[]) {
          const set = distinctByEvent.get(row.event_name);
          if (set) {
            set.add(row.session_id || `anon_${set.size}`);
          }
        }
        for (const ev of CORE_FUNNEL_EVENTS) {
          funnelCounts[ev] = distinctByEvent.get(ev)?.size ?? 0;
        }
        funnelSource = 'supabase-30d';
      }
    } catch {
      // Fallback gracefully if table/RLS unavailable
    }

    if (!rpcErr && rpcData) {
      return res.status(200).json({
        ok: true,
        source: 'postgres-v8',
        metrics: rpcData,
        funnelCounts: funnelSource === 'supabase-30d' ? funnelCounts : null,
      });
    }

    return res.status(200).json({
      ok: true,
      source: 'migration-pending',
      message: 'Chạy file supabase/v8_investor_production.sql trong Supabase SQL Editor để bật thống kê Investor Metrics thời gian thực.',
      metrics: null,
      funnelCounts: funnelSource === 'supabase-30d' ? funnelCounts : null,
    });
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
