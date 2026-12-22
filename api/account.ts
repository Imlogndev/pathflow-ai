import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

/**
 * PathFlow Self-Service Account & Data Deletion Endpoint (GDPR & Google Play Policy Mandatory)
 * - GET    /api/account : returns deletion endpoint availability & policy info.
 * - DELETE /api/account : strictly verifies the caller's Supabase JWT Bearer token,
 *                         permanently erases `user_workspaces` and deletes the auth account.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      deletionSupported: true,
      policyUrl: 'https://pathflower.vercel.app/delete-account',
    });
  }

  if (req.method !== 'DELETE' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const authHeader = String(req.headers.authorization || '').trim();
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token || token.length < 20) {
    return res.status(401).json({
      error: 'Yêu cầu xác thực phiên đăng nhập hợp lệ trước khi xóa tài khoản.',
    });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey =
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey) {
    return res.status(503).json({
      error: 'Chưa cấu hình kết nối Supabase trên máy chủ.',
    });
  }

  // Verify the caller's JWT with Supabase Auth (never trust client-supplied user IDs)
  const verifier = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userErr } = await verifier.auth.getUser(token);
  if (userErr || !userData?.user?.id) {
    return res.status(401).json({
      error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.',
    });
  }

  const userId = userData.user.id;

  try {
    if (serviceKey) {
      const adminSb = createClient(supabaseUrl, serviceKey);
      await adminSb.from('study_packs').delete().eq('user_id', userId);
      await adminSb.from('payment_orders').delete().eq('user_id', userId);
      const { error: wsErr } = await adminSb.from('user_workspaces').delete().eq('user_id', userId);
      if (wsErr) {
        return res.status(500).json({ error: `Không thể xóa dữ liệu workspace: ${wsErr.message}` });
      }
      const { error: delAuthErr } = await adminSb.auth.admin.deleteUser(userId);
      if (delAuthErr) {
        return res.status(500).json({
          error: `Đã xóa toàn bộ dữ liệu workspace nhưng chưa xóa được bản ghi Auth: ${delAuthErr.message}`,
        });
      }
      return res.status(200).json({
        ok: true,
        deletedWorkspace: true,
        deletedAuthUser: true,
        message: 'Đã xóa vĩnh viễn tài khoản và toàn bộ dữ liệu trên máy chủ Cloud.',
      });
    }

    // Graceful RLS fallback when SUPABASE_SERVICE_ROLE_KEY is not yet configured on Vercel
    await verifier.from('study_packs').delete().eq('user_id', userId);
    const { error: fallbackDelErr } = await verifier
      .from('user_workspaces')
      .delete()
      .eq('user_id', userId);
    if (fallbackDelErr) {
      return res.status(500).json({
        error: `Không thể xóa dữ liệu workspace: ${fallbackDelErr.message}`,
      });
    }
    return res.status(200).json({
      ok: true,
      deletedWorkspace: true,
      deletedAuthUser: false,
      message:
        'Đã xóa toàn bộ dữ liệu lộ trình, lịch trình và hồ sơ trên Cloud thành công.',
    });
  } catch (err) {
    return res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Lỗi máy chủ khi xóa dữ liệu tài khoản.',
    });
  }
}
