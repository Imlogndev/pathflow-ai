import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  FileUp,
  BookOpen,
  MessageSquare,
  ClipboardCheck,
  Brain,
  Share2,
  CalendarClock,
  CalendarPlus,
  Plus,
  Trash2,
  Send,
  Loader2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Flame,
  Camera,
  Copy,
  Layers,
  Clock,
  Globe,
  Search,
  Download,
} from 'lucide-react';
import {
  StudyChatMessage,
  StudyPack,
  TimelineBlock,
  UserAccount,
  UserLifestyleProfile,
} from '../types';
import {
  CommunityStudyPackItem,
  SAMPLE_STUDY_SOURCES,
  askStudyPackQuestion,
  deleteStudyPackFromCloud,
  fetchCommunityStudyPacks,
  generateStudyPackFromSource,
  getNearestExamCountdown,
  loadStudyPacks,
  publishStudyPackToCommunity,
  recordCommunityPackClone,
  saveStudyPacks,
  syncStudyPacksFromCloud,
  upsertStudyPackToCloud,
} from '../services/studyStudioService';
import { trackFunnelEvent } from '../utils/analytics';
import {
  extractTextFromPdfFile,
  inspectPdfFile,
  PdfExtractError,
} from '../utils/pdfExtractor';
import {
  buildExamReviewScheduleProposal,
  ExamReviewScheduleProposal,
} from '../utils/examReviewScheduler';
import { ExamSchedulePreviewModal } from './ExamSchedulePreviewModal';
import { addDays, createId, daysBetween, getTodayKey } from '../utils/date';
import { isGuestAccount } from '../utils/guestMode';
import { ShareStudyPackModal } from './ShareStudyPackModal';
import { useTravelingPill } from '../hooks/useTravelingPill';

interface StudyStudioViewProps {
  account: UserAccount;
  profile?: UserLifestyleProfile;
  timelineBlocks: TimelineBlock[];
  onAddExamBlocks: (blocks: TimelineBlock[]) => void;
  onApplyExamSchedule?: (
    nextBlocks: TimelineBlock[],
    addedCount: number,
    packTitle: string
  ) => void;
  canUndoExamSchedule?: boolean;
  onUndoExamSchedule?: () => void;
  onSavePackToRoadmap: (pack: StudyPack) => void;
  onAwardQuizXp: (points: number, reason: string) => void;
  onAiUsed?: () => void;
  onOpenSmartImport: () => void;
  onRequestSignIn?: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
  initialOpenCreator?: boolean;
  incomingImportedPackId?: string | null;
}

type StudioTab = 'summary' | 'chat' | 'quiz' | 'flashcards';

