import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

interface AiRequestBody {
  action: 'coach' | 'generate-roadmap' | 'analyze-import';
  model?: string;
  systemInstruction?: string;
  prompt: string;
  imageBase64?: string;
  imageMimeType?: string;
}

const ALLOWED_MODELS = new Set([
  'gemini-3.8-flash',
  'gemini-4-argon',
  'gemini-3.5-flash-lite',
]);

async function verifySupabaseAuth(req: VercelRequest): Promise<boolean> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  // If Supabase is not configured on this deployment, allow request
  if (!url || !anonKey) return true;

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }

  const token = authHeader.slice(7).trim();
  if (!token) return false;

  const sb = createClient(url, anonKey);
  const { data, error } = await sb.auth.getUser(token);
  return Boolean(!error && data.user);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  // Health check: tells frontend whether server-side Gemini AI is configured
  if (req.method === 'GET') {
    return res.status(200).json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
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

  const authorized = await verifySupabaseAuth(req);
  if (!authorized) {
    return res.status(401).json({
      error: 'Vui lòng đăng nhập tài khoản để sử dụng Gemini AI Cloud.',
    });
  }

  const body = (req.body ?? {}) as Partial<AiRequestBody>;
  if (!body.prompt || typeof body.prompt !== 'string') {
    return res.status(400).json({ error: 'Thiếu nội dung prompt.' });
  }

  const requestedModel = body.model || process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const model = ALLOWED_MODELS.has(requestedModel)
    ? requestedModel
    : 'gemini-3.8-flash';

  try {
    const client = new GoogleGenAI({ apiKey });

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

    const interaction = await client.interactions.create({
      model,
      system_instruction: body.systemInstruction,
      input: inputPayload,
      store: false,
    });

    const text = (interaction.output_text ?? '').trim();
    if (!text) {
      return res.status(502).json({ error: 'Gemini trả về nội dung trống.' });
    }

    return res.status(200).json({ text, model });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi máy chủ Gemini API';
    return res.status(500).json({ error: message });
  }
}
