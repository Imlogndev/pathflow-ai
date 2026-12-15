import { StudyProtocolId } from '../types';

export interface ScienceMethod {
  id: string;
  name: string;
  englishName: string;
  utility: 'very-high' | 'high' | 'avoid';
  utilityLabel: string;
  citation: string;
  finding: string;
  howToApply: string;
  scheduleRule: string;
  tags: string[];
}

export interface StudyProtocolPreset {
  id: StudyProtocolId;
  name: string;
  shortLabel: string;
  focusMinutes: number;
  breakMinutes: number;
  citation: string;
  summary: string;
  bestFor: string;
}

export const STUDY_PROTOCOLS: StudyProtocolPreset[] = [
  {
    id: 'ultradian-90',
    name: 'Chu kỳ Ultradian 90/20 (Khoa học thần kinh)',
    shortLabel: 'Ultradian 90/20',
    focusMinutes: 90,
    breakMinutes: 20,
    citation: 'Kleitman (BRAC) & Ericsson et al. (1993)',
    summary:
      'Tập trung sâu đúng 90 phút theo nhịp sinh học tỉnh táo tự nhiên của não, sau đó nghỉ hoàn toàn 20 phút không màn hình để xả adenosine.',
    bestFor: 'Lập trình, giải bài tập khó, viết báo cáo, Deep Work sáng/chiều',
  },
  {
    id: 'spaced-interleaved',
    name: 'Xen kẽ 3×30 + Lặp lại ngắt quãng (Interleaving)',
    shortLabel: 'Interleaving + SRS',
    focusMinutes: 90,
    breakMinutes: 20,
    citation: 'Cepeda et al. (2006) & Rohrer & Taylor (2007)',
    summary:
      'Trong 90 phút chia làm 3 chặng 30 phút đan xen 2–3 chủ đề liên quan thay vì học lì 1 dạng bài, kết hợp ôn lại sau 1–3–7–14 ngày.',
    bestFor: 'Ôn nhiều môn trong kỳ, thuật toán, toán học, ngoại ngữ & luyện đề',
  },
  {
    id: 'pomodoro-50',
    name: 'Deep Pomodoro 50/10 (Cân bằng bền bỉ)',
    shortLabel: 'Pomodoro 50/10',
    focusMinutes: 50,
    breakMinutes: 10,
    citation: 'Cirillo / DeskTime 52-17 Productivity Study',
    summary:
      '50 phút tập trung không xao nhãng + 10 phút đứng dậy vận động/uống nước. Đủ dài để vào trạng thái Flow nhưng không gây quá tải.',
    bestFor: 'Đọc giáo trình, làm bài tập vừa, tự học buổi tối sau ca làm',
  },
  {
    id: 'pomodoro-25',
    name: 'Pomodoro 25/5 (Chống trì hoãn)',
    shortLabel: 'Pomodoro 25/5',
    focusMinutes: 25,
    breakMinutes: 5,
    citation: 'Cirillo & Zeigarnik Effect (1927)',
    summary:
      'Chia nhỏ nhiệm vụ lớn thành phiên 25 phút để vượt qua rào cản tâm lý ban đầu khi mệt mỏi hoặc khó bắt đầu.',
    bestFor: 'Ngày mệt, mới đi làm về, hoặc môn học đang ngại mở ra',
  },
];

