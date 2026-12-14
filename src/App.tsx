import { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Megaphone,
  X,
} from 'lucide-react';
import {
  AiSettings,
  AppData,
  FixedWeeklyEvent,
  LessonItem,
  NavTab,
  Roadmap,
  SystemAnnouncement,
  TimelineBlock,
  UserAccount,
  UserLifestyleProfile,
} from './types';
import {
  getAccounts,
  getActiveSessionAccount,
  loadAccountWorkspace,
  loadLocalAnnouncement,
  saveAccountWorkspace,
  setActiveSession,
  updateLocalAccountMeta,
} from './utils/accounts';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import {
  fetchActiveCloudSession,
  fetchCloudAnnouncement,
  saveCloudWorkspace,
  signOutCloudAccount,
} from './services/cloudService';
import { exportAppDataToJson, validateImportedData } from './utils/storage';
import {
  generateBalancedWeekSchedule,
  insertHangoutAndReschedule,
} from './utils/scheduler';
import { addDays, createId, getTodayKey, getWeekDates } from './utils/date';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { RoadmapView } from './components/RoadmapView';
import { TimelineView } from './components/TimelineView';
import { SmartImportView } from './components/SmartImportView';
import { AiAdvisorView } from './components/AiAdvisorView';
import { ProfileView } from './components/ProfileView';
import { AdminView } from './components/AdminView';
import { BlockModal, BlockModalDraft } from './components/BlockModal';
import { HangoutModal } from './components/HangoutModal';

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

