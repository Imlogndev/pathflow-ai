import { AccentColor, Roadmap } from '../types';
import { addDays, createId, getTodayKey } from '../utils/date';

export interface CommunityRoadmapTemplate {
  id: string;
  title: string;
  category: string;
  author: string;
  durationLabel: string;
  color: AccentColor;
  description: string;
  tags: string[];
  milestones: {
    title: string;
    description: string;
    lessons: {
      title: string;
      notes: string;
      estimatedMinutes: number;
      priority: 'high' | 'medium' | 'low';
      resourceTitle?: string;
      resourceUrl?: string;
      resourceType?: 'video' | 'doc' | 'link';
    }[];
  }[];
}

export const COMMUNITY_ROADMAP_TEMPLATES: CommunityRoadmapTemplate[] = [
  {
    id: 'tpl_ielts_90',
    title: 'Lộ trình IELTS 6.5 → 7.5+ trong 90 ngày (Khoa học)',
    category: 'Ngoại ngữ',
    author: 'Cộng đồng PathFlow',
    durationLabel: '12 tuần · 60–90p/ngày',
    color: 'rose',
    description:
      'Kết hợp Active Recall cho Từ vựng/Collocation, Shadowing Nghe–Nói và luyện đề bấm giờ 4 kỹ năng.',
    tags: ['IELTS', 'Ngoại ngữ', 'Spaced Repetition'],
    milestones: [
      {
        title: 'Giai đoạn 1 (Tuần 1–4): Nền tảng Phát âm, Ngữ pháp & Từ vựng học thuật',
        description: 'Xây phản xạ nghe chủ động và vốn collocation theo chủ đề lớn.',
        lessons: [
          {
            title: 'Hệ thống 15 chủ đề Collocation cốt lõi & nạp Flashcard SM-2',
            notes: 'Active Recall: Tự đặt 5 câu hoàn chỉnh cho mỗi nhóm chủ đề, không học từ rời rạc.',
            estimatedMinutes: 60,
            priority: 'high',
            resourceTitle: 'Cambridge Academic Dictionary',
            resourceUrl: 'https://dictionary.cambridge.org/',
            resourceType: 'link',
          },
          {
            title: 'Luyện Listening Part 1–2 bằng Dictation & phân tích bẫy paraphrasing',
            notes: 'Ghi lại danh sách các cặp từ đồng nghĩa hay xuất hiện trong đề.',
            estimatedMinutes: 60,
            priority: 'high',
            resourceTitle: 'British Council LearnEnglish Listening',
            resourceUrl: 'https://learnenglish.britishcouncil.org/skills/listening',
            resourceType: 'doc',
          },
        ],
      },
      {
        title: 'Giai đoạn 2 (Tuần 5–8): Chiến thuật Reading & Writing Task 1–2',
        description: 'Nắm chắc cấu trúc bài viết mạch lạc và kỹ năng đọc hiểu nhanh.',
        lessons: [
          {
            title: 'Writing Task 1: Mô tả biểu đồ xu hướng & so sánh số liệu chuẩn hóa',
            notes: 'Tự viết khung Overview trong 5 phút không nhìn bài mẫu.',
            estimatedMinutes: 90,
            priority: 'high',
          },
          {
            title: 'Writing Task 2: Lập dàn ý 4 dạng đề phổ biến (Opinion, Discussion, Problem, Two-part)',
            notes: 'Luyện viết 1 đoạn Body hoàn chỉnh với lập luận rõ ràng + ví dụ cụ thể.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
      {
        title: 'Giai đoạn 3 (Tuần 9–12): Full Mock Test bấm giờ & Speaking phản xạ',
        description: 'Thi thử định kỳ 2 đề/tuần, phân tích lỗi sai chuyên sâu.',
        lessons: [
          {
            title: 'Giải Full Test Listening + Reading bấm giờ nghiêm ngặt (Testing Effect)',
            notes: 'Phân loại lỗi sai theo 3 nhóm: Từ vựng, Đọc lướt ẩu, Hay bẫy paraphrasing.',
            estimatedMinutes: 90,
            priority: 'high',
          },
          {
            title: 'Luyện Speaking Part 1–2–3 (ghi âm 2 phút & tự sửa phát âm/ý tưởng)',
            notes: 'Dùng cấu trúc mở rộng ý: Quan điểm → Lý do → Ví dụ → So sánh.',
            estimatedMinutes: 60,
            priority: 'medium',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_data_analytics',
    title: 'Phân tích dữ liệu thực chiến (Excel, SQL, Python & BI)',
    category: 'Công nghệ & Dữ liệu',
    author: 'Cộng đồng PathFlow',
    durationLabel: '10 tuần · 90p/ngày',
    color: 'indigo',
    description:
      'Lộ trình đi từ tư duy dữ liệu kinh doanh đến SQL, Python Pandas và xây dựng Dashboard hoàn chỉnh.',
    tags: ['Data Analytics', 'SQL', 'Python'],
    milestones: [
      {
        title: 'Giai đoạn 1: Tư duy dữ liệu & Làm chủ truy vấn SQL',
        description: 'Trích xuất, lọc, nhóm và nối bảng dữ liệu sạch.',
        lessons: [
          {
            title: 'SQL cốt lõi: SELECT, WHERE, GROUP BY, HAVING & các loại JOIN',
            notes: 'Active Recall: Tự viết 5 câu truy vấn tính doanh thu theo tháng và nhóm khách hàng.',
            estimatedMinutes: 90,
            priority: 'high',
            resourceTitle: 'PostgreSQL Tutorial',
            resourceUrl: 'https://www.postgresqltutorial.com/',
            resourceType: 'doc',
          },
          {
            title: 'Window Functions (ROW_NUMBER, RANK, LAG/LEAD) & CTE phân tích nâng cao',
            notes: 'Thực hành bài toán tính tăng trưởng tháng (MoM) và giữ chân khách hàng.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
      {
        title: 'Giai đoạn 2: Làm sạch & Khám phá dữ liệu bằng Python Pandas',
        description: 'Tự động hóa xử lý dữ liệu lớn và trực quan hóa biểu đồ.',
        lessons: [
          {
            title: 'Python Pandas: Xử lý dữ liệu thiếu, trùng lặp & tổng hợp Pivot',
            notes: 'Thực hành trực tiếp trên 1 tập dữ liệu bán hàng mở.',
            estimatedMinutes: 90,
            priority: 'high',
            resourceTitle: 'Kaggle Learn — Pandas',
            resourceUrl: 'https://www.kaggle.com/learn/pandas',
            resourceType: 'link',
          },
          {
            title: 'Xây dựng Dashboard trực quan & kể chuyện bằng dữ liệu (Data Storytelling)',
            notes: 'Chọn đúng loại biểu đồ theo mục tiêu: Xu hướng, So sánh, Phân bố, Tỷ trọng.',
            estimatedMinutes: 90,
            priority: 'medium',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_uiux_product',
    title: 'Thiết kế UI/UX & Sản phẩm số với Figma từ con số 0',
    category: 'Thiết kế & Sáng tạo',
    author: 'Cộng đồng PathFlow',
    durationLabel: '8 tuần · 75p/ngày',
    color: 'violet',
    description:
      'Học tư duy người dùng, Wireframe, Auto Layout, Design System và hoàn thiện 1 Case Study Portfolio.',
    tags: ['UI/UX', 'Figma', 'Portfolio'],
    milestones: [
      {
        title: 'Giai đoạn 1: Nền tảng UX & Thành thạo Figma',
        description: 'Hiểu hành trình người dùng và nắm vững Auto Layout, Components.',
        lessons: [
          {
            title: 'Nghiên cứu người dùng, User Flow & Vẽ Wireframe độ trung thực thấp',
            notes: 'Chọn 1 ứng dụng quen thuộc và phân tích 3 điểm gây khó chịu cho người dùng.',
            estimatedMinutes: 75,
            priority: 'high',
          },
          {
            title: 'Figma Auto Layout, Constraints, Grid 8pt & Component Variants',
            notes: 'Tự dựng lại 1 màn hình Dashboard tối giản chuẩn khoảng cách & chữ.',
            estimatedMinutes: 90,
            priority: 'high',
            resourceTitle: 'Video hướng dẫn Figma Auto Layout',
            resourceUrl: 'https://www.youtube.com/results?search_query=figma+auto+layout+design+system+tutorial',
            resourceType: 'video',
          },
        ],
      },
      {
        title: 'Giai đoạn 2: Design System, Prototype & Viết Case Study',
        description: 'Đóng gói sản phẩm hoàn chỉnh để ứng tuyển hoặc nhận job Freelance.',
        lessons: [
          {
            title: 'Xây dựng hệ thống màu sắc, Typography & Prototype tương tác',
            notes: 'Kiểm tra độ tương phản màu (WCAG AA) và thử nghiệm bấm trên điện thoại.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_personal_finance',
    title: 'Quản lý Tài chính cá nhân & Kinh doanh tinh gọn cho Gen Z',
    category: 'Kinh tế & Tài chính',
    author: 'Cộng đồng PathFlow',
    durationLabel: '6 tuần · 45p/ngày',
    color: 'emerald',
    description:
      'Làm chủ dòng tiền cá nhân, quỹ dự phòng, đầu tư chỉ số an toàn và tư duy tạo thêm nguồn thu.',
    tags: ['Tài chính', 'Kinh doanh', 'Quản trị'],
    milestones: [
      {
        title: 'Giai đoạn 1: Minh bạch dòng tiền & Quy tắc phân bổ thu nhập',
        description: 'Kiểm soát chi tiêu không cảm tính và xây quỹ khẩn cấp 3–6 tháng.',
        lessons: [
          {
            title: 'Thiết lập bảng dòng tiền cá nhân (50/30/20 hoặc 6 chiếc lọ thực tế)',
            notes: 'Ghi chép trung thực 14 ngày để tìm 3 khoản chi rò rỉ lớn nhất.',
            estimatedMinutes: 45,
            priority: 'high',
          },
          {
            title: 'Hiểu lãi kép, lạm phát & phân biệt tài sản sinh lời vs tiêu sản',
            notes: 'Active Recall: Tự tính thử quy tắc 72 với mức lãi suất 8%/năm.',
            estimatedMinutes: 60,
            priority: 'medium',
            resourceTitle: 'Khan Academy — Personal Finance',
            resourceUrl: 'https://www.khanacademy.org/college-careers-more/personal-finance',
            resourceType: 'video',
          },
        ],
      },
      {
        title: 'Giai đoạn 2: Tư duy sản phẩm tinh gọn & Tăng thu nhập kỹ năng',
        description: 'Đóng gói kỹ năng cá nhân thành dịch vụ hoặc sản phẩm số.',
        lessons: [
          {
            title: 'Khung Lean Canvas 1 trang: Tìm vấn đề thật & kiểm chứng khách hàng đầu tiên',
            notes: 'Viết bản nháp Lean Canvas trong 30 phút cho 1 ý tưởng dịch vụ/sản phẩm nhỏ.',
            estimatedMinutes: 60,
            priority: 'high',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_office_productivity',
    title: 'Làm chủ Deep Work, OKR & AI Ứng dụng cho Người đi làm',
    category: 'Kỹ năng Công sở',
    author: 'Cộng đồng PathFlow',
    durationLabel: '6 tuần · 45p/ngày',
    color: 'sky',
    description:
      'Tối ưu hiệu suất giờ hành chính, ứng dụng AI viết báo cáo/phân tích và thăng tiến bền vững không burnout.',
    tags: ['Deep Work', 'OKR/KPI', 'AI Công sở'],
    milestones: [
      {
        title: 'Giai đoạn 1: Hệ thống Deep Work & Quản lý ưu tiên theo OKR',
        description: 'Tập trung 20% đầu việc tạo ra 80% kết quả thực tế.',
        lessons: [
          {
            title: 'Thiết kế lịch làm việc theo khung năng lượng & gom nhóm họp/email',
            notes: 'Bảo vệ tối thiểu 90 phút Deep Work mỗi sáng trước khi mở tin nhắn.',
            estimatedMinutes: 45,
            priority: 'high',
          },
          {
            title: 'Kỹ thuật viết Prompt AI chuẩn cho báo cáo, tổng hợp họp & kế hoạch dự án',
            notes: 'Xây 5 mẫu prompt dùng lại hằng tuần cho đúng công việc chuyên môn của bạn.',
            estimatedMinutes: 60,
            priority: 'high',
          },
        ],
      },
    ],
  },
];

export function instantiateCommunityTemplate(tpl: CommunityRoadmapTemplate): Roadmap {
  const today = getTodayKey();
  return {
    id: createId('rm'),
    title: tpl.title,
    description: tpl.description,
    category: tpl.category,
    color: tpl.color,
    targetDate: addDays(today, 60),
    createdAt: new Date().toISOString(),
    milestones: tpl.milestones.map((ms, idx) => ({
      id: createId('ms'),
      title: ms.title,
      description: ms.description,
      dueDate: addDays(today, (idx + 1) * 20),
      collapsed: false,
      lessons: ms.lessons.map((l) => {
        const resources =
          l.resourceUrl && l.resourceTitle
            ? [
                {
                  id: createId('res'),
                  title: l.resourceTitle,
                  url: l.resourceUrl,
                  type: l.resourceType ?? 'link',
                },
              ]
            : [];
        return {
          id: createId('ls'),
          title: l.title,
          notes: l.notes,
          estimatedMinutes: l.estimatedMinutes,
          priority: l.priority,
          completed: false,
          resourceUrl: resources[0]?.url,
          resources,
        };
      }),
    })),
  };
}
