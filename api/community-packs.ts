import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

/**
 * PathFlow Community Study Packs API (UGC Marketplace — Network Effect Moat)
 * - GET  /api/community-packs?q=&subject= : Lists trending public study packs from PostgreSQL.
 * - POST /api/community-packs             : Publish user's Study Pack (JWT required) OR increment clone counter.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnon) {
    return res.status(200).json({ ok: true, source: 'offline', packs: [] });
  }

  if (req.method === 'GET') {
    const q = String(req.query.q || '').trim().toLowerCase();
    const subject = String(req.query.subject || '').trim();
    const sb = createClient(supabaseUrl, supabaseAnon);

    try {
      let query = sb
        .from('study_packs')
        .select(
          'id, title, subject_tag, source_name, exam_date, summary_bullets, key_terms, mindmap, flashcards, mcqs, generated_by, author_name, clone_count, upvotes, created_at, updated_at'
        )
        .eq('is_public', true)
        .order('clone_count', { ascending: false })
        .order('updated_at', { ascending: false })
        .limit(30);

      if (subject && subject !== 'Tất cả') {
        query = query.eq('subject_tag', subject);
      }

      const { data, error } = await query;
      if (error) {
        return res.status(200).json({
          ok: true,
          source: 'migration-pending',
          packs: [],
        });
      }

      const filtered = (data ?? []).filter((row) => {
        if (!q) return true;
        return (
          String(row.title || '').toLowerCase().includes(q) ||
          String(row.subject_tag || '').toLowerCase().includes(q) ||
          String(row.author_name || '').toLowerCase().includes(q)
        );
      });

      return res.status(200).json({
        ok: true,
        source: 'postgres',
        packs: filtered,
      });
    } catch {
      return res.status(200).json({ ok: true, source: 'fallback', packs: [] });
    }
  }

  if (req.method === 'POST') {
    const body = (req.body ?? {}) as {
      action?: 'publish' | 'clone';
      packId?: string;
      pack?: {
        id: string;
        title: string;
        subjectTag: string;
        sourceName: string;
        sourceText?: string;
        examDate?: string;
        summaryBullets: string[];
        keyTerms: { term: string; meaning: string }[];
        mindmap: { topic: string; subpoints: string[] }[];
        flashcards: unknown[];
        mcqs: unknown[];
        generatedBy?: string;
      };
      authorName?: string;
    };

    const sbAnon = createClient(supabaseUrl, supabaseAnon);

    if (body.action === 'clone' && body.packId) {
      const { data, error } = await sbAnon.rpc('increment_study_pack_clone', {
        p_pack_id: String(body.packId).slice(0, 80),
      });
      return res.status(200).json({
        ok: !error,
        cloneCount: typeof data === 'number' ? data : null,
      });
    }

    if (body.action === 'publish' && body.pack) {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          error: 'Vui lòng đăng nhập tài khoản Cloud để công khai Bộ Ôn Thi lên cộng đồng.',
        });
      }
      const token = authHeader.slice(7).trim();
      const sbUser = createClient(supabaseUrl, supabaseAnon, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: userRes, error: authErr } = await sbUser.auth.getUser(token);
      if (authErr || !userRes.user) {
        return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' });
      }

      const p = body.pack;
      if (
        !p.id ||
        !p.title ||
        !Array.isArray(p.mcqs) ||
        !Array.isArray(p.summaryBullets) ||
        !Array.isArray(p.keyTerms) ||
        !Array.isArray(p.mindmap) ||
        !Array.isArray(p.flashcards)
      ) {
        return res.status(400).json({ error: 'Dữ liệu Bộ Ôn Thi chưa đầy đủ.' });
      }

      const { error: upsertErr } = await sbUser.from('study_packs').upsert(
        {
          id: String(p.id).slice(0, 80),
          user_id: userRes.user.id,
          title: String(p.title).slice(0, 140),
          subject_tag: String(p.subjectTag || 'Ôn thi đại học').slice(0, 60),
          source_name: String(p.sourceName || 'TaiLieu.pdf').slice(0, 120),
          source_text: String(p.sourceText || '').slice(0, 12000),
          exam_date: p.examDate || null,
          summary_bullets: p.summaryBullets.slice(0, 10),
          key_terms: p.keyTerms.slice(0, 10),
          mindmap: p.mindmap.slice(0, 6),
          flashcards: p.flashcards.slice(0, 15),
          mcqs: p.mcqs.slice(0, 15),
          generated_by: p.generatedBy || 'gemini',
          is_public: true,
          author_name: String(body.authorName || 'Sinh viên PathFlow').slice(0, 50),
        },
        { onConflict: 'id' }
      );

      if (upsertErr) {
        return res.status(503).json({
          error:
            'Bảng study_packs chưa được khởi tạo trên Supabase. Hãy chạy file supabase/v8_investor_production.sql trong Supabase SQL Editor.',
          details: upsertErr.message,
        });
      }

      return res.status(200).json({ ok: true, published: true, packId: p.id });
    }

    return res.status(400).json({ error: 'Action không hợp lệ.' });
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
