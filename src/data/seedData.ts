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
      name: 'Ca sáng (06:00–12:00)',
      startMinute: 6 * 60,
      endMinute: 12 * 60,
      enabled: true,
    },
    {
      id: 'shift_afternoon',
      name: 'Ca chiều (12:00–17:00)',
      startMinute: 12 * 60,
      endMinute: 17 * 60,
      enabled: true,
    },
    {
      id: 'shift_evening',
      name: 'Ca tối (17:00–22:30)',
      startMinute: 17 * 60,
      endMinute: 22 * 60 + 30,
      enabled: true,
    },
  ];
}

export function createSE21A01Profile(): UserLifestyleProfile {
  return {
    userMode: 'student',
    focusStyle: 'study-first',
    targetShiftsPerWeek: 3,
    wakeTimeMinute: 6 * 60 + 15,
    sleepTimeMinute: 23 * 60,
    commuteMinutes: 20,
    studyHoursPerDayGoal: 3,
    lifeNote:
      'Ưu tiên học tốt 5 môn học kỳ SE21A01 (đặc biệt PRJ301 & CSD201), làm thêm 2–3 ca/tuần (chủ yếu tối T6 và cuối tuần) và giữ trọn Chủ nhật giữa tháng cho giải Liên Quân Garena.',
    workShifts: createDefaultWorkShifts(),
    fixedWeeklyEvents: [
      // Thứ 2
      {
        id: 'cls_mon_1',
        dayOfWeek: 1,
        title: 'PRJ301 - SE21A01 (Java Web)',
        subtitle: 'Gamma 302 · GV: hoangtv · Offline',
        startMinute: 7 * 60,
        durationMinutes: 135, // 07:00 - 09:15
        category: 'school',
      },
      {
        id: 'cls_mon_2',
        dayOfWeek: 1,
        title: 'CSD201 - SE21A01 (Data Structures)',
        subtitle: 'Gamma 302 · GV: DaoNTA14 · Offline',
        startMinute: 9 * 60 + 30,
        durationMinutes: 135, // 09:30 - 11:45
        category: 'school',
      },
      // Thứ 3
      {
        id: 'cls_tue_1',
        dayOfWeek: 2,
        title: 'JPD123 - SE21A01 (Tiếng Nhật A1.2)',
        subtitle: 'Gamma 305 · GV: suongnt4 · Offline',
        startMinute: 7 * 60,
        durationMinutes: 135,
        category: 'school',
      },
      {
        id: 'cls_tue_2',
        dayOfWeek: 2,
        title: 'IOT102 - SE21A01 (Internet of Things)',
        subtitle: 'Gamma 305 · GV: diennv13 · Offline',
        startMinute: 9 * 60 + 30,
        durationMinutes: 135,
        category: 'school',
      },
      // Thứ 4
      {
        id: 'cls_wed_1',
        dayOfWeek: 3,
        title: 'SWR302 - SE21A01 (Software Requirement)',
        subtitle: 'Gamma 302 · GV: trapt4 · Offline',
        startMinute: 7 * 60,
        durationMinutes: 135,
        category: 'school',
      },
      {
        id: 'cls_wed_2',
        dayOfWeek: 3,
        title: 'PRJ301 - SE21A01 (Java Web)',
        subtitle: 'Gamma 302 · GV: hoangtv · Offline',
        startMinute: 9 * 60 + 30,
        durationMinutes: 135,
        category: 'school',
      },
      // Thứ 5
      {
        id: 'cls_thu_1',
        dayOfWeek: 4,
        title: 'CSD201 - SE21A01 (Data Structures)',
        subtitle: 'Gamma 220 · GV: DaoNTA14 · Offline',
        startMinute: 7 * 60,
        durationMinutes: 135,
        category: 'school',
      },
      {
        id: 'cls_thu_2',
        dayOfWeek: 4,
        title: 'JPD123 - SE21A01 (Tiếng Nhật A1.2)',
        subtitle: 'Gamma 305 · GV: suongnt4 · Offline',
        startMinute: 9 * 60 + 30,
        durationMinutes: 135,
        category: 'school',
      },
      // Thứ 6 (Slot 1 trống, chỉ học Slot 2)
      {
        id: 'cls_fri_2',
        dayOfWeek: 5,
        title: 'SWR302 - SE21A01 (Software Requirement)',
        subtitle: 'Gamma 302 · GV: trapt4 · Offline',
        startMinute: 9 * 60 + 30,
        durationMinutes: 135,
        category: 'school',
      },
    ],
    monthlyEvents: [
      {
        id: 'me_garena_lq',
        title: 'Tổ chức giải Liên Quân Mobile (Garena)',
        description:
          'Sự kiện định kỳ Chủ nhật giữa tháng (12:00–22:00). Cần giữ sáng CN trống để ngủ đủ giấc & chuẩn bị hậu cần, không nhận ca làm cùng ngày.',
        dayOfWeek: 0, // Chủ nhật
        weekOfMonth: 2, // Tuần giữa tháng (Chủ nhật thứ 2)
        startMinute: 12 * 60,
        durationMinutes: 10 * 60, // 12:00 - 22:00
        category: 'event',
        enabled: true,
      },
    ],
  };
}

