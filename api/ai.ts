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
  const primaryModel = ALLOWED_MODELS.has(requestedModel)
    ? requestedModel
    : 'gemini-3.8-flash';

  // Build resilient failover chain so temporary 503 spikes never break the user experience
  const candidateModels =
    primaryModel === 'gemini-3.5-flash-lite'
      ? ['gemini-3.5-flash-lite', 'gemini-3.8-flash']
      : [primaryModel, 'gemini-3.5-flash-lite'];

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

  const client = new GoogleGenAI({ apiKey });
  let lastError = 'Lỗi máy chủ Gemini API';

  const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
      promise
        .then((val) => {
          clearTimeout(timer);
          resolve(val);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });

  for (const model of candidateModels) {
    try {
      const isLast = model === candidateModels[candidateModels.length - 1];
      const interaction = await withTimeout(
        client.interactions.create(
          {
            model,
            system_instruction: body.systemInstruction,
            input: inputPayload,
            store: false,
            generation_config: {
              thinking_level: model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low',
            },
          },
          {
            timeout_ms: isLast ? 20000 : 6500,
          }
        ),
        isLast ? 22000 : 7000
      );

      const text = (interaction.output_text ?? '').trim();
      if (text) {
        return res.status(200).json({ text, model });
      }
      lastError = 'Gemini trả về nội dung trống.';
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Lỗi máy chủ Gemini API';
    }
  }

  return res.status(502).json({ error: lastError });
}
