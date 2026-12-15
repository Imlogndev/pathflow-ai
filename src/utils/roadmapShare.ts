import { AccentColor, LessonResource, Roadmap } from '../types';
import { createId } from './date';

interface SharedRoadmapPayload {
  v: 1;
  t: string; // title
  d: string; // description
  c: string; // category
  col: AccentColor;
  td?: string; // targetDate
  by?: string; // sharer display name
  m: {
    t: string;
    d?: string;
    l: {
      t: string;
      n?: string;
      min: number;
      p: 'low' | 'medium' | 'high';
      r?: { t: string; u: string; tp: LessonResource['type'] }[];
    }[];
  }[];
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): string {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeRoadmapToShareUrl(
  roadmap: Roadmap,
  sharerName?: string
): { url: string; tooLarge: boolean } {
  const payload: SharedRoadmapPayload = {
    v: 1,
    t: roadmap.title,
    d: roadmap.description,
    c: roadmap.category,
    col: roadmap.color,
    td: roadmap.targetDate,
    by: sharerName?.trim() || undefined,
    m: roadmap.milestones.map((ms) => ({
      t: ms.title,
      d: ms.description,
      l: ms.lessons.map((ls) => {
        const httpRes = (ls.resources ?? [])
          .filter((r) => r.url && /^https?:\/\//i.test(r.url))
          .slice(0, 4)
          .map((r) => ({ t: r.title.slice(0, 60), u: r.url!, tp: r.type }));
        return {
          t: ls.title,
          n: ls.notes?.slice(0, 220),
          min: ls.estimatedMinutes,
          p: ls.priority,
          r: httpRes.length > 0 ? httpRes : undefined,
        };
      }),
    })),
  };

  const encoded = toBase64Url(JSON.stringify(payload));
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://pathflower.vercel.app';
  const url = `${origin}/?share_roadmap=${encoded}`;
  return { url, tooLarge: url.length > 7500 };
}

export function decodeSharedRoadmapParam(
  param: string
): { roadmap: Roadmap; sharedBy?: string } | null {
  try {
    const json = fromBase64Url(param.trim());
    const parsed = JSON.parse(json) as SharedRoadmapPayload;
    if (!parsed || parsed.v !== 1 || !parsed.t || !Array.isArray(parsed.m)) {
      return null;
    }
    const roadmap: Roadmap = {
      id: createId('rm'),
      title: parsed.t,
      description: parsed.d || 'Lộ trình được nhân bản từ đường dẫn chia sẻ PathFlow.',
      category: parsed.c || 'Học tập',
      color: parsed.col || 'indigo',
      targetDate: parsed.td,
      createdAt: new Date().toISOString(),
      milestones: parsed.m.map((ms) => ({
        id: createId('ms'),
        title: ms.t,
        description: ms.d,
        collapsed: false,
        lessons: (ms.l ?? []).map((ls) => {
          const resources: LessonResource[] = (ls.r ?? []).map((r) => ({
            id: createId('res'),
            title: r.t,
            url: r.u,
            type: r.tp || 'link',
          }));
          return {
            id: createId('ls'),
            title: ls.t,
            notes: ls.n,
            estimatedMinutes: ls.min || 60,
            priority: ls.p || 'medium',
            completed: false,
            resourceUrl: resources[0]?.url,
            resources,
          };
        }),
      })),
    };
    return { roadmap, sharedBy: parsed.by };
  } catch {
    return null;
  }
}

export function extractSharedRoadmapFromWindow(): {
  roadmap: Roadmap;
  sharedBy?: string;
} | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('share_roadmap');
  if (!raw) return null;
  return decodeSharedRoadmapParam(raw);
}

export function clearSharedRoadmapFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.searchParams.has('share_roadmap')) {
    url.searchParams.delete('share_roadmap');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  }
}
