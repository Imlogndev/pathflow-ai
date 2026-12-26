import {
  AppData,
  FocusStyle,
  Roadmap,
  UserLifestyleProfile,
  UserMode,
} from '../types';
import { addDays, createId, getTodayKey } from '../utils/date';
import { generateBalancedWeekSchedule } from '../utils/scheduler';

export function createDefaultWorkShifts() {
  return [
    {
      id: 'shift_morning',
      name: 'Ca sáng (07:30–11:30)',
      startMinute: 7 * 60 + 30,
      endMinute: 11 * 60 + 30,
      enabled: true,
    },
    {
      id: 'shift_afternoon',
      name: 'Ca chiều (13:30–17:30)',
      startMinute: 13 * 60 + 30,
      endMinute: 17 * 60 + 30,
      enabled: true,
    },
    {
      id: 'shift_evening',
      name: 'Ca tối (18:00–21:30)',
      startMinute: 18 * 60,
      endMinute: 21 * 60 + 30,
      enabled: true,
    },
  ];
}

export function createDemoWorkspaceData(): AppData {
  return createCustomUserWorkspaceData({
    displayName: 'Tài khoản Demo',
    roleTitle: 'Thành viên trải nghiệm',
    userMode: 'professional',
    focusStyle: 'balanced',
    targetShiftsPerWeek: 0,
    initialGoalTitle: 'Kế hoạch Công việc & Phát triển kỹ năng',
    initialGoalCategory: 'Công việc & Sự nghiệp',
  });
}

export interface NewUserOnboardingConfig {
  displayName: string;
  roleTitle: string;
  userMode?: UserMode;
  focusStyle: FocusStyle;
  targetShiftsPerWeek: number;
  workStartMinute?: number;
  workEndMinute?: number;
  workingDays?: number[];
  initialGoalTitle: string;
  initialGoalCategory: string;
}

