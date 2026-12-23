import { StudyPack } from '../types';
import { createId, getTodayKey } from './date';
import { createDefaultSrsState } from './srs';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import { upsertStudyPackToCloud } from '../services/studyStudioService';

export interface SharedStudyPackPayload {
  v: 1;
  by: string;
  title: string;
  subjectTag: string;
  sourceName: string;
  examDate?: string;
  summaryBullets: string[];
  keyTerms: { term: string; meaning: string }[];
  mindmap: { topic: string; subpoints: string[] }[];
  flashcards: { q: string; a: string; h?: string }[];
  mcqs: { q: string; o: string[]; c: number; e: string }[];
}

function toBase64UrlUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64UrlUtf8(encoded: string): string {
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes a StudyPack into a compact, 1-click classmate share URL (`?study_pack=...`).
 * Caps item counts so the URL stays cleanly shareable on Messenger, Zalo & TikTok bio.
 */
export function buildStudyPackShareUrl(
  pack: StudyPack,
  sharerName: string,
  origin?: string
): string {
  const payload: SharedStudyPackPayload = {
    v: 1,
    by: (sharerName || 'Bạn cùng lớp').slice(0, 32),
    title: pack.title.slice(0, 90),
    subjectTag: pack.subjectTag.slice(0, 40),
    sourceName: pack.sourceName.slice(0, 60),
    examDate: pack.examDate,
    summaryBullets: pack.summaryBullets.slice(0, 5).map((s) => s.slice(0, 140)),
    keyTerms: pack.keyTerms.slice(0, 5).map((k) => ({
      term: k.term.slice(0, 50),
      meaning: k.meaning.slice(0, 110),
    })),
    mindmap: pack.mindmap.slice(0, 3).map((m) => ({
      topic: m.topic.slice(0, 60),
      subpoints: m.subpoints.slice(0, 3).map((sp) => sp.slice(0, 90)),
    })),
    flashcards: pack.flashcards.slice(0, 5).map((f) => ({
      q: f.question.slice(0, 120),
      a: f.answer.slice(0, 150),
      h: f.hint ? f.hint.slice(0, 80) : undefined,
    })),
    mcqs: pack.mcqs.slice(0, 5).map((m) => ({
      q: m.question.slice(0, 140),
      o: m.options.slice(0, 4).map((opt) => opt.slice(0, 110)),
      c: m.correctIndex,
      e: m.explanation.slice(0, 150),
    })),
  };

  const encoded = toBase64UrlUtf8(JSON.stringify(payload));
  const base =
    origin ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://pathflower.vercel.app');
  return `${base}/?study_pack=${encoded}`;
}

export function decodeStudyPackFromParam(
  rawParam: string
): { pack: StudyPack; sharedBy: string } | null {
  try {
    if (!rawParam || rawParam.length > 16000) return null;
    const json = fromBase64UrlUtf8(rawParam.trim());
    const p = JSON.parse(json) as Partial<SharedStudyPackPayload>;
    if (p.v !== 1 || !p.title || !Array.isArray(p.mcqs)) return null;

    const today = getTodayKey();
    const now = new Date().toISOString();

    const reconstructedSource = [
      ...((p.summaryBullets ?? []).map((b, i) => `[Mục ${i + 1}] ${b}`)),
      ...((p.keyTerms ?? []).map((k) => `${k.term}: ${k.meaning}`)),
    ].join('\n');

    const pack: StudyPack = {
      id: createId('pack'),
      title: String(p.title),
      subjectTag: String(p.subjectTag || 'Bộ ôn thi chia sẻ'),
      sourceName: String(p.sourceName || 'Shared_StudyPack'),
      sourceText: reconstructedSource,
      examDate: p.examDate ? String(p.examDate) : undefined,
      summaryBullets: (p.summaryBullets ?? []).map(String),
      keyTerms: (p.keyTerms ?? []).filter((k) => k?.term && k?.meaning),
      mindmap: (p.mindmap ?? []).filter((m) => m?.topic && Array.isArray(m.subpoints)),
      flashcards: (p.flashcards ?? []).map((f) => ({
        id: createId('sfc'),
        question: String(f.q),
        answer: String(f.a),
        hint: f.h ? String(f.h) : undefined,
        srs: createDefaultSrsState(today),
      })),
      mcqs: (p.mcqs ?? [])
        .filter((m) => m?.q && Array.isArray(m.o) && m.o.length >= 4)
        .map((m) => ({
          id: createId('smcq'),
          question: String(m.q),
          options: m.o.slice(0, 4).map(String),
          correctIndex: Math.min(3, Math.max(0, Number(m.c) || 0)),
          explanation: String(m.e || ''),
        })),
      chatHistory: [],
      generatedBy: 'gemini',
      createdAt: now,
      updatedAt: now,
    };

    return {
      pack,
      sharedBy: String(p.by || 'Bạn cùng lớp'),
    };
  } catch {
    return null;
  }
}

export function extractSharedStudyPackFromWindow(): {
  pack: StudyPack;
  sharedBy: string;
} | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('study_pack');
  if (!param) return null;
  return decodeStudyPackFromParam(param);
}