export function App() {
  const isCloud = isSupabaseConfigured;
  const [accounts, setAccounts] = useState<UserAccount[]>(() =>
    isCloud ? [] : getAccounts()
  );
  const [activeAccount, setActiveAccount] = useState<UserAccount | null>(() =>
    isCloud ? null : getActiveSessionAccount()
  );
  const [data, setData] = useState<AppData | null>(() => {
    if (isCloud) return null;
    const session = getActiveSessionAccount();
    return session ? loadAccountWorkspace(session) : null;
  });
  const [bootingCloud, setBootingCloud] = useState<boolean>(isCloud);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>(
    'saved'
  );
  const skipNextCloudSaveRef = useRef(true);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(() => {
    if (isCloud) return null;
    const session = getActiveSessionAccount();
    if (!session) return null;
    return loadAccountWorkspace(session).roadmaps[0]?.id ?? null;
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [blockDraft, setBlockDraft] = useState<BlockModalDraft | null>(null);
  const [hangoutModalOpen, setHangoutModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [announcement, setAnnouncement] = useState<SystemAnnouncement | null>(() =>
    isCloud ? null : loadLocalAnnouncement()
  );
  const [dismissedAnnAt, setDismissedAnnAt] = useState<string>('');

  // Load global announcement
  useEffect(() => {
    if (!isCloud) return;
    fetchCloudAnnouncement().then((ann) => {
      if (ann) setAnnouncement(ann);
    });
  }, [isCloud, activeAccount?.id]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  };

  // Boot Supabase cloud session if configured
  useEffect(() => {
    if (!isCloud || !supabase) return;
    let mounted = true;

    fetchActiveCloudSession()
      .then((res) => {
        if (!mounted) return;
        if (res) {
          skipNextCloudSaveRef.current = true;
          setActiveAccount(res.account);
          setData(res.data);
          setSelectedRoadmapId(res.data.roadmaps[0]?.id ?? null);
        }
      })
      .finally(() => {
        if (mounted) setBootingCloud(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setActiveAccount(null);
        setData(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [isCloud]);

  // Persist current account workspace (LocalStorage immediately, plus debounced Supabase Cloud sync)
  useEffect(() => {
    if (!activeAccount || !data) return;

    if (!isCloud) {
      saveAccountWorkspace(activeAccount.id, data);
      return;
    }

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    setSyncStatus('saving');
    const timer = setTimeout(() => {
      saveCloudWorkspace(activeAccount, data).then((ok) => {
        setSyncStatus(ok ? 'saved' : 'error');
      });
    }, 700);

    return () => clearTimeout(timer);
  }, [activeAccount, data, isCloud]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (data?.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data?.theme]);

  const handleAuthenticated = (account: UserAccount, cloudData?: AppData) => {
    if (isCloud && cloudData) {
      skipNextCloudSaveRef.current = true;
      setActiveAccount(account);
      setData(cloudData);
      setSelectedRoadmapId(cloudData.roadmaps[0]?.id ?? null);
      setSyncStatus('saved');
    } else {
      setAccounts(getAccounts());
      setActiveAccount(account);
      const ws = loadAccountWorkspace(account);
      setData(ws);
      setSelectedRoadmapId(ws.roadmaps[0]?.id ?? null);
    }
    setActiveTab('overview');
    setSelectedDate(getTodayKey());
    showToast(`Chào mừng ${account.displayName} quay trở lại!`);
  };

  const handleLogout = async () => {
    if (isCloud) {
      await signOutCloudAccount();
    } else {
      setActiveSession(null);
      setAccounts(getAccounts());
    }
    setActiveAccount(null);
    setData(null);
  };

  if (bootingCloud) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-300">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
          <span>Đang đồng bộ không gian làm việc từ Cloud...</span>
        </div>
      </div>
    );
  }

  if (!activeAccount || !data) {
    return (
      <AuthScreen
        accounts={accounts}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  // Helper: find free slot for scheduling a lesson
  const findNextAvailableSlot = (date: string, duration: number): number => {
    const sameDay = data.timelineBlocks
      .filter((b) => b.date === date)
      .sort((a, b) => a.startMinute - b.startMinute);

    let candidate = 14 * 60;
    for (const block of sameDay) {
      const blockEnd = block.startMinute + block.durationMinutes;
      if (candidate + duration <= block.startMinute) {
        return candidate;
      }
      if (candidate < blockEnd) {
        candidate = blockEnd;
      }
    }
    return Math.min(21 * 60 + 30, candidate);
  };

  // --- Theme & Backup ---
  const handleToggleTheme = () => {
    setData((prev) =>
      prev ? { ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' } : prev
    );
  };

  const handleExportJson = () => {
    exportAppDataToJson(data, activeAccount.username);
    showToast('Đã xuất file sao lưu JSON cho tài khoản này.');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateImportedData(parsed, data);
      if (!valid) {
        showToast('File JSON không đúng định dạng PathFlow.', 'error');
        return;
      }
      setData(valid);
      setSelectedRoadmapId(valid.roadmaps[0]?.id ?? null);
      showToast('Đã nhập dữ liệu từ file JSON thành công.');
    } catch {
      showToast('Không thể đọc file JSON. Vui lòng kiểm tra lại.', 'error');
    }
  };

  // --- Auto-generate Balanced Week ---
  const handleAutoGenerateWeek = (forceMonthlyEvent: boolean) => {
    const weekDates = getWeekDates(selectedDate);
    const weekSet = new Set(weekDates);

    const result = generateBalancedWeekSchedule(
      data.profile,
      data.roadmaps,
      selectedDate,
      { forceIncludeMonthlyEvent: forceMonthlyEvent }
    );

    setData((prev) => {
      if (!prev) return prev;
      // Keep blocks outside this week, replace this week with fresh balanced schedule
      const otherWeeks = prev.timelineBlocks.filter((b) => !weekSet.has(b.date));
      return {
        ...prev,
        timelineBlocks: [...otherWeeks, ...result.blocks],
      };
    });

    const eventNote =
      result.summary.monthlyEventsTriggered.length > 0
        ? ` · Đã khóa sự kiện: ${result.summary.monthlyEventsTriggered[0]}`
        : '';

    showToast(
      `Đã xếp lịch cân bằng cả tuần (${result.summary.classesCount} buổi học, ${result.summary.shiftsCount} ca làm, ${result.summary.studyBlocksCount} khung tự học${eventNote}).`
    );
    setActiveTab('timeline');
  };

  // --- Roadmap handlers ---
  const handleCreateRoadmap = (roadmap: Roadmap) => {
    setData((prev) =>
      prev ? { ...prev, roadmaps: [roadmap, ...prev.roadmaps] } : prev
    );
    setSelectedRoadmapId(roadmap.id);
    showToast(`Đã tạo lộ trình "${roadmap.title}".`);
  };

  const handleUpdateRoadmap = (updated: Roadmap) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            roadmaps: prev.roadmaps.map((r) => (r.id === updated.id ? updated : r)),
          }
        : prev
    );
  };

  const handleDeleteRoadmap = (roadmapId: string) => {
    setData((prev) => {
      if (!prev) return prev;
      const nextRoadmaps = prev.roadmaps.filter((r) => r.id !== roadmapId);
      if (selectedRoadmapId === roadmapId) {
        setSelectedRoadmapId(nextRoadmaps[0]?.id ?? null);
      }
      return { ...prev, roadmaps: nextRoadmaps };
    });
    showToast('Đã xoá lộ trình học.');
  };

  const handleToggleLessonComplete = (
    roadmapId: string,
    milestoneId: string,
    lessonId: string
  ) => {
    setData((prev) => {
      if (!prev) return prev;
      let nextCompleted = false;
      const roadmaps = prev.roadmaps.map((rm) => {
        if (rm.id !== roadmapId) return rm;
        return {
          ...rm,
          milestones: rm.milestones.map((ms) => {
            if (ms.id !== milestoneId) return ms;
            return {
              ...ms,
              lessons: ms.lessons.map((l) => {
                if (l.id !== lessonId) return l;
                nextCompleted = !l.completed;
                return {
                  ...l,
                  completed: nextCompleted,
                  completedAt: nextCompleted ? new Date().toISOString() : undefined,
                };
              }),
            };
          }),
        };
      });

      const timelineBlocks = prev.timelineBlocks.map((b) =>
        b.linkedLessonId === lessonId ? { ...b, completed: nextCompleted } : b
      );

      return { ...prev, roadmaps, timelineBlocks };
    });
  };

  // --- Timeline handlers ---
  const handleToggleBlockComplete = (blockId: string) => {
    setData((prev) => {
      if (!prev) return prev;
      const target = prev.timelineBlocks.find((b) => b.id === blockId);
      if (!target) return prev;
      const nextCompleted = !target.completed;

      const timelineBlocks = prev.timelineBlocks.map((b) =>
        b.id === blockId ? { ...b, completed: nextCompleted } : b
      );

      let roadmaps = prev.roadmaps;
      if (target.linkedRoadmapId && target.linkedMilestoneId && target.linkedLessonId) {
        roadmaps = prev.roadmaps.map((rm) => {
          if (rm.id !== target.linkedRoadmapId) return rm;
          return {
            ...rm,
            milestones: rm.milestones.map((ms) => {
              if (ms.id !== target.linkedMilestoneId) return ms;
              return {
                ...ms,
                lessons: ms.lessons.map((l) =>
                  l.id === target.linkedLessonId
                    ? {
                        ...l,
                        completed: nextCompleted,
                        completedAt: nextCompleted ? new Date().toISOString() : undefined,
                      }
                    : l
                ),
              };
            }),
          };
        });
      }

      return { ...prev, timelineBlocks, roadmaps };
    });
  };

  const handleSaveBlock = (block: TimelineBlock, isNew: boolean) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            timelineBlocks: isNew
              ? [...prev.timelineBlocks, block]
              : prev.timelineBlocks.map((b) => (b.id === block.id ? block : b)),
          }
        : prev
    );
    setSelectedDate(block.date);
    showToast(isNew ? 'Đã thêm khung giờ vào Timeline.' : 'Đã cập nhật khung giờ.');
  };

  const handleUpdateBlockDirect = (block: TimelineBlock) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            timelineBlocks: prev.timelineBlocks.map((b) =>
              b.id === block.id ? block : b
            ),
          }
        : prev
    );
  };

  const handleDeleteBlock = (blockId: string) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            timelineBlocks: prev.timelineBlocks.filter((b) => b.id !== blockId),
          }
        : prev
    );
    showToast('Đã xoá khung giờ.');
  };

  const handleDuplicateBlockTomorrow = (block: TimelineBlock) => {
    const tomorrow = addDays(block.date, 1);
    const cloned: TimelineBlock = {
      ...block,
      id: createId('tb'),
      date: tomorrow,
      completed: false,
    };
    setData((prev) =>
      prev ? { ...prev, timelineBlocks: [...prev.timelineBlocks, cloned] } : prev
    );
    showToast('Đã nhân bản khung giờ sang ngày hôm sau.');
  };

  const handleConfirmHangout = (payload: {
    date: string;
    title: string;
    description?: string;
    startMinute: number;
    durationMinutes: number;
  }) => {
    const result = insertHangoutAndReschedule(data.timelineBlocks, payload);
    setData((prev) =>
      prev ? { ...prev, timelineBlocks: result.nextBlocks } : prev
    );
    setSelectedDate(payload.date);
    setHangoutModalOpen(false);
    if (result.movedBlocks.length > 0) {
      showToast(
        `Đã chốt kèo "${payload.title}"! ${result.movedBlocks.length} việc linh hoạt bị trùng đã tự dời gọn sang ngày hôm sau — đi chơi thoải mái nhé!`
      );
    } else {
      showToast(`Đã chốt kèo "${payload.title}" vào lịch! Đi chơi vui vẻ nhé!`);
    }
  };

  const handleScheduleLesson = (
    roadmap: Roadmap,
    milestoneId: string,
    lesson: LessonItem,
    date: string = getTodayKey()
  ) => {
    const duration = Math.max(15, Math.min(240, lesson.estimatedMinutes || 60));
    const startMinute = findNextAvailableSlot(date, duration);
    setBlockDraft({
      date,
      title: lesson.title,
      description: lesson.notes
        ? `${lesson.notes} (Lộ trình: ${roadmap.title})`
        : `Gắn từ lộ trình "${roadmap.title}"`,
      startMinute,
      durationMinutes: duration,
      category: 'study',
      priority: lesson.priority,
      completed: lesson.completed,
      linkedRoadmapId: roadmap.id,
      linkedMilestoneId: milestoneId,
      linkedLessonId: lesson.id,
    });
  };

  // --- AI & Profile handlers ---
  const handleUpdateAiSettings = (aiSettings: AiSettings) => {
    setData((prev) => (prev ? { ...prev, aiSettings } : prev));
  };

  const handleAppendAiMessages = (
    userText: string,
    assistantText: string,
    engine: 'gemini' | 'offline'
  ) => {
    const now = new Date().toISOString();
    setData((prev) =>
      prev
        ? {
            ...prev,
            aiMessages: [
              ...prev.aiMessages,
              { id: createId('msg'), role: 'user', content: userText, createdAt: now },
              {
                id: createId('msg'),
                role: 'assistant',
                content: assistantText,
                createdAt: now,
                engine,
              },
            ],
          }
        : prev
    );
  };

  const handleClearAiChat = () => {
    setData((prev) =>
      prev ? { ...prev, aiMessages: prev.aiMessages.slice(0, 1) } : prev
    );
  };

  const handleUpdateProfile = (profile: UserLifestyleProfile) => {
    setData((prev) => (prev ? { ...prev, profile } : prev));
  };

  const handleUpdateAccount = (patch: Partial<UserAccount>) => {
    setActiveAccount((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (!isCloud) {
        updateLocalAccountMeta(next);
        setAccounts(getAccounts());
      }
      return next;
    });
  };

  // --- Apply Smart Import (Image / Text / External AI JSON) ---
  const handleApplySmartImport = (
    bundle: { roadmap?: Roadmap; fixedEvents: FixedWeeklyEvent[] },
    autoScheduleWeek: boolean
  ) => {
    const nextRoadmaps = bundle.roadmap
      ? [bundle.roadmap, ...data.roadmaps]
      : data.roadmaps;
    const nextProfile: UserLifestyleProfile = {
      ...data.profile,
      fixedWeeklyEvents: [
        ...data.profile.fixedWeeklyEvents,
        ...bundle.fixedEvents,
      ],
    };

    if (autoScheduleWeek) {
      const weekDates = getWeekDates(selectedDate);
      const weekSet = new Set(weekDates);
      const result = generateBalancedWeekSchedule(
        nextProfile,
        nextRoadmaps,
        selectedDate
      );
      setData((prev) => {
        if (!prev) return prev;
        const otherWeeks = prev.timelineBlocks.filter((b) => !weekSet.has(b.date));
        return {
          ...prev,
          profile: nextProfile,
          roadmaps: nextRoadmaps,
          timelineBlocks: [...otherWeeks, ...result.blocks],
        };
      });
      if (bundle.roadmap) setSelectedRoadmapId(bundle.roadmap.id);
      setActiveTab('timeline');
      showToast(
        `Đã nhập dữ liệu (${bundle.roadmap ? '1 lộ trình mới' : ''}${
          bundle.roadmap && bundle.fixedEvents.length > 0 ? ' + ' : ''
        }${
          bundle.fixedEvents.length > 0
            ? `${bundle.fixedEvents.length} buổi lịch cố định`
            : ''
        }) và tự lập lịch tuần thành công!`
      );
    } else {
      setData((prev) =>
        prev
          ? {
              ...prev,
              profile: nextProfile,
              roadmaps: nextRoadmaps,
            }
          : prev
      );
      if (bundle.roadmap) {
        setSelectedRoadmapId(bundle.roadmap.id);
        setActiveTab('roadmaps');
      } else {
        setActiveTab('profile');
      }
      showToast('Đã đẩy dữ liệu nhập từ bên ngoài vào tài khoản của bạn!');
    }
  };

  return (
    <div className="min-h-screen flex bg-zinc-50/40 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Sidebar
        account={activeAccount}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        roadmaps={data.roadmaps}
        selectedRoadmapId={selectedRoadmapId}
        onSelectRoadmap={setSelectedRoadmapId}
        theme={data.theme}
        onToggleTheme={handleToggleTheme}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        syncMode={isCloud ? 'cloud' : 'local'}
        syncStatus={syncStatus}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile topbar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 border-b border-zinc-200/80 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-sm font-semibold">PathFlow</span>
            </div>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'overview', label: 'Tổng quan' },
                { id: 'roadmaps', label: 'Lộ trình' },
                { id: 'timeline', label: 'Timeline' },
                { id: 'import', label: 'Nhập AI' },
                { id: 'ai-coach', label: 'AI' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-2 py-1 rounded-md text-xs font-medium shrink-0 ${
                  activeTab === t.id
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        {/* Global Admin Broadcast Announcement Banner */}
        {announcement?.active &&
          announcement.message.trim() &&
          dismissedAnnAt !== announcement.updatedAt && (
            <div
              className={`px-4 sm:px-6 py-2.5 text-xs flex items-center justify-between gap-3 border-b ${
                announcement.level === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200'
                  : announcement.level === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                  : 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Megaphone className="w-3.5 h-3.5 shrink-0" />
                <span className="font-medium truncate">{announcement.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setDismissedAnnAt(announcement.updatedAt)}
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                aria-label="Ẩn thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

        {/* Main workspace content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === 'overview' && (
            <OverviewView
              account={activeAccount}
              profile={data.profile}
              roadmaps={data.roadmaps}
              timelineBlocks={data.timelineBlocks}
              onToggleBlockComplete={handleToggleBlockComplete}
              onNavigateTab={setActiveTab}
              onOpenRoadmap={(id) => {
                setSelectedRoadmapId(id);
                setActiveTab('roadmaps');
              }}
              onQuickScheduleLesson={(rm, msId, ls) =>
                handleScheduleLesson(rm, msId, ls, getTodayKey())
              }
            />
          )}

          {activeTab === 'roadmaps' && (
            <RoadmapView
              userId={activeAccount.id}
              roadmaps={data.roadmaps}
              selectedRoadmapId={selectedRoadmapId}
              onSelectRoadmap={setSelectedRoadmapId}
              onCreateRoadmap={handleCreateRoadmap}
              onUpdateRoadmap={handleUpdateRoadmap}
              onDeleteRoadmap={handleDeleteRoadmap}
              onToggleLessonComplete={handleToggleLessonComplete}
              onScheduleLesson={(rm, msId, ls) =>
                handleScheduleLesson(rm, msId, ls, selectedDate)
              }
              onGoToSmartImport={() => setActiveTab('import')}
            />
          )}

          {activeTab === 'import' && (
            <SmartImportView
              account={activeAccount}
              data={data}
              onApplyImport={handleApplySmartImport}
              onGoToAiSettings={() => setActiveTab('ai-coach')}
              onNotify={showToast}
            />
          )}

          {activeTab === 'timeline' && (
            <TimelineView
              selectedDate={selectedDate}
              onChangeDate={setSelectedDate}
              blocks={data.timelineBlocks}
              roadmaps={data.roadmaps}
              onCreateBlockAt={(date, startMinute) =>
                setBlockDraft({
                  date,
                  title: '',
                  startMinute,
                  durationMinutes: 60,
                  category: 'study',
                  priority: 'medium',
                })
              }
              onEditBlock={(block) => setBlockDraft(block)}
              onUpdateBlock={handleUpdateBlockDirect}
              onToggleBlockComplete={handleToggleBlockComplete}
              onDuplicateBlockTomorrow={handleDuplicateBlockTomorrow}
              onDeleteBlock={handleDeleteBlock}
              onScheduleLessonToDate={handleScheduleLesson}
              onAutoGenerateWeek={handleAutoGenerateWeek}
              hasMonthlyEvents={data.profile.monthlyEvents.some((m) => m.enabled)}
              onOpenHangoutModal={() => setHangoutModalOpen(true)}
            />
          )}

          {activeTab === 'ai-coach' && (
            <AiAdvisorView
              account={activeAccount}
              data={data}
              selectedDate={selectedDate}
              onUpdateAiSettings={handleUpdateAiSettings}
              onAppendMessages={handleAppendAiMessages}
              onClearChat={handleClearAiChat}
              onAutoGenerateWeek={handleAutoGenerateWeek}
              onAddGeneratedRoadmap={(rm) => {
                handleCreateRoadmap(rm);
                setActiveTab('roadmaps');
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              account={activeAccount}
              profile={data.profile}
              onUpdateAccount={handleUpdateAccount}
              onUpdateProfile={handleUpdateProfile}
              onAutoGenerateWeek={handleAutoGenerateWeek}
            />
          )}

          {activeTab === 'admin' && activeAccount.role === 'admin' && (
            <AdminView
              currentAccount={activeAccount}
              announcement={announcement}
              onAnnouncementUpdated={(ann) => {
                setAnnouncement(ann);
                setDismissedAnnAt('');
              }}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {/* Shared Block Create / Edit Modal */}
      <BlockModal
        open={blockDraft !== null}
        draft={blockDraft}
        onClose={() => setBlockDraft(null)}
        onSave={handleSaveBlock}
        onDelete={handleDeleteBlock}
      />

      {/* Spontaneous Hangout / Social Rescheduler Modal */}
      <HangoutModal
        open={hangoutModalOpen}
        defaultDate={selectedDate}
        allBlocks={data.timelineBlocks}
        onClose={() => setHangoutModalOpen(false)}
        onConfirm={handleConfirmHangout}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg text-xs font-medium text-zinc-800 dark:text-zinc-100 max-w-md">
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}

export default App;
