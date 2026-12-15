import { AccentColor, DifficultyLevel, Roadmap } from '../types';
import { addDays, createId, getTodayKey } from '../utils/date';

export interface CommunityRoadmapTemplate {
  id: string;
  title: string;
  category: string;
  author: string;
  durationLabel: string;
  color: AccentColor;
  difficulty?: DifficultyLevel;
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
      flashcards?: { question: string; answer: string }[];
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
    category: 'Lập trình & Dữ liệu',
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
    category: 'Thiết kế',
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
    category: 'Kinh doanh & Tài chính',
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
    category: 'Kỹ năng & Công sở',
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
            flashcards: [
              {
                question: '4 thành phần giúp 1 Prompt AI công việc đạt độ chính xác cao?',
                answer: 'Vai trò (Role) + Ngữ cảnh dữ liệu (Context) + Đầu ra cụ thể (Format) + Ràng buộc kiểm chứng (Constraints).',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_japanese_n4_n3',
    title: 'Tiếng Nhật giao tiếp & JLPT N4 → N3 bền vững (SRS)',
    category: 'Ngoại ngữ',
    author: 'Cộng đồng PathFlow',
    durationLabel: '16 tuần · 60p/ngày',
    color: 'rose',
    difficulty: 'hard',
    description:
      'Kết hợp Spaced Repetition SM-2 cho Kanji & Ngữ pháp cốt lõi, kèm luyện nghe Shadowing 15 phút mỗi ngày.',
    tags: ['Tiếng Nhật', 'JLPT', 'Kanji', 'SM-2'],
    milestones: [
      {
        title: 'Giai đoạn 1: 300 Kanji nền tảng & Ngữ pháp liên kết câu',
        description: 'Ghi nhớ theo bộ thủ thay vì chép phạt thụ động.',
        lessons: [
          {
            title: 'Học 100 bộ thủ Kanji thường gặp & tạo thẻ Flashcard SM-2',
            notes: 'Ôn 15 phút sáng + 10 phút tối bằng chế độ Active Recall.',
            estimatedMinutes: 60,
            priority: 'high',
            resourceTitle: 'Jisho.org — Từ điển Kanji & Bộ thủ',
            resourceUrl: 'https://jisho.org/',
            resourceType: 'link',
            flashcards: [
              {
                question: 'Vì sao học Kanji theo bộ thủ + Spaced Repetition hiệu quả hơn chép phạt?',
                answer: 'Bộ thủ tạo liên kết ngữ nghĩa (Elaborative Encoding), còn SM-2 ép não truy xuất đúng lúc sắp quên.',
              },
            ],
          },
          {
            title: 'Luyện nghe Shadowing hội thoại đời sống & phân biệt trợ từ は/が/に/で',
            notes: 'Nghe nhắc lại không nhìn phụ đề 2 lượt trước khi đối chiếu transcript.',
            estimatedMinutes: 60,
            priority: 'medium',
          },
        ],
      },
      {
        title: 'Giai đoạn 2: Đọc hiểu đoạn văn ngắn & Luyện đề JLPT bấm giờ',
        description: 'Tăng tốc độ đọc lướt tìm ý chính và xử lý bẫy câu phủ định.',
        lessons: [
          {
            title: 'Giải 1 đề Đọc hiểu & Nghe hiểu bấm giờ + lập sổ lỗi sai',
            notes: 'Ghi lại 5 cấu trúc ngữ pháp hay nhầm nhất vào Flashcard.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_fullstack_web',
    title: 'Tự học Lập trình Web Fullstack (React, TypeScript & API) 12 tuần',
    category: 'Lập trình & Dữ liệu',
    author: 'Cộng đồng PathFlow',
    durationLabel: '12 tuần · 90p/ngày',
    color: 'indigo',
    difficulty: 'hard',
    description:
      'Đi từ HTML/CSS/TypeScript hiện đại đến React, Tailwind, REST API, Cơ sở dữ liệu và deploy sản phẩm thật.',
    tags: ['Fullstack', 'React', 'TypeScript', 'Web Dev'],
    milestones: [
      {
        title: 'Giai đoạn 1: Frontend hiện đại với TypeScript, React & Tailwind CSS',
        description: 'Nắm chắc Component, State, Hooks và thiết kế giao diện Responsive.',
        lessons: [
          {
            title: 'TypeScript căn bản, React Hooks & quản lý State sạch sẽ',
            notes: 'Xây 1 ứng dụng quản lý đầu việc hoàn chỉnh có lọc, tìm kiếm và lưu LocalStorage.',
            estimatedMinutes: 90,
            priority: 'high',
            resourceTitle: 'React Official Learn Guide',
            resourceUrl: 'https://react.dev/learn',
            resourceType: 'doc',
            flashcards: [
              {
                question: 'Khi nào cần dùng useMemo hoặc React.lazy trong ứng dụng React?',
                answer: 'useMemo để tránh tính toán nặng lặp lại mỗi lần render; React.lazy để chia nhỏ bundle và chỉ tải component khi người dùng mở.',
              },
            ],
          },
          {
            title: 'Xây REST API, Xác thực tài khoản (Auth) & Deploy Production',
            notes: 'Tách biệt Frontend và API, kiểm thử tự động trước khi phát hành.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
      {
        title: 'Giai đoạn 2: Dự án cuối khóa hoàn chỉnh & Portfolio GitHub',
        description: 'Hoàn thiện 1 sản phẩm Web chạy live kèm README và kiểm thử.',
        lessons: [
          {
            title: 'Hoàn thiện 1 sản phẩm Fullstack chạy thật + tối ưu tốc độ tải trang',
            notes: 'Đo tốc độ tải, kiểm thử trên màn hình điện thoại và viết tài liệu giới thiệu dự án.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_cs_dsa',
    title: 'Khoa học Máy tính & Cấu trúc dữ liệu – Giải thuật thực chiến',
    category: 'Lập trình & Dữ liệu',
    author: 'Cộng đồng PathFlow',
    durationLabel: '10 tuần · 90p/ngày',
    color: 'indigo',
    difficulty: 'hard',
    description:
      'Rèn tư duy giải thuật bài bản: Độ phức tạp Big-O, Cây, Đồ thị, Quy hoạch động và luyện phỏng vấn kỹ thuật.',
    tags: ['DSA', 'Thuật toán', 'Phỏng vấn Tech'],
    milestones: [
      {
        title: 'Giai đoạn 1: Mảng, Hai con trỏ, Cửa sổ trượt & Bảng băm',
        description: 'Nắm các mẫu tư duy chiếm 60% bài toán phỏng vấn thực tế.',
        lessons: [
          {
            title: 'Phân tích Big-O & 10 bài mẫu Two Pointers / Sliding Window',
            notes: 'Giải không nhìn lời giải 25 phút trước khi đọc gợi ý; tự viết lại sau 24h.',
            estimatedMinutes: 90,
            priority: 'high',
            resourceTitle: 'Visualgo — Trực quan hóa Cấu trúc dữ liệu & Thuật toán',
            resourceUrl: 'https://visualgo.net/',
            resourceType: 'link',
            flashcards: [
              {
                question: 'Khi nào nên dùng kỹ thuật Sliding Window thay vì 2 vòng lặp lồng nhau?',
                answer: 'Khi bài toán yêu cầu tìm dãy con liên tiếp thỏa điều kiện đơn điệu, giúp giảm độ phức tạp từ O(n²) xuống O(n).',
              },
            ],
          },
          {
            title: 'Stack, Queue, Linked List & Binary Search trên không gian đáp án',
            notes: 'Lập bảng so sánh thời gian truy cập, thêm, xóa của từng cấu trúc.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
      {
        title: 'Giai đoạn 2: Cây (Tree), Đồ thị (BFS/DFS) & Quy hoạch động (DP)',
        description: 'Chinh phục nhóm bài khó nhất bằng phương pháp tách bài toán con.',
        lessons: [
          {
            title: 'Duyệt BFS/DFS trên Cây & Đồ thị + Đường đi ngắn nhất Dijkstra',
            notes: 'Vẽ tay bảng trạng thái trên giấy trước khi code.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_pm_agile',
    title: 'Quản trị Dự án hiện đại (Agile, Scrum, BA & Giao tiếp đội nhóm)',
    category: 'Kỹ năng & Công sở',
    author: 'Cộng đồng PathFlow',
    durationLabel: '6 tuần · 60p/ngày',
    color: 'amber',
    difficulty: 'medium',
    description:
      'Lập kế hoạch phạm vi dự án, viết User Story chuẩn, quản trị rủi ro và vận hành Sprint trơn tru.',
    tags: ['Project Management', 'Agile', 'Scrum', 'BA'],
    milestones: [
      {
        title: 'Giai đoạn 1: Khung Agile/Scrum & Phân tích yêu cầu (PRD / User Story)',
        description: 'Chuyển ý tưởng mơ hồ thành backlog rõ ràng, đo lường được.',
        lessons: [
          {
            title: 'Viết PRD 1 trang & User Story kèm Acceptance Criteria rõ ràng',
            notes: 'Áp dụng tiêu chí INVEST để rà soát độ rõ của từng task.',
            estimatedMinutes: 60,
            priority: 'high',
            resourceTitle: 'Atlassian Agile Coach',
            resourceUrl: 'https://www.atlassian.com/agile',
            resourceType: 'doc',
          },
          {
            title: 'Quản trị rủi ro, ước lượng tiến độ & xử lý trễ deadline chuyên nghiệp',
            notes: 'Luyện kịch bản báo cáo trạng thái Đỏ/Vàng/Xanh cho cấp trên.',
            estimatedMinutes: 60,
            priority: 'medium',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_digital_marketing',
    title: 'Digital Marketing, Content & Tăng trưởng sản phẩm từ A–Z',
    category: 'Kinh doanh & Tài chính',
    author: 'Cộng đồng PathFlow',
    durationLabel: '8 tuần · 60p/ngày',
    color: 'emerald',
    difficulty: 'medium',
    description:
      'Nghiên cứu chân dung khách hàng, SEO cơ bản, Content Video ngắn, Phễu chuyển đổi và đọc chỉ số đo lường.',
    tags: ['Marketing', 'Content', 'SEO', 'Growth'],
    milestones: [
      {
        title: 'Giai đoạn 1: Nghiên cứu khách hàng, Thông điệp & Phễu chuyển đổi',
        description: 'Hiểu đúng nỗi đau người dùng trước khi viết bài hay chạy quảng cáo.',
        lessons: [
          {
            title: 'Xây chân dung khách hàng (ICP) & Khung viết Content AIDA / PAS',
            notes: 'Viết 3 bài đăng ngắn giải quyết đúng 1 vấn đề cụ thể và đo tỷ lệ tương tác.',
            estimatedMinutes: 60,
            priority: 'high',
            resourceTitle: 'Google Search Central — Hướng dẫn SEO cơ bản',
            resourceUrl: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide',
            resourceType: 'doc',
          },
          {
            title: 'Đọc hiểu phễu AARRR (Acquisition, Activation, Retention, Referral, Revenue)',
            notes: 'Xác định 1 chỉ số nghẽn cổ chai quan trọng nhất cần cải thiện tuần này.',
            estimatedMinutes: 60,
            priority: 'high',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_mobile_flutter',
    title: 'Lập trình App Mobile đa nền tảng (Flutter / React Native)',
    category: 'Lập trình & Dữ liệu',
    author: 'Cộng đồng PathFlow',
    durationLabel: '10 tuần · 90p/ngày',
    color: 'sky',
    difficulty: 'hard',
    description:
      'Xây dựng ứng dụng iOS & Android mượt mà: Layout responsive, Quản lý trạng thái, gọi API & phát hành Store.',
    tags: ['Mobile App', 'Flutter', 'React Native', 'iOS/Android'],
    milestones: [
      {
        title: 'Giai đoạn 1: Giao diện Mobile, Điều hướng & Quản lý State',
        description: 'Thành thạo điều hướng đa màn hình và bố cục thích ứng mọi kích thước máy.',
        lessons: [
          {
            title: 'Xây màn hình danh sách mượt, Bottom Navigation & Dark Mode chuẩn di động',
            notes: 'Kiểm thử trực tiếp trên máy ảo hoặc điện thoại thật.',
            estimatedMinutes: 90,
            priority: 'high',
            resourceTitle: 'Flutter Official Documentation',
            resourceUrl: 'https://docs.flutter.dev/',
            resourceType: 'doc',
          },
          {
            title: 'Kết nối REST API / Supabase, lưu đệm Offline & thông báo đẩy (Push)',
            notes: 'Xử lý đầy đủ trạng thái Loading, Empty và mất mạng.',
            estimatedMinutes: 90,
            priority: 'high',
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_communication_speaking',
    title: 'Giao tiếp chuyên nghiệp, Thuyết trình & Tư duy phản biện',
    category: 'Kỹ năng & Công sở',
    author: 'Cộng đồng PathFlow',
    durationLabel: '4 tuần · 30–45p/ngày',
    color: 'amber',
    difficulty: 'easy',
    description:
      'Trình bày ý tưởng mạch lạc bằng mô hình PREP/Pyramid, tự tin trả lời phỏng vấn và thương lượng công việc.',
    tags: ['Thuyết trình', 'Giao tiếp', 'Phỏng vấn'],
    milestones: [
      {
        title: 'Giai đoạn 1: Cấu trúc tư duy mạch lạc & Kể chuyện thuyết phục',
        description: 'Nói ngắn gọn, đi thẳng trọng tâm, tránh lan man.',
        lessons: [
          {
            title: 'Áp dụng mô hình PREP (Point – Reason – Example – Point) trong 2 phút',
            notes: 'Tự quay video 2 phút trả lời 1 câu hỏi phỏng vấn và xem lại để sửa tốc độ nói.',
            estimatedMinutes: 45,
            priority: 'high',
            flashcards: [
              {
                question: 'Mô hình PREP trong giao tiếp & thuyết trình gồm 4 bước nào?',
                answer: 'Point (Kết luận chính) → Reason (Lý do) → Example (Ví dụ/Số liệu) → Point (Chốt lại thông điệp).',
              },
            ],
          },
          {
            title: 'Luyện đặt câu hỏi sắc bén & phản biện lịch sự trong buổi họp/bảo vệ đồ án',
            notes: 'Tách biệt phản biện ý tưởng với công kích cá nhân.',
            estimatedMinutes: 45,
            priority: 'medium',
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
    difficulty: tpl.difficulty ?? 'medium',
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
          recallCards: l.flashcards?.map((fc) => ({
            id: createId('rc'),
            question: fc.question,
            answer: fc.answer,
          })),
        };
      }),
    })),
  };
}