export function createSE21A01Roadmaps(): Roadmap[] {
  const today = getTodayKey();
  return [
    {
      id: 'rm_se21a01_sem',
      title: 'Lộ trình học kỳ SE21A01 (5 môn trọng tâm)',
      description:
        'Bám sát thời khóa biểu lớp SE21A01: ưu tiên thực hành code PRJ301 & CSD201, luyện đều tiếng Nhật JPD123, thực hành mạch IOT102 và tài liệu SRS cho SWR302.',
      category: 'Đại học · CNTT',
      color: 'indigo',
      targetDate: addDays(today, 70),
      createdAt: new Date().toISOString(),
      milestones: [
        {
          id: 'ms_prj301',
          title: 'PRJ301 — Java Web Application (Thứ 2 S1 & Thứ 4 S2 · hoangtv)',
          description: 'Môn nặng thực hành & project cuối kỳ — cần code hằng tuần.',
          dueDate: addDays(today, 30),
          collapsed: false,
          lessons: [
            {
              id: 'ls_prj_1',
              title: 'Thiết lập Tomcat, Servlet Lifecycle & mô hình MVC',
              notes: 'Chạy thử form GET/POST cơ bản trước buổi học Thứ 4.',
              estimatedMinutes: 90,
              priority: 'high',
              completed: true,
              completedAt: new Date().toISOString(),
            },
            {
              id: 'ls_prj_2',
              title: 'Kết nối JDBC + SQL Server, viết DAO Pattern CRUD',
              notes: 'Luyện kỹ phần query có tham số để tránh SQL Injection.',
              resourceUrl: 'https://docs.oracle.com/javase/tutorial/jdbc/basics/index.html',
              resources: [
                {
                  id: 'res_prj_jdbc',
                  title: 'Oracle JDBC Official Tutorial',
                  url: 'https://docs.oracle.com/javase/tutorial/jdbc/basics/index.html',
                  type: 'doc',
                },
                {
                  id: 'res_prj_note',
                  title: 'Checklist nhanh DAO Pattern',
                  type: 'note',
                  content:
                    '1. Tạo DBContext mở kết nối SQL Server.\n2. Dùng PreparedStatement thay vì Statement để chống SQL Injection.\n3. Đóng ResultSet, PreparedStatement, Connection trong try-with-resources.',
                },
              ],
              estimatedMinutes: 120,
              priority: 'high',
              completed: false,
            },
            {
              id: 'ls_prj_3',
              title: 'Session, Cookie, Filter phân quyền & hoàn thiện Assignment',
              notes: 'Xây dựng khung đăng nhập + giỏ hàng + quản trị.',
              estimatedMinutes: 120,
              priority: 'high',
              completed: false,
            },
          ],
        },
        {
          id: 'ms_csd201',
          title: 'CSD201 — Data Structures & Algorithms (Thứ 2 S2 & Thứ 5 S1 · DaoNTA14)',
          description: 'Cốt lõi cho PE (Practical Exam) — luyện code tay các cấu trúc dữ liệu.',
          dueDate: addDays(today, 35),
          collapsed: false,
          lessons: [
            {
              id: 'ls_csd_1',
              title: 'Singly / Doubly Linked List & các thao tác chèn, xoá, đảo ngược',
              notes: 'Tự code lại không nhìn tài liệu ít nhất 2 lần.',
              resourceUrl: 'https://visualgo.net/en/list',
              resources: [
                {
                  id: 'res_csd_vis',
                  title: 'VisuAlgo — Mô phỏng trực quan Linked List',
                  url: 'https://visualgo.net/en/list',
                  type: 'link',
                },
              ],
              estimatedMinutes: 90,
              priority: 'high',
              completed: false,
            },
            {
              id: 'ls_csd_2',
              title: 'Stack, Queue, Recursion & Binary Search Tree (BST)',
              notes: 'Nắm chắc duyệt cây Preorder, Inorder, Postorder, BFS và deleteByCopy.',
              estimatedMinutes: 120,
              priority: 'high',
              completed: false,
            },
            {
              id: 'ls_csd_3',
              title: 'Graph (BFS, DFS, Dijkstra) & Giải đề PE CSD201 mẫu',
              notes: 'Bấm giờ 85 phút như thi thật.',
              estimatedMinutes: 120,
              priority: 'high',
              completed: false,
            },
          ],
        },
        {
          id: 'ms_jpd123',
          title: 'JPD123 — Tiếng Nhật sơ cấp A1.2 (Thứ 3 S1 & Thứ 5 S2 · suongnt4)',
          description: 'Học đều mỗi ngày 25–30 phút thay vì dồn trước thi.',
          dueDate: addDays(today, 45),
          collapsed: false,
          lessons: [
            {
              id: 'ls_jpd_1',
              title: 'Ôn thể て (Te-form), từ vựng & Kanji các bài trọng tâm',
              notes: 'Dùng flashcard ôn nhanh vào sáng Thứ 6 trước giờ học.',
              estimatedMinutes: 60,
              priority: 'medium',
              completed: false,
            },
            {
              id: 'ls_jpd_2',
              title: 'Luyện nghe hội thoại & bài tập đọc hiểu chuẩn bị Progress Test',
              notes: 'Làm trọn bộ bài tập sách bài tập.',
              estimatedMinutes: 60,
              priority: 'medium',
              completed: false,
            },
          ],
        },
        {
          id: 'ms_iot102',
          title: 'IOT102 — Internet of Things (Thứ 3 S2 · diennv13)',
          description: 'Thực hành mạch, cảm biến và ý tưởng sản phẩm nhóm.',
          dueDate: addDays(today, 50),
          collapsed: false,
          lessons: [
            {
              id: 'ls_iot_1',
              title: 'Thực hành Arduino / ESP cơ bản: LED, nút bấm & cảm biến',
              notes: 'Kiểm tra sẵn kit mạch trước buổi lab Thứ 3.',
              estimatedMinutes: 75,
              priority: 'medium',
              completed: false,
            },
            {
              id: 'ls_iot_2',
              title: 'Thiết kế sơ đồ kết nối & hoàn thiện demo dự án nhóm IOT102',
              notes: 'Phân chia rõ phần cứng và phần mềm với thành viên nhóm.',
              estimatedMinutes: 90,
              priority: 'medium',
              completed: false,
            },
          ],
        },
        {
          id: 'ms_swr302',
          title: 'SWR302 — Software Requirement (Thứ 4 S1 & Thứ 6 S2 · trapt4)',
          description: 'Phân tích yêu cầu, viết SRS và luyện trắc nghiệm lý thuyết.',
          dueDate: addDays(today, 55),
          collapsed: false,
          lessons: [
            {
              id: 'ls_swr_1',
              title: 'Phân tích Functional / Non-functional & vẽ Use Case Diagram',
              notes: 'Chốt phạm vi bài tập nhóm sớm để không dồn deadline.',
              estimatedMinutes: 60,
              priority: 'medium',
              completed: false,
            },
            {
              id: 'ls_swr_2',
              title: 'Hoàn thiện tài liệu SRS & ôn ngân hàng câu hỏi SWR302',
              notes: 'Tóm tắt các chương chính thành sơ đồ tư duy.',
              estimatedMinutes: 75,
              priority: 'low',
              completed: false,
            },
          ],
        },
      ],
    },
  ];
}

