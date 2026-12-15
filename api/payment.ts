import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

/**
 * PathFlow VietQR Payment Webhook & Status Endpoint
 * - GET  /api/payment : returns whether live VietQR/SePay credentials are configured or in Sandbox Demo mode.
 * - POST /api/payment : SePay / PayOS webhook receiver to auto-activate PathFlow Pro in 3 seconds.
 *
 * Required Vercel Environment Variables to switch from Sandbox Demo -> Live Production:
 *   VIETQR_BANK_ID         (e.g. MB, VCB, TCB, ACB)
 *   VIETQR_ACCOUNT_NO      (Bank account number)
 *   VIETQR_ACCOUNT_NAME    (Account holder name)
 *   SEPAY_WEBHOOK_SECRET   (Bearer/Apikey secret configured in SePay/PayOS)
 *   SUPABASE_SERVICE_ROLE_KEY (Server-only secret to update user_workspaces.plan_tier)
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const bankId = process.env.VIETQR_BANK_ID?.trim() || '';
  const accountNo = process.env.VIETQR_ACCOUNT_NO?.trim() || '';
  const accountName = process.env.VIETQR_ACCOUNT_NAME?.trim() || '';
  const webhookSecret = process.env.SEPAY_WEBHOOK_SECRET?.trim() || '';
  const liveConfigured = Boolean(bankId && accountNo && webhookSecret);

  if (req.method === 'GET') {
    return res.status(200).json({
      mode: liveConfigured ? 'live' : 'sandbox-demo',
      bankId: liveConfigured ? bankId : null,
      accountNo: liveConfigured ? accountNo : null,
      accountName: liveConfigured ? accountName : null,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!liveConfigured) {
    return res.status(200).json({
      ok: true,
      mode: 'sandbox-demo',
      message:
        'Webhook đang ở chế độ Sandbox Demo. Thêm VIETQR_BANK_ID, VIETQR_ACCOUNT_NO, SEPAY_WEBHOOK_SECRET và SUPABASE_SERVICE_ROLE_KEY trên Vercel để bật thanh toán thật.',
    });
  }

  // Verify webhook secret header (SePay format: "Apikey <secret>" or "Bearer <secret>")
  const auth = String(req.headers.authorization || '').trim();
  const providedSecret = auth.replace(/^(Apikey|Bearer)\s+/i, '').trim();
  if (!providedSecret || providedSecret !== webhookSecret) {
    return res.status(401).json({ error: 'Invalid webhook signature/secret.' });
  }

  const body = (req.body ?? {}) as {
    content?: string;
    description?: string;
    transferAmount?: number;
    amount?: number;
  };
  const memo = String(body.content || body.description || '').toUpperCase();
  const amountVnd = Number(body.transferAmount ?? body.amount ?? 0);

  // Match order memo like "PATHFLOW HK <USERNAME>", "PATHFLOW 1M <USERNAME>", "PATHFLOW 1Y <USERNAME>", "PATHFLOW WORK <USERNAME>"
  const match = memo.match(/PATHFLOW\s+(HK|1M|1Y|WORK)\s+([A-Z0-9._-]+)/);
  if (!match) {
    return res.status(200).json({ ok: true, ignored: true, reason: 'No PathFlow memo matched' });
  }

  const tagMap: Record<
    string,
    { planCode: string; expectedAmount: number; days: number }
  > = {
    '1M': { planCode: 'pro-monthly', expectedAmount: 29000, days: 30 },
    HK: { planCode: 'pro-semester', expectedAmount: 69000, days: 90 },
    '1Y': { planCode: 'pro-yearly', expectedAmount: 199000, days: 365 },
    WORK: { planCode: 'pro-work', expectedAmount: 59000, days: 30 },
  };
  const planMeta = tagMap[match[1]];
  if (!planMeta) {
    return res.status(200).json({ ok: true, ignored: true, reason: 'Unknown plan tag' });
  }
  const { planCode, expectedAmount, days } = planMeta;
  if (amountVnd < expectedAmount) {
    return res.status(200).json({ ok: true, ignored: true, reason: 'Underpaid amount' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Missing Supabase server credentials' });
  }

  const sb = createClient(supabaseUrl, serviceKey);
  const usernameLower = match[2].toLowerCase();
  const { data: userRow } = await sb
    .from('user_workspaces')
    .select('user_id')
    .ilike('username', usernameLower)
    .maybeSingle();

  if (!userRow?.user_id) {
    return res.status(200).json({ ok: true, ignored: true, reason: 'User not found' });
  }

  const expDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  await sb
    .from('user_workspaces')
    .update({ plan_tier: 'pro', plan_expires_at: expDate })
    .eq('user_id', userRow.user_id);

  await sb.from('payment_orders').insert({
    user_id: userRow.user_id,
    order_code: `PF_${Date.now().toString(36).toUpperCase()}`,
    plan_code: planCode,
    amount_vnd: amountVnd,
    status: 'paid',
    provider: 'vietqr-webhook',
    paid_at: new Date().toISOString(),
  });

  return res.status(200).json({
    ok: true,
    activated: true,
    planCode,
    expiresAt: expDate,
  });
}
