import {
  ActiveRecallCard,
  DifficultyLevel,
  LessonItem,
  Milestone,
  PracticeExerciseSet,
  Roadmap,
} from '../types';
import { addDays, createId, getTodayKey } from './date';

export interface UploadedCourseDocument {
  fileName: string;
  text: string;
  pageCount?: number;
}

function cleanFileTitle(fileName: string): string {
  return fileName
    .replace(/\.(pdf|txt|md|docx?|pptx?)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractKeySentences(text: string): string[] {
  return text
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 28 && s.length <= 240);
}

function extractHeadingsOrTopics(text: string, fallbackTitle: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const headings: string[] = [];
  for (const line of lines) {
    if (
      /^(chương|bài|phần|module|chapter|unit|lesson|section|#+|\d+\.)\s+/i.test(line) &&
      line.length >= 8 &&
      line.length <= 100
    ) {
      const cleaned = line.replace(/^#+\s*/, '').trim();
      if (!headings.includes(cleaned)) headings.push(cleaned);
    }
    if (headings.length >= 4) break;
  }

  if (headings.length === 0) {
    return [
      `Tổng quan & khái niệm cốt lõi: ${fallbackTitle}`,
      `Thực hành áp dụng & tự kiểm tra: ${fallbackTitle}`,
    ];
  }
  return headings;
}

function synthesizeCardsFromText(topic: string, text: string): ActiveRecallCard[] {
  const sentences = extractKeySentences(text);
  const cards: ActiveRecallCard[] = [];

  if (sentences.length > 0) {
    cards.push({
      id: createId('rc'),
      question: `Ý cốt lõi quan trọng nhất của "${topic}" là gì?`,
      answer: sentences.slice(0, 2).join(' '),
    });
  }
  if (sentences.length > 2) {
    cards.push({
      id: createId('rc'),
      question: `Hãy tóm tắt cách áp dụng hoặc ví dụ thực tế liên quan đến "${topic}"?`,
      answer: sentences.slice(2, 4).join(' '),
    });
  }
  if (cards.length === 0) {
    cards.push({
      id: createId('rc'),
      question: `Trình bày lại 3 điểm chính bạn vừa đọc trong "${topic}" (không nhìn tài liệu)?`,
      answer: `Ôn lại ghi chú và tóm tắt nội dung cốt lõi của phần ${topic} bằng lời của chính bạn.`,
    });
  }
  return cards;
}

function synthesizePracticeSet(topic: string, text: string): PracticeExerciseSet {
  const sentences = extractKeySentences(text);
  const mainFact =
    sentences[0] ||
    `Nắm vững khái niệm trọng tâm và quy trình vận dụng của chủ đề ${topic}.`;
  const secondFact =
    sentences[1] ||
    `Kết hợp Active Recall và giải thích lại bằng ngôn ngữ riêng để ghi nhớ sâu.`;

  return {
    id: createId('pset'),
    title: `Bộ bài tập tự kiểm tra · ${topic}`,
    generatedAt: new Date().toISOString(),
    mcqs: [
      {
        id: createId('mcq'),
        question: `Theo tài liệu "${topic}", nhận định nào sau đây phản ánh đúng trọng tâm bài học?`,
        options: [
          mainFact.slice(0, 140),
          'Chỉ cần đọc lướt một lần mà không cần hệ thống hóa hay ôn tập lại.',
          'Bỏ qua phần nền tảng lý thuyết và học thuộc lòng rời rạc.',
          'Không cần liên hệ với các bài học trước hoặc bài tập thực hành.',
        ],
        correctIndex: 0,
        explanation: `Nội dung tài liệu nhấn mạnh: ${mainFact}`,
      },
      {
        id: createId('mcq'),
        question: `Để làm chủ nội dung "${topic}" bền vững cho bài kiểm tra/dự án, bước tiếp theo hiệu quả nhất là gì?`,
        options: [
          'Đọc đi đọc lại toàn bộ slide nhiều lần liên tục trong 1 buổi.',
          'Gấp tài liệu lại, tự nhắc lại ý chính (Active Recall) và ôn lại sau 24 giờ.',
          'Chờ đến sát ngày cuối mới xem lại toàn bộ tài liệu một lượt.',
          'Chỉ gạch chân bằng bút highlight mà không tự giải bài tập.',
        ],
        correctIndex: 1,
        explanation: `Testing Effect & Spaced Repetition giúp nhân đôi khả năng nhớ dài hạn. Ghi nhớ thêm: ${secondFact}`,
      },
    ],
    written: [
      {
        id: createId('wr'),
        prompt: `Hãy tóm tắt lại nội dung cốt lõi của "${topic}" trong 3–5 gạch đầu dòng bằng lời văn của riêng bạn (không mở tài liệu) và nêu 1 ví dụ áp dụng.`,
        sampleSolution: `${mainFact}\n${secondFact}`,
        difficulty: 'medium',
      },
    ],
  };
}

/**
 * Deterministic multi-document course synthesizer:
 * Converts 1..N uploaded PDF/Markdown/Text slides into a complete Roadmap with
 * Milestones, Lessons, attached excerpt Resources, starter SM-2 Flashcards, and Practice Quiz.
 */
export function buildRoadmapFromDocuments(
  docs: UploadedCourseDocument[],
  options: {
    courseTitle: string;
    category?: string;
    difficulty?: DifficultyLevel;
    targetDate?: string;
  }
): {
  roadmap: Roadmap;
  stats: {
    filesProcessed: number;
    milestonesCount: number;
    lessonsCount: number;
    flashcardsCount: number;
    questionsCount: number;
  };
} {
  const today = getTodayKey();
  const safeDocs = docs.filter((d) => d.fileName.trim().length > 0);
  const difficulty = options.difficulty ?? 'medium';
  const baseMinutes = difficulty === 'hard' ? 90 : difficulty === 'easy' ? 45 : 60;

  let lessonsCount = 0;
  let flashcardsCount = 0;
  let questionsCount = 0;

  const milestones: Milestone[] = safeDocs.map((doc, idx) => {
    const cleanTitle = cleanFileTitle(doc.fileName) || `Tài liệu ${idx + 1}`;
    const topics = extractHeadingsOrTopics(doc.text, cleanTitle);
    const snippet = doc.text.trim().slice(0, 6000);

    const lessons: LessonItem[] = topics.map((topic, tIdx) => {
      const cards = synthesizeCardsFromText(topic, doc.text);
      const practiceSet = synthesizePracticeSet(topic, doc.text);
      lessonsCount += 1;
      flashcardsCount += cards.length;
      questionsCount += practiceSet.mcqs.length + practiceSet.written.length;

      return {
        id: createId('ls'),
        title: topic,
        notes: `Tổng hợp từ file "${doc.fileName}"${
          doc.pageCount ? ` (${doc.pageCount} trang)` : ''
        }. Gấp tài liệu 15p cuối để tự kiểm tra bằng Flashcard & Quiz đính kèm.`,
        estimatedMinutes: baseMinutes,
        priority: tIdx === 0 ? 'high' : 'medium',
        completed: false,
        resources:
          tIdx === 0 && snippet
            ? [
                {
                  id: createId('res'),
                  title: `Nội dung trích xuất · ${doc.fileName}`,
                  type: 'doc',
                  fileName: doc.fileName,
                  content: snippet,
                },
              ]
            : [],
        recallCards: cards,
        practiceSet,
      };
    });

    return {
      id: createId('ms'),
      title: `Phần ${idx + 1}: ${cleanTitle}`,
      description: doc.pageCount
        ? `Trích xuất từ ${doc.fileName} (${doc.pageCount} trang) · Kèm Flashcard SM-2 & Bài tập.`
        : `Trích xuất từ ${doc.fileName} · Kèm Flashcard SM-2 & Bài tập.`,
      dueDate: addDays(today, (idx + 1) * 7),
      collapsed: false,
      lessons,
    };
  });

  const roadmap: Roadmap = {
    id: createId('rm'),
    title: options.courseTitle.trim() || `Lộ trình từ ${safeDocs.length} tài liệu`,
    description: `Lộ trình tự động tổng hợp từ ${safeDocs.length} file tài liệu/slide, tích hợp sẵn ${flashcardsCount} thẻ Flashcard SM-2 và ${questionsCount} câu hỏi tự kiểm tra.`,
    category: options.category?.trim() || 'Học tập',
    color: difficulty === 'hard' ? 'indigo' : difficulty === 'easy' ? 'emerald' : 'violet',
    difficulty,
    priority: difficulty === 'hard' ? 'high' : 'medium',
    targetDate: options.targetDate || addDays(today, Math.max(21, safeDocs.length * 10)),
    createdAt: new Date().toISOString(),
    milestones,
  };

  return {
    roadmap,
    stats: {
      filesProcessed: safeDocs.length,
      milestonesCount: milestones.length,
      lessonsCount,
      flashcardsCount,
      questionsCount,
    },
  };
}