export function createCustomUserWorkspaceData(
  config: NewUserOnboardingConfig
): AppData {
  const today = getTodayKey();
  const userMode: UserMode = config.userMode ?? 'professional';
  const workStart = config.workStartMinute ?? (userMode === 'professional' ? 8 * 60 + 30 : 9 * 60);
  const workEnd = config.workEndMinute ?? 17 * 60 + 30;
  const workingDays = config.workingDays ?? [1, 2, 3, 4, 5];

  const defaultFixedEvents =
    userMode === 'professional'
      ? [
          {
            id: createId('mtg'),
            dayOfWeek: 1,
            title: 'Họp giao ban đầu tuần & chốt mục tiêu',
            subtitle: 'Team Weekly Sync',
            startMinute: workStart + 30,
            durationMinutes: 45,
            category: 'school' as const,
          },
          {
            id: createId('mtg'),
            dayOfWeek: 5,
            title: 'Review tiến độ tuần & tổng kết KPI',
            subtitle: 'Weekly Review',
            startMinute: Math.max(15 * 60, workEnd - 90),
            durationMinutes: 45,
            category: 'school' as const,
          },
        ]
      : [];

  const profile: UserLifestyleProfile = {
    userMode,
    focusStyle: config.focusStyle,
    targetShiftsPerWeek: config.targetShiftsPerWeek,
    workStartMinute: workStart,
    workEndMinute: workEnd,
    workingDays,
    wakeTimeMinute: 6 * 60 + 30,
    sleepTimeMinute: 23 * 60,
    commuteMinutes: 20,
    studyHoursPerDayGoal:
      userMode === 'professional'
        ? 1
        : config.focusStyle === 'study-first'
        ? 3
        : 2,
    lifeNote:
      userMode === 'professional'
        ? `Hồ sơ người đi làm của ${config.displayName} (${config.roleTitle}). Ưu tiên Deep Work buổi sáng, giữ cân bằng thể thao & nâng cấp kỹ năng ngoài giờ.`
        : userMode === 'freelancer'
        ? `Hồ sơ Freelancer của ${config.displayName}. Chia khung tập trung sâu cho khách hàng và giữ giới hạn nghỉ ngơi chống kiệt sức.`
        : `Hồ sơ cá nhân của ${config.displayName} (${config.roleTitle}).`,
    workShifts: createDefaultWorkShifts(),
    fixedWeeklyEvents: defaultFixedEvents,
    monthlyEvents: [],
  };

  const roadmaps: Roadmap[] =
    userMode === 'professional'
      ? [
          {
            id: createId('rm'),
            title:
              config.initialGoalTitle.trim() ||
              'Kế hoạch Công việc & Phát triển sự nghiệp',
            description:
              'Tổ chức mục tiêu KPI, dự án trọng tâm trong giờ hành chính và lộ trình nâng cấp kỹ năng ngoài giờ.',
            category: config.initialGoalCategory.trim() || 'Công việc & Sự nghiệp',
            color: 'sky',
            targetDate: addDays(today, 60),
            createdAt: new Date().toISOString(),
            milestones: [
              {
                id: createId('ms'),
                title: 'Giai đoạn 1: Mục tiêu KPI & Dự án trọng tâm quý này',
                description: 'Ưu tiên làm trong khung Deep Work buổi sáng.',
                dueDate: addDays(today, 25),
                collapsed: false,
                lessons: [
                  {
                    id: createId('ls'),
                    title: 'Lập danh sách 3 kết quả then chốt (OKR/KPI) cần đạt tháng này',
                    estimatedMinutes: 60,
                    priority: 'high',
                    completed: false,
                  },
                  {
                    id: createId('ls'),
                    title: 'Hoàn thiện đầu việc dự án chính giai đoạn 1 & gửi review',
                    estimatedMinutes: 120,
                    priority: 'high',
                    completed: false,
                  },
                  {
                    id: createId('ls'),
                    title: 'Chuẩn hóa quy trình làm việc / checklist tránh sai sót lặp lại',
                    estimatedMinutes: 60,
                    priority: 'medium',
                    completed: false,
                  },
                ],
              },
              {
                id: createId('ms'),
                title: 'Giai đoạn 2: Nâng cấp kỹ năng chuyên môn (Upskilling ngoài giờ)',
                description: 'Duy trì 1 giờ học nhẹ nhàng buổi tối T2 / T4 / T6.',
                dueDate: addDays(today, 55),
                collapsed: false,
                lessons: [
                  {
                    id: createId('ls'),
                    title: 'Hoàn thành học phần nâng cao kỹ năng chuyên môn / AI công việc',
                    estimatedMinutes: 60,
                    priority: 'medium',
                    completed: false,
                  },
                  {
                    id: createId('ls'),
                    title: 'Ứng dụng công cụ mới để tự động hóa 1 tác vụ lặp lại hằng tuần',
                    estimatedMinutes: 90,
                    priority: 'medium',
                    completed: false,
                  },
                ],
              },
            ],
          },
        ]
      : [
          {
            id: createId('rm'),
            title: config.initialGoalTitle.trim() || 'Lộ trình học tập & phát triển cá nhân',
            description:
              'Lộ trình khởi tạo theo mục tiêu riêng của bạn. Bạn có thể tự chỉnh sửa hoặc nhờ AI gợi ý thêm giai đoạn chi tiết.',
            category: config.initialGoalCategory.trim() || 'Học tập',
            color: 'indigo',
            targetDate: addDays(today, 60),
            createdAt: new Date().toISOString(),
            milestones: [
              {
                id: createId('ms'),
                title: 'Giai đoạn 1: Xây dựng nền tảng & nhịp độ ổn định',
                description: 'Bắt đầu từ kiến thức/hạng mục cốt lõi đầu tiên.',
                dueDate: addDays(today, 20),
                collapsed: false,
                lessons: [
                  {
                    id: createId('ls'),
                    title: 'Xác định tài liệu & chia mục tiêu cụ thể theo từng tuần',
                    estimatedMinutes: 45,
                    priority: 'high',
                    completed: false,
                  },
                  {
                    id: createId('ls'),
                    title: 'Hoàn thành hạng mục cốt lõi đầu tiên + ghi chú tóm tắt',
                    estimatedMinutes: 60,
                    priority: 'high',
                    completed: false,
                  },
                  {
                    id: createId('ls'),
                    title: 'Thực hành ứng dụng kiểm tra kết quả thực tế',
                    estimatedMinutes: 75,
                    priority: 'medium',
                    completed: false,
                  },
                ],
              },
              {
                id: createId('ms'),
                title: 'Giai đoạn 2: Thực chiến chuyên sâu & hoàn thiện đầu ra',
                description: 'Áp dụng vào dự án thực tế hoặc đánh giá tổng hợp.',
                dueDate: addDays(today, 50),
                collapsed: false,
                lessons: [
                  {
                    id: createId('ls'),
                    title: 'Triển khai dự án / sản phẩm ứng dụng thực tế',
                    estimatedMinutes: 90,
                    priority: 'high',
                    completed: false,
                  },
                  {
                    id: createId('ls'),
                    title: 'Tổng kết bài học rút ra & tối ưu kết quả',
                    estimatedMinutes: 60,
                    priority: 'medium',
                    completed: false,
                  },
                ],
              },
            ],
          },
        ];

  const generated = generateBalancedWeekSchedule(profile, roadmaps, today);

  return {
    version: 2,
    profile,
    roadmaps,
    timelineBlocks: generated.blocks,
    aiSettings: {
      geminiApiKey: '',
      model: 'gemini-3.8-flash',
    },
    aiMessages: [
      {
        id: createId('msg'),
        role: 'assistant',
        engine: 'offline',
        createdAt: new Date().toISOString(),
        content:
          userMode === 'professional'
            ? `Chào **${config.displayName}**! Tôi đã thiết lập sẵn **Timeline làm việc chuẩn giờ hành chính** cho bạn (Deep Work sáng, phối hợp/họp, nghỉ trưa phục hồi, triển khai dự án chiều, chốt việc cuối ngày + thể thao & nâng cấp kỹ năng ngoài giờ).\n\nBạn có thể vào **Hồ sơ & Lịch cố định** để chỉnh lại giờ làm việc, thêm các cuộc họp định kỳ hằng tuần hoặc hỏi tôi cách tối ưu hiệu suất nhé!`
            : `Chào **${config.displayName}**! Tài khoản cá nhân của bạn đã sẵn sàng.\n\nBạn hãy vào mục **Hồ sơ & Lịch cố định** để nhập lịch cố định/giờ làm việc hoặc sự kiện định kỳ — sau đó bấm **AI Xếp tuần** để cân bằng 4 trụ cột: **Học tập & Phát triển · Công việc · Sinh hoạt · Nghỉ ngơi**!`,
      },
    ],
    theme: 'light',
  };
}

