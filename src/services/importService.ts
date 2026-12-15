import { GoogleGenAI } from '@google/genai';
import { callServerAi, checkServerAiStatus } from './serverAiClient';
import {
  AppData,
  FixedWeeklyEvent,
  LessonItem,
  LessonResource,
  LessonResourceType,
  Milestone,
  ParsedImportBundle,
  Priority,
  Roadmap,
  UserAccount,
} from '../types';
import { addDays, createId, getTodayKey } from '../utils/date';

export type ImportIntent = 'both' | 'roadmap' | 'schedule';

export function detectResourceType(url?: string, fileName?: string): LessonResourceType {
  const u = (url ?? '').toLowerCase();
  const f = (fileName ?? '').toLowerCase();
  if (u.includes('youtube.com') || u.includes('youtu.be') || u.includes('vimeo.com')) {
    return 'video';
  }
  if (
    u.includes('docs.google.com') ||
    u.includes('drive.google.com') ||
    u.includes('notion.so') ||
    u.endsWith('.pdf') ||
    f.endsWith('.pdf') ||
    f.endsWith('.doc') ||
    f.endsWith('.docx')
  ) {
    return 'doc';
  }
  if (f) return 'file';
  return 'link';
}

export function extractYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith('/embed/')) return url;
    }
  } catch {
    return null;
  }
  return null;
}

export const EXTERNAL_AI_PROMPT_TEMPLATE = `Hãy đóng vai chuyên gia lập lộ trình học và sắp xếp lịch trình. Từ nội dung/ảnh tôi cung cấp bên dưới, hãy tóm gọn, sắp xếp logic và trả về DUY NHẤT 1 khối JSON hợp lệ đúng cấu trúc sau để tôi đẩy thẳng vào ứng dụng PathFlow AI:

{
  "summary": "Tóm tắt ngắn 2-3 câu về kế hoạch",
  "termStartDate": "YYYY-MM-DD hoặc null (ngày bắt đầu thời khóa biểu/học kỳ nếu có, VD: 2027-01-04)",
  "termEndDate": "YYYY-MM-DD hoặc null (ngày kết thúc học kỳ nếu có, VD: 2027-04-30)",
  "roadmap": {
    "title": "Tên lộ trình học",
    "description": "Mô tả mục tiêu tổng thể",
    "category": "Lập trình / Ngoại ngữ / Đại học...",
    "milestones": [
      {
        "title": "Giai đoạn 1: Tên giai đoạn",
        "description": "Trọng tâm giai đoạn",
        "lessons": [
          {
            "title": "Tên bài học cụ thể",
            "notes": "Ghi chú trọng tâm",
            "estimatedMinutes": 60,
            "priority": "high",
            "resources": [
              { "title": "Tên tài liệu / Video", "url": "https://...", "type": "video" }
            ]
          }
        ]
      }
    ]
  },
  "fixedEvents": [
    {
      "dayOfWeek": 1,
      "title": "Tên môn / lịch cố định (dayOfWeek: 1=T2..6=T7, 0=CN)",
      "subtitle": "Phòng học / Giảng viên",
      "startTime": "07:00",
      "endTime": "09:15"
    }
  ]
}

LƯU Ý: Chỉ trả về JSON sạch (không giải thích thừa). Nếu không có lịch cố định tuần thì để "fixedEvents": [].

--- DÁN NỘI DUNG / YÊU CẦU CỦA BẠN BÊN DƯỚI ---
`;

function parseTimeToken(hStr: string, mStr?: string): number {
  const h = Math.max(0, Math.min(23, Number(hStr) || 0));
  const m = Math.max(0, Math.min(59, Number(mStr) || 0));
  return h * 60 + m;
}

