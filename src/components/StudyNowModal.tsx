import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
  Plus,
  Trash2,
  Video,
  FileText,
  Link as LinkIcon,
  StickyNote,
  Upload,
  BookOpen,
  Loader2,
  Brain,
  Sparkles,
  Eye,
  EyeOff,
  Download,
  ClipboardCheck,
} from 'lucide-react';
import {
  AppData,
  LessonItem,
  LessonResource,
  LessonResourceType,
  Roadmap,
  UserAccount,
} from '../types';
import { ACTIVE_RECALL_CHECKLIST } from '../data/scienceMethods';
import {
  generateActiveRecallCardsWithAi,
  generatePracticeExercisesWithAi,
} from '../services/aiService';
import {
  exportFlashcardsCsv,
  exportFlashcardsDocument,
  exportPracticeExerciseDocument,
} from '../utils/studyFileExport';
import { extractTextFromPdfFile } from '../utils/pdfExtractor';
import {
  notifyFocusCompleteBrowser,
  playFocusCompleteChime,
} from '../utils/sound';
import {
  RecommendedResource,
  recommendResourcesWithAi,
} from '../services/resourceRecommender';
import { createId, formatDurationVi } from '../utils/date';
import {
  detectResourceType,
  extractYouTubeEmbedUrl,
} from '../services/importService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { uploadStudyFileToCloud } from '../services/cloudService';
import { Modal } from './Modal';

interface StudyNowModalProps {
  open: boolean;
  userId: string;
  account?: UserAccount;
  appData?: AppData;
  roadmap: Roadmap | null;
  milestoneId: string | null;
  lesson: LessonItem | null;
  onClose: () => void;
  onUpdateLesson: (
    roadmapId: string,
    milestoneId: string,
    updatedLesson: LessonItem
  ) => void;
  onToggleComplete: (
    roadmapId: string,
    milestoneId: string,
    lessonId: string
  ) => void;
  onAiUsed?: () => void;
  onOpenUpgrade?: () => void;
  onQuizCompleted?: (correct: number, total: number, lessonTitle: string) => void;
  onFocusSessionCompleted?: (minutes: number, lessonTitle: string) => void;
}

function getAllResources(lesson: LessonItem): LessonResource[] {
  const list = [...(lesson.resources ?? [])];
  if (lesson.resourceUrl && !list.some((r) => r.url === lesson.resourceUrl)) {
    list.unshift({
      id: 'legacy_url',
      title: 'Đường dẫn tài liệu chính',
      url: lesson.resourceUrl,
      type: detectResourceType(lesson.resourceUrl),
    });
  }
  return list;
}

