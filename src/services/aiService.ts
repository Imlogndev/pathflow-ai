import { GoogleGenAI } from '@google/genai';
import {
  ActiveRecallCard,
  AppData,
  LessonItem,
  PracticeExerciseSet,
  PracticeMcqItem,
  PracticeWrittenItem,
  Roadmap,
  UserAccount,
} from '../types';
import { callServerAi, checkServerAiStatus } from './serverAiClient';
import { getAiQuotaStatus } from '../utils/planLimits';
import {
  addDays,
  createId,
  DAY_OPTIONS,
  formatDurationVi,
  formatMinutesToTime,
  formatShortDateVi,
  getTodayKey,
} from '../utils/date';
import { calculatePillarBreakdown, getTermPhaseForDate } from '../utils/scheduler';
import { buildScienceSystemPrompt, getStudyProtocolMeta } from '../data/scienceMethods';
import { getRoadmapStats } from '../utils/storage';
import { FOCUS_STYLE_META, USER_MODE_META } from '../utils/styles';

function dayName(dow: number): string {
  return DAY_OPTIONS.find((d) => d.value === dow)?.label ?? `Ngày ${dow}`;
}

function buildContextSummary(
  account: UserAccount,
  data: AppData,
  weekDates: string[]
): string {
  const { profile, roadmaps, timelineBlocks } = data;
  const breakdown = calculatePillarBreakdown(timelineBlocks, weekDates, profile);

  const classesStr =
    profile.fixedWeeklyEvents.length === 0
      ? 'Chưa khai báo lịch cố định hằng tuần.'
      : profile.fixedWeeklyEvents
          .map(
            (ev) =>
              `- ${dayName(ev.dayOfWeek)} ${formatMinutesToTime(ev.startMinute)}–${formatMinutesToTime(
                ev.startMinute + ev.durationMinutes
              )}: ${ev.title} (${ev.subtitle ?? ''})`
          )
          .join('\n');

  const shiftsStr = profile.workShifts
    .filter((s) => s.enabled)
    .map(
      (s) =>
        `- ${s.name}: ${formatMinutesToTime(s.startMinute)}–${formatMinutesToTime(s.endMinute)}`
    )
    .join('\n');

  const monthlyStr =
    profile.monthlyEvents.filter((m) => m.enabled).length === 0
      ? 'Không có.'
      : profile.monthlyEvents
          .filter((m) => m.enabled)
          .map(
            (m) =>
              `- ${m.title}: ${dayName(m.dayOfWeek)} tuần thứ ${m.weekOfMonth} trong tháng, ${formatMinutesToTime(
                m.startMinute
              )}–${formatMinutesToTime(m.startMinute + m.durationMinutes)}`
          )
          .join('\n');

  const roadmapsStr = roadmaps
    .map((rm) => {
      const s = getRoadmapStats(rm);
      const nextLessons = rm.milestones
        .flatMap((m) => m.lessons)
        .filter((l) => !l.completed)
        .slice(0, 4)
        .map((l) => l.title)
        .join('; ');
      return `- ${rm.title} [Độ khó: ${rm.difficulty ?? 'medium'} · Ưu tiên: ${
        rm.priority ?? 'medium'
      }] (${s.percent}%, ${s.completedLessons}/${s.totalLessons} bài). Bài sắp tới: ${
        nextLessons || 'Đã xong'
      }`;
    })
    .join('\n');

  const userMode = profile.userMode ?? 'student';
  const workHoursText =
    userMode === 'professional' || userMode === 'freelancer'
      ? `${formatMinutesToTime(profile.workStartMinute ?? 8 * 60 + 30)}–${formatMinutesToTime(
          profile.workEndMinute ?? 17 * 60 + 30
        )} (${(profile.workingDays ?? [1, 2, 3, 4, 5]).map(dayName).join(', ')})`
      : `${profile.targetShiftsPerWeek} ca làm thêm/tuần`;

  const today = getTodayKey();
  const phaseToday = getTermPhaseForDate(today, profile);
  const protocol = getStudyProtocolMeta(profile.studyMethod);
  const termSummary = profile.termConfig?.termStartDate
    ? `${profile.termConfig.termName || 'Học kỳ'}: ${formatShortDateVi(
        profile.termConfig.termStartDate
      )} → ${formatShortDateVi(profile.termConfig.termEndDate || '') || 'Chưa chốt'} (${
        phaseToday.label
      })`
    : 'Chưa thiết lập ngày bắt đầu/kết thúc học kỳ';

  return `THÔNG TIN NGƯỜI DÙNG (Hôm nay: ${formatShortDateVi(today)}):
- Tên: ${account.displayName} (${account.roleTitle})
- Nhóm người dùng: ${USER_MODE_META[userMode].label}
- Phong cách ưu tiên: ${FOCUS_STYLE_META[profile.focusStyle].label}
- Phương pháp học khoa học đang bật: ${protocol.name} (${protocol.citation}) · Spaced Repetition +24h: ${
    profile.enableSpacedRepetition !== false ? 'Đang bật' : 'Tắt'
  }
- Giai đoạn học kỳ / kế hoạch: ${termSummary}${
    profile.schoolName || profile.syllabusStandard
      ? `\n- Trường / Tổ chức & Chuẩn đánh giá: ${profile.schoolName || 'Chưa ghi'} · ${
          profile.syllabusStandard || 'Chuẩn học thuật tổng quát'
        }`
      : ''
  }
- Giờ làm việc / Mục tiêu công việc: ${workHoursText}
- Giờ dậy / Giờ ngủ: ${formatMinutesToTime(profile.wakeTimeMinute)} / ${formatMinutesToTime(
    profile.sleepTimeMinute
  )} (đệm di chuyển ${profile.commuteMinutes} phút)
- Ghi chú cá nhân: ${profile.lifeNote}

LỊCH CỐ ĐỊNH HẰNG TUẦN (Học / Công việc cố định):
${classesStr}

KHUNG CA LÀM VIỆC CÓ THỂ CHỌN:
${shiftsStr || 'Chưa thiết lập'}

SỰ KIỆN ĐỊNH KỲ THEO THÁNG:
${monthlyStr}

LỘ TRÌNH HỌC TẬP HIỆN TẠI:
${roadmapsStr || 'Chưa có lộ trình'}

PHÂN BỔ 4 TRỤ CỘT TUẦN ĐANG XEM (${weekDates[0]} → ${weekDates[6]}):
- Học tập: ${formatDurationVi(breakdown.minutes.study)}
- Kiếm tiền & Sự kiện: ${formatDurationVi(breakdown.minutes.income)} (${breakdown.shiftsScheduled} ca làm)
- Sinh hoạt cuộc sống: ${formatDurationVi(breakdown.minutes.life)}
- Nghỉ ngơi phục hồi: ${formatDurationVi(breakdown.minutes.rest)}
- Điểm cân bằng hiện tại: ${breakdown.balanceScore}/100`;
}