/**
 * Clean slate workspace for brand-new Cloud accounts (Email or Google):
 * zero fake timetables, zero sample tasks, zero mock roadmaps.
 */
export function createCleanNewCloudWorkspaceData(
  config: NewUserOnboardingConfig
): AppData {
  const userMode: UserMode = config.userMode ?? 'student';
  const workStart = config.workStartMinute ?? (userMode === 'professional' ? 8 * 60 + 30 : 9 * 60);
  const workEnd = config.workEndMinute ?? 17 * 60 + 30;
  const workingDays = config.workingDays ?? [1, 2, 3, 4, 5];

  const profile: UserLifestyleProfile = {
    userMode,
    focusStyle: config.focusStyle ?? 'balanced',
    targetShiftsPerWeek: config.targetShiftsPerWeek ?? 0,
    workStartMinute: workStart,
    workEndMinute: workEnd,
    workingDays,
    wakeTimeMinute: 6 * 60 + 30,
    sleepTimeMinute: 23 * 60,
    commuteMinutes: 20,
    studyHoursPerDayGoal: userMode === 'professional' ? 1 : 2,
    lifeNote: '',
    workShifts: createDefaultWorkShifts(),
    fixedWeeklyEvents: [],
    monthlyEvents: [],
  };

  return {
    version: 2,
    profile,
    roadmaps: [],
    timelineBlocks: [],
    aiSettings: {
      geminiApiKey: '',
      model: 'gemini-3.8-flash',
    },
    aiMessages: [
      {
        id: createId('msg'),
        role: 'assistant',
        engine: 'offline',
        createdAt: new Date().toISOString(),
        content: `Chào **${config.displayName}**! Không gian PathFlow mới của bạn đã sẵn sàng — bạn có thể quét ảnh TKB/PDF, tạo lịch nhanh qua 3 câu hỏi hoặc tự thêm việc đầu tiên bất cứ lúc nào.`,
      },
    ],
    theme: 'light',
  };
}
