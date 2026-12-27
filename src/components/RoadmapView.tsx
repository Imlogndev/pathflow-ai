import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronRight,
  Clock,
  Calendar,
  CalendarPlus,
  ExternalLink,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Search,
  Check,
  Map,
  Play,
  FileText,
  Video,
  Link as LinkIcon,
  Upload,
  Share2,
  FolderUp,
} from 'lucide-react';
import {
  AccentColor,
  AppData,
  DifficultyLevel,
  LessonItem,
  LessonResource,
  Milestone,
  Priority,
  Roadmap,
  UserAccount,
} from '../types';
import { createId, formatDurationVi, formatShortDateVi } from '../utils/date';
import { encodeRoadmapToShareUrl } from '../utils/roadmapShare';
import { getRoadmapStats } from '../utils/storage';
import { ACCENT_STYLES, DIFFICULTY_META, PRIORITY_STYLES } from '../utils/styles';
import { detectResourceType } from '../services/importService';
import { Modal } from './Modal';
import { StudyNowModal } from './StudyNowModal';

interface RoadmapViewProps {
  userId: string;
  account: UserAccount;
  appData: AppData;
  roadmaps: Roadmap[];
  selectedRoadmapId: string | null;
  onSelectRoadmap: (id: string) => void;
  onCreateRoadmap: (roadmap: Roadmap) => void;
  onUpdateRoadmap: (roadmap: Roadmap) => void;
  onDeleteRoadmap: (roadmapId: string) => void;
  onToggleLessonComplete: (
    roadmapId: string,
    milestoneId: string,
    lessonId: string
  ) => void;
  onScheduleLesson: (
    roadmap: Roadmap,
    milestoneId: string,
    lesson: LessonItem
  ) => void;
  onGoToSmartImport: () => void;
  onOpenBatchCourse?: () => void;
  onAiUsed: () => void;
  onOpenUpgrade: () => void;
  onQuizCompleted: (correct: number, total: number, lessonTitle: string) => void;
  onFocusSessionCompleted?: (minutes: number, lessonTitle: string) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const ACCENT_KEYS: AccentColor[] = ['indigo', 'emerald', 'sky', 'violet', 'amber', 'rose'];

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  userId,
  account,
  appData,
  roadmaps,
  selectedRoadmapId,
  onSelectRoadmap,
  onCreateRoadmap,
  onUpdateRoadmap,
  onDeleteRoadmap,
  onToggleLessonComplete,
  onScheduleLesson,
  onGoToSmartImport,
  onOpenBatchCourse,
  onAiUsed,
  onOpenUpgrade,
  onQuizCompleted,
  onFocusSessionCompleted,
  onNotify,
}) => {
  const activeRoadmap = useMemo(
    () => roadmaps.find((r) => r.id === selectedRoadmapId) ?? roadmaps[0] ?? null,
    [roadmaps, selectedRoadmapId]
  );

  const [lessonFilter, setLessonFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Roadmap modal state
  const [roadmapModalOpen, setRoadmapModalOpen] = useState(false);
  const [editingRoadmap, setEditingRoadmap] = useState<Roadmap | null>(null);
  const [rmTitle, setRmTitle] = useState('');
  const [rmDesc, setRmDesc] = useState('');
  const [rmCategory, setRmCategory] = useState('Học tập');
  const [rmColor, setRmColor] = useState<AccentColor>('indigo');
  const [rmDifficulty, setRmDifficulty] = useState<DifficultyLevel>('medium');
  const [rmPriority, setRmPriority] = useState<Priority>('medium');
  const [rmTargetDate, setRmTargetDate] = useState('');

  // Milestone modal state
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [msTitle, setMsTitle] = useState('');
  const [msDesc, setMsDesc] = useState('');
  const [msDueDate, setMsDueDate] = useState('');

  // Lesson modal state
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [lessonTargetMilestoneId, setLessonTargetMilestoneId] = useState<string | null>(null);
  const [editingLesson, setEditingLesson] = useState<LessonItem | null>(null);
  const [lsTitle, setLsTitle] = useState('');
  const [lsNotes, setLsNotes] = useState('');
  const [lsUrl, setLsUrl] = useState('');
  const [lsResources, setLsResources] = useState<LessonResource[]>([]);
  const [newResTitle, setNewResTitle] = useState('');
  const [newResUrl, setNewResUrl] = useState('');
  const [lsMinutes, setLsMinutes] = useState(45);
  const [lsPriority, setLsPriority] = useState<Priority>('medium');

  // Study Now modal state
  const [studyTarget, setStudyTarget] = useState<{
    roadmapId: string;
    milestoneId: string;
    lessonId: string;
  } | null>(null);

  // --- Roadmap CRUD ---
  const openCreateRoadmap = () => {
    setEditingRoadmap(null);
    setRmTitle('');
    setRmDesc('');
    setRmCategory('Học tập');
    setRmColor('indigo');
    setRmDifficulty('medium');
    setRmPriority('medium');
    setRmTargetDate('');
    setRoadmapModalOpen(true);
  };

  const openEditRoadmap = (rm: Roadmap) => {
    setEditingRoadmap(rm);
    setRmTitle(rm.title);
    setRmDesc(rm.description);
    setRmCategory(rm.category);
    setRmColor(rm.color);
    setRmDifficulty(rm.difficulty ?? 'medium');
    setRmPriority(rm.priority ?? 'medium');
    setRmTargetDate(rm.targetDate ?? '');
    setRoadmapModalOpen(true);
  };

  const handleSaveRoadmap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmTitle.trim()) return;
    if (editingRoadmap) {
      onUpdateRoadmap({
        ...editingRoadmap,
        title: rmTitle.trim(),
        description: rmDesc.trim(),
        category: rmCategory.trim() || 'Học tập',
        color: rmColor,
        difficulty: rmDifficulty,
        priority: rmPriority,
        targetDate: rmTargetDate || undefined,
      });
    } else {
      const created: Roadmap = {
        id: createId('rm'),
        title: rmTitle.trim(),
        description: rmDesc.trim(),
        category: rmCategory.trim() || 'Học tập',
        color: rmColor,
        difficulty: rmDifficulty,
        priority: rmPriority,
        targetDate: rmTargetDate || undefined,
        createdAt: new Date().toISOString(),
        milestones: [
          {
            id: createId('ms'),
            title: 'Giai đoạn 1: Khởi động & Nền tảng',
            description: 'Bắt đầu với các kiến thức cốt lõi đầu tiên.',
            collapsed: false,
            lessons: [],
          },
        ],
      };
      onCreateRoadmap(created);
      onSelectRoadmap(created.id);
    }
    setRoadmapModalOpen(false);
  };

  // --- Milestone CRUD ---
  const openCreateMilestone = () => {
    setEditingMilestone(null);
    setMsTitle('');
    setMsDesc('');
    setMsDueDate('');
    setMilestoneModalOpen(true);
  };

  const openEditMilestone = (ms: Milestone) => {
    setEditingMilestone(ms);
    setMsTitle(ms.title);
    setMsDesc(ms.description ?? '');
    setMsDueDate(ms.dueDate ?? '');
    setMilestoneModalOpen(true);
  };

  const handleSaveMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoadmap || !msTitle.trim()) return;

    const updatedMilestones = editingMilestone
      ? activeRoadmap.milestones.map((m) =>
          m.id === editingMilestone.id
            ? {
                ...m,
                title: msTitle.trim(),
                description: msDesc.trim() || undefined,
                dueDate: msDueDate || undefined,
              }
            : m
        )
      : [
          ...activeRoadmap.milestones,
          {
            id: createId('ms'),
            title: msTitle.trim(),
            description: msDesc.trim() || undefined,
            dueDate: msDueDate || undefined,
            collapsed: false,
            lessons: [],
          },
        ];

    onUpdateRoadmap({ ...activeRoadmap, milestones: updatedMilestones });
    setMilestoneModalOpen(false);
  };

  const handleToggleCollapseMilestone = (msId: string) => {
    if (!activeRoadmap) return;
    onUpdateRoadmap({
      ...activeRoadmap,
      milestones: activeRoadmap.milestones.map((m) =>
        m.id === msId ? { ...m, collapsed: !m.collapsed } : m
      ),
    });
  };

  const handleMoveMilestone = (index: number, direction: -1 | 1) => {
    if (!activeRoadmap) return;
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= activeRoadmap.milestones.length) return;
    const list = [...activeRoadmap.milestones];
    const [moved] = list.splice(index, 1);
    list.splice(nextIdx, 0, moved);
    onUpdateRoadmap({ ...activeRoadmap, milestones: list });
  };

  const handleDeleteMilestone = (msId: string) => {
    if (!activeRoadmap) return;
    if (!window.confirm('Xoá giai đoạn này cùng toàn bộ bài học bên trong?')) return;
    onUpdateRoadmap({
      ...activeRoadmap,
      milestones: activeRoadmap.milestones.filter((m) => m.id !== msId),
    });
  };

  // --- Lesson CRUD ---
  const openCreateLesson = (milestoneId: string) => {
    setLessonTargetMilestoneId(milestoneId);
    setEditingLesson(null);
    setLsTitle('');
    setLsNotes('');
    setLsUrl('');
    setLsResources([]);
    setNewResTitle('');
    setNewResUrl('');
    setLsMinutes(45);
    setLsPriority('medium');
    setLessonModalOpen(true);
  };

  const openEditLesson = (milestoneId: string, lesson: LessonItem) => {
    setLessonTargetMilestoneId(milestoneId);
    setEditingLesson(lesson);
    setLsTitle(lesson.title);
    setLsNotes(lesson.notes ?? '');
    setLsUrl(lesson.resourceUrl ?? '');
    const existing = [...(lesson.resources ?? [])];
    if (lesson.resourceUrl && !existing.some((r) => r.url === lesson.resourceUrl)) {
      existing.unshift({
        id: createId('res'),
        title: 'Đường dẫn tài liệu',
        url: lesson.resourceUrl,
        type: detectResourceType(lesson.resourceUrl),
      });
    }
    setLsResources(existing);
    setNewResTitle('');
    setNewResUrl('');
    setLsMinutes(lesson.estimatedMinutes);
    setLsPriority(lesson.priority);
    setLessonModalOpen(true);
  };

  const handleAddDraftResource = () => {
    if (!newResUrl.trim()) return;
    const item: LessonResource = {
      id: createId('res'),
      title:
        newResTitle.trim() ||
        newResUrl.trim().replace(/^https?:\/\/(www\.)?/, '').slice(0, 42),
      url: newResUrl.trim(),
      type: detectResourceType(newResUrl.trim()),
    };
    setLsResources((prev) => [...prev, item]);
    setNewResTitle('');
    setNewResUrl('');
  };

  const handleUpdateLessonFromStudy = (
    roadmapId: string,
    milestoneId: string,
    updatedLesson: LessonItem
  ) => {
    const rm = roadmaps.find((r) => r.id === roadmapId);
    if (!rm) return;
    onUpdateRoadmap({
      ...rm,
      milestones: rm.milestones.map((ms) =>
        ms.id === milestoneId
          ? {
              ...ms,
              lessons: ms.lessons.map((l) =>
                l.id === updatedLesson.id ? updatedLesson : l
              ),
            }
          : ms
      ),
    });
  };

  const handleSaveLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoadmap || !lessonTargetMilestoneId || !lsTitle.trim()) return;

    const finalResources = [...lsResources];
    if (newResUrl.trim()) {
      finalResources.push({
        id: createId('res'),
        title:
          newResTitle.trim() ||
          newResUrl.trim().replace(/^https?:\/\/(www\.)?/, '').slice(0, 42),
        url: newResUrl.trim(),
        type: detectResourceType(newResUrl.trim()),
      });
    }
    if (lsUrl.trim() && !finalResources.some((r) => r.url === lsUrl.trim())) {
      finalResources.unshift({
        id: createId('res'),
        title: 'Tài liệu chính',
        url: lsUrl.trim(),
        type: detectResourceType(lsUrl.trim()),
      });
    }

    const updatedMilestones = activeRoadmap.milestones.map((ms) => {
      if (ms.id !== lessonTargetMilestoneId) return ms;
      if (editingLesson) {
        return {
          ...ms,
          lessons: ms.lessons.map((l) =>
            l.id === editingLesson.id
              ? {
                  ...l,
                  title: lsTitle.trim(),
                  notes: lsNotes.trim() || undefined,
                  resourceUrl: finalResources.find((r) => r.url)?.url,
                  resources: finalResources,
                  estimatedMinutes: Math.max(15, Number(lsMinutes) || 45),
                  priority: lsPriority,
                }
              : l
          ),
        };
      }
      const createdLesson: LessonItem = {
        id: createId('ls'),
        title: lsTitle.trim(),
        notes: lsNotes.trim() || undefined,
        resourceUrl: finalResources.find((r) => r.url)?.url,
        resources: finalResources,
        estimatedMinutes: Math.max(15, Number(lsMinutes) || 45),
        priority: lsPriority,
        completed: false,
      };
      return {
        ...ms,
        collapsed: false,
        lessons: [...ms.lessons, createdLesson],
      };
    });

    onUpdateRoadmap({ ...activeRoadmap, milestones: updatedMilestones });
    setLessonModalOpen(false);
  };

  const handleDeleteLesson = (milestoneId: string, lessonId: string) => {
    if (!activeRoadmap) return;
    onUpdateRoadmap({
      ...activeRoadmap,
      milestones: activeRoadmap.milestones.map((ms) =>
        ms.id === milestoneId
          ? { ...ms, lessons: ms.lessons.filter((l) => l.id !== lessonId) }
          : ms
      ),
    });
  };

  const stats = activeRoadmap ? getRoadmapStats(activeRoadmap) : null;
  const accent = activeRoadmap
    ? ACCENT_STYLES[activeRoadmap.color] || ACCENT_STYLES.indigo
    : ACCENT_STYLES.indigo;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Page header & roadmap selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Lộ trình học tập
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Chia nhỏ mục tiêu lớn thành các giai đoạn, theo dõi bài học và đưa trực tiếp vào lịch ngày.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onOpenBatchCourse && (
            <button
              type="button"
              onClick={onOpenBatchCourse}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-violet-200 dark:border-violet-500/30 bg-violet-50/70 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 transition-colors"
              title="Tải lên nhiều file PDF/Slide cùng lúc để tự sinh Lộ trình + Flashcard SM-2 + Đề thi"
            >
              <FolderUp className="w-3.5 h-3.5" />
              <span>Thư mục PDF → Lộ trình</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoToSmartImport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Nhập từ Ảnh / Text / AI</span>
          </button>
          <button
            type="button"
            onClick={openCreateRoadmap}
            className="pf-cta-lift pf-pressable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo lộ trình mới</span>
          </button>
        </div>
      </div>

      {/* Horizontal roadmap tabs */}
      {roadmaps.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {roadmaps.map((rm) => {
            const rmAccent = ACCENT_STYLES[rm.color] || ACCENT_STYLES.indigo;
            const rmStats = getRoadmapStats(rm);
            const selected = activeRoadmap?.id === rm.id;
            return (
              <button
                key={rm.id}
                type="button"
                onClick={() => onSelectRoadmap(rm.id)}
                className={`pf-card-lift pf-pressable shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium ${
                  selected
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${rmAccent.dot}`} />
                <span className="max-w-[200px] truncate">{rm.title}</span>
                <span
                  className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                    selected
                      ? 'bg-white/15 dark:bg-zinc-900/15'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {rmStats.percent}%
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {!activeRoadmap ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-12 text-center bg-white dark:bg-zinc-900/40">
          <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 flex items-center justify-center mx-auto mb-3">
            <Map className="w-5 h-5" />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Chưa có lộ trình học nào
          </h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 max-w-md mx-auto">
            Bắt đầu bằng việc tạo một lộ trình học với các giai đoạn và danh sách bài học cụ thể.
          </p>
          <button
            type="button"
            onClick={openCreateRoadmap}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo lộ trình đầu tiên</span>
          </button>
        </div>
      ) : (
        <>
          {/* Active roadmap summary card */}
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border ${accent.bgSoft} ${accent.text} ${accent.border}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${accent.dot}`} />
                    {activeRoadmap.category}
                  </span>
                  {activeRoadmap.targetDate && (
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                      <Calendar className="w-3.5 h-3.5" />
                      Mục tiêu: {formatShortDateVi(activeRoadmap.targetDate)}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                  {activeRoadmap.title}
                </h2>
                {activeRoadmap.description && (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-2xl">
                    {activeRoadmap.description}
                  </p>
                )}

                {/* Quick Inline Difficulty & Priority Selector for Smart Energy-Matched Scheduling */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="inline-flex items-center gap-1 text-[11px]">
                    <span className="text-zinc-400 mr-0.5">Độ khó:</span>
                    {(['hard', 'medium', 'easy'] as DifficultyLevel[]).map((d) => {
                      const active = (activeRoadmap.difficulty ?? 'medium') === d;
                      const meta = DIFFICULTY_META[d];
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            onUpdateRoadmap({ ...activeRoadmap, difficulty: d });
                            onNotify(
                              `Đã đặt "${activeRoadmap.title}" là ${meta.label} (${meta.energyHint}).`
                            );
                          }}
                          className={`px-2 py-0.5 rounded-md border font-medium transition-colors ${
                            active
                              ? meta.className
                              : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:border-zinc-400'
                          }`}
                          title={meta.energyHint}
                        >
                          {meta.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="inline-flex items-center gap-1 text-[11px]">
                    <span className="text-zinc-400 mr-0.5">Ưu tiên:</span>
                    {(['high', 'medium', 'low'] as Priority[]).map((p) => {
                      const active = (activeRoadmap.priority ?? 'medium') === p;
                      const pst = PRIORITY_STYLES[p];
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            onUpdateRoadmap({ ...activeRoadmap, priority: p });
                            onNotify(`Đã chuyển ưu tiên lộ trình sang mức ${pst.label}.`);
                          }}
                          className={`px-2 py-0.5 rounded-md border font-medium transition-colors ${
                            active
                              ? pst.className
                              : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:border-zinc-400'
                          }`}
                        >
                          {pst.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-[11px] text-zinc-400">
                  ⚡ Thuật toán xếp lịch: {DIFFICULTY_META[activeRoadmap.difficulty ?? 'medium'].energyHint}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const { url, tooLarge } = encodeRoadmapToShareUrl(
                      activeRoadmap,
                      account.displayName
                    );
                    if (tooLarge) {
                      onNotify(
                        'Lộ trình khá dài — bạn có thể dùng nút Xuất JSON để chia sẻ trọn bộ.',
                        'error'
                      );
                      return;
                    }
                    try {
                      await navigator.clipboard.writeText(url);
                      onNotify(
                        'Đã sao chép link chia sẻ lộ trình! Gửi cho bạn bè để họ nhân bản 1-click vào PathFlow.'
                      );
                    } catch {
                      onNotify(`Link chia sẻ: ${url}`);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 transition-colors"
                  title="Tạo đường dẫn công khai để bạn bè nhân bản lộ trình này về tài khoản PathFlow"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Chia sẻ link</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditRoadmap(activeRoadmap)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Xoá lộ trình "${activeRoadmap.title}"? Hành động này không thể hoàn tác.`
                      )
                    ) {
                      onDeleteRoadmap(activeRoadmap.id);
                    }
                  }}
                  className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-500/30 transition-colors"
                  title="Xoá lộ trình"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Progress bar */}
            {stats && (
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3 text-zinc-600 dark:text-zinc-300">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {stats.percent}% hoàn thành
                    </span>
                    <span>
                      ({stats.completedLessons}/{stats.totalLessons} bài học)
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      Ước tính còn lại:{' '}
                      <strong className="text-zinc-700 dark:text-zinc-200 font-medium">
                        {formatDurationVi(stats.remainingMinutes)}
                      </strong>
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${accent.bar} transition-[width] duration-300`}
                    style={{ width: `${stats.percent}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Filter & Add Milestone toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm bài học..."
                  className="pl-8 pr-3 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 w-48 sm:w-56"
                />
              </div>

              <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-0.5">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'todo', label: 'Chưa học' },
                    { id: 'done', label: 'Đã xong' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLessonFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      lessonFilter === f.id
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={openCreateMilestone}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm giai đoạn</span>
            </button>
          </div>

          {/* Milestones vertical roadmap */}
          <div className="relative space-y-4">
            {activeRoadmap.milestones.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Lộ trình này chưa có giai đoạn nào.
                </p>
                <button
                  type="button"
                  onClick={openCreateMilestone}
                  className="mt-3 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                >
                  Thêm giai đoạn đầu tiên
                </button>
              </div>
            ) : (
              activeRoadmap.milestones.map((ms, idx) => {
                const totalInMs = ms.lessons.length;
                const doneInMs = ms.lessons.filter((l) => l.completed).length;
                const msComplete = totalInMs > 0 && doneInMs === totalInMs;

                const visibleLessons = ms.lessons.filter((l) => {
                  if (lessonFilter === 'todo' && l.completed) return false;
                  if (lessonFilter === 'done' && !l.completed) return false;
                  if (
                    searchQuery.trim() &&
                    !l.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
                    !(l.notes ?? '').toLowerCase().includes(searchQuery.toLowerCase())
                  ) {
                    return false;
                  }
                  return true;
                });

                return (
                  <div key={ms.id} className="relative flex gap-3.5">
                    {/* Left step rail */}
                    <div className="hidden sm:flex flex-col items-center pt-4">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border transition-colors ${
                          msComplete
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {msComplete ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                      </div>
                      {idx < activeRoadmap.milestones.length - 1 && (
                        <div className="w-px flex-1 bg-zinc-200 dark:bg-zinc-800 my-1.5" />
                      )}
                    </div>

                    {/* Milestone Card */}
                    <div className="flex-1 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
                      <div className="px-4 py-3.5 bg-zinc-50/70 dark:bg-zinc-900/90 border-b border-zinc-100 dark:border-zinc-800/80 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => handleToggleCollapseMilestone(ms.id)}
                            className="mt-0.5 p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                            aria-label="Thu gọn/mở rộng"
                          >
                            {ms.collapsed ? (
                              <ChevronRight className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {ms.title}
                              </h3>
                              <span className="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                                {doneInMs}/{totalInMs}
                              </span>
                              {ms.dueDate && (
                                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                                  Hạn: {formatShortDateVi(ms.dueDate)}
                                </span>
                              )}
                            </div>
                            {ms.description && (
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                                {ms.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveMilestone(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 disabled:opacity-30"
                            title="Di chuyển lên"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveMilestone(idx, 1)}
                            disabled={idx === activeRoadmap.milestones.length - 1}
                            className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 disabled:opacity-30"
                            title="Di chuyển xuống"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditMilestone(ms)}
                            className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                            title="Sửa giai đoạn"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMilestone(ms.id)}
                            className="p-1 rounded text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
                            title="Xoá giai đoạn"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {!ms.collapsed && (
                        <div>
                          {visibleLessons.length === 0 ? (
                            <p className="px-5 py-4 text-xs text-zinc-400 dark:text-zinc-500">
                              {ms.lessons.length === 0
                                ? 'Chưa có bài học nào trong giai đoạn này.'
                                : 'Không có bài học phù hợp bộ lọc hiện tại.'}
                            </p>
                          ) : (
                            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                              {visibleLessons.map((lesson) => {
                                const prio = PRIORITY_STYLES[lesson.priority];
                                return (
                                  <div
                                    key={lesson.id}
                                    className="group px-4 py-3 flex items-start justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                                  >
                                    <div className="flex items-start gap-3 min-w-0 flex-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onToggleLessonComplete(
                                            activeRoadmap.id,
                                            ms.id,
                                            lesson.id
                                          )
                                        }
                                        className="mt-0.5 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0 transition-colors"
                                        aria-label="Hoàn thành bài học"
                                      >
                                        {lesson.completed ? (
                                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                        ) : (
                                          <Circle className="w-4 h-4" />
                                        )}
                                      </button>

                                      <div className="min-w-0 flex-1">
                                        <p
                                          className={`text-sm font-medium leading-snug ${
                                            lesson.completed
                                              ? 'line-through text-zinc-400 dark:text-zinc-500'
                                              : 'text-zinc-800 dark:text-zinc-100'
                                          }`}
                                        >
                                          {lesson.title}
                                        </p>
                                        {lesson.notes && (
                                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-2">
                                            {lesson.notes}
                                          </p>
                                        )}
                                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                          <span
                                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium border ${prio.className}`}
                                          >
                                            {prio.label}
                                          </span>
                                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                                            <Clock className="w-3 h-3" />
                                            {formatDurationVi(lesson.estimatedMinutes)}
                                          </span>
                                          {(lesson.resources && lesson.resources.length > 0
                                            ? lesson.resources
                                            : lesson.resourceUrl
                                            ? [
                                                {
                                                  id: 'legacy',
                                                  title: 'Tài liệu',
                                                  url: lesson.resourceUrl,
                                                  type: detectResourceType(lesson.resourceUrl),
                                                },
                                              ]
                                            : []
                                          ).map((res) =>
                                            res.url && !res.url.startsWith('data:') ? (
                                              <a
                                                key={res.id}
                                                href={res.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50/80 dark:bg-indigo-500/15 text-[11px] text-indigo-600 dark:text-indigo-300 hover:underline"
                                              >
                                                {res.type === 'video' ? (
                                                  <Video className="w-3 h-3" />
                                                ) : res.type === 'doc' ? (
                                                  <FileText className="w-3 h-3" />
                                                ) : (
                                                  <ExternalLink className="w-3 h-3" />
                                                )}
                                                <span className="max-w-[140px] truncate">
                                                  {res.title}
                                                </span>
                                              </a>
                                            ) : (
                                              <button
                                                key={res.id}
                                                type="button"
                                                onClick={() =>
                                                  setStudyTarget({
                                                    roadmapId: activeRoadmap.id,
                                                    milestoneId: ms.id,
                                                    lessonId: lesson.id,
                                                  })
                                                }
                                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-500/15 text-[11px] text-amber-700 dark:text-amber-300"
                                              >
                                                <FileText className="w-3 h-3" />
                                                <span className="max-w-[140px] truncate">
                                                  {res.title}
                                                </span>
                                              </button>
                                            )
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setStudyTarget({
                                            roadmapId: activeRoadmap.id,
                                            milestoneId: ms.id,
                                            lessonId: lesson.id,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                                        title="Mở phòng Học ngay kèm tài liệu & bộ đếm tập trung"
                                      >
                                        <Play className="w-3 h-3" />
                                        <span className="hidden sm:inline">Học ngay</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onScheduleLesson(activeRoadmap, ms.id, lesson)
                                        }
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                                        title="Đưa bài học này vào Timeline hằng ngày"
                                      >
                                        <CalendarPlus className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Xếp lịch</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openEditLesson(ms.id, lesson)}
                                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 opacity-70 group-hover:opacity-100"
                                        title="Chỉnh sửa bài học"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteLesson(ms.id, lesson.id)}
                                        className="p-1.5 rounded-md text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 opacity-70 group-hover:opacity-100"
                                        title="Xoá bài học"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="px-4 py-2.5 border-t border-zinc-100 dark:border-zinc-800/70 bg-zinc-50/40 dark:bg-zinc-900/40">
                            <button
                              type="button"
                              onClick={() => openCreateLesson(ms.id)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Thêm bài học vào giai đoạn này</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Modal: Create/Edit Roadmap */}
      <Modal
        open={roadmapModalOpen}
        title={editingRoadmap ? 'Chỉnh sửa lộ trình' : 'Tạo lộ trình học mới'}
        subtitle="Thiết lập mục tiêu học tập rõ ràng theo từng giai đoạn."
        onClose={() => setRoadmapModalOpen(false)}
      >
        <form onSubmit={handleSaveRoadmap} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Tên lộ trình *
            </label>
            <input
              type="text"
              required
              value={rmTitle}
              onChange={(e) => setRmTitle(e.target.value)}
              placeholder="Ví dụ: Học Backend Node.js & PostgreSQL"
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Mô tả mục tiêu
            </label>
            <textarea
              rows={2}
              value={rmDesc}
              onChange={(e) => setRmDesc(e.target.value)}
              placeholder="Kết quả bạn muốn đạt được sau khi hoàn thành..."
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Chủ đề
              </label>
              <input
                type="text"
                value={rmCategory}
                onChange={(e) => setRmCategory(e.target.value)}
                placeholder="Lập trình, Ngoại ngữ, Thiết kế..."
                className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Ngày hoàn thành dự kiến
              </label>
              <input
                type="date"
                value={rmTargetDate}
                onChange={(e) => setRmTargetDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Độ khó môn / dự án (Khớp năng lượng não)
              </label>
              <select
                value={rmDifficulty}
                onChange={(e) => setRmDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
              >
                <option value="hard">Khó — Xếp giờ Đỉnh năng lượng (90p · Tỷ trọng cao)</option>
                <option value="medium">Trung bình — Khung ổn định (60–75p)</option>
                <option value="easy">Dễ / Nhẹ — Khung nhẹ/chuyển tiếp (45p)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Thứ tự ưu tiên xếp lịch
              </label>
              <select
                value={rmPriority}
                onChange={(e) => setRmPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
              >
                <option value="high">Cao (Xếp trước &amp; ưu tiên đầu tuần)</option>
                <option value="medium">Trung bình (Cân bằng)</option>
                <option value="low">Thấp (Lấp vào khung rảnh nhẹ)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Màu nhận diện
            </label>
            <div className="flex items-center gap-2">
              {ACCENT_KEYS.map((key) => {
                const st = ACCENT_STYLES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRmColor(key)}
                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-transform ${
                      rmColor === key
                        ? 'border-zinc-900 dark:border-white scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    title={st.label}
                  >
                    <span className={`w-5 h-5 rounded-full ${st.dot}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRoadmapModalOpen(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Huỷ
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              {editingRoadmap ? 'Lưu thay đổi' : 'Tạo lộ trình'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create/Edit Milestone */}
      <Modal
        open={milestoneModalOpen}
        title={editingMilestone ? 'Chỉnh sửa giai đoạn' : 'Thêm giai đoạn mới'}
        onClose={() => setMilestoneModalOpen(false)}
      >
        <form onSubmit={handleSaveMilestone} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Tên giai đoạn *
            </label>
            <input
              type="text"
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="Ví dụ: Giai đoạn 3: Xây dựng dự án thực tế"
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Mô tả ngắn
            </label>
            <textarea
              rows={2}
              value={msDesc}
              onChange={(e) => setMsDesc(e.target.value)}
              placeholder="Trọng tâm của giai đoạn này..."
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Hạn hoàn thành
            </label>
            <input
              type="date"
              value={msDueDate}
              onChange={(e) => setMsDueDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMilestoneModalOpen(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Huỷ
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              {editingMilestone ? 'Lưu thay đổi' : 'Thêm giai đoạn'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create/Edit Lesson */}
      <Modal
        open={lessonModalOpen}
        title={editingLesson ? 'Chỉnh sửa bài học' : 'Thêm bài học mới'}
        onClose={() => setLessonModalOpen(false)}
      >
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Tiêu đề bài học *
            </label>
            <input
              type="text"
              required
              value={lsTitle}
              onChange={(e) => setLsTitle(e.target.value)}
              placeholder="Ví dụ: Thực hành Custom Hooks & Context API"
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Thời lượng ước tính (phút)
              </label>
              <input
                type="number"
                min={15}
                max={480}
                step={15}
                value={lsMinutes}
                onChange={(e) => setLsMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Độ ưu tiên
              </label>
              <select
                value={lsPriority}
                onChange={(e) => setLsPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="high">Cao</option>
                <option value="medium">Trung bình</option>
                <option value="low">Thấp</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Ghi chú / Checklist nhỏ
            </label>
            <textarea
              rows={2}
              value={lsNotes}
              onChange={(e) => setLsNotes(e.target.value)}
              placeholder="Ghi chú trọng tâm cần nắm..."
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Tài liệu &amp; Đường dẫn bài học ({lsResources.length})
            </label>
            {lsResources.length > 0 && (
              <div className="space-y-1.5">
                {lsResources.map((res) => (
                  <div
                    key={res.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <LinkIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="truncate font-medium">{res.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setLsResources((prev) => prev.filter((r) => r.id !== res.id))
                      }
                      className="text-zinc-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={newResTitle}
                onChange={(e) => setNewResTitle(e.target.value)}
                placeholder="Tên tài liệu / Video"
                className="sm:col-span-5 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <input
                type="url"
                value={newResUrl}
                onChange={(e) => setNewResUrl(e.target.value)}
                placeholder="https://youtube.com/... hoặc Drive/Docs"
                className="sm:col-span-5 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
              <button
                type="button"
                onClick={handleAddDraftResource}
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                + Thêm
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLessonModalOpen(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Huỷ
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              {editingLesson ? 'Lưu thay đổi' : 'Thêm bài học'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Study Now Room Modal */}
      {(() => {
        const targetRm = studyTarget
          ? roadmaps.find((r) => r.id === studyTarget.roadmapId) ?? null
          : null;
        const targetMs =
          targetRm && studyTarget
            ? targetRm.milestones.find((m) => m.id === studyTarget.milestoneId) ?? null
            : null;
        const targetLs =
          targetMs && studyTarget
            ? targetMs.lessons.find((l) => l.id === studyTarget.lessonId) ?? null
            : null;
        return (
          <StudyNowModal
            open={Boolean(studyTarget && targetRm && targetMs && targetLs)}
            userId={userId}
            account={account}
            appData={appData}
            roadmap={targetRm}
            milestoneId={targetMs?.id ?? null}
            lesson={targetLs}
            onClose={() => setStudyTarget(null)}
            onUpdateLesson={handleUpdateLessonFromStudy}
            onToggleComplete={onToggleLessonComplete}
            onAiUsed={onAiUsed}
            onOpenUpgrade={onOpenUpgrade}
            onQuizCompleted={onQuizCompleted}
            onFocusSessionCompleted={onFocusSessionCompleted}
          />
        );
      })()}
    </div>
  );
};