export const StudyNowModal: React.FC<StudyNowModalProps> = ({
  open,
  userId,
  account,
  appData,
  roadmap,
  milestoneId,
  lesson,
  onClose,
  onUpdateLesson,
  onToggleComplete,
  onAiUsed,
  onOpenUpgrade,
  onQuizCompleted,
  onFocusSessionCompleted,
}) => {
  // Study timer state
  const [durationMins, setDurationMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Selected resource for inline preview (YouTube / note / file)
  const [activeResourceId, setActiveResourceId] = useState<string | null>(null);

  // Notes editing & Active Recall science checklist + AI Flashcards
  const [notesDraft, setNotesDraft] = useState('');
  const [recallChecked, setRecallChecked] = useState<Record<string, boolean>>({});
  const [generatingCards, setGeneratingCards] = useState(false);
  const [cardNotice, setCardNotice] = useState('');
  const [revealedCardIds, setRevealedCardIds] = useState<Record<string, boolean>>({});
  const [recs, setRecs] = useState<RecommendedResource[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Practice Exercises & Interactive Quiz state
  const [generatingPractice, setGeneratingPractice] = useState(false);
  const [practiceNotice, setPracticeNotice] = useState('');
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [revealedWrittenIds, setRevealedWrittenIds] = useState<Record<string, boolean>>({});

  // Quick add resource form
  const [addingRes, setAddingRes] = useState(false);
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resNoteContent, setResNoteContent] = useState('');
  const [resKind, setResKind] = useState<'url' | 'note'>('url');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!lesson || !open) return;
    const defaultMin = Math.min(60, Math.max(15, lesson.estimatedMinutes || 25));
    setDurationMins(defaultMin);
    setSecondsLeft(defaultMin * 60);
    setRunning(false);
    setNotesDraft(lesson.notes ?? '');
    setRecallChecked({});
    setRevealedCardIds({});
    setCardNotice('');
    setRecs([]);
    setPracticeNotice('');
    setMcqAnswers({});
    setQuizSubmitted(false);
    setRevealedWrittenIds({});
    const all = getAllResources(lesson);
    setActiveResourceId(all[0]?.id ?? null);
    setAddingRes(false);
  }, [lesson?.id, open]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playFocusCompleteChime();
          if (lesson) {
            notifyFocusCompleteBrowser(lesson.title, durationMins);
            if (onFocusSessionCompleted) {
              onFocusSessionCompleted(durationMins, lesson.title);
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, durationMins, lesson, onFocusSessionCompleted]);

  if (!open || !roadmap || !milestoneId || !lesson) return null;

  const resources = getAllResources(lesson);
  const activeResource =
    resources.find((r) => r.id === activeResourceId) ?? resources[0] ?? null;
  const ytEmbedUrl = extractYouTubeEmbedUrl(activeResource?.url);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const commitLessonUpdate = (patch: Partial<LessonItem>) => {
    onUpdateLesson(roadmap.id, milestoneId, {
      ...lesson,
      ...patch,
    });
  };

  const handleSaveNotes = () => {
    if (notesDraft.trim() !== (lesson.notes ?? '')) {
      commitLessonUpdate({ notes: notesDraft.trim() || undefined });
    }
  };

  const handleGenerateRecallCards = async () => {
    if (!account || !appData || generatingCards) return;
    handleSaveNotes();
    setGeneratingCards(true);
    setCardNotice('');
    try {
      const res = await generateActiveRecallCardsWithAi({
        lesson: { ...lesson, notes: notesDraft.trim() || lesson.notes },
        roadmap,
        account,
        data: appData,
      });
      // Auto-save snapshot note in lesson resources so Spaced Repetition & Library always have it
      const existingRes = getAllResources(lesson).filter(
        (r) => r.id !== 'legacy_url' && r.id !== `auto_flashcards_${lesson.id}`
      );
      const flashcardDoc: LessonResource = {
        id: `auto_flashcards_${lesson.id}`,
        title: `Bộ ${res.cards.length} Flashcard lý thuyết (${lesson.title.slice(0, 32)})`,
        type: 'note',
        content: res.cards
          .map((c, idx) => `Q${idx + 1}: ${c.question}\nĐáp án: ${c.answer}`)
          .join('\n\n'),
      };
      commitLessonUpdate({
        recallCards: res.cards,
        resources: [...existingRes, flashcardDoc],
      });
      setRevealedCardIds({});
      if (res.engine === 'gemini' && onAiUsed) onAiUsed();
      if (res.fallbackNotice) setCardNotice(res.fallbackNotice);
      if (res.quotaExceeded && onOpenUpgrade) {
        setCardNotice(res.fallbackNotice || 'Hết lượt AI miễn phí hôm nay.');
      }
    } finally {
      setGeneratingCards(false);
    }
  };

  const handleGeneratePractice = async () => {
    if (!account || !appData || generatingPractice) return;
    handleSaveNotes();
    setGeneratingPractice(true);
    setPracticeNotice('');
    try {
      const res = await generatePracticeExercisesWithAi({
        lesson: { ...lesson, notes: notesDraft.trim() || lesson.notes },
        roadmap,
        account,
        data: appData,
      });
      const existingRes = getAllResources(lesson).filter(
        (r) => r.id !== 'legacy_url' && r.id !== `auto_practice_${lesson.id}`
      );
      const letters = ['A', 'B', 'C', 'D'];
      const practiceText = [
        ...res.practiceSet.mcqs.map(
          (m, idx) =>
            `Câu ${idx + 1}: ${m.question}\n${m.options
              .map((o, oi) => `  ${letters[oi]}. ${o}`)
              .join('\n')}\n=> Đáp án ${letters[m.correctIndex]}: ${m.explanation}`
        ),
        ...res.practiceSet.written.map(
          (w, idx) => `Bài tự luận ${idx + 1}: ${w.prompt}\n=> Gợi ý giải: ${w.sampleSolution}`
        ),
      ].join('\n\n');

      const practiceDoc: LessonResource = {
        id: `auto_practice_${lesson.id}`,
        title: `Bộ Bài tập ôn tập (${res.practiceSet.mcqs.length} TN + ${res.practiceSet.written.length} TL)`,
        type: 'note',
        content: practiceText,
      };
      commitLessonUpdate({
        practiceSet: res.practiceSet,
        resources: [...existingRes, practiceDoc],
      });
      setMcqAnswers({});
      setQuizSubmitted(false);
      setRevealedWrittenIds({});
      if (res.engine === 'gemini' && onAiUsed) onAiUsed();
      if (res.fallbackNotice) setPracticeNotice(res.fallbackNotice);
    } finally {
      setGeneratingPractice(false);
    }
  };

  const handleSubmitQuiz = () => {
    const set = lesson.practiceSet;
    if (!set || set.mcqs.length === 0 || quizSubmitted) return;
    const correct = set.mcqs.filter((m) => mcqAnswers[m.id] === m.correctIndex).length;
    setQuizSubmitted(true);
    if (onQuizCompleted) {
      onQuizCompleted(correct, set.mcqs.length, lesson.title);
    }
  };

  const handleRecommendResources = async () => {
    if (!account || !appData || loadingRecs) return;
    setLoadingRecs(true);
    try {
      const res = await recommendResourcesWithAi({
        lesson,
        roadmap,
        account,
        data: appData,
      });
      setRecs(res.items);
      if (res.engine === 'gemini' && onAiUsed) onAiUsed();
    } finally {
      setLoadingRecs(false);
    }
  };

  const handleAttachRecommended = (item: RecommendedResource) => {
    const current = getAllResources(lesson).filter((r) => r.id !== 'legacy_url');
    if (current.some((r) => r.url === item.url)) return;
    const newRes: LessonResource = {
      id: createId('res'),
      title: item.title,
      url: item.url,
      type: item.type,
    };
    const nextList = [...current, newRes];
    commitLessonUpdate({
      resources: nextList,
      resourceUrl: lesson.resourceUrl || newRes.url,
    });
    setActiveResourceId(newRes.id);
  };

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    const current = getAllResources(lesson).filter((r) => r.id !== 'legacy_url');
    if (resKind === 'url') {
      if (!resUrl.trim()) return;
      const newRes: LessonResource = {
        id: createId('res'),
        title: resTitle.trim() || resUrl.replace(/^https?:\/\/(www\.)?/, '').slice(0, 42),
        url: resUrl.trim(),
        type: detectResourceType(resUrl.trim()),
      };
      const nextList = [...current, newRes];
      commitLessonUpdate({
        resources: nextList,
        resourceUrl: nextList[0]?.url,
      });
      setActiveResourceId(newRes.id);
    } else {
      if (!resNoteContent.trim()) return;
      const newRes: LessonResource = {
        id: createId('res'),
        title: resTitle.trim() || 'Tài liệu ghi chú nhanh',
        content: resNoteContent.trim(),
        type: 'note',
      };
      const nextList = [...current, newRes];
      commitLessonUpdate({ resources: nextList });
      setActiveResourceId(newRes.id);
    }
    setResTitle('');
    setResUrl('');
    setResNoteContent('');
    setAddingRes(false);
  };

  const handleUploadLocalFile = async (file: File) => {
    setUploadError('');
    const current = getAllResources(lesson).filter((r) => r.id !== 'legacy_url');

    // Extract text directly from PDF slides/documents in browser so AI Flashcards & Exercises read the PDF!
    let extractedPdfContent: string | undefined;
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      setUploadingFile(true);
      try {
        const extracted = await extractTextFromPdfFile(file);
        if (extracted.text.trim()) {
          extractedPdfContent = extracted.text;
        }
      } catch {
        // Fallback smoothly if scanned/image-only PDF
      }
    }

    // In Cloud mode (Supabase Storage), upload PDFs / images / docs permanently!
    if (isSupabaseConfigured) {
      setUploadingFile(true);
      try {
        const uploaded = await uploadStudyFileToCloud(userId, file);
        if (uploaded) {
          const newRes: LessonResource = {
            id: createId('res'),
            title: extractedPdfContent
              ? `${uploaded.fileName} (AI đã đọc nội dung PDF)`
              : uploaded.fileName,
            fileName: uploaded.fileName,
            url: uploaded.url,
            content: extractedPdfContent,
            type: detectResourceType(uploaded.url, uploaded.fileName),
          };
          commitLessonUpdate({
            resources: [...current, newRes],
            resourceUrl: lesson.resourceUrl || uploaded.url,
          });
          setActiveResourceId(newRes.id);
          return;
        }
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Lỗi tải file lên Cloud');
        return;
      } finally {
        setUploadingFile(false);
      }
    }
    setUploadingFile(false);

    if (isPdf && extractedPdfContent) {
      const objUrl = URL.createObjectURL(file);
      const newRes: LessonResource = {
        id: createId('res'),
        title: `${file.name} (AI đã đọc nội dung PDF)`,
        fileName: file.name,
        url: objUrl,
        content: extractedPdfContent,
        type: 'doc',
      };
      commitLessonUpdate({ resources: [...current, newRes] });
      setActiveResourceId(newRes.id);
      return;
    }

    if (file.type.startsWith('text/') || /\.(md|txt|json|js|ts|java|sql|py|html|css)$/i.test(file.name)) {
      const text = await file.text();
      const newRes: LessonResource = {
        id: createId('res'),
        title: file.name,
        fileName: file.name,
        content: text.slice(0, 40000),
        type: 'file',
      };
      commitLessonUpdate({ resources: [...current, newRes] });
      setActiveResourceId(newRes.id);
      return;
    }

    if (file.type.startsWith('image/') && file.size <= 1.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        const newRes: LessonResource = {
          id: createId('res'),
          title: file.name,
          fileName: file.name,
          url: String(reader.result ?? ''),
          type: 'file',
        };
        commitLessonUpdate({ resources: [...current, newRes] });
        setActiveResourceId(newRes.id);
      };
      reader.readAsDataURL(file);
      return;
    }

    // For larger PDFs/files, store metadata + temporary object URL
    const objUrl = URL.createObjectURL(file);
    const newRes: LessonResource = {
      id: createId('res'),
      title: file.name,
      fileName: file.name,
      url: objUrl,
      type: detectResourceType(undefined, file.name),
    };
    commitLessonUpdate({ resources: [...current, newRes] });
    setActiveResourceId(newRes.id);
  };

  const handleDeleteResource = (resId: string) => {
    const nextList = getAllResources(lesson).filter(
      (r) => r.id !== resId && r.id !== 'legacy_url'
    );
    commitLessonUpdate({
      resources: nextList,
      resourceUrl: nextList.find((r) => r.url)?.url,
    });
    if (activeResourceId === resId) {
      setActiveResourceId(nextList[0]?.id ?? null);
    }
  };

  const renderResIcon = (type: LessonResourceType) => {
    if (type === 'video') return <Video className="w-3.5 h-3.5 text-rose-500 shrink-0" />;
    if (type === 'doc') return <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
    if (type === 'note' || type === 'file')
      return <StickyNote className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
    return <LinkIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
  };

  return (
    <Modal
      open={open}
      title={`Học ngay: ${lesson.title}`}
      subtitle={`Thuộc lộ trình "${roadmap.title}" · Ước tính ${formatDurationVi(lesson.estimatedMinutes)}`}
      onClose={() => {
        handleSaveNotes();
        onClose();
      }}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Top Focus Timer Bar */}
        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              {mm}:{ss}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{running ? 'Tạm dừng' : 'Bắt đầu học'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(durationMins * 60);
                }}
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                title="Đặt lại bộ đếm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { m: 25, label: '25p Pomodoro' },
              { m: 50, label: '50p Deep' },
              { m: 90, label: '90p Ultradian' },
            ].map((preset) => (
              <button
                key={preset.m}
                type="button"
                onClick={() => {
                  setDurationMins(preset.m);
                  setSecondsLeft(preset.m * 60);
                  setRunning(false);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border ${
                  durationMins === preset.m
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {preset.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => onToggleComplete(roadmap.id, milestoneId, lesson.id)}
              className={`ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                lesson.completed
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/70'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{lesson.completed ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}</span>
            </button>
          </div>
        </div>

        {/* Main 2-column Study Room: Resource List + Viewer & Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Resource list + quick add */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Tài liệu &amp; Đường dẫn ({resources.length})
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={uploadingFile}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60"
                  title={
                    isSupabaseConfigured
                      ? 'Tải PDF / ảnh / tài liệu lên Supabase Cloud (tối đa 15MB)'
                      : 'Đính kèm file tài liệu từ máy'
                  }
                >
                  {uploadingFile ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3" />
                  )}
                  {uploadingFile ? 'Đang tải...' : 'File'}
                </button>
                <button
                  type="button"
                  onClick={() => setAddingRes((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                >
                  <Plus className="w-3 h-3" />
                  Thêm link
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadLocalFile(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
            </div>

            {uploadError && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400">{uploadError}</p>
            )}

            {addingRes && (
              <form
                onSubmit={handleAddResource}
                className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2.5"
              >
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setResKind('url')}
                    className={`flex-1 py-1 rounded-md text-[11px] font-medium ${
                      resKind === 'url'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    Đường dẫn (URL / YouTube)
                  </button>
                  <button
                    type="button"
                    onClick={() => setResKind('note')}
                    className={`flex-1 py-1 rounded-md text-[11px] font-medium ${
                      resKind === 'note'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    Nội dung tóm tắt
                  </button>
                </div>

                <input
                  type="text"
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Tên tài liệu (VD: Slide bài giảng, Video hướng dẫn...)"
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                />

                {resKind === 'url' ? (
                  <input
                    type="url"
                    required
                    value={resUrl}
                    onChange={(e) => setResUrl(e.target.value)}
                    placeholder="https://youtube.com/... hoặc Google Drive / Docs"
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                  />
                ) : (
                  <textarea
                    rows={3}
                    required
                    value={resNoteContent}
                    onChange={(e) => setResNoteContent(e.target.value)}
                    placeholder="Dán đoạn tóm tắt bài học hoặc công thức..."
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                  />
                )}

                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAddingRes(false)}
                    className="px-2.5 py-1 rounded-md text-[11px] text-zinc-500"
                  >
                    Huỷ
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-md text-[11px] font-medium bg-indigo-600 text-white"
                  >
                    Lưu tài liệu
                  </button>
                </div>
              </form>
            )}

            {resources.length === 0 ? (
              <div className="p-5 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-1.5">
                <BookOpen className="w-5 h-5 text-zinc-400 mx-auto" />
                <p className="text-xs text-zinc-500">Chưa có tài liệu nào gắn với bài học này.</p>
                <p className="text-[11px] text-zinc-400">
                  Bấm <strong>+ Thêm link</strong>, <strong>File</strong> hoặc dùng nút đề xuất Video &amp; Tài liệu bên dưới!
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {resources.map((res) => {
                  const selected = activeResource?.id === res.id;
                  return (
                    <div
                      key={res.id}
                      onClick={() => setActiveResourceId(res.id)}
                      className={`p-2.5 rounded-lg border cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/15'
                          : 'border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {renderResIcon(res.type)}
                        <span className="text-xs font-medium text-zinc-800 dark:text-zinc-100 truncate">
                          {res.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {res.url && !res.url.startsWith('data:') && (
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                            title="Mở trong tab mới"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteResource(res.id);
                          }}
                          className="p-1 text-zinc-400 hover:text-rose-500"
                          title="Xoá tài liệu"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {/* Recommended Video & Study Material Panel */}
            {account && appData && (
              <div className="p-3 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/15 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    Đề xuất Video &amp; Tài liệu học
                  </p>
                  <button
                    type="button"
                    disabled={loadingRecs}
                    onClick={handleRecommendResources}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {loadingRecs ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    <span>{recs.length > 0 ? 'Gợi ý lại' : 'Tìm tài liệu hay'}</span>
                  </button>
                </div>

                {recs.length > 0 && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                    {recs.map((item) => {
                      const alreadySaved = resources.some((r) => r.url === item.url);
                      return (
                        <div
                          key={item.url}
                          className="p-2 rounded-lg bg-white/90 dark:bg-zinc-900/90 border border-indigo-100 dark:border-zinc-800 space-y-1"
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline flex items-start gap-1 leading-snug"
                            >
                              {renderResIcon(item.type)}
                              <span>{item.title}</span>
                            </a>
                            <button
                              type="button"
                              disabled={alreadySaved}
                              onClick={() => handleAttachRecommended(item)}
                              className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                alreadySaved
                                  ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90'
                              }`}
                            >
                              {alreadySaved ? 'Đã lưu' : '+ Lưu'}
                            </button>
                          </div>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-snug">
                            {item.reason}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Active Resource Viewer + Live Study Notes */}
          <div className="lg:col-span-7 space-y-3">
            {activeResource && (
              <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 overflow-hidden">
                <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                    {activeResource.title}
                  </span>
                  {activeResource.url && !activeResource.url.startsWith('data:') && (
                    <a
                      href={activeResource.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                    >
                      <span>Mở link học</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {ytEmbedUrl ? (
                  <div className="aspect-video w-full bg-black">
                    <iframe
                      src={ytEmbedUrl}
                      title={activeResource.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : activeResource.url?.startsWith('data:image/') ? (
                  <div className="p-3 bg-white dark:bg-zinc-900">
                    <img
                      src={activeResource.url}
                      alt={activeResource.title}
                      className="max-h-60 mx-auto rounded-lg object-contain"
                    />
                  </div>
                ) : activeResource.content ? (
                  <pre className="p-3.5 text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-sans max-h-56 overflow-y-auto leading-relaxed">
                    {activeResource.content}
                  </pre>
                ) : (
                  <div className="p-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-zinc-500 truncate">{activeResource.url}</p>
                    {activeResource.url && (
                      <a
                        href={activeResource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Mở học ngay
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Live Study Notes */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Ghi chú trong lúc học (tự động lưu)
                </label>
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Lưu ghi chú
                </button>
              </div>
              <textarea
                rows={4}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={handleSaveNotes}
                placeholder="Ghi lại ý chính bằng lời của bạn (Feynman), hoặc viết 2 câu hỏi tự kiểm tra để ôn lại sau +24h..."
                className="w-full px-3 py-2 rounded-xl text-xs leading-relaxed border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            {/* Active Recall 3-Step Scientific Checklist (Roediger & Karpicke, 2006) */}
            <div className="p-3 rounded-xl border border-violet-200/80 dark:border-violet-500/30 bg-violet-50/40 dark:bg-violet-950/15 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-violet-900 dark:text-violet-200 flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  Checklist Gợi nhớ chủ động (Active Recall · Roediger &amp; Karpicke, 2006)
                </p>
                <span className="text-[10px] font-medium text-violet-600 dark:text-violet-300">
                  {Object.values(recallChecked).filter(Boolean).length}/{ACTIVE_RECALL_CHECKLIST.length} bước
                </span>
              </div>
              <div className="space-y-1.5">
                {ACTIVE_RECALL_CHECKLIST.map((step) => (
                  <label
                    key={step.id}
                    className="flex items-start gap-2 text-[11px] text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(recallChecked[step.id])}
                      onChange={(e) =>
                        setRecallChecked((prev) => ({
                          ...prev,
                          [step.id]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 rounded border-violet-300 text-violet-600 focus:ring-violet-500"
                    />
                    <span className={recallChecked[step.id] ? 'line-through opacity-65' : ''}>
                      {step.label}
                    </span>
                  </label>
                ))}
              </div>

              {/* AI Flashcards / Self-Test Active Recall Generator */}
              {account && appData && (
                <div className="pt-2.5 mt-2 border-t border-violet-200/70 dark:border-violet-500/25 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-violet-800 dark:text-violet-300">
                      Bộ thẻ tự kiểm tra Active Recall ({lesson.recallCards?.length ?? 0} câu)
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {lesson.recallCards && lesson.recallCards.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              exportFlashcardsCsv(lesson.recallCards!, lesson.title)
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium border border-violet-200 dark:border-violet-500/30 bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 hover:bg-violet-50"
                            title="Tải file .csv nhập 1-click vào Anki hoặc Quizlet"
                          >
                            <Download className="w-3 h-3" /> Anki .csv
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              exportFlashcardsDocument(
                                lesson.recallCards!,
                                lesson.title,
                                roadmap.title,
                                'doc'
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium border border-violet-200 dark:border-violet-500/30 bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 hover:bg-violet-50"
                            title="Tải file Microsoft Word (.doc)"
                          >
                            Word
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              exportFlashcardsDocument(
                                lesson.recallCards!,
                                lesson.title,
                                roadmap.title,
                                'html'
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium border border-violet-200 dark:border-violet-500/30 bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 hover:bg-violet-50"
                            title="Tải trang in PDF đẹp mắt (.html)"
                          >
                            PDF
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={generatingCards}
                        onClick={handleGenerateRecallCards}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-60 transition-colors"
                      >
                        {generatingCards ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>
                          {lesson.recallCards?.length
                            ? 'Tạo lại Flashcard'
                            : 'AI Tạo Flashcard'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {cardNotice && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 rounded-lg border border-amber-200/70 dark:border-amber-500/30">
                      <span>{cardNotice}</span>
                      {onOpenUpgrade && (
                        <button
                          type="button"
                          onClick={onOpenUpgrade}
                          className="shrink-0 font-semibold underline"
                        >
                          Xem Pro
                        </button>
                      )}
                    </div>
                  )}

                  {lesson.recallCards && lesson.recallCards.length > 0 && (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {lesson.recallCards.map((card, idx) => {
                        const revealed = Boolean(revealedCardIds[card.id]);
                        return (
                          <div
                            key={card.id}
                            className="p-2.5 rounded-lg bg-white/90 dark:bg-zinc-900/90 border border-violet-200/70 dark:border-zinc-700 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                                <span className="text-violet-600 dark:text-violet-400 font-semibold mr-1">
                                  Q{idx + 1}:
                                </span>
                                {card.question}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedCardIds((prev) => ({
                                    ...prev,
                                    [card.id]: !prev[card.id],
                                  }))
                                }
                                className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100"
                              >
                                {revealed ? (
                                  <>
                                    <EyeOff className="w-3 h-3" /> Ẩn
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-3 h-3" /> Xem đáp án
                                  </>
                                )}
                              </button>
                            </div>
                            {revealed ? (
                              <p className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-1.5 rounded-md leading-relaxed">
                                <strong>Trả lời:</strong> {card.answer}
                              </p>
                            ) : (
                              card.hint && (
                                <p className="text-[10px] text-zinc-400 italic">
                                  Gợi ý: {card.hint}
                                </p>
                              )
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Practice Exercise & Quiz Generator + File Export (.doc / PDF / .md) */}
            {account && appData && (
              <div className="p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/15 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Bộ Bài tập ôn tập (Trắc nghiệm + Tự luận)
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {lesson.practiceSet && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            exportPracticeExerciseDocument(
                              lesson.practiceSet!,
                              roadmap.title,
                              'doc'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium border border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50"
                          title="Tải file bài tập Word (.doc) tách riêng Đề và Đáp án"
                        >
                          <Download className="w-3 h-3" /> Word .doc
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            exportPracticeExerciseDocument(
                              lesson.practiceSet!,
                              roadmap.title,
                              'html'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium border border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50"
                          title="Tải file in PDF (.html) tách trang Đề & Đáp án"
                        >
                          In PDF
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            exportPracticeExerciseDocument(
                              lesson.practiceSet!,
                              roadmap.title,
                              'md'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium border border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50"
                          title="Tải file Markdown (.md)"
                        >
                          .md
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={generatingPractice}
                      onClick={handleGeneratePractice}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                    >
                      {generatingPractice ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      <span>
                        {lesson.practiceSet ? 'Tạo bộ đề mới' : 'AI Tạo bộ Bài tập'}
                      </span>
                    </button>
                  </div>
                </div>

                {practiceNotice && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 rounded-lg border border-amber-200/70">
                    {practiceNotice}
                  </p>
                )}

                {lesson.practiceSet && (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {/* Multiple Choice Interactive Section */}
                    {lesson.practiceSet.mcqs.map((m, idx) => {
                      const picked = mcqAnswers[m.id];
                      const letters = ['A', 'B', 'C', 'D'];
                      return (
                        <div
                          key={m.id}
                          className="p-2.5 rounded-lg bg-white/90 dark:bg-zinc-900/90 border border-emerald-200/70 dark:border-zinc-700 space-y-1.5 text-xs"
                        >
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                            Câu {idx + 1}: {m.question}
                          </p>
                          <div className="grid grid-cols-1 gap-1">
                            {m.options.map((opt, oi) => {
                              const isChosen = picked === oi;
                              const isCorrect = m.correctIndex === oi;
                              let cls =
                                'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-emerald-400';
                              if (quizSubmitted) {
                                if (isCorrect) {
                                  cls =
                                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-semibold';
                                } else if (isChosen && !isCorrect) {
                                  cls =
                                    'border-rose-400 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300';
                                }
                              } else if (isChosen) {
                                cls =
                                  'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 font-medium';
                              }
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() =>
                                    setMcqAnswers((prev) => ({ ...prev, [m.id]: oi }))
                                  }
                                  className={`text-left px-2.5 py-1.5 rounded-md border text-[11px] transition-colors ${cls}`}
                                >
                                  <strong className="mr-1.5">{letters[oi]}.</strong>
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {quizSubmitted && (
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 px-2 py-1 rounded">
                              <strong>Giải thích:</strong> {m.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}

                    {lesson.practiceSet.mcqs.length > 0 && (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        {quizSubmitted ? (
                          <>
                            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              Kết quả:{' '}
                              {
                                lesson.practiceSet.mcqs.filter(
                                  (m) => mcqAnswers[m.id] === m.correctIndex
                                ).length
                              }
                              /{lesson.practiceSet.mcqs.length} câu đúng (+điểm thưởng!)
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setMcqAnswers({});
                                setQuizSubmitted(false);
                              }}
                              className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              Làm lại
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSubmitQuiz}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            Nộp bài &amp; Chấm điểm (+Điểm thưởng)
                          </button>
                        )}
                      </div>
                    )}

                    {/* Written / Practical Exercises */}
                    {lesson.practiceSet.written.map((w, idx) => {
                      const shown = Boolean(revealedWrittenIds[w.id]);
                      return (
                        <div
                          key={w.id}
                          className="p-2.5 rounded-lg bg-white/90 dark:bg-zinc-900/90 border border-emerald-200/70 dark:border-zinc-700 space-y-1.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold mr-1">
                                Tự luận {idx + 1}:
                              </span>
                              {w.prompt}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedWrittenIds((prev) => ({
                                  ...prev,
                                  [w.id]: !prev[w.id],
                                }))
                              }
                              className="shrink-0 px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            >
                              {shown ? 'Ẩn lời giải' : 'Xem hướng dẫn'}
                            </button>
                          </div>
                          {shown && (
                            <p className="text-[11px] text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-950/60 p-2 rounded whitespace-pre-line leading-relaxed">
                              {w.sampleSolution}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