export const SCIENCE_METHODS: ScienceMethod[] = [
  {
    id: 'active-recall',
    name: 'Gợi nhớ chủ động (Tự kiểm tra)',
    englishName: 'Active Recall / Testing Effect',
    utility: 'very-high',
    utilityLabel: 'Hiệu quả cao nhất',
    citation: 'Roediger & Karpicke (2006); Dunlosky et al. (2013)',
    finding:
      'Sau 1 tuần, nhóm tự kiểm tra nhớ lại đạt 50–61% kiến thức so với chỉ ~40% ở nhóm đọc đi đọc lại. Việc đọc lại chỉ tạo "ảo giác đã hiểu" (Illusion of Competence).',
    howToApply:
      'Sau mỗi 25–30 phút học, gấp tài liệu lại và tự viết/nói ra các ý cốt lõi (kỹ thuật Blurting / Feynman) hoặc làm câu hỏi trắc nghiệm không nhìn đáp án.',
    scheduleRule:
      'Mỗi block tự học trên PathFlow dành 15 phút cuối để gấp sách và tự kiểm tra lại.',
    tags: ['Ghi nhớ sâu', 'Ôn thi', 'Dunlosky High Utility'],
  },
  {
    id: 'spaced-repetition',
    name: 'Lặp lại ngắt quãng theo đường cong quên',
    englishName: 'Spaced Repetition / Distributed Practice',
    utility: 'very-high',
    utilityLabel: 'Hiệu quả cao nhất',
    citation: 'Cepeda et al. (2006) — phân tích tổng hợp 317 thí nghiệm',
    finding:
      'Học rải đều theo khoảng cách mở rộng giúp lưu trữ trí nhớ dài hạn gấp nhiều lần so với học nhồi (cramming) cùng tổng số giờ, vì mỗi lần gợi nhớ lại ngay lúc sắp quên kích hoạt tái củng cố khớp thần kinh.',
    howToApply:
      'Ôn ngắn 20–30 phút theo nhịp vàng: +24 giờ (sau 1 đêm ngủ) → +3 ngày → +7 ngày → +14 ngày → +30 ngày.',
    scheduleRule:
      'Bật tự động chèn block "Ôn ngắt quãng (+24h / +3d)" vào ngày hôm sau khi xếp lịch cả kỳ.',
    tags: ['Nhịp 1-3-7-14', 'Chống học tủ', 'Dunlosky High Utility'],
  },
  {
    id: 'interleaving',
    name: 'Học đan xen chủ đề',
    englishName: 'Interleaved Practice',
    utility: 'high',
    utilityLabel: 'Hiệu quả cao',
    citation: 'Rohrer & Taylor (2007); Dunlosky et al. (2013)',
    finding:
      'Đan xen 2–3 môn hoặc dạng bài tập khác nhau buộc não phải liên tục phân biệt chiến lược giải thay vì làm theo quán tính, tăng mạnh khả năng xử lý đề thi lạ.',
    howToApply:
      'Không học lì 1 môn suốt 4 tiếng. Hãy luân phiên tối đa 90 phút/môn hoặc chia 3×30 phút giữa các chủ đề khác nhau.',
    scheduleRule:
      'Bộ xếp lịch tự động xoay vòng bài học từ nhiều lộ trình/môn khác nhau thay vì dồn 1 môn liên tiếp.',
    tags: ['Tư duy linh hoạt', 'Giải bài tập', 'Chống chán'],
  },
  {
    id: 'ultradian-chronobiology',
    name: 'Nhịp sinh học Ultradian 90/20 & Khung giờ vàng',
    englishName: 'Ultradian BRAC & Chronobiology',
    utility: 'high',
    utilityLabel: 'Hiệu quả cao',
    citation: 'Kleitman (BRAC); Ericsson et al. (1993)',
    finding:
      'Sự tỉnh táo của vỏ não trước trán đạt đỉnh theo chu kỳ ~90 phút (thường mạnh nhất lúc 08:30–11:30 và 14:30–17:00), sau đó suy giảm rõ rệt. Cố ngồi lì 3–4 tiếng liên tục làm hiệu suất tụt mạnh.',
    howToApply:
      'Đặt môn khó nhất vào sáng hoặc đầu chiều sau giấc ngủ trưa ngắn 20 phút. Nghỉ thật 15–20 phút sau mỗi 90 phút học.',
    scheduleRule:
      'Tự động ưu tiên Deep Focus 90p vào khung giờ năng lượng cao và giữ khoảng đệm 15–20 phút giữa các block.',
    tags: ['Deep Work', 'Năng lượng não', 'Chống kiệt sức'],
  },
  {
    id: 'sleep-consolidation',
    name: 'Củng cố trí nhớ bằng giấc ngủ & Power Nap',
    englishName: 'Sleep-Dependent Memory Consolidation',
    utility: 'very-high',
    utilityLabel: 'Thiết yếu sinh học',
    citation: 'Mazza et al. (2016, Psychological Science); Walker (2017)',
    finding:
      'Nghiên cứu cho thấy đặt giấc ngủ đêm xen giữa 2 phiên học giúp giảm một nửa thời gian cần để học lại và tăng gấp đôi độ bền trí nhớ so với học dồn trong cùng một ngày. Giấc ngủ sâu (SWS) chuyển ký ức từ Hippocampus sang Vỏ não mới.',
    howToApply:
      'Ngủ đủ 7–8.5 tiếng/đêm, tuyệt đối tránh thức trắng đêm trước ngày thi; chợp mắt trưa 20–25 phút (tránh ngủ quá 40 phút gây quán tính ngủ).',
    scheduleRule:
      'Khóa giờ nghỉ trưa 12:00–13:15 và tránh xếp ca làm khuya trước sáng có tiết học sớm 07:00.',
    tags: ['Ngủ đủ 7–8h', 'Power Nap 20p', 'Trí nhớ dài hạn'],
  },
  {
    id: 'buffer-70-rule',
    name: 'Quy tắc 70% & Lập kế hoạch Nếu–Thì',
    englishName: '70% Capacity Buffer & Implementation Intentions',
    utility: 'high',
    utilityLabel: 'Bền vững thực tế',
    citation: 'Kahneman & Tversky (Planning Fallacy); Gollwitzer (1999)',
    finding:
      'Con người luôn đánh giá thấp thời gian thực tế hoàn thành việc (Planning Fallacy). Xếp kín 100% lịch khiến chỉ 1 việc đột xuất làm đổ vỡ cả tuần; ngược lại, lập kịch bản "Nếu X xảy ra → Thì làm Y" tăng tỷ lệ thực hiện gấp 2–3 lần.',
    howToApply:
      'Chỉ lập lịch 70% quỹ thời gian, chừa 30% cho bạn bè, người thân, đi chơi và việc phát sinh. Dùng nút "Có kèo đi chơi" để tự dời việc không áp lực.',
    scheduleRule:
      'Chừa trống buổi tối linh hoạt & khóa sẵn lịch giải trí cuối tuần để duy trì kỷ luật suốt cả học kỳ.',
    tags: ['Chống vỡ lịch', 'Đời sống thực', 'Tâm lý hành vi'],
  },
  {
    id: 'low-utility-warning',
    name: 'Tránh bẫy học thụ động (Đọc lại & Tô màu)',
    englishName: 'Low-Utility Habits to Avoid',
    utility: 'avoid',
    utilityLabel: 'Nên tránh lạm dụng',
    citation: 'Dunlosky et al. (2013, Psychological Science in the Public Interest)',
    finding:
      'Gạch chân/tô highlight, đọc đi đọc lại slide nhiều lần và chép lại nguyên văn được xếp loại "Hiệu quả thấp" — tốn nhiều giờ nhưng điểm kiểm tra sau 1 tuần cải thiện không đáng kể.',
    howToApply:
      'Chuyển ngay từ đọc slide thụ động sang: tự đặt câu hỏi, làm bài tập ứng dụng, giải thích lại cho người khác hoặc vẽ sơ đồ từ trí nhớ.',
    scheduleRule:
      'Trong phòng "Học ngay", luôn hoàn thành 3 bước Active Recall trước khi đánh dấu xong bài.',
    tags: ['Cảnh báo', 'Đừng đọc thụ động'],
  },
];

