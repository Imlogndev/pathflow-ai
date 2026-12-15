import { GoogleGenAI } from '@google/genai';
import { AppData, LessonItem, LessonResourceType, Roadmap, UserAccount } from '../types';
import { callServerAi, checkServerAiStatus } from './serverAiClient';
import { getAiQuotaStatus } from '../utils/planLimits';

export interface RecommendedResource {
  title: string;
  url: string;
  type: LessonResourceType;
  reason: string;
}

const VERIFIED_TOPIC_PORTALS: {
  pattern: RegExp;
  items: RecommendedResource[];
}[] = [
  {
    pattern: /(react|next\.?js|frontend|ui|tailwind|css|html|javascript|js\b)/i,
    items: [
      {
        title: 'MDN Web Docs — Tài liệu chuẩn Web & JavaScript',
        url: 'https://developer.mozilla.org/en-US/docs/Web',
        type: 'doc',
        reason: 'Tài liệu gốc chuẩn xác nhất về HTML, CSS, JavaScript & Web API.',
      },
      {
        title: 'React Official Docs (Hướng dẫn tương tác)',
        url: 'https://react.dev/learn',
        type: 'doc',
        reason: 'Tài liệu chính thức từ đội ngũ React kèm bài tập thực hành ngay.',
      },
    ],
  },
  {
    pattern: /(typescript|ts\b|node\.?js|express|backend|rest api)/i,
    items: [
      {
        title: 'TypeScript Handbook chính thức',
        url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
        type: 'doc',
        reason: 'Hướng dẫn chuẩn từ Microsoft về kiểu dữ liệu, Generics và cấu trúc code.',
      },
      {
        title: 'Roadmap.sh — Bản đồ kiến thức lập trình thực chiến',
        url: 'https://roadmap.sh',
        type: 'link',
        reason: 'Tổng hợp tài liệu chuẩn theo từng chủ đề Backend, Frontend, DevOps.',
      },
    ],
  },
  {
    pattern: /(python|data|ai|machine learning|pandas|numpy|phân tích dữ liệu)/i,
    items: [
      {
        title: 'Python Official Tutorial & Docs',
        url: 'https://docs.python.org/3/tutorial/',
        type: 'doc',
        reason: 'Tài liệu chuẩn Python nền tảng từ cơ bản đến thư viện chuẩn.',
      },
      {
        title: 'Kaggle Learn — Khóa thực hành Data & AI miễn phí',
        url: 'https://www.kaggle.com/learn',
        type: 'link',
        reason: 'Học nhanh qua notebook thực hành trực tiếp trên trình duyệt.',
      },
    ],
  },
  {
    pattern: /(java|servlet|spring|oop|hướng đối tượng)/i,
    items: [
      {
        title: 'Dev.java — Tài liệu Java chính thức từ Oracle',
        url: 'https://dev.java/learn/',
        type: 'doc',
        reason: 'Hướng dẫn hiện đại, rõ ràng về OOP, Collections và Java chuẩn.',
      },
    ],
  },
  {
    pattern: /(algorithm|thuật toán|cấu trúc dữ liệu|tree|graph|linked list|dsa|sorting)/i,
    items: [
      {
        title: 'VisuAlgo — Mô phỏng trực quan Cấu trúc dữ liệu & Thuật toán',
        url: 'https://visualgo.net/en',
        type: 'link',
        reason: 'Xem từng bước chạy của LinkedList, Tree, Graph và Sorting trực quan.',
      },
      {
        title: 'GeeksforGeeks — Tổng hợp DSA & bài tập thực hành',
        url: 'https://www.geeksforgeeks.org/dsa-tutorial-learn-data-structures-and-algorithms/',
        type: 'doc',
        reason: 'Giải thích rõ độ phức tạp thời gian & mã mẫu nhiều ngôn ngữ.',
      },
    ],
  },
  {
    pattern: /(sql|database|postgres|mysql|cơ sở dữ liệu|schema)/i,
    items: [
      {
        title: 'PostgreSQL Tutorial — Thực hành SQL chuẩn hóa',
        url: 'https://www.postgresqltutorial.com/',
        type: 'doc',
        reason: 'Hướng dẫn dễ hiểu từ SELECT, JOIN đến Index và tối ưu truy vấn.',
      },
    ],
  },
  {
    pattern: /(ielts|toeic|english|tiếng anh|speaking|writing|listening|reading)/i,
    items: [
      {
        title: 'Cambridge Dictionary — Tra từ, phát âm & collocation chuẩn',
        url: 'https://dictionary.cambridge.org/',
        type: 'link',
        reason: 'Tra nghĩa chuẩn học thuật kèm phát âm Anh–Anh / Anh–Mỹ.',
      },
      {
        title: 'British Council LearnEnglish — Tài liệu luyện 4 kỹ năng',
        url: 'https://learnenglish.britishcouncil.org/',
        type: 'doc',
        reason: 'Bài luyện nghe, đọc, ngữ pháp phân cấp rõ từ A2 đến C1.',
      },
    ],
  },
  {
    pattern: /(nhật|japanese|kanji|hiragana|jlpt)/i,
    items: [
      {
        title: 'Tofugu — Học Hiragana, Katakana & Kanji trực quan',
        url: 'https://www.tofugu.com/learn-japanese/',
        type: 'doc',
        reason: 'Lộ trình học tiếng Nhật bằng ghi nhớ hình ảnh & Spaced Repetition.',
      },
      {
        title: 'Jisho.org — Từ điển tiếng Nhật & nét viết Kanji',
        url: 'https://jisho.org/',
        type: 'link',
        reason: 'Tra từ vựng, bộ thủ Kanji và câu ví dụ cực nhanh.',
      },
    ],
  },
  {
    pattern: /(design|ui\/ux|figma|thiết kế|marketing|kinh doanh|tài chính|kế toán|quản trị)/i,
    items: [
      {
        title: 'Coursera — Tài liệu & Khóa học từ các ĐH hàng đầu',
        url: 'https://www.coursera.org/',
        type: 'link',
        reason: 'Nguồn bài giảng đại học chuẩn quốc tế về kinh doanh, thiết kế & quản trị.',
      },
      {
        title: 'Khan Academy — Nền tảng kiến thức Toán, Kinh tế & Khoa học miễn phí',
        url: 'https://www.khanacademy.org/',
        type: 'video',
        reason: 'Video giải thích từng bước trực quan kèm bài tập tự kiểm tra.',
      },
    ],
  },
];