export function createSE21A01WorkspaceData(): AppData {
  const profile = createSE21A01Profile();
  const roadmaps = createSE21A01Roadmaps();
  const today = getTodayKey();
  const currentWeek = generateBalancedWeekSchedule(profile, roadmaps, today);
  // Also pre-generate next week so navigating week forward already shows balanced plan
  const nextWeek = generateBalancedWeekSchedule(profile, roadmaps, addDays(today, 7));

  return {
    version: 2,
    profile,
    roadmaps,
    timelineBlocks: [...currentWeek.blocks, ...nextWeek.blocks],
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
          'Chào bạn! Tôi đã nạp sẵn thời khóa biểu lớp **SE21A01** (5 môn: PRJ301, CSD201, JPD123, IOT102, SWR302), 3 ca làm việc (`06:00–12:00`, `12:00–17:00`, `17:00–22:30`), mục tiêu **ưu tiên học tập (2–3 ca/tuần)** và sự kiện **Tổ chức giải Liên Quân Garena (Chủ nhật giữa tháng, 12:00–22:00)**.\n\n**Chiến lược cân bằng tôi đã xếp cho bạn:**\n• **Thứ 2 – Thứ 5**: Không xếp ca chiều (vì tan học 11:45 quá sát 12:00) và hạn chế ca tối để đảm bảo ngủ sớm trước Slot 1 `07:00`. Buổi chiều `14:00–16:00` tập trung code sâu PRJ301 & CSD201, chiều muộn thể dục/sinh hoạt, tối ôn bài nhẹ.\n• **Thứ 6**: Chỉ học Slot 2 (`09:30–11:45`) ⇒ xếp **Ca tối 17:00–22:30** rất đẹp vì sáng Thứ 7 rảnh.\n• **Thứ 7 & Chủ nhật thường**: Xếp **Ca chiều 12:00–17:00** (đủ 2–3 ca/tuần), buổi sáng rảnh học sâu và tối sinh hoạt/nghỉ ngơi.\n• **Tuần có giải Liên Quân Garena (CN giữa tháng)**: Tự động bỏ ca làm Chủ nhật, giữ sáng CN ngủ đủ giấc & chuẩn bị hậu cần trước `12:00–22:00`.\n\nBạn có thể hỏi tôi bất kỳ câu hỏi nào hoặc nhập **Gemini API Key** để kích hoạt tư vấn chuyên sâu bằng Gemini 3.8 Flash!',
      },
    ],
    theme: 'light',
  };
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
