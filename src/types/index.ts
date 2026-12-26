export type AccentColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';

export type Priority = 'low' | 'medium' | 'high';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type BlockCategory =
  | 'school'
  | 'study'
  | 'deep-focus'
  | 'review'
  | 'work'
  | 'event'
  | 'social'
  | 'personal'
  | 'break';

export type LifePillar = 'study' | 'income' | 'life' | 'rest';

export type FocusStyle = 'study-first' | 'balanced' | 'income-first';

export type StudyProtocolId =
  | 'ultradian-90'
  | 'pomodoro-50'
  | 'pomodoro-25'
  | 'spaced-interleaved';

export type TermPhase =
  | 'pre-term'
  | 'active-term'
  | 'exam-sprint'
  | 'post-term'
  | 'standard';

export interface TermScheduleConfig {
  termName?: string;
  termStartDate?: string; // YYYY-MM-DD
  termEndDate?: string; // YYYY-MM-DD
  examStartDate?: string; // YYYY-MM-DD (mặc định 14 ngày trước termEndDate)
}

export type UserMode = 'student' | 'professional' | 'freelancer';

export type NavTab =
  | 'overview'
  | 'focus-rooms'
  | 'tree-studio'
  | 'study-studio'
  | 'roadmaps'
  | 'timeline'
  | 'library'
  | 'import'
  | 'rewards'
  | 'ai-coach'
  | 'profile'
  | 'admin';

export type Chronotype = 'early-bird' | 'day-balanced' | 'night-owl';

export interface UserHabitProfile {
  chronotype: Chronotype;
  preferredStudyPeriod: 'auto' | 'morning' | 'afternoon' | 'evening';
  exerciseDays: number[]; // 0=CN, 1=T2 .. 6=T7
  exerciseTimeMinute: number; // VD: 17:30 = 1050
  preferredSocialDays: number[]; // VD: [6, 0] (T7, CN) hoặc [5, 6]
  maxDailyFocusHours: number; // VD: 2..6
  autoAdaptFromHistory: boolean; // Tự học khung giờ hoàn thành tốt nhất từ lịch sử
}

export interface RewardItem {
  id: string;
  title: string;
  description?: string;
  costPoints: number;
  category: 'treat' | 'fun' | 'rest' | 'shopping' | 'custom';
  emoji: string;
  durationMinutes?: number; // Nếu muốn xếp thẳng vào Timeline khi đổi thưởng
}

export interface RewardHistoryEntry {
  id: string;
  type: 'earn' | 'redeem';
  title: string;
  points: number; // dương nếu tích điểm, âm nếu đổi thưởng
  createdAt: string;
}

export interface UserRewardsState {
  points: number;
  totalEarned: number;
  streakDays: number;
  lastActiveDate?: string;
  catalog: RewardItem[];
  history: RewardHistoryEntry[];
  unlockedAllGarden?: boolean;
  unlockedItems?: string[];
  isTester?: boolean;
}

export type AccountRole = 'user' | 'admin';

export type PlanTier = 'free' | 'pro';

export interface FlashcardSrsState {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewDate: string; // YYYY-MM-DD
  lastReviewedAt?: string;
}

export interface ActiveRecallCard {
  id: string;
  question: string;
  answer: string;
  hint?: string;
  sourcePage?: number;
  sourceQuote?: string;
  difficulty?: 'normal' | 'hard';
  srs?: FlashcardSrsState;
}

export type ProPlanCode =
  | 'pro-monthly'
  | 'pro-semester'
  | 'pro-yearly'
  | 'pro-work';

export interface DemoPaymentOrder {
  id: string;
  orderCode: string;
  planCode: ProPlanCode;
  amountVnd: number;
  status: 'paid' | 'pending';
  createdAt: string;
  username: string;
}

export interface NotificationSettings {
  telegramChatId?: string;
  dailyDigestHour?: number; // 6..10, default 7
  enableBrowserReminders?: boolean;
  /** Native Android/iOS local notifications — default OFF until user toggles ON */
  nativeRemindersEnabled?: boolean;
  /** Lead time in minutes before each block starts (default 5) */
  remindBlocksBeforeMinutes?: number;
  /** Bundle due SRS flashcards into 1 daily reminder (default true when native enabled) */
  srsReminderEnabled?: boolean;
  srsReminderHour?: number; // 0..23, default 20
  srsReminderMinute?: number; // 0..59, default 0
  /** Suppress notifications during sleep/quiet hours (default true) */
  quietHoursEnabled?: boolean;
  quietHoursStartMinute?: number; // 0..1439, default profile.sleepTimeMinute
  quietHoursEndMinute?: number; // 0..1439, default profile.wakeTimeMinute
}