function parseDayOfWeekFromLine(line: string): number | null {
  const lower = line.toLowerCase();
  if (/(chủ nhật|chu nhat|\bcn\b|sunday|\bsun\b)/.test(lower)) return 0;
  if (/(thứ 2|thu 2|\bt2\b|monday|\bmon\b)/.test(lower)) return 1;
  if (/(thứ 3|thu 3|\bt3\b|tuesday|\btue\b)/.test(lower)) return 2;
  if (/(thứ 4|thu 4|\bt4\b|wednesday|\bwed\b)/.test(lower)) return 3;
  if (/(thứ 5|thu 5|\bt5\b|thursday|\bthu\b)/.test(lower)) return 4;
  if (/(thứ 6|thu 6|\bt6\b|friday|\bfri\b)/.test(lower)) return 5;
  if (/(thứ 7|thu 7|\bt7\b|saturday|\bsat\b)/.test(lower)) return 6;
  return null;
}

function parseMinutesFromLine(line: string): number {
  const hourMatch = line.match(/(\d+(?:[.,]\d+)?)\s*(?:giờ|gio|h|hr|hours?)\b/i);
  if (hourMatch) {
    const val = parseFloat(hourMatch[1].replace(',', '.'));
    if (!Number.isNaN(val) && val > 0 && val <= 8) {
      return Math.round((val * 60) / 15) * 15;
    }
  }
  const minMatch = line.match(/(\d+)\s*(?:phút|phut|p|min|mins?)\b/i);
  if (minMatch) {
    const val = Number(minMatch[1]);
    if (val >= 15 && val <= 360) return val;
  }
  return 60;
}

function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)\]>,"']+/gi);
  return matches ? Array.from(new Set(matches)) : [];
}

interface RawAiPayload {
  summary?: string;
  termStartDate?: string | null;
  termEndDate?: string | null;
  roadmap?: {
    title?: string;
    description?: string;
    category?: string;
    milestones?: {
      title?: string;
      description?: string;
      lessons?: {
        title?: string;
        notes?: string;
        estimatedMinutes?: number;
        priority?: string;
        resourceUrl?: string;
        resources?: {
          title?: string;
          url?: string;
          type?: string;
          content?: string;
        }[];
      }[];
    }[];
  } | null;
  fixedEvents?: {
    dayOfWeek?: number;
    title?: string;
    subtitle?: string;
    startTime?: string;
    endTime?: string;
    startMinute?: number;
    durationMinutes?: number;
    category?: string;
  }[];
}

