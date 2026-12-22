import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

/**
 * PathFlow Daily Digest & Telegram Bot Notification Endpoint (JWT / Cron Hardened)
 * - GET  /api/notify : returns whether TELEGRAM_BOT_TOKEN is configured.
 * - POST /api/notify : sends a formatted Morning Digest message to a user's Telegram Chat ID.
 *   Requires either a valid Supabase Bearer JWT or CRON_SECRET header when live Telegram is enabled.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const configured = Boolean(botToken);

  if (req.method === 'GET') {
    return res.status(200).json({
      configured,
      channel: 'telegram',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const body = (req.body ?? {}) as {
    chatId?: string;
    message?: string;
  };

  const chatId = String(body.chatId || '').trim();
  const message = String(body.message || '').trim().slice(0, 3500);

  if (!message) {
    return res.status(400).json({ error: 'Thiếu nội dung bản tin nhắc lịch.' });
  }

  if (!configured) {
    return res.status(200).json({
      ok: true,
      mode: 'preview',
      message:
        'Hệ thống chưa cấu hình TELEGRAM_BOT_TOKEN trên Vercel. Đã tạo sẵn bản tin xem trước để bạn kiểm tra!',
      previewText: message,
    });
  }

  // Security: Verify caller identity (Cron Secret OR Supabase Bearer JWT) before sending live Telegram messages
  const authHeader = String(req.headers.authorization || '').trim();
  const cronSecret = process.env.CRON_SECRET?.trim();
  const isCronCaller = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isCronCaller) {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseAnon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnon) {
      if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          error: 'Vui lòng đăng nhập tài khoản để gửi bản tin Telegram trực tiếp.',
        });
      }
      const token = authHeader.slice(7).trim();
      const sb = createClient(supabaseUrl, supabaseAnon, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data, error } = await sb.auth.getUser(token);
      if (error || !data.user) {
        return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' });
      }
      // Prevent arbitrary Telegram spam relay: verify chatId matches user's own saved profile
      const { data: wsRow } = await sb
        .from('user_workspaces')
        .select('role, data')
        .eq('user_id', data.user.id)
        .maybeSingle();
      const savedChatId = String(
        (wsRow?.data as { profile?: { notifications?: { telegramChatId?: string } } } | null)
          ?.profile?.notifications?.telegramChatId || ''
      ).trim();
      if (wsRow?.role !== 'admin' && savedChatId && savedChatId !== chatId) {
        return res.status(403).json({
          error: 'Telegram Chat ID không khớp với hồ sơ tài khoản của bạn.',
        });
      }
    }
  }

  if (!chatId || !/^-?\d{5,20}$/.test(chatId)) {
    return res.status(400).json({
      error: 'Telegram Chat ID chưa hợp lệ (phải là dãy số, lấy nhanh từ @userinfobot).',
    });
  }

  try {
    const tgRes = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          disable_web_page_preview: true,
        }),
      }
    );

    const tgJson = (await tgRes.json().catch(() => ({}))) as {
      ok?: boolean;
      description?: string;
    };

    if (!tgRes.ok || !tgJson.ok) {
      return res.status(502).json({
        error:
          tgJson.description ||
          'Telegram từ chối gửi tin. Hãy đảm bảo bạn đã bấm /start với Bot trước.',
      });
    }

    return res.status(200).json({
      ok: true,
      mode: 'live',
      message: 'Đã gửi bản tin nhắc lịch hôm nay tới Telegram của bạn!',
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Lỗi kết nối Telegram API.',
    });
  }
}