export function clearSharedStudyPackFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  let changed = false;
  if (url.searchParams.has('study_pack')) {
    url.searchParams.delete('study_pack');
    changed = true;
  }
  if (url.searchParams.has('shared_pack')) {
    url.searchParams.delete('shared_pack');
    changed = true;
  }
  if (changed) {
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  }
}

export function extractSharedStudyPackTokenFromWindow(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('shared_pack')?.trim() ?? '';
  if (raw.length < 16 || raw.length > 128) return null;
  return raw;
}

export function buildRevocableShareUrl(token: string, origin?: string): string {
  const base =
    origin ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://pathflower.vercel.app');
  return `${base}/?shared_pack=${encodeURIComponent(token)}`;
}

const SHARE_META_PREFIX = 'pathflow_pack_share_meta_v1_';

export interface LocalPackShareMeta {
  token: string;
  includeQuotes: boolean;
  includeAuthorName: boolean;
}

export function loadLocalPackShareMeta(packId: string): LocalPackShareMeta | null {
  try {
    const raw = localStorage.getItem(`${SHARE_META_PREFIX}${packId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalPackShareMeta>;
    if (!parsed.token || typeof parsed.token !== 'string') return null;
    return {
      token: parsed.token,
      includeQuotes: parsed.includeQuotes !== false,
      includeAuthorName: parsed.includeAuthorName !== false,
    };
  } catch {
    return null;
  }
}

export function saveLocalPackShareMeta(packId: string, meta: LocalPackShareMeta | null): void {
  try {
    if (!meta) {
      localStorage.removeItem(`${SHARE_META_PREFIX}${packId}`);
    } else {
      localStorage.setItem(`${SHARE_META_PREFIX}${packId}`, JSON.stringify(meta));
    }
  } catch {
    // ignore storage quota errors
  }
}

export async function createRevocableStudyPackShare(params: {
  userId: string;
  pack: StudyPack;
  authorName: string;
  includeQuotes: boolean;
  includeAuthorName: boolean;
}): Promise<{ ok: true; token: string; url: string } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase || params.userId === 'guest_local_sandbox') {
    return {
      ok: false,
      error: 'Cần đăng nhập tài khoản Cloud để tạo link chia sẻ có thể thu hồi.',
    };
  }

  // Requirement 4: Save pack to Cloud FIRST — never create a broken share link if Cloud save fails!
  const saved = await upsertStudyPackToCloud(params.userId, params.pack, params.authorName);
  if (!saved) {
    return {
      ok: false,
      error: 'Không lưu được bộ ôn lên Cloud nên chưa tạo link. Vui lòng kiểm tra kết nối mạng và thử lại.',
    };
  }

  try {
    const { data, error } = await supabase.rpc('create_study_pack_share_link', {
      p_pack_id: params.pack.id,
      p_include_quotes: params.includeQuotes,
      p_include_author_name: params.includeAuthorName,
    });
    if (error || typeof data !== 'string' || data.length < 16) {
      return {
        ok: false,
        error: 'Không tạo được link chia sẻ lúc này. Vui lòng thử lại sau ít giây.',
      };
    }
    const token = data.trim();
    saveLocalPackShareMeta(params.pack.id, {
      token,
      includeQuotes: params.includeQuotes,
      includeAuthorName: params.includeAuthorName,
    });
    return { ok: true, token, url: buildRevocableShareUrl(token) };
  } catch {
    return {
      ok: false,
      error: 'Lỗi kết nối khi tạo link chia sẻ. Vui lòng thử lại.',
    };
  }
}

export async function revokeStudyPackShareLink(
  packId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Chưa kết nối máy chủ Cloud.' };
  }
  try {
    const { data, error } = await supabase.rpc('revoke_study_pack_share_link', {
      p_pack_id: packId,
    });
    if (error) {
      return { ok: false, error: 'Không thu hồi được link lúc này. Vui lòng thử lại.' };
    }
    saveLocalPackShareMeta(packId, null);
    return { ok: Boolean(data) || true };
  } catch {
    return { ok: false, error: 'Lỗi kết nối khi thu hồi link.' };
  }
}

export async function fetchSharedStudyPackByToken(token: string): Promise<{
  pack: StudyPack;
  sharedBy: string;
  includeQuotes: boolean;
  includeAuthorName: boolean;
} | null> {
  if (!isSupabaseConfigured || !supabase || !token || token.length < 16) return null;
  try {
    const { data, error } = await supabase.rpc('get_shared_study_pack', {
      p_token: token.trim(),
    });
    if (error || !data || typeof data !== 'object') return null;

    const row = data as {
      title?: string;
      subjectTag?: string;
      examDate?: string | null;
      sharedBy?: string;
      includeQuotes?: boolean;
      includeAuthorName?: boolean;
      summaryBullets?: string[];
      keyTerms?: { term: string; meaning: string }[];
      mindmap?: { topic: string; subpoints: string[] }[];
      flashcards?: {
        question?: string;
        answer?: string;
        hint?: string;
        sourcePage?: number;
        sourceQuote?: string;
      }[];
      mcqs?: {
        question?: string;
        options?: string[];
        correctIndex?: number;
        explanation?: string;
      }[];
    };

    if (!row.title) return null;
    const today = getTodayKey();
    const now = new Date().toISOString();

    const pack: StudyPack = {
      id: `shared_${token.slice(0, 12)}`,
      title: String(row.title),
      subjectTag: String(row.subjectTag || 'Bộ ôn thi chia sẻ'),
      sourceName: 'Bộ ôn được chia sẻ',
      sourceText: '',
      examDate: row.examDate ? String(row.examDate) : undefined,
      summaryBullets: Array.isArray(row.summaryBullets) ? row.summaryBullets.map(String) : [],
      keyTerms: Array.isArray(row.keyTerms)
        ? row.keyTerms.filter((k) => k?.term && k?.meaning)
        : [],
      mindmap: Array.isArray(row.mindmap)
        ? row.mindmap.filter((m) => m?.topic && Array.isArray(m.subpoints))
        : [],
      flashcards: Array.isArray(row.flashcards)
        ? row.flashcards
            .filter((f) => f?.question && f?.answer)
            .map((f, idx) => ({
              id: `sfc_shared_${idx}`,
              question: String(f.question),
              answer: String(f.answer),
              hint: f.hint ? String(f.hint) : undefined,
              sourcePage: typeof f.sourcePage === 'number' ? f.sourcePage : undefined,
              sourceQuote: f.sourceQuote ? String(f.sourceQuote) : undefined,
              srs: createDefaultSrsState(today),
            }))
        : [],
      mcqs: Array.isArray(row.mcqs)
        ? row.mcqs
            .filter((m) => m?.question && Array.isArray(m.options) && m.options.length >= 4)
            .map((m, idx) => ({
              id: `smcq_shared_${idx}`,
              question: String(m.question),
              options: (m.options ?? []).slice(0, 4).map(String),
              correctIndex: Math.min(3, Math.max(0, Number(m.correctIndex) || 0)),
              explanation: String(m.explanation || ''),
            }))
        : [],
      chatHistory: [],
      generatedBy: 'gemini',
      createdAt: now,
      updatedAt: now,
    };

    return {
      pack,
      sharedBy: String(row.sharedBy || 'Bạn cùng lớp'),
      includeQuotes: row.includeQuotes !== false,
      includeAuthorName: row.includeAuthorName !== false,
    };
  } catch {
    return null;
  }
}
