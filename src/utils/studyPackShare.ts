import { StudyPack } from '../types';
import { createId, getTodayKey } from './date';
import { createDefaultSrsState } from './srs';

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
  if (url.searchParams.has('study_pack')) {
    url.searchParams.delete('study_pack');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  }
}