function generateOfflineAdvice(
  question: string,
  account: UserAccount,
  data: AppData,
  weekDates: string[]
): string {
  const { profile, roadmaps, timelineBlocks } = data;
  const breakdown = calculatePillarBreakdown(timelineBlocks, weekDates, profile);
  const q = question.toLowerCase();

  const lines: string[] = [];

  if (
    /(khoa học|nghiên cứu|phương pháp|nhớ lâu|active recall|spaced|interleaving|ultradian|pomodoro|hiệu quả|cách học)/i.test(
      q
    )
  ) {
    lines.push('### 5 Phương pháp học tập hiệu quả nhất theo nghiên cứu khoa học');
    lines.push(
      '1. **Active Recall / Testing Effect** (*Roediger & Karpicke, 2006; Dunlosky et al., 2013*): Tự gấp tài liệu lại và tự kiểm tra/viết ra ý chính giúp nhớ lâu hơn **50–61%** sau 1 tuần so với chỉ ~40% khi đọc đi đọc lại (tránh bẫy tô highlight & đọc thụ động).'
    );
    lines.push(
      '2. **Spaced Repetition / Học ngắt quãng** (*Cepeda et al., 2006 — 317 thí nghiệm*): Ôn ngắn 20–30 phút theo nhịp vàng **+24h → +3 ngày → +7 ngày → +14 ngày** thay vì học nhồi sát kỳ thi.'
    );
    lines.push(
      '3. **Interleaving (Đan xen chủ đề)** (*Rohrer & Taylor, 2007*): Luân phiên 2–3 môn/dạng bài trong tuần (hoặc chia 3×30 phút) để não rèn khả năng phân biệt chiến lược giải bài mới.'
    );
    lines.push(
      '4. **Nhịp sinh học Ultradian 90/20** (*Kleitman BRAC; Ericsson*): Tập trung sâu tối đa **90 phút** vào khung tỉnh táo (`08:30–11:30` hoặc `14:15–16:30`), sau đó nghỉ thật **15–20 phút** không nhìn màn hình.'
    );
    lines.push(
      '5. **Sleep Consolidation** (*Mazza et al., 2016; Walker, 2017*): Ngủ đủ **7–8.5 tiếng/đêm** + chợp mắt trưa **20 phút** giữa các phiên học giúp giảm một nửa thời gian cần để học lại!'
    );
    lines.push(
      '👉 *Mẹo áp dụng ngay:* Bấm nút **`Xếp cả kỳ (Khoa học)`** bên trái để chọn giao thức (Ultradian 90/20, Interleaving, Pomodoro 50/10) và tự động chèn các phiên `Spaced +24h` vào Timeline của bạn.'
    );
    return lines.join('\n\n');
  }

  if (
    /(bắt đầu|khai giảng|hết kỳ|từ đây|trước kỳ|chạy đà|cả kỳ|học kỳ)/i.test(q)
  ) {
    lines.push('### Chiến lược lập Timeline từ Hôm nay → Ngày khai giảng → Hết kỳ (3 Giai đoạn)');
    lines.push(
      '1. **Giai đoạn 1 — Chạy đà trước khai giảng (Pre-Term Priming):** Trước ngày thời khóa biểu bắt đầu, PathFlow **không chèn sớm các tiết học cố định**. Hãy dùng khoảng này để: (a) đọc lướt khung kiến thức nền nhẹ nhàng 60–90p/ngày; (b) làm thêm tăng thu nhập tích lũy hoặc hoàn thiện kỹ năng cá nhân; (c) đi chơi, gặp gỡ bạn bè/gia đình nạp đầy năng lượng.'
    );
    lines.push(
      '2. **Giai đoạn 2 — Chính khóa (Từ ngày khai giảng):** Đúng ngày bắt đầu kỳ, các tiết học cố định tự động khóa trên Timeline. Hệ thống tự xếp các block **Ultradian 90/20 đan xen môn học**, chèn **Ôn ngắt quãng (+24h)** ngay hôm sau mỗi buổi học và vẫn giữ **Quy tắc 70%** chừa trống cho cuộc sống thật.'
    );
    lines.push(
      '3. **Giai đoạn 3 — Nước rút Ôn thi (2 tuần cuối kỳ):** Tự động chuyển trọng tâm sang **Practice Testing (giải đề không nhìn sách)**, giảm nhẹ tải ca làm nếu có và khóa chặt giấc ngủ 7–8.5h để tối đa hóa khả năng ghi nhớ.'
    );
    lines.push(
      '👉 Bấm nút **`Xếp cả kỳ (Từ hôm nay → Hết kỳ)`** để chọn đúng ngày khai giảng & ngày kết thúc kỳ — hệ thống sẽ dựng toàn bộ các tuần trong 1 giây!'
    );
    return lines.join('\n\n');
  }

  if (
    /(đi chơi|bạn bè|người yêu|người thân|đột xuất|kèo|gò bó|áp lực|quá kín)/i.test(q)
  ) {
    lines.push('### Quản lý thời gian thực tế: Quy tắc 70% & Chốt kèo không áp lực');
    lines.push(
      '1. **Đừng bao giờ lấp kín 100% lịch như robot**: Tâm lý học hành vi chỉ ra khi lịch quá kín, chỉ cần 1 cuộc hẹn đột xuất là toàn bộ kế hoạch sụp đổ và bạn dễ sinh tâm lý bỏ cuộc. PathFlow áp dụng **Quy tắc 70%**: luôn chừa khoảng trống buổi tối T3/T5 và cuối tuần cho đời sống thật.'
    );
    lines.push(
      '2. **Khi bạn bè, người yêu hoặc gia đình rủ đi chơi đột xuất**: Hãy bấm nút hồng **`Có kèo đi chơi`** ngay trên thanh công cụ **Timeline hằng ngày** — app sẽ tự chèn buổi hẹn và **dời gọn các block tự học bị trùng sang khung trống ngày mai**, không mất bài, không cảm giác tội lỗi.'
    );
    lines.push(
      '3. **Duy trì ít nhất 1–2 buổi kết nối xã hội/tuần**: Đi chơi, hẹn hò hoặc ăn cơm cùng gia đình giúp giải tỏa cortisol, tăng dopamine lành mạnh để hôm sau học và làm việc vào đầu nhanh hơn gấp đôi.'
    );
    return lines.join('\n\n');
  }

  if (/(sự kiện|đặc biệt|cả ngày|giữa tháng|cuối tuần bận)/i.test(q)) {
    lines.push(
      '### Chiến lược cho tuần có sự kiện lớn / lịch bận cả ngày'
    );
    lines.push(
      '1. **Không xếp thêm ca làm hoặc việc nặng vào ngày có sự kiện lớn** và tránh thức khuya tối hôm trước để giữ đủ năng lượng.'
    );
    lines.push(
      '2. **Dịch chuyển công việc sang các ngày thoáng hơn trong tuần**: Tận dụng các buổi trống trong tuần (ví dụ tối Thứ 6 hoặc sáng Thứ 7) để hoàn thành trước các đầu việc quan trọng.'
    );
    lines.push(
      '3. **Chừa thời gian hồi sức sau sự kiện**: Sau một ngày dài tham gia sự kiện, hãy ưu tiên ăn uống, nghỉ ngơi sớm thay vì ép bản thân học bù ngay trong đêm.'
    );
    return lines.join('\n\n');
  }

  if (
    q.includes('deep work') ||
    q.includes('hành chính') ||
    q.includes('họp') ||
    q.includes('văn phòng') ||
    q.includes('deadline')
  ) {
    lines.push('### Chiến lược tối ưu Timeline làm việc cho Người đi làm');
    lines.push(
      '1. **Bảo vệ khung vàng Deep Work buổi sáng (`08:30–10:30`)**: Xử lý 1 đầu việc khó/quan trọng nhất trước khi mở email hay chat nhóm.'
    );
    lines.push(
      '2. **Gom nhóm họp & xử lý hành chính (`10:30–12:00`)**: Tránh để các cuộc họp rải rác cắt vụn toàn bộ buổi sáng và buổi chiều.'
    );
    lines.push(
      '3. **Chốt ngày làm việc đúng giờ (Wrap-up 30p cuối chiều)**: Tổng kết việc xong + viết 3 việc ưu tiên cho sáng mai để sau giờ làm được nghỉ ngơi trọn vẹn (tập thể dục, gia đình & chỉ dành 1 giờ upskilling vào tối T2/T4/T6).'
    );
    return lines.join('\n\n');
  }

  if (q.includes('ca làm') || q.includes('kiếm tiền') || q.includes('mệt') || q.includes('quá tải')) {
    lines.push('### Gợi ý tối ưu Ca làm & Tránh kiệt sức');
    lines.push(
      `• Với phong cách **${FOCUS_STYLE_META[profile.focusStyle].label}** (mục tiêu **${profile.targetShiftsPerWeek} ca/tuần**), nguyên tắc vàng là **không để ca làm sát giờ tan học dưới ${profile.commuteMinutes} phút** (VD: tan học 11:45 thì không nên nhận ca chiều 12:00).`
    );
    lines.push(
      '• **3 khung ca "vàng" ít ảnh hưởng học tập nhất**: (1) Ca tối cuối tuần Thứ 6 nếu Thứ 7 không có lịch sáng sớm; (2) Ca chiều Thứ 7 để buổi sáng ngủ đủ giấc và tự học sâu; (3) Ca sáng hoặc chiều Chủ nhật (tránh thức quá khuya nếu sáng Thứ 2 có lịch sớm).'
    );
    lines.push(
      '• Nếu một tuần có bài tập lớn hoặc kỳ thi quan trọng, hãy mạnh dạn giảm xuống 1–2 ca cuối tuần để giữ kết quả học tập ổn định.'
    );
    return lines.join('\n\n');
  }

  if (q.includes('môn') || q.includes('lộ trình') || q.includes('học')) {
    const nextLessons = roadmaps
      .flatMap((rm) =>
        rm.milestones.flatMap((ms) =>
          ms.lessons
            .filter((l) => !l.completed)
            .map((l) => `• **${l.title}** (${formatDurationVi(l.estimatedMinutes)}) — thuộc *${ms.title}*`)
        )
      )
      .slice(0, 5);

    lines.push(`### Kế hoạch học trọng tâm cho ${account.displayName}`);
    lines.push(
      '• **Nguyên tắc chia năng lượng**: Dành khung **buổi sáng hoặc 14:00–16:00** (sau nghỉ trưa ngắn) cho các đầu việc/môn nặng tư duy nhất; dùng khung nhẹ nhàng hơn để ôn tập, đọc tài liệu hoặc xử lý việc ngắn.'
    );
    if (nextLessons.length > 0) {
      lines.push('**Các bài học ưu tiên nên xếp lịch ngay tuần này:**\n' + nextLessons.join('\n'));
    }
    return lines.join('\n\n');
  }

  // General 4-pillar audit
  lines.push(
    `### Phân tích cân bằng 4 trụ cột của ${account.displayName} (Điểm: ${breakdown.balanceScore}/100)`
  );
  lines.push(
    `• **Học tập**: ${formatDurationVi(breakdown.minutes.study)} | **Kiếm tiền**: ${formatDurationVi(
      breakdown.minutes.income
    )} (${breakdown.shiftsScheduled} ca) | **Sinh hoạt**: ${formatDurationVi(
      breakdown.minutes.life
    )} | **Nghỉ ngơi**: ${formatDurationVi(breakdown.minutes.rest)}`
  );
  if (breakdown.insights.length > 0) {
    lines.push(
      '**Nhận xét & đề xuất cụ thể:**\n' +
        breakdown.insights.map((ins) => `• ${ins}`).join('\n')
    );
  }
  lines.push(
    '💡 *Mẹo: Bạn có thể bấm nút **"Tự động xếp lịch tuần này"** ngay phía trên để áp dụng lịch cân bằng, hoặc nhập **Gemini API Key** ở bảng Cài đặt AI để trò chuyện sâu hơn với Gemini 3.8 Flash.*'
  );
  return lines.join('\n\n');
}

