import React, { useMemo, useState } from 'react';
import {
  Library,
  Search,
  Video,
  FileText,
  Link as LinkIcon,
  StickyNote,
  Brain,
  ClipboardCheck,
  Play,
  CalendarPlus,
  ExternalLink,
  Download,
  Plus,
  FolderOpen,
  CheckCircle2,
  Circle,
  Compass,
  CopyPlus,
} from 'lucide-react';
import {
  ActiveRecallCard,
  FocusRoomNote,
  LessonItem,
  LessonResource,
  Roadmap,
} from '../types';
import { createId } from '../utils/date';
import { ACCENT_STYLES } from '../utils/styles';
import { detectResourceType } from '../services/importService';
import { getDueFlashcards } from '../utils/srs';
import {
  COMMUNITY_ROADMAP_TEMPLATES,
  instantiateCommunityTemplate,
} from '../data/communityTemplates';
import {
  exportFlashcardsCsv,
  exportFlashcardsDocument,
  exportPracticeExerciseDocument,
} from '../utils/studyFileExport';

interface LibraryViewProps {
  roadmaps: Roadmap[];
  roomNotes?: FocusRoomNote[];
  onDeleteRoomNote?: (noteId: string) => void;
  onOpenStudyLesson: (roadmapId: string, milestoneId: string, lessonId: string) => void;
  onScheduleLesson: (roadmap: Roadmap, milestoneId: string, lesson: LessonItem) => void;
  onOpenRoadmap: (roadmapId: string) => void;
  onAddResourceToLesson: (
    roadmapId: string,
    milestoneId: string,
    lessonId: string,
    resource: LessonResource
  ) => void;
  onCloneTemplateRoadmap: (roadmap: Roadmap) => void;
  onOpenSrsReview: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

type LibraryFilter = 'all' | 'video' | 'doc' | 'link' | 'flashcard' | 'exercise' | 'note';

interface IndexedLibraryItem {
  id: string;
  kind: Exclude<LibraryFilter, 'all'>;
  title: string;
  snippet: string;
  url?: string;
  roadmap: Roadmap;
  milestoneId: string;
  milestoneTitle: string;
  lesson: LessonItem;
  flashcards?: ActiveRecallCard[];
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  roadmaps,
  roomNotes = [],
  onDeleteRoomNote,
  onOpenStudyLesson,
  onScheduleLesson,
  onOpenRoadmap,
  onAddResourceToLesson,
  onCloneTemplateRoadmap,
  onOpenSrsReview,
  onNotify,
}) => {
  const [sectionTab, setSectionTab] = useState<'my-library' | 'community'>('my-library');
  const [templateCategory, setTemplateCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [roadmapFilter, setRoadmapFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<LibraryFilter>('all');
  const dueCount = useMemo(() => getDueFlashcards(roadmaps).length, [roadmaps]);

  // Quick-add resource form
  const [addingOpen, setAddingOpen] = useState(false);
  const [targetRoadmapId, setTargetRoadmapId] = useState<string>(roadmaps[0]?.id ?? '');
  const [targetLessonKey, setTargetLessonKey] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newNote, setNewNote] = useState('');

  // Index all resources, flashcards, practice sets, and lesson notes across all roadmaps
  const { items, allFlashcards, stats } = useMemo(() => {
    const list: IndexedLibraryItem[] = [];
    const fcAll: ActiveRecallCard[] = [];
    let resourceCount = 0;
    let exerciseSetsCount = 0;
    let lessonsWithNotes = 0;

    for (const rm of roadmaps) {
      for (const ms of rm.milestones) {
        for (const ls of ms.lessons) {
          // 1. Attached resources
          const resList: LessonResource[] = [...(ls.resources ?? [])];
          if (ls.resourceUrl && !resList.some((r) => r.url === ls.resourceUrl)) {
            resList.unshift({
              id: `legacy_${ls.id}`,
              title: 'Đường dẫn bài học chính',
              url: ls.resourceUrl,
              type: detectResourceType(ls.resourceUrl),
            });
          }

          for (const res of resList) {
            resourceCount += 1;
            const kind: Exclude<LibraryFilter, 'all'> =
              res.type === 'video'
                ? 'video'
                : res.type === 'doc' || res.type === 'file'
                ? 'doc'
                : res.type === 'note'
                ? 'note'
                : 'link';
            list.push({
              id: `res_${ls.id}_${res.id}`,
              kind,
              title: res.title,
              snippet: res.content?.slice(0, 160) || res.url || `Tài liệu thuộc bài "${ls.title}"`,
              url: res.url,
              roadmap: rm,
              milestoneId: ms.id,
              milestoneTitle: ms.title,
              lesson: ls,
            });
          }

          // 2. Flashcard decks
          if (ls.recallCards && ls.recallCards.length > 0) {
            fcAll.push(...ls.recallCards);
            list.push({
              id: `fc_${ls.id}`,
              kind: 'flashcard',
              title: `Flashcards (${ls.recallCards.length} thẻ): ${ls.title}`,
              snippet: ls.recallCards
                .slice(0, 2)
                .map((c) => `• ${c.question}`)
                .join(' '),
              roadmap: rm,
              milestoneId: ms.id,
              milestoneTitle: ms.title,
              lesson: ls,
              flashcards: ls.recallCards,
            });
          }

          // 3. Practice exercise sets
          if (ls.practiceSet) {
            exerciseSetsCount += 1;
            list.push({
              id: `ex_${ls.id}`,
              kind: 'exercise',
              title: `Bộ Bài tập (${ls.practiceSet.mcqs.length} TN + ${ls.practiceSet.written.length} TL): ${ls.practiceSet.title}`,
              snippet:
                ls.practiceSet.mcqs[0]?.question ||
                ls.practiceSet.written[0]?.prompt ||
                'Bộ đề trắc nghiệm & tự luận tự luyện bấm giờ.',
              roadmap: rm,
              milestoneId: ms.id,
              milestoneTitle: ms.title,
              lesson: ls,
            });
          }

          // 4. Lesson personal notes
          if (ls.notes?.trim()) {
            lessonsWithNotes += 1;
            list.push({
              id: `note_${ls.id}`,
              kind: 'note',
              title: `Ghi chú: ${ls.title}`,
              snippet: ls.notes.trim().slice(0, 180),
              roadmap: rm,
              milestoneId: ms.id,
              milestoneTitle: ms.title,
              lesson: ls,
            });
          }
        }
      }
    }

    return {
      items: list,
      allFlashcards: fcAll,
      stats: {
        resourceCount,
        flashcardsCount: fcAll.length,
        exerciseSetsCount,
        lessonsWithNotes,
      },
    };
  }, [roadmaps]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (roadmapFilter !== 'all' && it.roadmap.id !== roadmapFilter) return false;
      if (typeFilter !== 'all' && it.kind !== typeFilter) return false;
      if (!q) return true;
      return (
        it.title.toLowerCase().includes(q) ||
        it.snippet.toLowerCase().includes(q) ||
        it.lesson.title.toLowerCase().includes(q) ||
        it.roadmap.title.toLowerCase().includes(q) ||
        it.milestoneTitle.toLowerCase().includes(q)
      );
    });
  }, [items, search, roadmapFilter, typeFilter]);

  const filteredFlashcards = useMemo(() => {
    if (roadmapFilter === 'all') return allFlashcards;
    const rm = roadmaps.find((r) => r.id === roadmapFilter);
    if (!rm) return [];
    return rm.milestones.flatMap((m) =>
      m.lessons.flatMap((l) => l.recallCards ?? [])
    );
  }, [allFlashcards, roadmaps, roadmapFilter]);

  const activeAddRoadmap =
    roadmaps.find((r) => r.id === targetRoadmapId) ?? roadmaps[0] ?? null;
  const availableLessons = useMemo(() => {
    if (!activeAddRoadmap) return [];
    return activeAddRoadmap.milestones.flatMap((m) =>
      m.lessons.map((l) => ({
        key: `${m.id}:::${l.id}`,
        label: `${m.title} → ${l.title}`,
      }))
    );
  }, [activeAddRoadmap]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAddRoadmap) {
      onNotify('Hãy tạo ít nhất 1 Lộ trình trước khi lưu tài liệu vào Kho.', 'error');
      return;
    }
    const chosenKey = targetLessonKey || availableLessons[0]?.key;
    if (!chosenKey) {
      onNotify('Lộ trình này chưa có bài học nào để gắn tài liệu.', 'error');
      return;
    }
    const [msId, lsId] = chosenKey.split(':::');
    if (!newTitle.trim() || (!newUrl.trim() && !newNote.trim())) {
      onNotify('Vui lòng nhập tên tài liệu và ít nhất đường dẫn hoặc nội dung ghi chú.', 'error');
      return;
    }

    const res: LessonResource = {
      id: createId('res'),
      title: newTitle.trim(),
      url: newUrl.trim() || undefined,
      content: newNote.trim() || undefined,
      type: newUrl.trim() ? detectResourceType(newUrl.trim()) : 'note',
    };
    onAddResourceToLesson(activeAddRoadmap.id, msId, lsId, res);
    setNewTitle('');
    setNewUrl('');
    setNewNote('');
    setAddingOpen(false);
    onNotify('Đã lưu tài liệu vào Kho dữ liệu và đồng bộ trực tiếp với Lộ trình!');
  };

  const renderKindBadge = (kind: Exclude<LibraryFilter, 'all'>) => {
    switch (kind) {
      case 'video':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300">
            <Video className="w-3 h-3" /> Video
          </span>
        );
      case 'doc':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
            <FileText className="w-3 h-3" /> Tài liệu
          </span>
        );
      case 'flashcard':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300">
            <Brain className="w-3 h-3" /> Flashcard
          </span>
        );
      case 'exercise':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <ClipboardCheck className="w-3 h-3" /> Bài tập
          </span>
        );
      case 'note':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300">
            <StickyNote className="w-3 h-3" /> Ghi chú
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap shrink-0 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
            <LinkIcon className="w-3 h-3 shrink-0" /> Đường dẫn
          </span>
        );
    }
  };

  const selectedRoadmapTitle =
    roadmapFilter === 'all'
      ? 'Toàn bộ lộ trình'
      : roadmaps.find((r) => r.id === roadmapFilter)?.title ?? 'Lộ trình';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            <Library className="w-3.5 h-3.5" />
            <span>Đồng bộ thời gian thực với Lộ trình, Phòng Học ngay &amp; Timeline</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
            Kho dữ liệu &amp; Tra cứu kiến thức
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Tập trung toàn bộ Video, PDF, Link tài liệu, Flashcard lý thuyết, Bộ bài tập và Ghi chú theo từng lộ trình — tìm nhanh &amp; học ngay 1 chạm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenSrsReview}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-violet-200 dark:border-violet-500/30 bg-violet-50/80 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100/80"
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Ôn tập SM-2{dueCount > 0 ? ` (${dueCount})` : ''}</span>
          </button>
          {filteredFlashcards.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  exportFlashcardsCsv(filteredFlashcards, selectedRoadmapTitle);
                  onNotify(
                    `Đã xuất ${filteredFlashcards.length} Flashcards sang file .csv (Anki / Quizlet)!`
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-violet-200 dark:border-violet-500/30 bg-violet-50/70 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100/70"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất {filteredFlashcards.length} thẻ Anki (.csv)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportFlashcardsDocument(
                    filteredFlashcards,
                    selectedRoadmapTitle,
                    'Tổng hợp từ Kho dữ liệu PathFlow',
                    'doc'
                  );
                  onNotify(`Đã xuất bộ Flashcard Word (.doc) cho "${selectedRoadmapTitle}"!`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Word (.doc)</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setAddingOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm tài liệu vào Kho</span>
          </button>
        </div>
      </div>

      {/* Top Mode Switcher: My Synced Library vs Community Roadmap Templates */}
      <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900 p-1 gap-1">
        <button
          type="button"
          onClick={() => setSectionTab('my-library')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            sectionTab === 'my-library'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Library className="w-3.5 h-3.5" />
          <span>Kho dữ liệu của tôi ({items.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('community')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            sectionTab === 'community'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-indigo-500" />
          <span>Khám phá Mẫu Cộng đồng ({COMMUNITY_ROADMAP_TEMPLATES.length})</span>
        </button>
      </div>

      {sectionTab === 'community' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {['all', ...Array.from(new Set(COMMUNITY_ROADMAP_TEMPLATES.map((t) => t.category)))].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTemplateCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    templateCategory === cat
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {cat === 'all' ? 'Tất cả lĩnh vực' : cat}
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {COMMUNITY_ROADMAP_TEMPLATES.filter((t) =>
              templateCategory === 'all' ? true : t.category === templateCategory
            ).map((tpl) => {
              const acc = ACCENT_STYLES[tpl.color] || ACCENT_STYLES.indigo;
              const lessonsCount = tpl.milestones.reduce((s, m) => s + m.lessons.length, 0);
              return (
                <div
                  key={tpl.id}
                  className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 flex flex-col justify-between gap-4 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${acc.bgSoft} ${acc.text} ${acc.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${acc.dot}`} />
                        {tpl.category}
                      </span>
                      <span className="text-[11px] text-zinc-400">{tpl.durationLabel}</span>
                    </div>
                    <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                      {tpl.title}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {tpl.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {tpl.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-medium text-zinc-600 dark:text-zinc-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-500">
                      {tpl.milestones.length} giai đoạn · {lessonsCount} bài học chuẩn
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const cloned = instantiateCommunityTemplate(tpl);
                        onCloneTemplateRoadmap(cloned);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                      <span>Nhân bản vào Lộ trình</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <p className="text-[11px] text-zinc-500">Video, PDF &amp; Đường dẫn</p>
          <p className="text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
            {stats.resourceCount}
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <p className="text-[11px] text-zinc-500">Thẻ Flashcard lý thuyết</p>
          <p className="text-xl font-bold tabular-nums text-violet-600 dark:text-violet-400 mt-1">
            {stats.flashcardsCount}
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <p className="text-[11px] text-zinc-500">Bộ Bài tập ôn tập</p>
          <p className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {stats.exerciseSetsCount}
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <p className="text-[11px] text-zinc-500">Bài học có ghi chú</p>
          <p className="text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {stats.lessonsWithNotes}
          </p>
        </div>
      </div>

      {/* Quick Add Resource Drawer */}
      {addingOpen && (
        <form
          onSubmit={handleQuickAdd}
          className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/35 dark:bg-indigo-950/20 p-4 space-y-3"
        >
          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Lưu tài liệu / Video / Ghi chú mới trực tiếp vào Lộ trình
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select
              value={activeAddRoadmap?.id ?? ''}
              onChange={(e) => {
                setTargetRoadmapId(e.target.value);
                setTargetLessonKey('');
              }}
              className="px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            >
              {roadmaps.map((rm) => (
                <option key={rm.id} value={rm.id}>
                  Lộ trình: {rm.title}
                </option>
              ))}
            </select>
            <select
              value={targetLessonKey || availableLessons[0]?.key || ''}
              onChange={(e) => setTargetLessonKey(e.target.value)}
              className="px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            >
              {availableLessons.map((ls) => (
                <option key={ls.key} value={ls.key}>
                  {ls.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Tên tài liệu / Video / Tóm tắt lý thuyết..."
              className="px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
            <input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="Đường dẫn https://... (tuỳ chọn nếu dán ghi chú)"
              className="px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <textarea
            rows={2}
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Hoặc dán đoạn kiến thức / công thức / nội dung slide để tra cứu nhanh..."
            className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingOpen(false)}
              className="px-3 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
            >
              Huỷ
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Lưu &amp; Đồng bộ
            </button>
          </div>
        </form>
      )}

      {/* Search + Roadmap & Type Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm bài học, tài liệu, Flashcard, ghi chú..."
              className="w-full pl-8 pr-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
            />
          </div>

          <select
            value={roadmapFilter}
            onChange={(e) => setRoadmapFilter(e.target.value)}
            className="px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
          >
            <option value="all">Tất cả lộ trình ({roadmaps.length})</option>
            {roadmaps.map((rm) => (
              <option key={rm.id} value={rm.id}>
                {rm.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'flashcard', label: 'Flashcard' },
              { id: 'exercise', label: 'Bài tập' },
              { id: 'video', label: 'Video' },
              { id: 'doc', label: 'Tài liệu' },
              { id: 'link', label: 'Link' },
              { id: 'note', label: 'Ghi chú' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                typeFilter === tab.id
                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/40 p-10 text-center space-y-2">
          <FolderOpen className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Chưa tìm thấy tài liệu, Flashcard hay bài tập nào khớp bộ lọc
          </p>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Mở bất kỳ bài học nào trong phòng <strong>Học ngay</strong> để tạo Flashcard lý thuyết, bộ Bài tập ôn tập hoặc lưu link Video/PDF — tất cả sẽ tự động xuất hiện và đồng bộ tại Kho dữ liệu này!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredItems.map((it) => {
            const acc = ACCENT_STYLES[it.roadmap.color] || ACCENT_STYLES.indigo;
            return (
              <div
                key={it.id}
                className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-col justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenRoadmap(it.roadmap.id)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-400 min-w-0"
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${acc.dot}`} />
                      <span className="truncate">{it.roadmap.title}</span>
                    </button>
                    {renderKindBadge(it.kind)}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                      {it.title}
                    </h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1">
                      {it.lesson.completed ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-3 h-3 shrink-0" />
                      )}
                      <span className="truncate">
                        {it.milestoneTitle} · {it.lesson.title}
                      </span>
                    </p>
                  </div>

                  <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                    {it.snippet}
                  </p>
                </div>

                {/* Cross-App Linked Action Bar */}
                <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenStudyLesson(it.roadmap.id, it.milestoneId, it.lesson.id)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                    >
                      <Play className="w-3 h-3" />
                      <span>Học ngay</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onScheduleLesson(it.roadmap, it.milestoneId, it.lesson)
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-indigo-400"
                    >
                      <CalendarPlus className="w-3 h-3" />
                      <span>Xếp lịch</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {it.kind === 'flashcard' && it.flashcards && (
                      <button
                        type="button"
                        onClick={() =>
                          exportFlashcardsCsv(it.flashcards!, it.lesson.title)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100"
                      >
                        <Download className="w-3 h-3" /> .csv
                      </button>
                    )}
                    {it.kind === 'exercise' && it.lesson.practiceSet && (
                      <button
                        type="button"
                        onClick={() =>
                          exportPracticeExerciseDocument(
                            it.lesson.practiceSet!,
                            it.roadmap.title,
                            'doc'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                      >
                        <Download className="w-3 h-3" /> .doc
                      </button>
                    )}
                    {it.url && /^https?:\/\//i.test(it.url) && (
                      <a
                        href={it.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Mở link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Focus Room Cloud Notes Vault */}
      {roomNotes.length > 0 && (
        <section
          data-testid="library-room-notes-section"
          className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-white dark:bg-zinc-900/70 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-indigo-500" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Ghi chú từ Phòng học chung (Note Cloud · {roomNotes.length})
              </h2>
            </div>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Tự động đồng bộ Cloud tài khoản
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {roomNotes.slice(0, 12).map((n) => (
              <div
                key={n.id}
                className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {n.title}
                    </p>
                    <p className="text-[10px] text-indigo-600 dark:text-indigo-400 truncate">
                      {n.roomName}
                      {n.lessonTitle ? ` · ${n.lessonTitle}` : ''} ·{' '}
                      {new Date(n.updatedAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  {onDeleteRoomNote && (
                    <button
                      type="button"
                      onClick={() => onDeleteRoomNote(n.id)}
                      className="text-[10px] font-semibold text-rose-500 hover:underline shrink-0"
                    >
                      Xóa
                    </button>
                  )}
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap line-clamp-4 leading-relaxed">
                  {n.content}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
        </>
      )}
    </div>
  );
};