export const ACTIVE_RECALL_CHECKLIST = [
  {
    id: 'blurting',
    label: 'Gấp tài liệu 3 phút & tự viết/nói lại 3 ý cốt lõi nhất vừa học (Active Recall)',
  },
  {
    id: 'feynman',
    label: 'Tự giải thích khái niệm khó nhất bằng ngôn ngữ đơn giản như dạy bạn mới (Feynman)',
  },
  {
    id: 'srs-prompt',
    label: 'Viết 1–2 câu hỏi tự kiểm tra vào ghi chú để ôn lại sau +24h (Spaced Repetition)',
  },
];

export function getStudyProtocolMeta(id?: StudyProtocolId): StudyProtocolPreset {
  return STUDY_PROTOCOLS.find((p) => p.id === id) ?? STUDY_PROTOCOLS[0];
}

export function buildScienceSystemPrompt(): string {
  return `CƠ SỞ KHOA HỌC BẮT BUỘC ÁP DỤNG KHI TƯ VẤN & LẬP LỊCH:
1. Active Recall / Testing Effect (Roediger & Karpicke, 2006; Dunlosky et al., 2013): Luôn khuyên tự kiểm tra, gấp tài liệu nhắc lại (Blurting/Feynman) thay vì đọc đi đọc lại hay tô highlight thụ động.
2. Spaced Repetition / Distributed Practice (Cepeda et al., 2006 — 317 thí nghiệm): Ôn tập rải đều theo nhịp +24h → +3 ngày → +7 ngày → +14 ngày giúp nhớ dài hạn vượt trội so với học nhồi.
3. Interleaving (Rohrer & Taylor, 2007): Đan xen 2–3 môn/chủ đề thay vì học lì 1 môn quá lâu để tăng khả năng giải bài mới.
4. Nhịp sinh học Ultradian 90/20 (Kleitman BRAC / Ericsson): Mỗi phiên tập trung sâu tối đa 90 phút (hoặc Pomodoro 50/10), nghỉ thật 15–20 phút; đặt môn nặng vào khung tỉnh táo sáng (08:30–11:30) hoặc đầu chiều sau nghỉ trưa.
5. Sleep Consolidation (Mazza et al., 2016; Walker, 2017): Bảo vệ giấc ngủ 7–8.5 tiếng và ngủ trưa ngắn 20 phút — ngủ giữa 2 phiên học giúp giảm một nửa thời gian học lại.
6. Quy tắc 70% & Lịch theo giai đoạn học kỳ (Kahneman Planning Fallacy; Gollwitzer, 1999): Không nhồi kín 100% lịch; phân biệt rõ giai đoạn Tiền học kỳ/Chạy đà (trước ngày khai giảng, ví dụ trước 04/01: tập trung chạy đà Priming, làm thêm/kỹ năng mềm, nạp năng lượng) → Giai đoạn Chính khóa (khóa lịch cố định + Spaced Repetition) → Giai đoạn Nước rút Ôn thi (tăng Practice Testing, bảo vệ giấc ngủ).`;
}