export async function askAiCoach(
  question: string,
  account: UserAccount,
  data: AppData,
  weekDates: string[]
): Promise<{
  text: string;
  engine: 'gemini' | 'offline';
  fallbackNotice?: string;
  quotaExceeded?: boolean;
}> {
  const systemInstruction = `Bạn là chuyên gia Khoa học Học tập (Learning Scientist), tâm lý học hành vi và lập trình viên Gen Z có nhiều năm kinh nghiệm quản lý thời gian thực tế của ứng dụng PathFlow AI.
Hãy trả lời bằng tiếng Việt rõ ràng, thực tế, dễ áp dụng ngay, chống "toxic productivity". Khi tư vấn luôn trích dẫn ngắn gọn cơ chế khoa học liên quan và bám sát ngày hôm nay + giai đoạn học kỳ của người dùng (trước khai giảng vs chính khóa vs ôn thi). Nếu người dùng có khai báo trường học/chuẩn đánh giá, hãy điều chỉnh lời khuyên ôn thi & tài liệu cho khớp chuẩn trường đó.

${buildScienceSystemPrompt()}`;
  const context = buildContextSummary(account, data, weekDates);
  const prompt = `${context}\n\nCÂU HỎI CỦA NGƯỜI DÙNG:\n${question}`;
  const model = data.aiSettings.model || 'gemini-3.8-flash';
  const quota = getAiQuotaStatus(account, data);

  // 1. Prefer server-side Vercel /api/ai proxy (keeps GEMINI_API_KEY secret for all users)
  const serverStatus = await checkServerAiStatus();
  if (serverStatus.configured) {
    if (!quota.canUseServerAi) {
      return {
        text: generateOfflineAdvice(question, account, data, weekDates),
        engine: 'offline',
        quotaExceeded: true,
        fallbackNotice:
          'Bạn đã dùng hết 5 lượt Gemini AI miễn phí hôm nay. Nâng cấp PathFlow Pro hoặc gắn API Key cá nhân để dùng không giới hạn!',
      };
    }
    const serverRes = await callServerAi({
      action: 'coach',
      model,
      systemInstruction,
      prompt,
    });
    if (serverRes.ok) {
      return { text: serverRes.text, engine: 'gemini' };
    }
    if (serverRes.quotaExceeded) {
      return {
        text: generateOfflineAdvice(question, account, data, weekDates),
        engine: 'offline',
        quotaExceeded: true,
        fallbackNotice: serverRes.error,
      };
    }
    if (!serverRes.unavailable) {
      return {
        text: generateOfflineAdvice(question, account, data, weekDates),
        engine: 'offline',
        fallbackNotice: `AI Cloud tạm gián đoạn (${serverRes.error}). Đã dùng AI nội bộ.`,
      };
    }
  }

  // 2. Otherwise check user's personal Gemini API key in browser
  const apiKey = data.aiSettings.geminiApiKey.trim();
  if (!apiKey) {
    return {
      text: generateOfflineAdvice(question, account, data, weekDates),
      engine: 'offline',
    };
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const interaction = await client.interactions.create({
      model,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      throw new Error('Phản hồi trống từ Gemini.');
    }
    return { text: reply, engine: 'gemini' };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Lỗi kết nối Gemini API';
    return {
      text: generateOfflineAdvice(question, account, data, weekDates),
      engine: 'offline',
      fallbackNotice: `Không gọi được Gemini API (${errMsg}). Đã tự động chuyển sang AI nội bộ.`,
    };
  }
}

export async function generateRoadmapWithAi(
  goalTopic: string,
  category: string,
  account: UserAccount,
  data: AppData
): Promise<{ roadmap: Roadmap; engine: 'gemini' | 'offline'; fallbackNotice?: string }> {
  const apiKey = data.aiSettings.geminiApiKey.trim();
  const today = getTodayKey();

  const buildFallbackRoadmap = (): Roadmap => ({
    id: createId('rm'),
    title: `Lộ trình: ${goalTopic.trim()}`,
    description: `Lộ trình cá nhân hóa cho ${account.displayName}, tối ưu theo phong cách ${FOCUS_STYLE_META[data.profile.focusStyle].label}.`,
    category: category.trim() || 'Học tập',
    color: 'violet',
    targetDate: addDays(today, 60),
    createdAt: new Date().toISOString(),
    milestones: [
      {
        id: createId('ms'),
        title: `Giai đoạn 1: Nền tảng & Tư duy cốt lõi (${goalTopic.trim()})`,
        description: 'Xây dựng nền móng vững chắc và tài liệu học chuẩn.',
        dueDate: addDays(today, 18),
        collapsed: false,
        lessons: [
          {
            id: createId('ls'),
            title: `Tổng quan bản đồ kiến thức và thiết lập môi trường cho ${goalTopic.trim()}`,
            estimatedMinutes: 60,
            priority: 'high',
            completed: false,
          },
          {
            id: createId('ls'),
            title: `Nắm vững các khái niệm cốt lõi & làm bài tập nền tảng phần 1`,
            estimatedMinutes: 90,
            priority: 'high',
            completed: false,
          },
          {
            id: createId('ls'),
            title: `Tổng hợp ghi chú & thực hành ứng dụng nhỏ kiểm tra kiến thức`,
            estimatedMinutes: 75,
            priority: 'medium',
            completed: false,
          },
        ],
      },
      {
        id: createId('ms'),
        title: 'Giai đoạn 2: Thực hành chuyên sâu & Xử lý bài toán thực tế',
        description: 'Tăng cường thực chiến theo khung tập trung sâu 90–120 phút.',
        dueDate: addDays(today, 40),
        collapsed: false,
        lessons: [
          {
            id: createId('ls'),
            title: `Luyện tập kỹ thuật nâng cao & giải quyết các tình huống khó`,
            estimatedMinutes: 90,
            priority: 'high',
            completed: false,
          },
          {
            id: createId('ls'),
            title: `Xây dựng sản phẩm / bài tập lớn ứng dụng thực tế`,
            estimatedMinutes: 120,
            priority: 'high',
            completed: false,
          },
        ],
      },
      {
        id: createId('ms'),
        title: 'Giai đoạn 3: Tổng ôn, tối ưu & hoàn thiện đầu ra',
        description: 'Đánh giá kết quả, sửa điểm yếu và chốt mục tiêu.',
        dueDate: addDays(today, 60),
        collapsed: false,
        lessons: [
          {
            id: createId('ls'),
            title: 'Làm bài kiểm tra / đánh giá tổng hợp theo áp lực thời gian thật',
            estimatedMinutes: 90,
            priority: 'high',
            completed: false,
          },
          {
            id: createId('ls'),
            title: 'Rà soát lỗi sai, hoàn thiện portfolio hoặc tài liệu ôn tập cuối',
            estimatedMinutes: 60,
            priority: 'medium',
            completed: false,
          },
        ],
      },
    ],
  });

  const systemInstruction =
    'Bạn là chuyên gia Khoa học Học tập thiết kế lộ trình theo chuẩn Active Recall (Roediger & Karpicke, 2006), Spaced Repetition (Cepeda et al., 2006) và Interleaving (Rohrer & Taylor, 2007). CHỈ trả về JSON hợp lệ (không bọc markdown ```json), cấu trúc: {"title": string, "description": string, "difficulty": "easy"|"medium"|"hard", "priority": "low"|"medium"|"high", "milestones": [{"title": string, "description": string, "lessons": [{"title": string, "notes": string, "estimatedMinutes": number, "priority": "high"|"medium"|"low"}]}]}. Tạo 3 giai đoạn (Chạy đà nền tảng -> Thực hành xen kẽ -> Tổng ôn Practice Testing), mỗi giai đoạn 3 bài học 45–90 phút, trong trường "notes" luôn kèm 1 gợi ý Active Recall/tự kiểm tra cụ thể bằng tiếng Việt.';
  const schoolContext =
    data.profile.schoolName || data.profile.syllabusStandard
      ? ` Chuẩn đào tạo/đánh giá của người học: ${data.profile.schoolName || ''} — ${
          data.profile.syllabusStandard || ''
        }. Hãy bám sát chuẩn thi cử & cấu trúc môn của môi trường này.`
      : '';
  const prompt = `Tạo lộ trình học cho mục tiêu: "${goalTopic}" (Chủ đề: ${category}). Người học có phong cách: ${FOCUS_STYLE_META[data.profile.focusStyle].label}, quỹ tự học khoảng ${data.profile.studyHoursPerDayGoal} giờ/ngày.${schoolContext}`;
  const model = data.aiSettings.model || 'gemini-3.8-flash';

  let rawText = '';

  const serverStatus = await checkServerAiStatus();
  if (serverStatus.configured) {
    const serverRes = await callServerAi({
      action: 'generate-roadmap',
      model,
      systemInstruction,
      prompt,
    });
    if (serverRes.ok) {
      rawText = serverRes.text;
    }
  }

  if (!rawText && !apiKey) {
    return { roadmap: buildFallbackRoadmap(), engine: 'offline' };
  }

  try {
    if (!rawText) {
      const client = new GoogleGenAI({ apiKey });
      const interaction = await client.interactions.create({
        model,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
      });
      rawText = (interaction.output_text ?? '').trim();
    }
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as {
      title?: string;
      description?: string;
      difficulty?: 'easy' | 'medium' | 'hard';
      priority?: 'low' | 'medium' | 'high';
      milestones?: {
        title: string;
        description?: string;
        lessons: {
          title: string;
          notes?: string;
          estimatedMinutes?: number;
          priority?: 'high' | 'medium' | 'low';
        }[];
      }[];
    };

    if (!parsed.milestones || !Array.isArray(parsed.milestones) || parsed.milestones.length === 0) {
      throw new Error('JSON thiếu milestones');
    }

    const roadmap: Roadmap = {
      id: createId('rm'),
      title: parsed.title || `Lộ trình: ${goalTopic}`,
      description: parsed.description || '',
      category: category.trim() || 'Học tập',
      color: 'violet',
      difficulty:
        parsed.difficulty === 'hard' || parsed.difficulty === 'easy'
          ? parsed.difficulty
          : 'medium',
      priority:
        parsed.priority === 'high' || parsed.priority === 'low'
          ? parsed.priority
          : 'medium',
      targetDate: addDays(today, 60),
      createdAt: new Date().toISOString(),
      milestones: parsed.milestones.map((ms, idx) => ({
        id: createId('ms'),
        title: ms.title || `Giai đoạn ${idx + 1}`,
        description: ms.description,
        dueDate: addDays(today, (idx + 1) * 20),
        collapsed: false,
        lessons: (ms.lessons ?? []).map((l) => ({
          id: createId('ls'),
          title: l.title,
          notes: l.notes,
          estimatedMinutes: Math.max(30, Math.min(180, Number(l.estimatedMinutes) || 60)),
          priority: l.priority === 'high' || l.priority === 'low' ? l.priority : 'medium',
          completed: false,
        })),
      })),
    };

    return { roadmap, engine: 'gemini' };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Lỗi parse JSON từ Gemini';
    return {
      roadmap: buildFallbackRoadmap(),
      engine: 'offline',
      fallbackNotice: `Gemini API chưa trả về kết quả (${errMsg}). Đã tạo lộ trình bằng bộ AI nội bộ.`,
    };
  }
}

export async function generateActiveRecallCardsWithAi(params: {
  lesson: LessonItem;
  roadmap: Roadmap;
  account: UserAccount;
  data: AppData;
}): Promise<{
  cards: ActiveRecallCard[];
  engine: 'gemini' | 'offline';
  fallbackNotice?: string;
  quotaExceeded?: boolean;
}> {
  const { lesson, roadmap, account, data } = params;
  const attachedText = (lesson.resources ?? [])
    .map((r) => r.content?.trim())
    .filter(Boolean)
    .join('\n---\n')
    .slice(0, 6000);

  const buildOfflineCards = (): ActiveRecallCard[] => [
    {
      id: createId('arc'),
      question: `3 khái niệm cốt lõi nhất của bài "${lesson.title}" là gì? Hãy tự giải thích không nhìn tài liệu.`,
      answer:
        lesson.notes?.trim() ||
        `Tóm tắt định nghĩa, cơ chế hoạt động và 1 ví dụ thực tế gắn với lộ trình "${roadmap.title}".`,
      hint: 'Kỹ thuật Blurting (Roediger & Karpicke, 2006)',
    },
    {
      id: createId('arc'),
      question: `Nếu phải giải thích "${lesson.title}" cho người mới trong 60 giây (Feynman), bạn sẽ dùng ví dụ đời thường nào?`,
      answer:
        'Dùng ngôn ngữ đơn giản nhất tránh thuật ngữ rườm rà; chỗ nào giải thích bị vấp chính là lỗ hổng cần đọc lại.',
      hint: 'Kỹ thuật Feynman',
    },
    {
      id: createId('arc'),
      question: `Lỗi sai phổ biến nhất khi áp dụng hoặc làm bài thi về "${lesson.title}" là gì và cách phòng tránh?`,
      answer:
        'Liệt kê 2–3 bẫy thường gặp (điều kiện biên, nhầm khái niệm gần giống, sai cấu trúc) và tự kiểm tra lại sau +24h.',
      hint: 'Error Analysis + Spaced Repetition',
    },
  ];

  const schoolCtx =
    data.profile.schoolName || data.profile.syllabusStandard
      ? `Chuẩn trường/đánh giá: ${data.profile.schoolName || ''} (${
          data.profile.syllabusStandard || ''
        }).`
      : '';

  const systemInstruction =
    'Bạn là chuyên gia thiết kế câu hỏi Gợi nhớ chủ động (Active Recall / Testing Effect — Roediger & Karpicke, 2006). CHỈ trả về JSON hợp lệ (không bọc markdown ```json): {"cards": [{"question": string, "answer": string, "hint": string}]}. Tạo đúng 5 thẻ câu hỏi tự kiểm tra ngắn gọn, sắc bén, chống học vẹt bằng tiếng Việt.';

  const prompt = `Tạo 5 Flashcard Active Recall cho bài học "${lesson.title}" thuộc lộ trình "${roadmap.title}".
${schoolCtx}
Ghi chú bài học: ${lesson.notes || '(Chưa có ghi chú)'}
Nội dung slide/tài liệu đính kèm:
${attachedText || '(Dựa vào kiến thức chuẩn của chủ đề này)'}`;

  const model = data.aiSettings.model || 'gemini-3.8-flash';
  const apiKey = data.aiSettings.geminiApiKey.trim();
  const quota = getAiQuotaStatus(account, data);
  const serverStatus = await checkServerAiStatus();
  let rawText = '';

  if (serverStatus.configured) {
    if (!quota.canUseServerAi) {
      return {
        cards: buildOfflineCards(),
        engine: 'offline',
        quotaExceeded: true,
        fallbackNotice:
          'Đã hết 5 lượt AI miễn phí hôm nay — đã tạo 3 câu hỏi Active Recall mẫu nội bộ. Nâng cấp Pro để tạo không giới hạn!',
      };
    }
    const serverRes = await callServerAi({
      action: 'generate-recall',
      model,
      systemInstruction,
      prompt,
    });
    if (serverRes.ok) {
      rawText = serverRes.text;
    } else if (serverRes.quotaExceeded) {
      return {
        cards: buildOfflineCards(),
        engine: 'offline',
        quotaExceeded: true,
        fallbackNotice: serverRes.error,
      };
    }
  }

  if (!rawText && !apiKey) {
    return { cards: buildOfflineCards(), engine: 'offline' };
  }

  try {
    if (!rawText) {
      const client = new GoogleGenAI({ apiKey });
      const interaction = await client.interactions.create({
        model,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
      });
      rawText = (interaction.output_text ?? '').trim();
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as {
      cards?: { question?: string; answer?: string; hint?: string }[];
    };

    const cards: ActiveRecallCard[] = (parsed.cards ?? [])
      .filter((c) => c && c.question && c.answer)
      .slice(0, 8)
      .map((c) => ({
        id: createId('arc'),
        question: c.question!.trim(),
        answer: c.answer!.trim(),
        hint: c.hint?.trim() || undefined,
      }));

    if (cards.length === 0) throw new Error('Không trích xuất được flashcard');
    return { cards, engine: 'gemini' };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Lỗi tạo Flashcard AI';
    return {
      cards: buildOfflineCards(),
      engine: 'offline',
      fallbackNotice: `Không gọi được Gemini (${errMsg}). Đã dùng bộ câu hỏi Active Recall mẫu.`,
    };
  }
}

export async function generatePracticeExercisesWithAi(params: {
  lesson: LessonItem;
  roadmap: Roadmap;
  account: UserAccount;
  data: AppData;
}): Promise<{
  practiceSet: PracticeExerciseSet;
  engine: 'gemini' | 'offline';
  fallbackNotice?: string;
  quotaExceeded?: boolean;
}> {
  const { lesson, roadmap, account, data } = params;
  const attachedText = (lesson.resources ?? [])
    .map((r) => r.content?.trim())
    .filter(Boolean)
    .join('\n---\n')
    .slice(0, 6500);

  const buildOfflinePractice = (): PracticeExerciseSet => ({
    id: createId('exset'),
    title: lesson.title,
    generatedAt: new Date().toISOString(),
    mcqs: [
      {
        id: createId('mcq'),
        question: `Mục tiêu cốt lõi nhất cần nắm vững sau khi hoàn thành bài "${lesson.title}" là gì?`,
        options: [
          'Hiểu rõ bản chất khái niệm và áp dụng giải quyết tình huống thực tế',
          'Đọc lướt qua tiêu đề một lần và tô highlight toàn bộ trang',
          'Học thuộc lòng nguyên văn không cần hiểu cơ chế',
          'Chỉ xem video mà không ghi chú hay tự kiểm tra',
        ],
        correctIndex: 0,
        explanation:
          'Theo nghiên cứu của Dunlosky et al. (2013), hiểu bản chất kèm tự kiểm tra (Active Recall) giúp ghi nhớ dài hạn vượt trội so với đọc thụ động.',
      },
      {
        id: createId('mcq'),
        question: `Khi áp dụng kiến thức của "${lesson.title}" vào bài tập tổng hợp, bước nào giúp giảm sai sót nhất?`,
        options: [
          'Bỏ qua phân tích yêu cầu đầu vào để làm nhanh',
          'Phân tích điều kiện biên, đối chiếu giả thiết và kiểm thử lại kết quả',
          'Chỉ làm một dạng bài duy nhất lặp đi lặp lại',
          'Đợi sát ngày kiểm tra mới mở lại tài liệu',
        ],
        correctIndex: 1,
        explanation:
          'Kiểm tra điều kiện biên và tự phản biện kết quả giúp phát hiện sớm lỗ hổng tư duy.',
      },
      {
        id: createId('mcq'),
        question: `Để kiến thức "${lesson.title}" bền vững sau 1 tuần, lịch ôn khoa học nhất là gì?`,
        options: [
          'Học dồn 4 tiếng liên tục trong 1 tối duy nhất',
          'Ôn ngắt quãng ngắn theo nhịp +24h → +3 ngày → +7 ngày sau giấc ngủ đêm',
          'Không cần ôn lại nếu cảm thấy đã hiểu ngay lúc đọc',
          'Thức trắng đêm trước khi thi để đọc lại toàn bộ',
        ],
        correctIndex: 1,
        explanation:
          'Spaced Repetition (Cepeda et al., 2006) kết hợp giấc ngủ củng cố trí nhớ (Mazza et al., 2016) giảm một nửa thời gian học lại.',
      },
    ],
    written: [
      {
        id: createId('wr'),
        difficulty: 'medium',
        prompt: `Trình bày bằng lời của bạn sơ đồ/cơ chế cốt lõi của "${lesson.title}" và nêu 1 ví dụ thực tế gắn với chủ đề "${roadmap.title}".`,
        sampleSolution:
          lesson.notes?.trim() ||
          '1. Định nghĩa ngắn gọn mục đích của khái niệm.\n2. Liệt kê 3 bước hoặc thành phần chính.\n3. Minh họa bằng 1 tình huống cụ thể và chỉ rõ kết quả đầu ra.',
      },
      {
        id: createId('wr'),
        difficulty: 'hard',
        prompt: `Đề xuất 1 tình huống dễ gây nhầm lẫn hoặc lỗi sai khi vận dụng "${lesson.title}" và trình bày cách khắc phục.`,
        sampleSolution:
          'Nêu rõ nguyên nhân gốc rễ của lỗi (thiếu điều kiện kiểm tra, nhầm khái niệm tương tự...), cách phát hiện nhanh và phương án xử lý tối ưu.',
      },
    ],
  });

  const schoolCtx =
    data.profile.schoolName || data.profile.syllabusStandard
      ? `Chuẩn đào tạo/đánh giá người học: ${data.profile.schoolName || ''} — ${
          data.profile.syllabusStandard || ''
        }.`
      : '';

  const systemInstruction =
    'Bạn là chuyên gia biên soạn đề bài tập ôn tập & kiểm tra kiến thức chuẩn khoa học (Testing Effect — Roediger & Karpicke, 2006). CHỈ trả về JSON hợp lệ (không bọc markdown ```json) đúng cấu trúc: {"title": string, "mcqs": [{"question": string, "options": [string, string, string, string], "correctIndex": 0|1|2|3, "explanation": string}], "written": [{"prompt": string, "sampleSolution": string, "difficulty": "easy"|"medium"|"hard"}]}. Tạo đúng 5 câu trắc nghiệm chất lượng (4 lựa chọn thực tế, có bẫy hợp lý và giải thích ngắn gọn) + 2 bài tập tự luận/thực hành có hướng dẫn giải chi tiết bằng tiếng Việt.';

  const prompt = `Tạo bộ bài tập ôn tập bám sát nội dung bài học:
- Bài học: "${lesson.title}"
- Lộ trình: "${roadmap.title}" (${roadmap.category})
- ${schoolCtx}
- Ghi chú bài học: ${lesson.notes || '(Chưa có ghi chú)'}
- Nội dung slide/tài liệu đính kèm:
${attachedText || '(Biên soạn dựa trên kiến thức chuẩn cốt lõi của bài học này)'}`;

  const model = data.aiSettings.model || 'gemini-3.8-flash';
  const apiKey = data.aiSettings.geminiApiKey.trim();
  const quota = getAiQuotaStatus(account, data);
  const serverStatus = await checkServerAiStatus();
  let rawText = '';

  if (serverStatus.configured) {
    if (!quota.canUseServerAi) {
      return {
        practiceSet: buildOfflinePractice(),
        engine: 'offline',
        quotaExceeded: true,
        fallbackNotice:
          'Bạn đã dùng hết 5 lượt AI miễn phí hôm nay — đã tạo bộ bài tập mẫu nội bộ. Nâng cấp Pro hoặc gắn API Key cá nhân để dùng không giới hạn!',
      };
    }
    const serverRes = await callServerAi({
      action: 'generate-exercises',
      model,
      systemInstruction,
      prompt,
    });
    if (serverRes.ok) {
      rawText = serverRes.text;
    } else if (serverRes.quotaExceeded) {
      return {
        practiceSet: buildOfflinePractice(),
        engine: 'offline',
        quotaExceeded: true,
        fallbackNotice: serverRes.error,
      };
    }
  }

  if (!rawText && !apiKey) {
    return { practiceSet: buildOfflinePractice(), engine: 'offline' };
  }

  try {
    if (!rawText) {
      const client = new GoogleGenAI({ apiKey });
      const interaction = await client.interactions.create({
        model,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
      });
      rawText = (interaction.output_text ?? '').trim();
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as {
      title?: string;
      mcqs?: {
        question?: string;
        options?: string[];
        correctIndex?: number;
        explanation?: string;
      }[];
      written?: {
        prompt?: string;
        sampleSolution?: string;
        difficulty?: string;
      }[];
    };

    const mcqs: PracticeMcqItem[] = (parsed.mcqs ?? [])
      .filter((m) => m && m.question && Array.isArray(m.options) && m.options.length >= 2)
      .slice(0, 8)
      .map((m) => {
        const opts = m.options!.slice(0, 4).map((o) => String(o).trim());
        const idx =
          typeof m.correctIndex === 'number' &&
          m.correctIndex >= 0 &&
          m.correctIndex < opts.length
            ? m.correctIndex
            : 0;
        return {
          id: createId('mcq'),
          question: m.question!.trim(),
          options: opts,
          correctIndex: idx,
          explanation: m.explanation?.trim() || 'Xem lại kiến thức cốt lõi của bài học.',
        };
      });

    const written: PracticeWrittenItem[] = (parsed.written ?? [])
      .filter((w) => w && w.prompt && w.sampleSolution)
      .slice(0, 4)
      .map((w) => ({
        id: createId('wr'),
        prompt: w.prompt!.trim(),
        sampleSolution: w.sampleSolution!.trim(),
        difficulty:
          w.difficulty === 'easy' || w.difficulty === 'hard' ? w.difficulty : 'medium',
      }));

    if (mcqs.length === 0 && written.length === 0) {
      throw new Error('Không trích xuất được bài tập hợp lệ');
    }

    return {
      practiceSet: {
        id: createId('exset'),
        title: parsed.title?.trim() || lesson.title,
        generatedAt: new Date().toISOString(),
        mcqs,
        written,
      },
      engine: 'gemini',
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Lỗi tạo bài tập AI';
    return {
      practiceSet: buildOfflinePractice(),
      engine: 'offline',
      fallbackNotice: `Không gọi được Gemini (${errMsg}). Đã tạo bộ bài tập mẫu nội bộ.`,
    };
  }
}