export function buildSmartOfflineRecommendations(
  lesson: LessonItem,
  roadmap: Roadmap
): RecommendedResource[] {
  const queryBase = `${lesson.title} ${roadmap.category}`.trim();
  const encodedLesson = encodeURIComponent(lesson.title.trim());
  const encodedFull = encodeURIComponent(`${lesson.title} tutorial giải thích dễ hiểu`);
  const encodedScholar = encodeURIComponent(queryBase);

  const results: RecommendedResource[] = [
    {
      title: `Video YouTube hướng dẫn: ${lesson.title}`,
      url: `https://www.youtube.com/results?search_query=${encodedFull}`,
      type: 'video',
      reason: 'Tìm nhanh bài giảng video dễ hiểu & ví dụ thực hành trực quan trên YouTube.',
    },
    {
      title: `Video thực hành & bài tập: ${lesson.title}`,
      url: `https://www.youtube.com/results?search_query=${encodedLesson}+practice+examples`,
      type: 'video',
      reason: 'Tổng hợp video chữa bài tập & ứng dụng thực tế để luyện Active Recall.',
    },
  ];

  // Match verified portals
  const haystack = `${lesson.title} ${roadmap.title} ${roadmap.category}`;
  for (const portal of VERIFIED_TOPIC_PORTALS) {
    if (portal.pattern.test(haystack)) {
      for (const item of portal.items) {
        if (!results.some((r) => r.url === item.url)) {
          results.push(item);
        }
      }
    }
  }

  // Always include academic/reference search portal
  results.push({
    title: `Tài liệu & Nghiên cứu học thuật: ${lesson.title}`,
    url: `https://scholar.google.com/scholar?q=${encodedScholar}`,
    type: 'doc',
    reason: 'Tra cứu giáo trình, bài báo và tài liệu chuyên sâu trên Google Scholar.',
  });

  return results.slice(0, 5);
}