export interface PracticeMcqItem {
  id: string;
  question: string;
  options: string[]; // 4 lựa chọn A/B/C/D
  correctIndex: number; // 0..3
  explanation: string;
}

export interface PracticeWrittenItem {
  id: string;
  prompt: string;
  sampleSolution: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface PracticeExerciseSet {
  id: string;
  title: string;
  generatedAt: string;
  mcqs: PracticeMcqItem[];
  written: PracticeWrittenItem[];
}

export interface StudyChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface StudyMindmapBranch {
  topic: string;
  subpoints: string[];
}

export interface StudyPack {
  id: string;
  title: string;
  subjectTag: string;
  sourceName: string;
  sourceText: string;
  examDate?: string; // YYYY-MM-DD
  summaryBullets: string[];
  keyTerms: { term: string; meaning: string }[];
  mindmap: StudyMindmapBranch[];
  flashcards: ActiveRecallCard[];
  mcqs: PracticeMcqItem[];
  chatHistory: StudyChatMessage[];
  generatedBy: 'gemini' | 'local';
  createdAt: string;
  updatedAt: string;
}

export interface AiUsageTracker {
  date: string; // YYYY-MM-DD
  count: number;
}

export interface SocialLinks {
  facebook?: string;
  zalo?: string;
  github?: string;
  linkedin?: string;
  tiktok?: string;
  website?: string;
}

export interface UserContactInfo {
  email?: string;
  phone?: string;
  bio?: string;
  socialLinks?: SocialLinks;
}

export interface SystemAnnouncement {
  id: string;
  message: string;
  level: 'info' | 'warning' | 'success';
  active: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface AdminUserSummary {
  userId: string;
  username: string;
  displayName: string;
  roleTitle: string;
  avatarColor: AccentColor;
  role: AccountRole;
  planTier?: PlanTier;
  planExpiresAt?: string;
  isBanned: boolean;
  email?: string;
  phone?: string;
  socialLinks?: SocialLinks;
  userMode: UserMode;
  roadmapsCount: number;
  timelineBlocksCount: number;
  points?: number;
  isTester?: boolean;
  unlockedAllGarden?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type LessonResourceType = 'link' | 'video' | 'doc' | 'note' | 'file';

export interface LessonResource {
  id: string;
  title: string;
  type: LessonResourceType;
  url?: string;
  content?: string;
  fileName?: string;
}

export interface LessonItem {
  id: string;
  title: string;
  notes?: string;
  resourceUrl?: string;
  resources?: LessonResource[];
  recallCards?: ActiveRecallCard[];
  practiceSet?: PracticeExerciseSet;
  estimatedMinutes: number;
  priority: Priority;
  completed: boolean;
  completedAt?: string;
}

export interface Milestone {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  collapsed?: boolean;
  lessons: LessonItem[];
}

export interface Roadmap {
  id: string;
  title: string;
  description: string;
  category: string;
  color: AccentColor;
  difficulty?: DifficultyLevel; // Độ khó môn học / dự án -> tự chọn khung năng lượng & thời lượng
  priority?: Priority; // Độ ưu tiên lộ trình -> tự đẩy lên trước khi xếp lịch
  targetDate?: string;
  createdAt: string;
  milestones: Milestone[];
}

export interface TimelineBlock {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  description?: string;
  startMinute: number; // 0..1439
  durationMinutes: number; // multiples of 15
  category: BlockCategory;
  priority: Priority;
  completed: boolean;
  isAutoGenerated?: boolean;
  isLocked?: boolean;
  scienceTag?: string; // VD: 'Ultradian 90/20', 'Active Recall', 'Spaced +24h', 'Interleaving', 'Pre-Term Priming'
  linkedRoadmapId?: string;
  linkedMilestoneId?: string;
  linkedLessonId?: string;
  sourcePackId?: string;
  sourceKey?: string;
}

export interface WorkShiftTemplate {
  id: string;
  name: string; // VD: Ca sáng, Ca chiều, Ca tối
  startMinute: number;
  endMinute: number;
  enabled: boolean;
}

export interface FixedWeeklyEvent {
  id: string;
  dayOfWeek: number; // 0 = Chủ nhật, 1 = Thứ 2, ..., 6 = Thứ 7
  title: string;
  subtitle?: string; // Phòng học, giảng viên
  startMinute: number;
  durationMinutes: number;
  category: BlockCategory;
  effectiveFrom?: string; // YYYY-MM-DD (chỉ áp dụng lịch cố định từ ngày này)
  effectiveUntil?: string; // YYYY-MM-DD (dừng áp dụng sau ngày này)
}

export interface MonthlyRecurringEvent {
  id: string;
  title: string;
  description?: string;
  dayOfWeek: number; // 0 = Chủ nhật .. 6 = Thứ 7
  weekOfMonth: 1 | 2 | 3 | 4; // 2 hoặc 3 = giữa tháng
  startMinute: number;
  durationMinutes: number;
  category: BlockCategory;
  enabled: boolean;
}

export interface PublicProfileSettings {
  enabled: boolean;
  bio: string;
  showGarden: boolean;
  showStreak: boolean;
  showRoadmaps: boolean;
  sharedRoadmapIds?: string[];
}

export type PetVoiceTone = 'gentle' | 'funny' | 'firm';
export type PetQuoteSourceMode = 'mixed' | 'custom_only';

export interface PetCustomQuote {
  id: string;
  text: string; // plain text, max 100 chars
}

export interface CompanionPetSettings {
  petId: 'lofi-cat' | 'matcha-fox' | 'night-owl';
  customName: string; // max 24 chars
  tone: PetVoiceTone;
  sourceMode: PetQuoteSourceMode;
  showBubble: boolean;
  customQuotes: PetCustomQuote[];
  feedCount?: number;
  fedDate?: string;
  fedTodayCount?: number;
  freeMealGrantedDate?: string;
  freeMealUsedDate?: string;
}

export interface UserLifestyleProfile {
  userMode?: UserMode;
  focusStyle: FocusStyle;
  targetShiftsPerWeek: number;
  workStartMinute?: number; // VD: 510 (08:30) cho người đi làm
  workEndMinute?: number; // VD: 1050 (17:30) cho người đi làm
  workingDays?: number[]; // VD: [1,2,3,4,5] (T2-T6)
  wakeTimeMinute: number;
  sleepTimeMinute: number;
  commuteMinutes: number;
  studyHoursPerDayGoal: number;
  lifeNote: string;
  schoolName?: string; // Tên trường học, cơ sở đào tạo hoặc tổ chức (tuỳ chọn)
  syllabusStandard?: string; // Chuẩn đánh giá / hình thức thi / KPI (tuỳ chọn)
  termConfig?: TermScheduleConfig;
  studyMethod?: StudyProtocolId;
  enableSpacedRepetition?: boolean;
  habits?: UserHabitProfile;
  contact?: UserContactInfo;
  notifications?: NotificationSettings;
  publicProfile?: PublicProfileSettings;
  companionPet?: CompanionPetSettings;
  avatarUrl?: string;
  workShifts: WorkShiftTemplate[];
  fixedWeeklyEvents: FixedWeeklyEvent[];
  monthlyEvents: MonthlyRecurringEvent[];
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  engine?: 'gemini' | 'offline';
}

export interface AiSettings {
  geminiApiKey: string;
  model: 'gemini-3.8-flash' | 'gemini-4-argon' | 'gemini-3.5-flash-lite';
}

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  roleTitle: string;
  passwordHash: string;
  avatarColor: AccentColor;
  avatarUrl?: string;
  role?: AccountRole;
  planTier?: PlanTier;
  planExpiresAt?: string;
  isBanned?: boolean;
  email?: string;
  createdAt: string;
}

export interface ParsedImportBundle {
  summary: string;
  roadmap?: Roadmap;
  fixedEvents: FixedWeeklyEvent[];
  timelineBlocks: TimelineBlock[];
  detectedTermStartDate?: string; // YYYY-MM-DD
  detectedTermEndDate?: string; // YYYY-MM-DD
  engine: 'gemini' | 'offline' | 'json';
}

export interface FocusRoomNote {
  id: string;
  roomCode: string;
  roomName: string;
  title: string;
  content: string;
  roadmapId?: string;
  lessonTitle?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyncedWorkspaceExtras {
  gardenTrees?: unknown[];
  gardenUnlocks?: { unlockedSpecies: string[]; unlockedPets: string[] };
  customTree?: unknown;
  savedCustomTrees?: unknown[];
  friends?: unknown[];
  roomNotes?: FocusRoomNote[];
}

export interface AppData {
  version: number;
  profile: UserLifestyleProfile;
  roadmaps: Roadmap[];
  timelineBlocks: TimelineBlock[];
  aiSettings: AiSettings;
  aiMessages: AiChatMessage[];
  aiUsage?: AiUsageTracker;
  rewards?: UserRewardsState;
  syncedExtras?: SyncedWorkspaceExtras;
  theme: 'light' | 'dark';
}