export const StudyStudioView: React.FC<StudyStudioViewProps> = ({
  account,
  profile,
  timelineBlocks,
  onAddExamBlocks,
  onApplyExamSchedule,
  canUndoExamSchedule = false,
  onUndoExamSchedule,
  onSavePackToRoadmap,
  onAwardQuizXp,
  onAiUsed,
  onOpenSmartImport,
  onRequestSignIn,
  onNotify,
  initialOpenCreator = false,
  incomingImportedPackId = null,
}) => {
  const [packs, setPacks] = useState<StudyPack[]>(() => loadStudyPacks(account.id));
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const initial = loadStudyPacks(account.id);
    return incomingImportedPackId || initial[0]?.id || null;
  });
  const [creatingNew, setCreatingNew] = useState<boolean>(
    () => initialOpenCreator || loadStudyPacks(account.id).length === 0
  );
  const [studioTab, setStudioTab] = useState<StudioTab>('summary');
  const {
    containerRef: studioTabContainerRef,
    setItemRef: setStudioTabRef,
    pillRect: studioTabPill,
  } = useTravelingPill(studioTab, `${selectedId ?? ''}:${packs.length}:${creatingNew ? 1 : 0}`);

  // Creator state
  const [titleInput, setTitleInput] = useState('');
  const [subjectInput] = useState('Đại học / Chuyên ngành');
  const [examDateInput, setExamDateInput] = useState(() => addDays(getTodayKey(), 10));
  const [maxMinutesPerDay, setMaxMinutesPerDay] = useState<number>(45);
  const [sourceName, setSourceName] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [pendingPdfFile, setPendingPdfFile] = useState<File | null>(null);
  const [pdfTotalPages, setPdfTotalPages] = useState<number>(0);
  const [pdfStartPage, setPdfStartPage] = useState<number>(1);
  const [pdfEndPage, setPdfEndPage] = useState<number>(15);
  const [studioErrorBanner, setStudioErrorBanner] = useState<string | null>(null);
  const [editedPackIds, setEditedPackIds] = useState<Set<string>>(() => new Set());
  const [confirmRetryPackId, setConfirmRetryPackId] = useState<string | null>(null);
  const [shareModalPack, setShareModalPack] = useState<StudyPack | null>(null);
  const [justCreatedPackId, setJustCreatedPackId] = useState<string | null>(null);
  const [extractingPdf, setExtractingPdf] = useState(false);
  const [generating, setGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Flashcards draft review & schedule preview state
  const [draftReviewMode, setDraftReviewMode] = useState<boolean>(false);
  const [schedulePreviewOpen, setSchedulePreviewOpen] = useState<boolean>(false);
  const [scheduleProposal, setScheduleProposal] = useState<ExamReviewScheduleProposal | null>(null);

  // Grounded Q&A Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Timed Mock Exam state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizSeconds, setQuizSeconds] = useState(0);
  const [quizRunning, setQuizRunning] = useState(false);

  // Flashcards deck state
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Share button feedback
  const [publishingId, setPublishingId] = useState<string | null>(null);

  // V8 Community UGC Marketplace state
  const [viewMode, setViewMode] = useState<'mine' | 'community'>('mine');
  const creatorPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!creatingNew) return;
    const raf = window.requestAnimationFrame(() => {
      creatorPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [creatingNew]);
  const [communityPacks, setCommunityPacks] = useState<CommunityStudyPackItem[]>([]);
  const [communityQuery, setCommunityQuery] = useState('');
  const [communityLoading, setCommunityLoading] = useState(false);

  // Sync local + Supabase Cloud Study Packs on mount / account switch
  useEffect(() => {
    const fresh = loadStudyPacks(account.id);
    setPacks(fresh);
    if (incomingImportedPackId && fresh.some((p) => p.id === incomingImportedPackId)) {
      setSelectedId(incomingImportedPackId);
      setCreatingNew(false);
    } else if (fresh.length > 0 && !fresh.some((p) => p.id === selectedId)) {
      setSelectedId(fresh[0].id);
    }

    let cancelled = false;
    void syncStudyPacksFromCloud(account.id).then((merged) => {
      if (cancelled || !merged) return;
      setPacks(merged);
      if (!selectedId && merged.length > 0) {
        setSelectedId(merged[0].id);
        setCreatingNew(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [account.id, incomingImportedPackId]);

  // Load Community UGC packs when user switches to Community Hub
  useEffect(() => {
    if (viewMode !== 'community') return;
    let cancelled = false;
    setCommunityLoading(true);
    void fetchCommunityStudyPacks(communityQuery).then((items) => {
      if (cancelled) return;
      setCommunityPacks(items);
      setCommunityLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [viewMode, communityQuery]);

  const activePack = useMemo(
    () => packs.find((p) => p.id === selectedId) ?? null,
    [packs, selectedId]
  );

  // Reset quiz & flashcard state when switching active pack
  useEffect(() => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizSeconds(0);
    setQuizRunning(false);
    setCardIdx(0);
    setCardFlipped(false);
  }, [selectedId]);

  // Quiz stopwatch
  useEffect(() => {
    if (!quizRunning || quizSubmitted) return;
    const id = setInterval(() => setQuizSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [quizRunning, quizSubmitted]);

  const persistPacks = (next: StudyPack[]) => {
    setPacks(next);
    saveStudyPacks(account.id, next);
  };

  const nearestExam = useMemo(
    () => getNearestExamCountdown(packs),
    [packs]
  );

  const extractPdfRange = async (file: File, startPage: number, endPage: number) => {
    setExtractingPdf(true);
    setStudioErrorBanner(null);
    try {
      const res = await extractTextFromPdfFile(file, { startPage, endPage, maxPages: 25 });
      setSourceText(res.text);
      trackFunnelEvent('pdf_uploaded', { source: 'study_studio' });
      onNotify(
        `Đã trích xuất trang ${res.startPage}–${res.endPage}/${res.pageCount} của "${file.name}" (${res.text.length.toLocaleString()} ký tự)!`
      );
    } catch (err) {
      const msg =
        err instanceof PdfExtractError
          ? err.message
          : err instanceof Error
          ? `Không đọc được file PDF: ${err.message}`
          : 'Không đọc được nội dung PDF (có thể là PDF dạng ảnh scan).';
      setStudioErrorBanner(msg);
      onNotify(msg, 'error');
    } finally {
      setExtractingPdf(false);
    }
  };

  const handleUploadFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    setStudioErrorBanner(null);
    setSourceName(file.name);
    if (!titleInput.trim()) {
      setTitleInput(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }

    if (lower.endsWith('.pdf')) {
      setExtractingPdf(true);
      try {
        const info = await inspectPdfFile(file);
        const defaultEnd = Math.min(info.pageCount, 15);
        setPendingPdfFile(file);
        setPdfTotalPages(info.pageCount);
        setPdfStartPage(1);
        setPdfEndPage(defaultEnd);
        await extractPdfRange(file, 1, defaultEnd);
      } catch (err) {
        setPendingPdfFile(null);
        setPdfTotalPages(0);
        const msg =
          err instanceof PdfExtractError
            ? err.message
            : 'Không mở được file PDF này.';
        setStudioErrorBanner(msg);
        onNotify(msg, 'error');
        setExtractingPdf(false);
      }
      return;
    }

    setPendingPdfFile(null);
    setPdfTotalPages(0);
    try {
      const txt = await file.text();
      setSourceText(txt.slice(0, 18000));
      onNotify(`Đã nạp nội dung tài liệu "${file.name}".`);
    } catch {
      onNotify('Không đọc được file văn bản này.', 'error');
    }
  };

  const handleGeneratePack = async (override?: {
    title: string;
    subjectTag: string;
    sourceName: string;
    sourceText: string;
    examDate?: string;
  }) => {
    const payload = override ?? {
      title: titleInput.trim() || 'Bộ Ôn Thi Mới',
      subjectTag: subjectInput.trim() || 'Ôn thi đại học',
      sourceName: sourceName.trim() || 'GhiChu_OnThi.txt',
      sourceText: sourceText.trim(),
      examDate: examDateInput || undefined,
    };

    if (payload.sourceText.length < 30) {
      onNotify('Hãy tải lên file PDF/Slide hoặc dán ít nhất vài dòng nội dung bài học nhé.', 'error');
      return;
    }

    setGenerating(true);
    setStudioErrorBanner(null);
    try {
      const res = await generateStudyPackFromSource(payload);
      const next = [res.pack, ...packs];
      persistPacks(next);
      // Only deduct client-side display quota when Gemini actually succeeded (not on error/local fallback or cache hit)
      if (res.usedGemini && !res.cached) {
        onAiUsed?.();
      }
      void upsertStudyPackToCloud(account.id, res.pack, account.displayName);
      trackFunnelEvent('study_pack_created');
      setSelectedId(res.pack.id);
      setJustCreatedPackId(res.pack.id);
      setCreatingNew(false);
      setViewMode('mine');
      setStudioTab('flashcards');
      setDraftReviewMode(true);
      if (res.errorType === 'offline_network' || res.errorType === 'invalid_ai_json') {
        setStudioErrorBanner(res.notice || null);
      }
      // Reset inputs
      setTitleInput('');
      setSourceName('');
      setSourceText('');
      setPendingPdfFile(null);
      setPdfTotalPages(0);
      onNotify(
        res.notice || 'Đã dựng xong Bộ Ôn Thi AI — hãy duyệt nháp Flashcard trước khi lưu SM-2!',
        res.errorType === 'offline_network' || res.errorType === 'invalid_ai_json'
          ? 'error'
          : 'success'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleRetryPackWithAi = async (targetPack: StudyPack, forceReplace = false) => {
    if (generating) return;
    if (!forceReplace && editedPackIds.has(targetPack.id)) {
      setConfirmRetryPackId(targetPack.id);
      return;
    }
    setConfirmRetryPackId(null);
    setGenerating(true);
    setStudioErrorBanner(null);
    try {
      const res = await generateStudyPackFromSource({
        title: targetPack.title,
        subjectTag: targetPack.subjectTag,
        sourceName: targetPack.sourceName,
        sourceText: targetPack.sourceText,
        examDate: targetPack.examDate,
      });
      if (res.usedGemini) {
        const upgraded: StudyPack = {
          ...res.pack,
          id: targetPack.id,
          createdAt: targetPack.createdAt,
        };
        persistPacks(packs.map((p) => (p.id === targetPack.id ? upgraded : p)));
        setEditedPackIds((prev) => {
          const next = new Set(prev);
          next.delete(targetPack.id);
          return next;
        });
        if (!res.cached) {
          onAiUsed?.();
        }
        void upsertStudyPackToCloud(account.id, upgraded, account.displayName);
        setDraftReviewMode(true);
        onNotify(res.notice || 'Gemini AI đã tạo lại bộ ôn thi thành công!', 'success');
      } else {
        onNotify(
          res.notice ||
            'Máy chủ AI vẫn đang bận — đang giữ nguyên bản nháp cục bộ (không trừ lượt AI).',
          'error'
        );
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleDeletePack = (id: string) => {
    const next = packs.filter((p) => p.id !== id);
    persistPacks(next);
    void deleteStudyPackFromCloud(account.id, id);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? null);
      if (next.length === 0) setCreatingNew(true);
    }
    onNotify('Đã xóa bộ ôn thi.');
  };

  const handlePublishToCommunity = async (pack: StudyPack) => {
    setPublishingId(pack.id);
    try {
      const res = await publishStudyPackToCommunity(pack, account.displayName);
      if (res.ok) {
        trackFunnelEvent('study_pack_published');
      }
      onNotify(res.message, res.ok ? 'success' : 'error');
    } finally {
      setPublishingId(null);
    }
  };

  const handleCloneCommunityPack = (item: CommunityStudyPackItem) => {
    const cloned: StudyPack = {
      ...item.pack,
      id: createId('pack'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const next = [cloned, ...packs];
    persistPacks(next);
    void upsertStudyPackToCloud(account.id, cloned, account.displayName);
    if (item.isFromCloud) {
      void recordCommunityPackClone(item.id);
    }
    trackFunnelEvent('study_pack_cloned');
    setSelectedId(cloned.id);
    setCreatingNew(false);
    setViewMode('mine');
    setStudioTab('summary');
    onNotify(`Đã nhân bản "${item.title}" vào Phòng Ôn Thi của bạn!`);
  };

  const handleSendChat = async (questionOverride?: string) => {
    if (!activePack) return;
    const q = (questionOverride ?? chatInput).trim();
    if (!q || chatLoading) return;

    const userMsg: StudyChatMessage = {
      id: createId('sc'),
      role: 'user',
      content: q,
      createdAt: new Date().toISOString(),
    };
    const withUser: StudyPack = {
      ...activePack,
      chatHistory: [...activePack.chatHistory, userMsg],
      updatedAt: new Date().toISOString(),
    };
    persistPacks(packs.map((p) => (p.id === activePack.id ? withUser : p)));
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await askStudyPackQuestion(withUser, q);
      const aiMsg: StudyChatMessage = {
        id: createId('sc'),
        role: 'assistant',
        content: res.answer,
        createdAt: new Date().toISOString(),
      };
      const withAi: StudyPack = {
        ...withUser,
        chatHistory: [...withUser.chatHistory, aiMsg],
        updatedAt: new Date().toISOString(),
      };
      persistPacks(packs.map((p) => (p.id === activePack.id ? withAi : p)));
    } finally {
      setChatLoading(false);
    }
  };

  const handleScheduleExamBlocks = (pack: StudyPack) => {
    const targetExamDate = pack.examDate || examDateInput || addDays(getTodayKey(), 7);
    const proposal = buildExamReviewScheduleProposal({
      pack,
      flashcards: pack.flashcards,
      existingBlocks: timelineBlocks,
      profile,
      examDate: targetExamDate,
      maxMinutesPerDay,
    });
    setScheduleProposal(proposal);
    setSchedulePreviewOpen(true);
  };

  const handleUpdatePackFlashcards = (
    packId: string,
    updater: (cards: StudyPack['flashcards']) => StudyPack['flashcards']
  ) => {
    setEditedPackIds((prev) => {
      if (prev.has(packId)) return prev;
      const next = new Set(prev);
      next.add(packId);
      return next;
    });
    const nextPacks = packs.map((p) =>
      p.id === packId
        ? { ...p, flashcards: updater(p.flashcards), updatedAt: new Date().toISOString() }
        : p
    );
    persistPacks(nextPacks);
    const updated = nextPacks.find((p) => p.id === packId);
    if (updated) {
      void upsertStudyPackToCloud(account.id, updated, account.displayName);
    }
  };

  const handleSubmitQuiz = () => {
    if (!activePack || quizSubmitted) return;
    setQuizSubmitted(true);
    setQuizRunning(false);
    const correctCount = activePack.mcqs.filter(
      (m) => quizAnswers[m.id] === m.correctIndex
    ).length;
    const xp = Math.max(15, correctCount * 10);
    onAwardQuizXp(
      xp,
      `Hoàn thành đề thi thử "${activePack.title}" (${correctCount}/${activePack.mcqs.length} câu đúng)`
    );
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const quizScore = activePack
    ? activePack.mcqs.filter((m) => quizAnswers[m.id] === m.correctIndex).length
    : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Studio Header + Nearest Exam Countdown Strip */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Phòng Ôn Thi AI · Study Studio
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mt-0.5">
            Thả Slide PDF → Tóm tắt, Hỏi đáp AI, Thi thử &amp; Lịch ôn
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Tự tách kiến thức trọng tâm từ tài liệu thật, chia sẻ 1 link cho cả lớp và rải lịch ôn tự né ca làm thêm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {nearestExam && (
            <div
              data-testid="study-exam-countdown"
              className="px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200 text-xs font-semibold inline-flex items-start gap-1.5 max-w-full"
            >
              <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span className="leading-snug break-words">
                Còn <strong>{nearestExam.daysLeft} ngày</strong> thi · {nearestExam.title}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onOpenSmartImport}
            className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
          >
            <Camera className="w-3.5 h-3.5 text-indigo-500" />
            <span>Quét ảnh TKB</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setViewMode((m) => (m === 'community' ? 'mine' : 'community'))
            }
            className={`min-h-[44px] sm:min-h-0 px-3 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'community'
                ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{viewMode === 'community' ? 'Về Bộ của tôi' : 'Kho Cộng Đồng'}</span>
          </button>
          <button
            type="button"
            data-testid="study-new-pack-btn"
            onClick={() => {
              setViewMode('mine');
              setCreatingNew(true);
              window.requestAnimationFrame(() => {
                creatorPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              });
            }}
            className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Bộ ôn thi mới</span>
          </button>
        </div>
      </header>

      {/* V8 Community UGC Study Packs Hub */}
      {viewMode === 'community' ? (
        <section className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-500" />
                Kho Bộ Ôn Thi Cộng Đồng (UGC Marketplace)
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Tìm tóm tắt, đề thi thử &amp; Flashcard SM-2 do sinh viên chia sẻ — nhân bản về phòng học của bạn chỉ với 1 chạm.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={communityQuery}
                onChange={(e) => setCommunityQuery(e.target.value)}
                placeholder="Tìm tên môn, ngành học..."
                className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          {communityLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-zinc-500">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
              <span>Đang tải kho ôn thi cộng đồng...</span>
            </div>
          ) : communityPacks.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              Không tìm thấy bộ ôn thi phù hợp. Hãy thử từ khóa khác hoặc công khai bộ ôn thi đầu tiên của bạn!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {communityPacks.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 p-4 flex flex-col justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                        {item.subjectTag}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {item.cloneCount} lượt nhận
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Tác giả: <strong>{item.authorName}</strong> · {item.pack.mcqs.length} đề thi ·{' '}
                      {item.pack.flashcards.length} Flashcard SM-2
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCloneCommunityPack(item)}
                    className="w-full py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Nhận về học &amp; thi thử ngay</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
      /* Main 2-Panel NotebookLM Studio Grid */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Shelf: Saved Study Packs */}
        <aside className="lg:col-span-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Bộ tài liệu ôn thi ({packs.length})
            </h2>
            <button
              type="button"
              onClick={() => setCreatingNew(true)}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              Thêm mới
            </button>
          </div>

          {packs.length === 0 ? (
            <div className="p-5 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-2">
              <BookOpen className="w-6 h-6 text-indigo-400 mx-auto" />
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                Chưa có bộ ôn thi nào
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Thả file PDF slide môn học bên cạnh hoặc bấm dùng thử Slide mẫu 1 chạm!
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
              {packs.map((pack) => {
                const isSelected = !creatingNew && activePack?.id === pack.id;
                const dLeft =
                  pack.examDate && pack.examDate >= getTodayKey()
                    ? daysBetween(getTodayKey(), pack.examDate)
                    : null;

                return (
                  <div
                    key={pack.id}
                    className={`group rounded-xl border p-3 transition-[transform,opacity,background-color,border-color] cursor-pointer ${
                      isSelected
                        ? 'border-indigo-400 dark:border-indigo-500/60 bg-indigo-50/70 dark:bg-indigo-500/15 shadow-2xs'
                        : 'border-zinc-200/75 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                    onClick={() => {
                      setSelectedId(pack.id);
                      setCreatingNew(false);
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-2">
                          {pack.title}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                          {pack.sourceName} · {pack.mcqs.length} đề · {pack.flashcards.length} thẻ
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePack(pack.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-zinc-400 hover:text-rose-600 transition-opacity"
                        aria-label="Xóa bộ ôn thi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
                        {pack.subjectTag}
                      </span>
                      {dLeft !== null && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                          Thi sau {dLeft} ngày
                        </span>
                      )}
                      {pack.generatedBy === 'gemini' && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                          Gemini AI
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Canvas: Creator Dropzone OR Active Study Pack Workspace */}
        <section className="lg:col-span-8 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/80 shadow-xs overflow-hidden">
          {creatingNew || !activePack ? (
            <div ref={creatorPanelRef} data-testid="study-creator-form" className="scroll-mt-20 p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    Tạo Bộ Ôn Thi AI từ Slide / PDF / Đề cương
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Khách dùng thử được tặng sẵn <strong>2 lượt Gemini AI thật miễn phí/ngày</strong> để trải nghiệm ngay không cần đăng nhập!
                  </p>
                </div>
                {packs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCreatingNew(false)}
                    className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                  >
                    Quay lại
                  </button>
                )}
              </div>

              {/* 1-Tap Instant Demo Samples (Zero-friction magic moment) */}
              {generating && (
                <div
                  data-testid="study-generating-banner"
                  className="rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/90 dark:bg-indigo-950/35 px-3.5 py-2.5 text-xs text-indigo-800 dark:text-indigo-200 flex items-center gap-2.5"
                >
                  <Loader2 className="w-4 h-4 animate-spin shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <span>
                    Gemini AI đang phân tích tài liệu và tạo bộ ôn thi (<strong>có thể mất tới 30 giây</strong>)...
                  </span>
                </div>
              )}

              <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 p-3.5 space-y-2">
                <p className="text-[11px] font-semibold text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Chưa có file PDF sẵn trên máy? Thử ngay với Slide môn học mẫu (1 chạm):
                </p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_STUDY_SOURCES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      disabled={generating}
                      onClick={() =>
                        handleGeneratePack({
                          title: sample.title,
                          subjectTag: sample.subjectTag,
                          sourceName: sample.sourceName,
                          sourceText: sample.text,
                          examDate: addDays(getTodayKey(), sample.daysUntilExam),
                        })
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-900 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white transition-colors disabled:opacity-60"
                    >
                      ✨ {sample.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drag & Drop PDF / Slide Upload Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) void handleUploadFile(f);
                }}
                className="cursor-pointer rounded-2xl border-2 border-dashed border-zinc-200 dark:border-zinc-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-zinc-50/60 dark:bg-zinc-950/40 p-6 text-center transition-colors space-y-2"
              >
                <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mx-auto">
                  {extractingPdf ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <FileUp className="w-5 h-5" />
                  )}
                </div>
                <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                  {extractingPdf
                    ? 'Đang tách chữ từ file PDF...'
                    : sourceName
                    ? `Đã nạp: ${sourceName}`
                    : 'Kéo thả file PDF Slide / Đề cương (.pdf, .txt, .md) vào đây'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Hỗ trợ đọc nhanh tối đa 25 trang PDF ngay trên trình duyệt — dữ liệu riêng tư tuyệt đối.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,text/plain,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadFile(f);
                    e.target.value = '';
                  }}
                />
              </div>

              {/* PDF Page Range Selector (shown after PDF inspection) */}
              {pendingPdfFile && pdfTotalPages > 0 && (
                <div className="p-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-indigo-800 dark:text-indigo-200">
                      Chọn khoảng trang PDF ({pdfTotalPages} trang):
                    </span>
                    <label className="inline-flex items-center gap-1">
                      <span>Từ</span>
                      <input
                        type="number"
                        min={1}
                        max={pdfTotalPages}
                        value={pdfStartPage}
                        onChange={(e) => setPdfStartPage(Math.max(1, Number(e.target.value) || 1))}
                        className="w-16 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <span>đến</span>
                      <input
                        type="number"
                        min={pdfStartPage}
                        max={pdfTotalPages}
                        value={pdfEndPage}
                        onChange={(e) =>
                          setPdfEndPage(
                            Math.min(pdfTotalPages, Math.max(pdfStartPage, Number(e.target.value) || pdfStartPage))
                          )
                        }
                        className="w-16 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    disabled={extractingPdf}
                    onClick={() => void extractPdfRange(pendingPdfFile, pdfStartPage, pdfEndPage)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
                  >
                    Trích xuất trang {pdfStartPage}–{pdfEndPage}
                  </button>
                </div>
              )}

              {/* Explicit Edge-Case Error Banner (PDF scan / Offline / Invalid AI JSON) */}
              {studioErrorBanner && (
                <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-500/35 bg-rose-50/80 dark:bg-rose-500/15 text-xs text-rose-800 dark:text-rose-200 flex items-start justify-between gap-2">
                  <span>{studioErrorBanner}</span>
                  <button
                    type="button"
                    onClick={() => setStudioErrorBanner(null)}
                    className="text-rose-500 hover:text-rose-700 font-bold shrink-0"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Metadata + Paste Text */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Tên môn học / Chương ôn thi
                  </label>
                  <input
                    type="text"
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder="VD: Mạng Máy Tính — Chương 3 TCP/IP"
                    className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Ngày thi dự kiến
                  </label>
                  <input
                    type="date"
                    value={examDateInput}
                    onChange={(e) => setExamDateInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Phút ôn tối đa/ngày
                  </label>
                  <select
                    value={maxMinutesPerDay}
                    onChange={(e) => setMaxMinutesPerDay(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl text-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  >
                    <option value={15}>15 phút/ngày</option>
                    <option value={30}>30 phút/ngày</option>
                    <option value={45}>45 phút/ngày</option>
                    <option value={60}>60 phút/ngày</option>
                    <option value={90}>90 phút/ngày</option>
                    <option value={120}>120 phút/ngày</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Nội dung tài liệu / Ghi chú bài giảng (tự điền khi tải PDF hoặc dán trực tiếp)
                </label>
                <textarea
                  rows={5}
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder="Dán nội dung slide, đề cương ôn tập hoặc ghi chú bài học của bạn vào đây..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  AI sẽ tự tạo: <strong>Tóm tắt + Sơ đồ tư duy + Đề thi thử giải thích chi tiết + Flashcard SM-2</strong>.
                </p>
                <button
                  type="button"
                  disabled={generating || extractingPdf}
                  onClick={() => void handleGeneratePack()}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gemini AI đang phân tích (có thể mất tới 30 giây)...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Tạo Bộ Ôn Thi AI ngay</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              {/* Active Study Pack Header */}
              <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 space-y-3">
                {justCreatedPackId === activePack.id && (
                  <div
                    data-testid="study-just-created-share-banner"
                    className="rounded-xl border border-indigo-200/90 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-950/30 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                      ✨ Bộ ôn thi đã sẵn sàng! Chia sẻ link để bạn cùng lớp ôn ngay không cần đăng nhập.
                    </span>
                    <button
                      type="button"
                      data-testid="study-banner-share-btn"
                      onClick={() => setShareModalPack(activePack)}
                      className="shrink-0 px-3.5 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center justify-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Chia sẻ bộ ôn qua link</span>
                    </button>
                  </div>
                )}

                {activePack.generatedBy !== 'gemini' && (
                  <div
                    data-testid="study-local-fallback-banner"
                    className="rounded-xl border border-amber-300/80 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="font-semibold">
                          Bản nháp cục bộ (không phải kết quả AI)
                        </p>
                        <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                          Hệ thống tạm tách ý cơ bản trên máy khi máy chủ AI bận hoặc chưa khả dụng — lượt AI của bạn không bị trừ.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="study-retry-ai-btn"
                        disabled={generating}
                        onClick={() => void handleRetryPackWithAi(activePack)}
                        className="shrink-0 px-3.5 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors"
                      >
                        {generating ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Đang gọi AI (tối đa 30s)...</span>
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Thử lại bằng AI</span>
                          </>
                        )}
                      </button>
                    </div>
                    {confirmRetryPackId === activePack.id && (
                      <div
                        data-testid="study-retry-confirm-box"
                        className="rounded-lg border border-amber-400/80 dark:border-amber-500/50 bg-white/90 dark:bg-zinc-900/90 p-2.5 space-y-2 text-[11px] text-zinc-800 dark:text-zinc-200"
                      >
                        <p className="font-semibold">
                          Bạn đã chỉnh sửa thẻ trong bản nháp này. Thử lại bằng AI sẽ thay thế các thẻ bạn vừa sửa — bạn muốn tiếp tục không?
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            data-testid="study-retry-confirm-btn"
                            disabled={generating}
                            onClick={() => void handleRetryPackWithAi(activePack, true)}
                            className="px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
                          >
                            Thay bằng thẻ AI mới
                          </button>
                          <button
                            type="button"
                            data-testid="study-retry-cancel-btn"
                            onClick={() => setConfirmRetryPackId(null)}
                            className="px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200"
                          >
                            Giữ thẻ đã sửa
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                        {activePack.subjectTag}
                      </span>
                      {activePack.examDate && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
                          Ngày thi: {activePack.examDate}
                        </span>
                      )}
                      <span className="text-[11px] text-zinc-400 truncate">
                        Nguồn: {activePack.sourceName}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-1">
                      {activePack.title}
                    </h2>
                  </div>

                  {/* Viral & Schedule Action Strip */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleScheduleExamBlocks(activePack)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 inline-flex items-center gap-1.5"
                      title="Tự rải các buổi ôn vào khe trống trên Timeline, né ca làm thêm & lịch cố định"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>Rải lịch ôn</span>
                    </button>
                    <button
                      type="button"
                      data-testid="study-share-pack-btn"
                      onClick={() => setShareModalPack(activePack)}
                      className="px-3 py-1.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold border border-indigo-300 dark:border-indigo-500/50 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 inline-flex items-center gap-1.5"
                      title="Xem trước & tạo link chia sẻ có thể thu hồi cho bạn cùng lớp"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Chia sẻ bộ ôn</span>
                    </button>
                    <button
                      type="button"
                      disabled={publishingId === activePack.id}
                      onClick={() => void handlePublishToCommunity(activePack)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 inline-flex items-center gap-1.5 disabled:opacity-60"
                      title="Đăng Bộ Ôn Thi này lên Kho Cộng Đồng để sinh viên khác tìm & học chung"
                    >
                      {publishingId === activePack.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Globe className="w-3.5 h-3.5" />
                      )}
                      <span>Công khai</span>
                    </button>
                  </div>
                </div>

                {/* 4 Studio Mode Tabs */}
                <div className="pt-1">
                  <div
                    ref={studioTabContainerRef}
                    role="tablist"
                    aria-label="Chế độ Phòng Ôn Thi"
                    className="relative inline-flex flex-wrap gap-1 p-1 rounded-2xl bg-zinc-100/90 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/70"
                  >
                    {studioTabPill.ready && (
                      <span
                        aria-hidden="true"
                        data-testid="study-studio-tab-traveling-pill"
                        className={`pf-traveling-pill rounded-xl ${
                          studioTabPill.animated ? 'pf-traveling-pill-animated' : ''
                        }`}
                        style={{
                          width: studioTabPill.width,
                          height: studioTabPill.height,
                          transform: `translate3d(${studioTabPill.x}px, ${studioTabPill.y}px, 0)`,
                          backgroundColor: '#4f46e5',
                          backgroundImage:
                            'linear-gradient(155deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.04) 55%, rgba(255, 255, 255, 0.14) 100%)',
                          borderColor: 'rgba(255, 255, 255, 0.34)',
                        }}
                      />
                    )}
                    {(
                      [
                        { id: 'summary', label: 'Tóm tắt & Sơ đồ', icon: Layers },
                        { id: 'chat', label: 'Hỏi đáp tài liệu AI', icon: MessageSquare },
                        {
                          id: 'quiz',
                          label: `Thi thử (${activePack.mcqs.length} câu)`,
                          icon: ClipboardCheck,
                        },
                        {
                          id: 'flashcards',
                          label: `Flashcard SM-2 (${activePack.flashcards.length})`,
                          icon: Brain,
                        },
                      ] as const
                    ).map((t) => {
                      const Icon = t.icon;
                      const active = studioTab === t.id;
                      return (
                        <button
                          key={t.id}
                          ref={setStudioTabRef(t.id)}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          data-testid={`study-studio-tab-${t.id}`}
                          onClick={() => setStudioTab(t.id)}
                          className={`relative z-10 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            active
                              ? `text-white ${studioTabPill.ready ? '' : 'bg-indigo-600 shadow-2xs'}`
                              : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Studio Body */}
              <div className="p-4 sm:p-5">
                {/* TAB 1: SUMMARY & VISUAL MINDMAP */}
                {studioTab === 'summary' && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Ý trọng tâm cần nhớ
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            trackFunnelEvent('flashcards_approved', { source: 'study_studio' });
                            onSavePackToRoadmap(activePack);
                          }}
                          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          Lưu thành Lộ trình &amp; Kho SM-2
                        </button>
                      </div>
                      <ul className="space-y-2">
                        {activePack.summaryBullets.map((b, i) => (
                          <li
                            key={i}
                            className="p-3 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 flex items-start gap-2.5 leading-relaxed"
                          >
                            <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Visual Mindmap Branches */}
                    {activePack.mindmap.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Sơ đồ tư duy hệ thống hóa (Mindmap)
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {activePack.mindmap.map((branch, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl border border-indigo-200/70 dark:border-indigo-500/25 bg-gradient-to-b from-indigo-50/50 to-white dark:from-indigo-950/25 dark:to-zinc-900/70 space-y-2"
                            >
                              <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                                {branch.topic}
                              </p>
                              <ul className="space-y-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                                {branch.subpoints.map((sp, j) => (
                                  <li key={j} className="flex items-start gap-1.5">
                                    <span className="text-indigo-500 mt-0.5">↳</span>
                                    <span>{sp}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Key Terms & Formulas */}
                    {activePack.keyTerms.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Thuật ngữ &amp; Công thức hay ra thi
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {activePack.keyTerms.map((kt, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl border border-zinc-200/75 dark:border-zinc-800 bg-white dark:bg-zinc-950/40 space-y-1"
                            >
                              <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                {kt.term}
                              </p>
                              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                {kt.meaning}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: NOTEBOOKLM GROUNDED DOCUMENT CHAT */}
                {studioTab === 'chat' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Giải thích phần khó nhất trong tài liệu thật dễ hiểu',
                        'Phần nào hay ra thi trắc nghiệm & bẫy dễ nhầm nhất?',
                        'Cho ví dụ thực tế để nhớ nhanh các khái niệm chính',
                      ].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          disabled={chatLoading}
                          onClick={() => void handleSendChat(chip)}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
                        >
                          ✨ {chip}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-xl border border-zinc-200/75 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 p-4 space-y-3 min-h-[260px] max-h-[380px] overflow-y-auto">
                      {activePack.chatHistory.length === 0 ? (
                        <div className="py-10 text-center space-y-1.5">
                          <MessageSquare className="w-6 h-6 text-indigo-400 mx-auto" />
                          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                            Hỏi bất kỳ điều gì về "{activePack.sourceName}"
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                            AI chỉ trả lời bám sát nội dung slide/PDF bạn đã nạp và trích dẫn đúng số trang — không bịa ngoài giáo trình.
                          </p>
                        </div>
                      ) : (
                        activePack.chatHistory.map((m) => (
                          <div
                            key={m.id}
                            className={`flex ${
                              m.role === 'user' ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                                m.role === 'user'
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
                              }`}
                            >
                              {m.content}
                            </div>
                          </div>
                        ))
                      )}
                      {chatLoading && (
                        <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang tra cứu trong tài liệu của bạn...</span>
                        </div>
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSendChat();
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={`Hỏi AI về ${activePack.title}...`}
                        className="flex-1 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                      <button
                        type="submit"
                        disabled={chatLoading || !chatInput.trim()}
                        className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Hỏi AI</span>
                      </button>
                    </form>
                  </div>
                )}

                {/* TAB 3: TIMED MOCK EXAM WITH DETAILED EXPLANATIONS */}
                {studioTab === 'quiz' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800">
                      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                        <Clock className="w-4 h-4 text-indigo-500" />
                        <span className="tabular-nums">
                          Thời gian làm bài: {formatTimer(quizSeconds)}
                        </span>
                        {!quizRunning && !quizSubmitted && (
                          <button
                            type="button"
                            onClick={() => setQuizRunning(true)}
                            className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[11px]"
                          >
                            Bấm giờ
                          </button>
                        )}
                      </div>

                      {quizSubmitted ? (
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                            Điểm: {quizScore}/{activePack.mcqs.length} câu đúng
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setQuizAnswers({});
                              setQuizSubmitted(false);
                              setQuizSeconds(0);
                              setQuizRunning(true);
                            }}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Làm lại
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSubmitQuiz}
                          disabled={Object.keys(quizAnswers).length === 0}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                        >
                          Chấm điểm ngay ({Object.keys(quizAnswers).length}/
                          {activePack.mcqs.length})
                        </button>
                      )}
                    </div>

                    <div className="space-y-3">
                      {activePack.mcqs.map((q, qIdx) => {
                        const chosen = quizAnswers[q.id];
                        return (
                          <div
                            key={q.id}
                            className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950/40 space-y-2.5"
                          >
                            <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                              Câu {qIdx + 1}: {q.question}
                            </p>
                            <div className="grid grid-cols-1 gap-1.5">
                              {q.options.map((opt, optIdx) => {
                                const isPicked = chosen === optIdx;
                                const isRight = optIdx === q.correctIndex;
                                let cls =
                                  'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/60 text-zinc-700 dark:text-zinc-200 hover:border-indigo-300';
                                if (!quizSubmitted && isPicked) {
                                  cls =
                                    'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-100 font-semibold';
                                } else if (quizSubmitted && isRight) {
                                  cls =
                                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-100 font-semibold';
                                } else if (quizSubmitted && isPicked && !isRight) {
                                  cls =
                                    'border-rose-400 bg-rose-50 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200';
                                }

                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    disabled={quizSubmitted}
                                    onClick={() => {
                                      if (!quizRunning) setQuizRunning(true);
                                      setQuizAnswers((prev) => ({
                                        ...prev,
                                        [q.id]: optIdx,
                                      }));
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors ${cls}`}
                                  >
                                    <span>
                                      <strong className="mr-1.5">
                                        {String.fromCharCode(65 + optIdx)}.
                                      </strong>
                                      {opt}
                                    </span>
                                    {quizSubmitted && isRight && (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    )}
                                    {quizSubmitted && isPicked && !isRight && (
                                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                            {quizSubmitted && q.explanation && (
                              <div className="p-2.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-500/25 text-[11px] text-indigo-900 dark:text-indigo-200 leading-relaxed">
                                <strong>Giải thích:</strong> {q.explanation}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 4: ACTIVE RECALL FLASHCARDS SM-2 (With Draft Review + Source Citation + Schedule Preview) */}
                {studioTab === 'flashcards' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDraftReviewMode((v) => !v)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                            draftReviewMode
                              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                              : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200'
                          }`}
                        >
                          {draftReviewMode
                            ? `Đang duyệt nháp (${activePack.flashcards.length} thẻ)`
                            : `✏️ Sửa / Duyệt nháp (${activePack.flashcards.length} thẻ)`}
                        </button>
                        <select
                          value={maxMinutesPerDay}
                          onChange={(e) => setMaxMinutesPerDay(Number(e.target.value))}
                          className="px-2.5 py-1.5 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          title="Giới hạn phút ôn tối đa mỗi ngày"
                        >
                          <option value={15}>≤ 15p/ngày</option>
                          <option value={30}>≤ 30p/ngày</option>
                          <option value={45}>≤ 45p/ngày</option>
                          <option value={60}>≤ 60p/ngày</option>
                          <option value={90}>≤ 90p/ngày</option>
                        </select>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleScheduleExamBlocks(activePack)}
                          className="pf-btn-outline px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 inline-flex items-center gap-1.5"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          <span>Xem trước lịch ôn</span>
                        </button>
                        <button
                          type="button"
                          disabled={activePack.flashcards.length === 0}
                          onClick={() => {
                            setDraftReviewMode(false);
                            trackFunnelEvent('flashcards_approved', { source: 'study_studio' });
                            onSavePackToRoadmap(activePack);
                          }}
                          className="pf-btn-primary px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Brain className="w-3.5 h-3.5" />
                          <span>Duyệt &amp; lưu kho SM-2</span>
                        </button>
                      </div>
                    </div>

                    {draftReviewMode ? (
                      <div className="space-y-3">
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Kiểm tra đối chiếu <strong>số trang &amp; trích dẫn nguồn</strong>, sửa nội dung hoặc xóa thẻ chưa chuẩn, đánh dấu <strong>Thẻ khó</strong> để ưu tiên xếp trước khi lưu vào kho SM-2.
                        </p>
                        {activePack.flashcards.map((fc, idx) => (
                          <div
                            key={fc.id}
                            className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold text-zinc-500">
                                  Thẻ #{idx + 1}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                                  Trang {fc.sourcePage ?? 1}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdatePackFlashcards(activePack.id, (cards) =>
                                      cards.map((c) =>
                                        c.id === fc.id
                                          ? {
                                              ...c,
                                              difficulty:
                                                c.difficulty === 'hard' ? 'normal' : 'hard',
                                            }
                                          : c
                                      )
                                    )
                                  }
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                                    fc.difficulty === 'hard'
                                      ? 'border-rose-400 bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200'
                                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500'
                                  }`}
                                >
                                  {fc.difficulty === 'hard' ? '🔥 Thẻ khó' : 'Đánh dấu khó'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdatePackFlashcards(activePack.id, (cards) =>
                                      cards.filter((c) => c.id !== fc.id)
                                    )
                                  }
                                  className="px-2 py-0.5 rounded-lg text-[10px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                                >
                                  Xóa
                                </button>
                              </div>
                            </div>
                            <input
                              type="text"
                              value={fc.question}
                              onChange={(e) =>
                                handleUpdatePackFlashcards(activePack.id, (cards) =>
                                  cards.map((c) =>
                                    c.id === fc.id ? { ...c, question: e.target.value } : c
                                  )
                                )
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                              placeholder="Câu hỏi..."
                            />
                            <textarea
                              rows={2}
                              value={fc.answer}
                              onChange={(e) =>
                                handleUpdatePackFlashcards(activePack.id, (cards) =>
                                  cards.map((c) =>
                                    c.id === fc.id ? { ...c, answer: e.target.value } : c
                                  )
                                )
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                              placeholder="Đáp án..."
                            />
                            {fc.sourceQuote && (
                              <p className="text-[11px] italic text-zinc-500 dark:text-zinc-400 bg-white/80 dark:bg-zinc-900/70 px-2.5 py-1.5 rounded-lg border border-zinc-200/70 dark:border-zinc-800">
                                “{fc.sourceQuote}” — Trang {fc.sourcePage ?? 1}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : activePack.flashcards.length > 0 ? (
                      <>
                        {(() => {
                          const card =
                            activePack.flashcards[cardIdx] ?? activePack.flashcards[0];
                          return (
                            <button
                              type="button"
                              onClick={() => setCardFlipped((f) => !f)}
                              className={`w-full min-h-[210px] p-6 rounded-2xl border text-left flex flex-col justify-between transition-[transform,opacity,background-color,border-color] ${
                                cardFlipped
                                  ? 'border-emerald-300 dark:border-emerald-500/40 bg-gradient-to-br from-emerald-50/80 to-white dark:from-emerald-950/30 dark:to-zinc-900'
                                  : 'border-indigo-200 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/60 to-white dark:from-indigo-950/25 dark:to-zinc-900'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                  {cardFlipped ? 'Đáp án Active Recall' : 'Câu hỏi gợi nhớ'}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/80 dark:bg-zinc-800 text-indigo-700 dark:text-indigo-300">
                                  Nguồn: Trang {card.sourcePage ?? 1}
                                </span>
                              </div>
                              <p className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 leading-relaxed my-4">
                                {cardFlipped ? card.answer : card.question}
                              </p>
                              <div className="space-y-1">
                                {cardFlipped && card.sourceQuote && (
                                  <p className="text-[11px] italic text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                    Trích dẫn: “{card.sourceQuote}”
                                  </p>
                                )}
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {cardFlipped
                                    ? 'Bấm lại để xem câu hỏi'
                                    : card.hint
                                    ? `💡 ${card.hint}`
                                    : 'Tự trả lời trong đầu rồi bấm để kiểm tra'}
                                </span>
                              </div>
                            </button>
                          );
                        })()}

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={cardIdx === 0}
                            onClick={() => {
                              setCardIdx((i) => Math.max(0, i - 1));
                              setCardFlipped(false);
                            }}
                        className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 disabled:opacity-40"
                      >
                        ← Thẻ trước
                      </button>
                      <button
                        type="button"
                        disabled={cardIdx >= activePack.flashcards.length - 1}
                        onClick={() => {
                          setCardIdx((i) =>
                            Math.min(activePack.flashcards.length - 1, i + 1)
                          );
                          setCardFlipped(false);
                        }}
                        className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 disabled:opacity-40"
                      >
                        Thẻ tiếp →
                      </button>
                    </div>
                      </>
                    ) : (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center py-6">
                        Bộ này chưa còn thẻ Flashcard nào.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
      )}

      {activePack && (
        <ExamSchedulePreviewModal
          open={schedulePreviewOpen}
          onClose={() => setSchedulePreviewOpen(false)}
          packTitle={activePack.title}
          proposal={scheduleProposal}
          onApply={() => {
            if (!scheduleProposal || scheduleProposal.createdBlocks.length === 0) return;
            if (onApplyExamSchedule) {
              onApplyExamSchedule(
                scheduleProposal.nextBlocks,
                scheduleProposal.createdBlocks.length,
                activePack.title
              );
            } else {
              onAddExamBlocks(scheduleProposal.createdBlocks);
            }
          }}
          canUndo={canUndoExamSchedule}
          onUndo={onUndoExamSchedule}
        />
      )}
      <ShareStudyPackModal
        open={Boolean(shareModalPack)}
        onClose={() => setShareModalPack(null)}
        pack={shareModalPack}
        userId={account.id}
        authorName={account.displayName}
        isGuest={isGuestAccount(account)}
        onRequestSignIn={onRequestSignIn}
        onNotify={onNotify}
      />
    </div>
  );
};