export async function recommendResourcesWithAi(params: {
  lesson: LessonItem;
  roadmap: Roadmap;
  account: UserAccount;
  data: AppData;
}): Promise<{
  items: RecommendedResource[];
  engine: 'gemini' | 'offline';
  quotaExceeded?: boolean;
}> {
  const { lesson, roadmap, account, data } = params;
  const fallback = buildSmartOfflineRecommendations(lesson, roadmap);

  const apiKey = data.aiSettings.geminiApiKey.trim();
  const quota = getAiQuotaStatus(account, data);
  const serverStatus = await checkServerAiStatus();

  if (!serverStatus.configured && !apiKey) {
    return { items: fallback, engine: 'offline' };
  }

  if (serverStatus.configured && !quota.canUseServerAi && !apiKey) {
    return { items: fallback, engine: 'offline', quotaExceeded: true };
  }

  const systemInstruction =
    'Bạn là trợ lý đề xuất tài liệu và video học tập đáng tin cậy. CHỈ trả về JSON hợp lệ (không bọc markdown ```json): {"items": [{"title": string, "url": string, "type": "video"|"doc"|"link", "reason": string}]}. QUY TẮC BẮT BUỘC VỀ LINK: KHÔNG BAO GIỜ bịa ID video YouTube giả (youtube.com/watch?v=...). Đối với video YouTube, LUÔN dùng link tìm kiếm chính xác dạng "https://www.youtube.com/results?search_query=tu+khoa+chinh+xac" với từ khóa tối ưu nhất! Đối với tài liệu, chỉ dùng trang chủ/tài liệu gốc uy tín (developer.mozilla.org, react.dev, docs.python.org, khanacademy.org, visualgo.net, coursera.org, scholar.google.com, dictionary.cambridge.org...). Đề xuất 4–5 mục thực sự hữu ích bằng tiếng Việt.';

  const prompt = `Đề xuất 4–5 link video học và tài liệu học chất lượng cho bài học:
- Bài học: "${lesson.title}"
- Thuộc lộ trình: "${roadmap.title}" (${roadmap.category})
- Ghi chú: ${lesson.notes || 'Không có'}
- Chuẩn đào tạo/mục tiêu người dùng: ${data.profile.schoolName || ''} ${data.profile.syllabusStandard || ''}`;

  const model = data.aiSettings.model || 'gemini-3.8-flash';
  let rawText = '';

  try {
    if (serverStatus.configured && quota.canUseServerAi) {
      const res = await callServerAi({
        action: 'coach',
        model,
        systemInstruction,
        prompt,
      });
      if (res.ok) rawText = res.text;
      else if (res.quotaExceeded) {
        return { items: fallback, engine: 'offline', quotaExceeded: true };
      }
    }

    if (!rawText && apiKey) {
      const client = new GoogleGenAI({ apiKey });
      const interaction = await client.interactions.create({
        model,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
      });
      rawText = (interaction.output_text ?? '').trim();
    }

    if (!rawText) return { items: fallback, engine: 'offline' };

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as {
      items?: { title?: string; url?: string; type?: string; reason?: string }[];
    };

    const valid = (parsed.items ?? [])
      .filter((it) => it && it.title && it.url && /^https?:\/\//i.test(it.url))
      .slice(0, 5)
      .map((it) => ({
        title: it.title!.trim(),
        url: it.url!.trim(),
        type: (it.type === 'video' || it.type === 'doc' ? it.type : 'link') as LessonResourceType,
        reason: it.reason?.trim() || 'Tài liệu gợi ý sát nội dung bài học.',
      }));

    if (valid.length === 0) return { items: fallback, engine: 'offline' };
    return { items: valid, engine: 'gemini' };
  } catch {
    return { items: fallback, engine: 'offline' };
  }
}
