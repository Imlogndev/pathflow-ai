import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * PathFlow Daily Digest & Telegram Bot Notification Endpoint
 * - GET  /api/notify : returns whether TELEGRAM_BOT_TOKEN is configured.
 * - POST /api/notify : sends a formatted Morning Digest message to a user's Telegram Chat ID
 *                      (or returns a clean preview when TELEGRAM_BOT_TOKEN is not yet configured).
 *
 * Optional Vercel Environment Variable:
 *   TELEGRAM_BOT_TOKEN  (from @BotFather)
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
  const message = String(body.message || '').trim();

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