function normalizeDateString(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?$/);
  if (!dmy) return undefined;
  const day = Number(dmy[1]);
  const month = Number(dmy[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const now = new Date();
  let year = dmy[3]
    ? dmy[3].length === 2
      ? 2000 + Number(dmy[3])
      : Number(dmy[3])
    : now.getFullYear();
  // If user only wrote dd/mm (e.g. "4/1") and that date is >45 days in the past this year, roll to next year
  if (!dmy[3]) {
    const candidate = new Date(year, month - 1, day);
    const diffDays = (candidate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000);
    if (diffDays < -45) year += 1;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function detectTermDatesFromText(text: string): {
  termStartDate?: string;
  termEndDate?: string;
} {
  let termStartDate: string | undefined;
  let termEndDate: string | undefined;

  // Pattern 1: range like "04/01 - 30/04" or "04/01/2027 đến 30/04/2027"
  const rangeMatch = text.match(
    /(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)\s*(?:-|–|—|đến|tới|to)\s*(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?)/i
  );
  if (rangeMatch) {
    termStartDate = normalizeDateString(rangeMatch[1]);
    termEndDate = normalizeDateString(rangeMatch[2]);
  }

  // Pattern 2: explicit start date like "bắt đầu ngày 4/1" / "khai giảng 04/01" / "từ ngày 4/1"
  if (!termStartDate) {
    const startMatch = text.match(
      /(?:bắt đầu|bat dau|khai giảng|khai giang|từ ngày|tu ngay|start(?:\s*date)?|from)\s*(?:ngày|ngay|vào|vao|:)?\s*(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2})/i
    );
    if (startMatch) {
      termStartDate = normalizeDateString(startMatch[1]);
    }
  }

  // Pattern 3: explicit end date like "hết kỳ 30/4" / "kết thúc 25/04/2027"
  if (!termEndDate) {
    const endMatch = text.match(
      /(?:kết thúc|ket thuc|hết kỳ|het ky|đến ngày|den ngay|end(?:\s*date)?|until)\s*(?:ngày|ngay|:)?\s*(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2})/i
    );
    if (endMatch) {
      termEndDate = normalizeDateString(endMatch[1]);
    }
  }

  if (termStartDate && termEndDate && termEndDate < termStartDate) {
    // If end date wrapped into next year (e.g. Nov -> Mar)
    const [ey, em, ed] = termEndDate.split('-').map(Number);
    termEndDate = `${ey + 1}-${String(em).padStart(2, '0')}-${String(ed).padStart(2, '0')}`;
  }

  return { termStartDate, termEndDate };
}

function normalizeAiPayload(
  raw: RawAiPayload,
  engine: 'gemini' | 'offline' | 'json'
): ParsedImportBundle {
  const today = getTodayKey();
  const detectedTermStartDate = normalizeDateString(raw.termStartDate);
  const detectedTermEndDate = normalizeDateString(raw.termEndDate);
  const fixedEvents: FixedWeeklyEvent[] = [];

  if (Array.isArray(raw.fixedEvents)) {
    for (const ev of raw.fixedEvents) {
      if (!ev || !ev.title) continue;
      let startMinute = typeof ev.startMinute === 'number' ? ev.startMinute : 7 * 60;
      let durationMinutes = typeof ev.durationMinutes === 'number' ? ev.durationMinutes : 90;

      if (ev.startTime) {
        const m = ev.startTime.match(/(\d{1,2})[:h](\d{1,2})?/i);
        if (m) startMinute = parseTimeToken(m[1], m[2]);
      }
      if (ev.endTime) {
        const m = ev.endTime.match(/(\d{1,2})[:h](\d{1,2})?/i);
        if (m) {
          const endM = parseTimeToken(m[1], m[2]);
          if (endM > startMinute) durationMinutes = endM - startMinute;
        }
      }

      const dow =
        typeof ev.dayOfWeek === 'number' && ev.dayOfWeek >= 0 && ev.dayOfWeek <= 6
          ? ev.dayOfWeek
          : 1;

      fixedEvents.push({
        id: createId('cls'),
        dayOfWeek: dow,
        title: ev.title.trim(),
        subtitle: ev.subtitle?.trim() || undefined,
        startMinute,
        durationMinutes: Math.max(30, Math.min(600, durationMinutes)),
        category: ev.category === 'work' ? 'work' : 'school',
        effectiveFrom: detectedTermStartDate,
        effectiveUntil: detectedTermEndDate,
      });
    }
  }

  let roadmap: Roadmap | undefined;
  if (raw.roadmap && Array.isArray(raw.roadmap.milestones) && raw.roadmap.milestones.length > 0) {
    const milestones: Milestone[] = raw.roadmap.milestones.map((ms, idx) => {
      const lessons: LessonItem[] = (ms.lessons ?? [])
        .filter((l) => l && l.title)
        .map((l) => {
          const resources: LessonResource[] = [];
          if (Array.isArray(l.resources)) {
            for (const r of l.resources) {
              if (!r) continue;
              if (r.url || r.content || r.title) {
                resources.push({
                  id: createId('res'),
                  title: r.title?.trim() || r.url || 'Tài liệu học tập',
                  url: r.url?.trim() || undefined,
                  content: r.content?.trim() || undefined,
                  type:
                    r.type === 'video' || r.type === 'doc' || r.type === 'note' || r.type === 'file'
                      ? r.type
                      : detectResourceType(r.url),
                });
              }
            }
          }
          if (l.resourceUrl && !resources.some((r) => r.url === l.resourceUrl)) {
            resources.push({
              id: createId('res'),
              title: 'Đường dẫn bài học',
              url: l.resourceUrl,
              type: detectResourceType(l.resourceUrl),
            });
          }

          const prio: Priority =
            l.priority === 'high' || l.priority === 'low' ? l.priority : 'medium';

          return {
            id: createId('ls'),
            title: l.title!.trim(),
            notes: l.notes?.trim() || undefined,
            resourceUrl: resources[0]?.url,
            resources,
            estimatedMinutes: Math.max(15, Math.min(240, Number(l.estimatedMinutes) || 60)),
            priority: prio,
            completed: false,
          };
        });

      return {
        id: createId('ms'),
        title: ms.title?.trim() || `Giai đoạn ${idx + 1}`,
        description: ms.description?.trim() || undefined,
        dueDate: addDays(today, (idx + 1) * 14),
        collapsed: false,
        lessons,
      };
    });

    roadmap = {
      id: createId('rm'),
      title: raw.roadmap.title?.trim() || 'Lộ trình nhập từ bên ngoài',
      description:
        raw.roadmap.description?.trim() ||
        'Lộ trình được tổng hợp và sắp xếp tự động từ dữ liệu bên ngoài.',
      category: raw.roadmap.category?.trim() || 'Học tập',
      color: 'violet',
      targetDate: addDays(today, milestones.length * 14 + 7),
      createdAt: new Date().toISOString(),
      milestones,
    };
  }

  return {
    summary:
      raw.summary?.trim() ||
      `Đã trích xuất ${roadmap ? `1 lộ trình (${roadmap.milestones.length} giai đoạn)` : '0 lộ trình'} và ${fixedEvents.length} buổi lịch cố định.`,
    roadmap,
    fixedEvents,
    timelineBlocks: [],
    detectedTermStartDate,
    detectedTermEndDate,
    engine,
  };
}

export function tryParseExternalJson(rawText: string): ParsedImportBundle | null {
  const trimmed = rawText.trim();
  const jsonBlockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = jsonBlockMatch ? jsonBlockMatch[1].trim() : trimmed;
  if (!candidate.startsWith('{')) return null;

  try {
    const parsed = JSON.parse(candidate) as RawAiPayload;
    if (parsed.roadmap || Array.isArray(parsed.fixedEvents)) {
      return normalizeAiPayload(parsed, 'json');
    }
  } catch {
    return null;
  }
  return null;
}

export function parseRawTextOffline(
  rawText: string,
  intent: ImportIntent,
  customTitle?: string
): ParsedImportBundle {
  // 1. First check if user pasted valid JSON from ChatGPT / Gemini / Claude
  const directJson = tryParseExternalJson(rawText);
  if (directJson) return directJson;

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const fixedEvents: FixedWeeklyEvent[] = [];
  const milestones: Milestone[] = [];
  let currentMilestone: Milestone | null = null;
  let detectedTitle = customTitle?.trim() || '';

  const timeRangeRegex = /(\d{1,2})\s*[:hH]\s*(\d{2})?\s*(?:-|–|—|đến|to)\s*(\d{1,2})\s*[:hH]\s*(\d{2})?/;

  for (const line of lines) {
    const dow = parseDayOfWeekFromLine(line);
    const timeMatch = line.match(timeRangeRegex);

    // Check if line looks like a weekly schedule entry (Day + Time range)
    if (intent !== 'roadmap' && dow !== null && timeMatch) {
      const startMinute = parseTimeToken(timeMatch[1], timeMatch[2]);
      const endMinute = parseTimeToken(timeMatch[3], timeMatch[4]);
      const cleanedTitle = line
        .replace(timeRangeRegex, '')
        .replace(/(?:thứ\s*[2-7]|thu\s*[2-7]|chủ\s*nhật|chu\s*nhat|\bt[2-7]\b|\bcn\b)/gi, '')
        .replace(/^[\s\-–:|•*]+/, '')
        .replace(/[\s\-–:|]+$/, '')
        .trim();

      fixedEvents.push({
        id: createId('cls'),
        dayOfWeek: dow,
        title: cleanedTitle || 'Lịch học / Công việc cố định',
        startMinute,
        durationMinutes: Math.max(30, endMinute > startMinute ? endMinute - startMinute : 90),
        category: /(ca sáng|ca chiều|ca tối|đi làm|làm thêm|work|shift)/i.test(line)
          ? 'work'
          : 'school',
      });
      continue;
    }

    if (intent === 'schedule') continue;

    // Detect top-level title (# Title)
    if (/^#\s+/.test(line) && !detectedTitle) {
      detectedTitle = line.replace(/^#+\s+/, '').trim();
      continue;
    }

    // Detect milestone heading (## ..., Giai đoạn ..., Tuần ..., Chương ..., Phase ..., Module ...)
    const isMilestoneHeader =
      /^#{2,3}\s+/.test(line) ||
      /^(?:giai đoạn|tuần|chương|phần|module|phase|step|chặng)\s*\d*/i.test(line);

    if (isMilestoneHeader) {
      currentMilestone = {
        id: createId('ms'),
        title: line.replace(/^#+\s+/, '').replace(/[*_]/g, '').trim(),
        collapsed: false,
        lessons: [],
      };
      milestones.push(currentMilestone);
      continue;
    }

    // Otherwise treat line as a lesson (or attach URL to previous lesson if line is URL-only)
    const urls = extractUrls(line);
    const cleanText = line
      .replace(/^[-*•\d.)+\s]+/, '')
      .replace(/https?:\/\/[^\s)\]>,"']+/gi, '')
      .replace(/\(\s*\d+(?:[.,]\d+)?\s*(?:phút|phut|p|giờ|gio|h|min|mins?|hr|hours?)\s*\)/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (!cleanText && urls.length > 0 && currentMilestone && currentMilestone.lessons.length > 0) {
      const prevLesson = currentMilestone.lessons[currentMilestone.lessons.length - 1];
      const nextRes: LessonResource[] = [...(prevLesson.resources ?? [])];
      for (const u of urls) {
        nextRes.push({
          id: createId('res'),
          title: u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48),
          url: u,
          type: detectResourceType(u),
        });
      }
      prevLesson.resources = nextRes;
      if (!prevLesson.resourceUrl) prevLesson.resourceUrl = nextRes[0]?.url;
      continue;
    }

    if (cleanText.length < 3) continue;

    if (!currentMilestone) {
      currentMilestone = {
        id: createId('ms'),
        title: 'Giai đoạn 1: Nội dung học tập tổng hợp',
        collapsed: false,
        lessons: [],
      };
      milestones.push(currentMilestone);
    }

    const resources: LessonResource[] = urls.map((u) => ({
      id: createId('res'),
      title:
        detectResourceType(u) === 'video'
          ? 'Video bài học'
          : detectResourceType(u) === 'doc'
          ? 'Tài liệu tham khảo'
          : u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 45),
      url: u,
      type: detectResourceType(u),
    }));

    currentMilestone.lessons.push({
      id: createId('ls'),
      title: cleanText,
      estimatedMinutes: parseMinutesFromLine(line),
      priority: /(quan trọng|ưu tiên|high|gấp|thi|pe)/i.test(line) ? 'high' : 'medium',
      completed: false,
      resourceUrl: resources[0]?.url,
      resources,
    });
  }

  const validMilestones = milestones.filter((m) => m.lessons.length > 0);
  const today = getTodayKey();
  const roadmap: Roadmap | undefined =
    validMilestones.length > 0
      ? {
          id: createId('rm'),
          title: detectedTitle || 'Lộ trình tổng hợp từ ghi chú bên ngoài',
          description: 'Được phân tách tự động thành các giai đoạn, bài học và đường dẫn tài liệu.',
          category: 'Học tập',
          color: 'indigo',
          targetDate: addDays(today, validMilestones.length * 14 + 14),
          createdAt: new Date().toISOString(),
          milestones: validMilestones,
        }
      : undefined;

  const totalLessons = validMilestones.reduce((s, m) => s + m.lessons.length, 0);
  const totalLinks = validMilestones.reduce(
    (s, m) => s + m.lessons.reduce((ls, l) => ls + (l.resources?.length ?? 0), 0),
    0
  );
  const detectedDates = detectTermDatesFromText(rawText);
  const taggedEvents = fixedEvents.map((ev) => ({
    ...ev,
    effectiveFrom: ev.effectiveFrom ?? detectedDates.termStartDate,
    effectiveUntil: ev.effectiveUntil ?? detectedDates.termEndDate,
  }));

  return {
    summary: `Đã phân tích và tổng hợp thành ${
      roadmap ? `1 lộ trình (${validMilestones.length} giai đoạn, ${totalLessons} bài học, ${totalLinks} tài liệu/link)` : '0 lộ trình'
    } và ${taggedEvents.length} khung lịch cố định trong tuần.`,
    roadmap,
    fixedEvents: taggedEvents,
    timelineBlocks: [],
    detectedTermStartDate: detectedDates.termStartDate,
    detectedTermEndDate: detectedDates.termEndDate,
    engine: 'offline',
  };
}

export async function analyzeExternalInputWithAi(params: {
  text: string;
  imageBase64?: string;
  imageMimeType?: string;
  intent: ImportIntent;
  customTitle?: string;
  account: UserAccount;
  data: AppData;
}): Promise<{ bundle: ParsedImportBundle; fallbackNotice?: string }> {
  const { text, imageBase64, imageMimeType, intent, customTitle, data } = params;

  // 1. If text itself is already clean PathFlow JSON from an external AI (ChatGPT/Claude/Gemini web), parse immediately!
  if (!imageBase64 && text.trim()) {
    const direct = tryParseExternalJson(text);
    if (direct) {
      return { bundle: direct };
    }
  }

  const apiKey = data.aiSettings.geminiApiKey.trim();
  const serverStatus = await checkServerAiStatus();

  // 2. If neither server AI nor personal Gemini key is available:
  if (!serverStatus.configured && !apiKey) {
    if (imageBase64 && !text.trim()) {
      return {
        bundle: {
          summary:
            'Bạn đang ở chế độ Offline (chưa cấu hình Gemini Cloud hoặc Gemini API Key) nên hệ thống chưa tự đọc chữ từ ảnh được. Hãy gắn Gemini API Key miễn phí trong tab AI Cố vấn, HOẶC sao chép Prompt chuẩn sang ChatGPT/Gemini Web cùng bức ảnh rồi dán kết quả vào tab "Đẩy từ AI bên ngoài"!',
          fixedEvents: [],
          timelineBlocks: [],
          engine: 'offline',
        },
        fallbackNotice:
          'Cần cấu hình Gemini AI để đọc ảnh trực tiếp (hoặc dùng tab "Đẩy từ AI bên ngoài").',
      };
    }
    return {
      bundle: parseRawTextOffline(text, intent, customTitle),
    };
  }

  // 3. Call Google Gemini 3.8 Flash multimodal (preferring Vercel server proxy /api/ai)
  try {
    const intentGuide =
      intent === 'schedule'
        ? 'CHỈ trích xuất lịch cố định hằng tuần vào "fixedEvents", để "roadmap": null.'
        : intent === 'roadmap'
        ? 'CHỈ tóm gọn và tạo lộ trình học chi tiết vào "roadmap" (kèm mọi đường dẫn/tài liệu tìm thấy), để "fixedEvents": [].'
        : 'Trích xuất CẢ lịch cố định hằng tuần vào "fixedEvents" (nếu có thời khóa biểu/giờ giấc) VÀ tạo lộ trình học chi tiết theo các môn/chủ đề vào "roadmap" kèm đường dẫn/tài liệu.';

    const todayKey = getTodayKey();
    const promptText = `${intentGuide}
${customTitle ? `Tên mong muốn: ${customTitle}` : ''}
Hôm nay là ngày ${todayKey}. Nếu ảnh/văn bản có ghi ngày bắt đầu kỳ học (VD: 04/01) hoặc ngày kết thúc kỳ, BẮT BUỘC trích xuất chính xác vào "termStartDate" và "termEndDate" định dạng YYYY-MM-DD (nếu chỉ có ngày/tháng mà đã qua trong năm nay thì tính sang năm kế tiếp).

Trả về DUY NHẤT JSON hợp lệ (không bọc markdown) theo cấu trúc:
{
  "summary": "Tóm tắt ngắn gọn 2-3 câu bằng tiếng Việt",
  "termStartDate": "YYYY-MM-DD hoặc null",
  "termEndDate": "YYYY-MM-DD hoặc null",
  "roadmap": {
    "title": "Tên lộ trình",
    "description": "Mô tả ngắn",
    "category": "Chủ đề",
    "milestones": [
      {
        "title": "Giai đoạn 1: ...",
        "description": "...",
        "lessons": [
          {
            "title": "Tên bài học",
            "notes": "Ghi chú trọng tâm",
            "estimatedMinutes": 60,
            "priority": "high" | "medium" | "low",
            "resources": [
              { "title": "Tên tài liệu/video", "url": "https://...", "type": "video" | "doc" | "link" }
            ]
          }
        ]
      }
    ]
  },
  "fixedEvents": [
    {
      "dayOfWeek": 1,
      "title": "Tên môn / hoạt động",
      "subtitle": "Phòng học / GV",
      "startTime": "07:00",
      "endTime": "09:15",
      "category": "school" | "work"
    }
  ]
}
(Quy ước dayOfWeek: 0=Chủ nhật, 1=Thứ 2, 2=Thứ 3, 3=Thứ 4, 4=Thứ 5, 5=Thứ 6, 6=Thứ 7).

NỘI DUNG VĂN BẢN NGƯỜI DÙNG ĐƯA VÀO:
${text.trim() || '(Xem ảnh đính kèm)'}`;

    const systemInstruction =
      'Bạn là bộ máy trích xuất, tóm gọn và sắp xếp lịch học/lộ trình học cực kỳ chính xác của ứng dụng PathFlow AI. Luôn trả về JSON thuần hợp lệ.';
    const model = data.aiSettings.model || 'gemini-3.8-flash';

    let rawText = '';

    if (serverStatus.configured) {
      const serverRes = await callServerAi({
        action: 'analyze-import',
        model,
        systemInstruction,
        prompt: promptText,
        imageBase64,
        imageMimeType,
      });
      if (serverRes.ok) {
        rawText = serverRes.text;
      } else if (!apiKey) {
        throw new Error(serverRes.error);
      }
    }

    if (!rawText) {
      const client = new GoogleGenAI({ apiKey });
      const inputPayload =
        imageBase64 && imageMimeType
          ? [
              { type: 'text' as const, text: promptText },
              {
                type: 'image' as const,
                data: imageBase64,
                mime_type: imageMimeType,
              },
            ]
          : promptText;

      const interaction = await client.interactions.create({
        model,
        system_instruction: systemInstruction,
        input: inputPayload,
        store: false,
      });
      rawText = (interaction.output_text ?? '').trim();
    }
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as RawAiPayload;
    return {
      bundle: normalizeAiPayload(parsed, 'gemini'),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi kết nối Gemini API';
    const fallback = text.trim()
      ? parseRawTextOffline(text, intent, customTitle)
      : {
          summary: `Không thể gọi Gemini API (${msg}).`,
          fixedEvents: [],
          timelineBlocks: [],
          engine: 'offline' as const,
        };
    return {
      bundle: fallback,
      fallbackNotice: `Gemini API gặp lỗi (${msg}). Đã dùng bộ phân tích nội bộ.`,
    };
  }
}
