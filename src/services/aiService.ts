import { GoogleGenAI } from '@google/genai';
import { AppData, Roadmap, UserAccount } from '../types';
import { callServerAi, checkServerAiStatus } from './serverAiClient';
import {
  addDays,
  createId,
  DAY_OPTIONS,
  formatDurationVi,
  formatMinutesToTime,
  getTodayKey,
} from '../utils/date';
import { calculatePillarBreakdown } from '../utils/scheduler';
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
      return `- ${rm.title} (${s.percent}%, ${s.completedLessons}/${s.totalLessons} bài). Bài sắp tới: ${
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

  return `THÔNG TIN NGƯỜI DÙNG:
- Tên: ${account.displayName} (${account.roleTitle})
- Nhóm người dùng: ${USER_MODE_META[userMode].label}
- Phong cách ưu tiên: ${FOCUS_STYLE_META[profile.focusStyle].label}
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

  if (q.includes('garena') || q.includes('liên quân') || q.includes('giữa tháng') || q.includes('chủ nhật')) {
    lines.push(
      '### Chiến lược cho tuần có giải Liên Quân (Garena — Chủ nhật giữa tháng 12:00–22:00)'
    );
    lines.push(
      '1. **Tuyệt đối không nhận ca làm vào Chủ nhật giữa tháng** và tránh ca tối Thứ 7 quá muộn để sáng Chủ nhật ngủ đủ giấc (đến ~08:30) trước 10 tiếng chạy giải liên tục.'
    );
    lines.push(
      '2. **Dịch chuyển ca làm tuần đó**: Chuyển sang **Tối Thứ 6 (17:00–22:30)** và **Chiều Thứ 7 (12:00–17:00)** (đủ 2 ca gọn gàng, cộng thêm thu nhập/kinh nghiệm từ giải Garena là cực kỳ cân bằng!).'
    );
    lines.push(
      '3. **Học bù nhẹ nhàng**: Hoàn thành xong phần chuẩn bị bài cho Thứ 2 (`PRJ301` & `CSD201`) vào **sáng Thứ 7 (08:30–11:00)** để tối Chủ nhật sau 22:00 chỉ việc nghỉ ngơi hồi sức.'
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
      '• **3 khung ca "vàng" ít ảnh hưởng học tập nhất**: (1) Tối Thứ 6 `17:00–22:30` vì sáng T7 nghỉ học; (2) Chiều Thứ 7 `12:00–17:00`; (3) Sáng hoặc Chiều Chủ nhật (ở những tuần không tổ chức giải Garena).'
    );
    lines.push(
      '• Nếu một tuần có bài tập lớn hoặc thi PE, hãy mạnh dạn giảm xuống 1–2 ca cuối tuần để giữ GPA ổn định.'
    );
    return lines.join('\n\n');
  }

  if (q.includes('môn') || q.includes('lộ trình') || q.includes('prj') || q.includes('csd') || q.includes('học')) {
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
      '• **Nguyên tắc chia năng lượng**: Dành khung **14:00–16:00** (sau khi ngủ trưa 25 phút) cho các môn nặng tư duy/code như **PRJ301** và **CSD201**; dùng khung tối nhẹ hoặc sáng Thứ 6 cho **JPD123**, **SWR302** và chuẩn bị mạch **IOT102**.'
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
): Promise<{ text: string; engine: 'gemini' | 'offline'; fallbackNotice?: string }> {
  const systemInstruction =
    'Bạn là lập trình viên Gen Z có nhiều năm kinh nghiệm về tâm lý học hành vi và quản lý thời gian thực tế (AI Life & Study Coach) của ứng dụng PathFlow. Hãy trả lời bằng tiếng Việt gần gũi, thấu hiểu, thực tế và chống "toxic productivity" (không nhồi nhét lịch kín mít gò bó). Luôn áp dụng Quy tắc 70% để chừa khoảng thở cho những buổi đi chơi cùng bạn bè, người yêu, gia đình ghé thăm hoặc việc đột xuất; khuyến khích người dùng dùng nút "Có kèo đi chơi" trên Timeline để tự động dời việc linh hoạt mà không cảm thấy tội lỗi.';
  const context = buildContextSummary(account, data, weekDates);
  const prompt = `${context}\n\nCÂU HỎI CỦA NGƯỜI DÙNG:\n${question}`;
  const model = data.aiSettings.model || 'gemini-3.8-flash';

  // 1. Prefer server-side Vercel /api/ai proxy (keeps GEMINI_API_KEY secret for all users)
  const serverStatus = await checkServerAiStatus();
  if (serverStatus.configured) {
    const serverRes = await callServerAi({
      action: 'coach',
      model,
      systemInstruction,
      prompt,
    });
    if (serverRes.ok) {
      return { text: serverRes.text, engine: 'gemini' };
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
    'Bạn là chuyên gia thiết kế lộ trình học tập. CHỈ trả về JSON hợp lệ (không bọc markdown ```json), cấu trúc: {"title": string, "description": string, "milestones": [{"title": string, "description": string, "lessons": [{"title": string, "notes": string, "estimatedMinutes": number, "priority": "high"|"medium"|"low"}]}]}. Tạo 3 giai đoạn, mỗi giai đoạn 3 bài học thực tế bằng tiếng Việt.';
  const prompt = `Tạo lộ trình học cho mục tiêu: "${goalTopic}" (Chủ đề: ${category}). Người học có phong cách: ${FOCUS_STYLE_META[data.profile.focusStyle].label}, quỹ tự học khoảng ${data.profile.studyHoursPerDayGoal} giờ/ngày.`;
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
