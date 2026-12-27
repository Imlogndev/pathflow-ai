import React, { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  FileText,
  Bot,
  Sparkles,
  Upload,
  Copy,
  Check,
  Loader2,
  Trash2,
  CalendarPlus,
  CheckCircle2,
  Link as LinkIcon,
  Video,
  FileCode,
  ArrowRight,
  Clock,
  Calendar,
} from 'lucide-react';
import {
  AppData,
  FixedWeeklyEvent,
  ParsedImportBundle,
  Roadmap,
  TimelineBlock,
  UserAccount,
} from '../types';
import {
  analyzeExternalInputWithAi,
  EXTERNAL_AI_PROMPT_TEMPLATE,
  ImportIntent,
  parseCsvScheduleContent,
  parseIcsFileContent,
} from '../services/importService';
import { checkServerAiStatus } from '../services/serverAiClient';
import {
  addDays,
  DAY_OPTIONS,
  daysBetween,
  formatDurationVi,
  formatMinutesToTime,
  formatShortDateVi,
  getTodayKey,
} from '../utils/date';

export type ImportScheduleScope = 'save-only' | 'week' | 'full-term';

interface SmartImportViewProps {
  account: UserAccount;
  data: AppData;
  onApplyImport: (
    bundle: {
      roadmap?: Roadmap;
      fixedEvents: FixedWeeklyEvent[];
      timelineBlocks: TimelineBlock[];
      termStartDate?: string;
      termEndDate?: string;
      termName?: string;
    },
    scope: ImportScheduleScope
  ) => void;
  onGoToAiSettings: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

type ImportMode = 'image' | 'text' | 'external-ai' | 'ai-generate';

const SAMPLE_TEXT_INPUT = `# Lộ trình Tự học Fullstack TypeScript & Lịch học thêm
Thứ 2 18:30-20:30 Họp nhóm dự án (Online / Thư viện)
Thứ 4 19:00-21:00 Workshop Thực chiến Backend Node.js

## Giai đoạn 1: Nền tảng TypeScript & REST API
- Ôn Generics, Utility Types và cấu trúc dự án sạch (60 phút) https://www.typescriptlang.org/docs/handbook/2/generics.html
- Xây dựng REST API với Express & Validate dữ liệu (90 phút) https://www.youtube.com/watch?v=Oe421EPjeBE

## Giai đoạn 2: Kết nối Database & Triển khai
- Thiết kế Schema SQL chuẩn hóa & viết Query tối ưu (75 phút) https://www.postgresql.org/docs/
- Viết bộ test API và triển khai bản demo hoàn chỉnh (90 phút) ưu tiên`;

export const SmartImportView: React.FC<SmartImportViewProps> = ({
  account,
  data,
  onApplyImport,
  onGoToAiSettings,
  onNotify,
}) => {
  const [mode, setMode] = useState<ImportMode>('text');
  const [intent, setIntent] = useState<ImportIntent>('both');
  const [customTitle, setCustomTitle] = useState('');
  const [rawText, setRawText] = useState('');

  // Image state
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState<string>('');
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textFileInputRef = useRef<HTMLInputElement>(null);

  // Copy prompt feedback
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Analysis & editable preview state
  const [analyzing, setAnalyzing] = useState(false);
  const [preview, setPreview] = useState<ParsedImportBundle | null>(null);
  const [termStartDate, setTermStartDate] = useState<string>(
    data.profile.termConfig?.termStartDate ?? ''
  );
  const [termEndDate, setTermEndDate] = useState<string>(
    data.profile.termConfig?.termEndDate ?? ''
  );
  const [serverAiReady, setServerAiReady] = useState(false);

  useEffect(() => {
    checkServerAiStatus().then((st) => setServerAiReady(st.configured));
  }, []);

  const hasGeminiKey = serverAiReady || Boolean(data.aiSettings.geminiApiKey.trim());

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      onNotify('Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP...).', 'error');
      return;
    }
    setImageName(file.name);
    setImageMimeType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      setImagePreviewUrl(dataUrl);
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx >= 0) {
        setImageBase64(dataUrl.slice(commaIdx + 1));
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePasteImage = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          handleImageFile(file);
          setMode('image');
          onNotify('Đã dán ảnh từ Clipboard.');
        }
        break;
      }
    }
  };

  const handleTextFileUpload = async (file: File) => {
    try {
      const content = await file.text();
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.ics')) {
        const bundle = parseIcsFileContent(content);
        setPreview(bundle);
        if (bundle.detectedTermStartDate) setTermStartDate(bundle.detectedTermStartDate);
        if (bundle.detectedTermEndDate) setTermEndDate(bundle.detectedTermEndDate);
        onNotify(
          `Đã đọc file lịch "${file.name}" (${bundle.timelineBlocks.length} khung giờ có sẵn). Kiểm tra cột bên phải rồi đẩy vào Timeline!`
        );
        return;
      }
      if (lower.endsWith('.csv') || lower.endsWith('.tsv')) {
        const bundle = parseCsvScheduleContent(content);
        setPreview(bundle);
        if (bundle.detectedTermStartDate) setTermStartDate(bundle.detectedTermStartDate);
        if (bundle.detectedTermEndDate) setTermEndDate(bundle.detectedTermEndDate);
        onNotify(
          `Đã đọc bảng lịch "${file.name}" (${bundle.timelineBlocks.length} khung giờ + ${bundle.fixedEvents.length} lịch cố định tuần).`
        );
        return;
      }
      setRawText(content);
      if (!customTitle.trim()) {
        setCustomTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      onNotify(`Đã nạp nội dung từ file "${file.name}".`);
    } catch {
      onNotify('Không thể đọc tệp này.', 'error');
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(EXTERNAL_AI_PROMPT_TEMPLATE);
      setCopiedPrompt(true);
      onNotify('Đã sao chép Prompt chuẩn! Dán vào ChatGPT / Gemini / Claude rồi copy JSON về đây.');
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      onNotify('Không thể truy cập clipboard tự động, hãy bôi đen và copy thủ công.', 'error');
    }
  };

  const handleAnalyze = async () => {
    if (mode === 'image' && !imageBase64 && !rawText.trim()) {
      onNotify('Vui lòng tải ảnh lên (hoặc dán ảnh bằng Ctrl+V) trước khi phân tích.', 'error');
      return;
    }
    if (mode !== 'image' && !rawText.trim()) {
      onNotify('Vui lòng dán văn bản, lịch trình hoặc JSON từ AI bên ngoài.', 'error');
      return;
    }

    setAnalyzing(true);
    try {
      const res = await analyzeExternalInputWithAi({
        text: rawText,
        imageBase64: mode === 'image' ? imageBase64 : undefined,
        imageMimeType: mode === 'image' ? imageMimeType : undefined,
        intent,
        customTitle: customTitle.trim() || undefined,
        account,
        data,
      });
      setPreview(res.bundle);
      const todayKey = getTodayKey();
      const nextStart =
        res.bundle.detectedTermStartDate ||
        data.profile.termConfig?.termStartDate ||
        todayKey;
      const nextEnd =
        res.bundle.detectedTermEndDate ||
        data.profile.termConfig?.termEndDate ||
        addDays(nextStart, 112); // ~16 weeks default semester
      setTermStartDate(nextStart);
      setTermEndDate(nextEnd);
      if (res.fallbackNotice) {
        onNotify(res.fallbackNotice, 'error');
      } else {
        onNotify('Đã phân tích & tổng hợp xong! Kiểm tra bản xem trước bên phải rồi đẩy vào App.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRemovePreviewEvent = (id: string) => {
    setPreview((prev) =>
      prev
        ? { ...prev, fixedEvents: prev.fixedEvents.filter((e) => e.id !== id) }
        : prev
    );
  };

  const handleRemovePreviewBlock = (id: string) => {
    setPreview((prev) =>
      prev
        ? { ...prev, timelineBlocks: prev.timelineBlocks.filter((b) => b.id !== id) }
        : prev
    );
  };

  const handleRemovePreviewLesson = (msId: string, lsId: string) => {
    setPreview((prev) => {
      if (!prev || !prev.roadmap) return prev;
      const nextMilestones = prev.roadmap.milestones
        .map((m) =>
          m.id === msId
            ? { ...m, lessons: m.lessons.filter((l) => l.id !== lsId) }
            : m
        )
        .filter((m) => m.lessons.length > 0);
      return {
        ...prev,
        roadmap:
          nextMilestones.length > 0
            ? { ...prev.roadmap, milestones: nextMilestones }
            : undefined,
      };
    });
  };

  const handleCommit = (scope: ImportScheduleScope) => {
    if (!preview) return;
    if (
      !preview.roadmap &&
      preview.fixedEvents.length === 0 &&
      preview.timelineBlocks.length === 0
    ) {
      onNotify('Không có lộ trình, lịch cố định hoặc khung giờ nào trong bản xem trước để lưu.', 'error');
      return;
    }
    const cleanStart = termStartDate.trim() || undefined;
    const cleanEnd = termEndDate.trim() || undefined;
    const taggedFixed = preview.fixedEvents.map((ev) => ({
      ...ev,
      effectiveFrom: cleanStart || ev.effectiveFrom,
      effectiveUntil: cleanEnd || ev.effectiveUntil,
    }));

    onApplyImport(
      {
        roadmap: preview.roadmap,
        fixedEvents: taggedFixed,
        timelineBlocks: preview.timelineBlocks,
        termStartDate: cleanStart,
        termEndDate: cleanEnd,
        termName: customTitle.trim() || preview.roadmap?.title || 'Kế hoạch mới',
      },
      scope
    );
    setPreview(null);
    setRawText('');
    setImagePreviewUrl(null);
    setImageBase64(undefined);
    setCustomTitle('');
  };

  const dayName = (dow: number) =>
    DAY_OPTIONS.find((d) => d.value === dow)?.label ?? '';

  return (
    <div className="max-w-6xl mx-auto space-y-6" onPaste={handlePasteImage}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Đưa dữ liệu từ bên ngoài vào PathFlow AI</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
            Nhập &amp; Chuyển hoá AI
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Đẩy ảnh thời khóa biểu, giáo trình văn bản, link bài học hoặc kết quả đã tóm gọn từ ChatGPT/Gemini/Claude để tạo lộ trình &amp; lập lịch tự động.
          </p>
        </div>

        {!hasGeminiKey && (
          <button
            type="button"
            onClick={onGoToAiSettings}
            className="self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-medium border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 transition-colors"
          >
            Gắn Gemini Key để đọc ảnh trực tiếp
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {(
          [
            {
              id: 'text',
              title: 'Đẩy Timeline / File (.ics, .csv, .txt)',
              desc: 'Nhập lịch sẵn có từ Google/Apple Calendar, Excel CSV, văn bản hoặc link bài học',
              icon: FileText,
            },
            {
              id: 'ai-generate',
              title: 'AI Tạo lịch theo thói quen',
              desc: 'Mô tả mục tiêu & thói quen → AI tự dựng Timeline, Lộ trình & Video học',
              icon: Sparkles,
            },
            {
              id: 'image',
              title: 'Từ Ảnh (Lịch / Giáo trình)',
              desc: 'Tải lên hoặc dán ảnh Ctrl+V để AI đọc lịch & tách môn học tự động',
              icon: ImageIcon,
            },
            {
              id: 'external-ai',
              title: 'Đẩy từ AI ngoài (ChatGPT / Claude)',
              desc: 'Copy Prompt chuẩn → nhờ AI ngoài tổng hợp → dán JSON đẩy thẳng vào App',
              icon: Bot,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`p-3.5 rounded-xl border text-left transition-[transform,opacity,background-color,border-color] flex items-start gap-3 ${
                active
                  ? 'border-zinc-900 dark:border-zinc-100 bg-white dark:bg-zinc-900 shadow-xs'
                  : 'border-zinc-200/80 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/40 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  active
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {tab.title}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                  {tab.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-column Input & Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Input Card */}
        <div className="lg:col-span-6 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
          {mode === 'image' && (
            <div className="space-y-3">
              <div
                onClick={() => imageInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleImageFile(f);
                }}
                className="border-2 border-dashed border-zinc-200 dark:border-zinc-700 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-xl p-6 text-center cursor-pointer transition-colors bg-zinc-50/50 dark:bg-zinc-950/40"
              >
                {imagePreviewUrl ? (
                  <div className="space-y-2">
                    <img
                      src={imagePreviewUrl}
                      alt="Ảnh xem trước"
                      className="max-h-56 mx-auto rounded-lg border border-zinc-200 dark:border-zinc-700 object-contain"
                    />
                    <p className="text-xs text-zinc-500 truncate">{imageName || 'Ảnh đã dán'}</p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImagePreviewUrl(null);
                        setImageBase64(undefined);
                        setImageName('');
                      }}
                      className="text-xs text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      Xoá ảnh này
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Upload className="w-6 h-6 text-zinc-400 mx-auto" />
                    <p className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                      Kéo thả ảnh vào đây, nhấp để chọn, hoặc bấm <kbd className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px]">Ctrl+V</kbd> để dán
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Hỗ trợ ảnh thời khóa biểu trường, ảnh lịch ca làm, ảnh mục lục giáo trình (PNG, JPG, WebP)
                    </p>
                  </div>
                )}
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageFile(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Ghi chú thêm cho ảnh (tuỳ chọn)
                </label>
                <textarea
                  rows={2}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="VD: Hãy trích xuất lịch cố định, tạo lộ trình ôn tập theo giai đoạn và giữ khoảng trống nghỉ ngơi cuối tuần..."
                  className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
            </div>
          )}

          {mode === 'text' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Dán Timeline có sẵn, ghi chú, hoặc tải file (.ics, .csv, .txt, .md, .json)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => textFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <Upload className="w-3 h-3" />
                    Tải file .ics / .csv / .txt
                  </button>
                  <button
                    type="button"
                    onClick={() => setRawText(SAMPLE_TEXT_INPUT)}
                    className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Điền ví dụ mẫu
                  </button>
                  <input
                    ref={textFileInputRef}
                    type="file"
                    accept=".ics,.csv,.tsv,.txt,.md,.json,text/calendar,text/csv,text/plain,text/markdown"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleTextFileUpload(f);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </div>
              </div>

              <textarea
                rows={10}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`Hỗ trợ cả lịch lặp theo thứ, lịch theo ngày cụ thể & lộ trình:\nThứ 2 08:30-10:30 Họp dự án / Lịch học cố định\n20/12 19:00-21:00 Đi cà phê cùng bạn bè\n## Giai đoạn 1: Nền tảng\n- Học kiến thức cốt lõi phần 1 (60 phút) https://youtube.com/...`}
                className="w-full px-3 py-2.5 rounded-lg text-xs font-mono leading-relaxed border border-zinc-200 dark:border-zinc-700 bg-zinc-50/60 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          )}

          {mode === 'ai-generate' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 text-xs text-indigo-900 dark:text-indigo-200 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  AI tự tạo Timeline &amp; Lộ trình khớp đúng thói quen riêng của bạn
                </p>
                <p className="text-[11px] opacity-85 leading-relaxed">
                  Hãy mô tả ngắn công việc/học tập, khung giờ rảnh, thói quen thể dục/đi chơi và mục tiêu bạn muốn đạt — AI sẽ tự sinh lịch tuần, lộ trình học từng bước và gắn sẵn link video/tài liệu gợi ý!
                </p>
              </div>
              <textarea
                rows={9}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="VD: Mình làm giờ hành chính 08:30–17:30 từ T2 đến T6, hay tập thể dục tối T2/T4/T6 và đi chơi cuối tuần. Mình muốn tạo lộ trình tự học Phân tích dữ liệu trong 8 tuần, mỗi tối học 60–90 phút theo kiểu dễ hiểu kèm link video & tài liệu thực hành..."
                className="w-full px-3 py-2.5 rounded-lg text-xs leading-relaxed border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          )}

          {mode === 'external-ai' && (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Bước 1: Sao chép Prompt chuẩn sang ChatGPT / Gemini / Claude
                    </p>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
                      Gửi Prompt này kèm ảnh lịch học, file PDF hoặc mục tiêu của bạn cho bất kỳ AI nào bạn đang dùng để AI tóm gọn thành JSON chuẩn PathFlow.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Đã chép
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Prompt
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Bước 2: Dán kết quả JSON (hoặc bản tóm tắt Markdown) từ AI vào đây
                </label>
                <textarea
                  rows={9}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder='Dán nguyên khối JSON {"summary": "...", "roadmap": {...}, "fixedEvents": [...]} hoặc danh sách Markdown mà ChatGPT / Gemini / Claude trả về...'
                  className="w-full px-3 py-2.5 rounded-lg text-xs font-mono leading-relaxed border border-zinc-200 dark:border-zinc-700 bg-zinc-50/60 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
            </div>
          )}

          {/* Common options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-zinc-100 dark:border-zinc-800">
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                Bạn muốn trích xuất gì?
              </label>
              <select
                value={intent}
                onChange={(e) => setIntent(e.target.value as ImportIntent)}
                className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              >
                <option value="both">Cả Lộ trình học &amp; Lịch cố định tuần</option>
                <option value="roadmap">Chỉ tạo Lộ trình học (Bài học &amp; Tài liệu)</option>
                <option value="schedule">Chỉ trích xuất Lịch cố định tuần</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                Đặt tên lộ trình (tuỳ chọn)
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Để trống để AI tự đặt tên..."
                className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang phân tích &amp; tổng hợp...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Phân tích &amp; Tóm gọn thành Lộ trình / Lịch</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Structured Preview & One-Click Push */}
        <div className="lg:col-span-6 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4 min-h-[420px] flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Xem trước trước khi đẩy vào App
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Kiểm tra lại các giai đoạn, đường dẫn tài liệu và buổi học trước khi lưu
              </p>
            </div>
            {preview && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                {preview.engine === 'gemini'
                  ? 'Gemini AI'
                  : preview.engine === 'json'
                  ? 'JSON từ AI ngoài'
                  : 'Bộ phân tích nội bộ'}
              </span>
            )}
          </div>

          {!preview ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2">
              <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center">
                <ArrowRight className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Chưa có bản xem trước
              </p>
              <p className="text-xs text-zinc-400 max-w-sm">
                Hãy tải ảnh, dán văn bản/link tài liệu hoặc dán JSON từ ChatGPT/Gemini ở cột bên trái rồi bấm <strong>Phân tích &amp; Tóm gọn</strong>.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-4 overflow-y-auto max-h-[460px] pr-1">
                {/* Summary banner */}
                <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/70 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{preview.summary}</span>
                </div>

                {/* Extracted Dated Timeline Blocks (.ics / .csv / dated text / AI gen) */}
                {preview.timelineBlocks.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                      Khung giờ Timeline theo ngày ({preview.timelineBlocks.length} mục)
                    </h3>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {preview.timelineBlocks.slice(0, 40).map((tb) => (
                        <div
                          key={tb.id}
                          className="px-3 py-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400 mr-2">
                              {formatShortDateVi(tb.date)} · {formatMinutesToTime(tb.startMinute)}–
                              {formatMinutesToTime(tb.startMinute + tb.durationMinutes)}
                            </span>
                            <span className="text-zinc-800 dark:text-zinc-100 font-medium">
                              {tb.title}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePreviewBlock(tb.id)}
                            className="p-1 text-zinc-400 hover:text-rose-500 shrink-0"
                            title="Bỏ khung giờ này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {preview.timelineBlocks.length > 40 && (
                        <p className="text-[11px] text-zinc-400 text-center">
                          ... và còn {preview.timelineBlocks.length - 40} khung giờ nữa sẽ được đẩy vào Timeline.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Extracted Fixed Weekly Events */}
                {preview.fixedEvents.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      Lịch cố định tuần trích xuất được ({preview.fixedEvents.length} buổi)
                    </h3>
                    <div className="space-y-1.5">
                      {preview.fixedEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="px-3 py-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-blue-600 dark:text-blue-400 mr-2">
                              {dayName(ev.dayOfWeek)} · {formatMinutesToTime(ev.startMinute)}–
                              {formatMinutesToTime(ev.startMinute + ev.durationMinutes)}
                            </span>
                            <span className="text-zinc-800 dark:text-zinc-100 font-medium">
                              {ev.title}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePreviewEvent(ev.id)}
                            className="p-1 text-zinc-400 hover:text-rose-500 shrink-0"
                            title="Bỏ buổi này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Extracted Roadmap */}
                {preview.roadmap && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Tên lộ trình sẽ tạo
                      </label>
                      <input
                        type="text"
                        value={preview.roadmap.title}
                        onChange={(e) =>
                          setPreview((prev) =>
                            prev && prev.roadmap
                              ? {
                                  ...prev,
                                  roadmap: { ...prev.roadmap, title: e.target.value },
                                }
                              : prev
                          )
                        }
                        className="w-full px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                      />
                    </div>

                    {preview.roadmap.milestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 overflow-hidden"
                      >
                        <div className="px-3 py-2 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                          {ms.title} ({ms.lessons.length} bài)
                        </div>
                        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                          {ms.lessons.map((ls) => (
                            <div
                              key={ls.id}
                              className="px-3 py-2 flex items-start justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-zinc-800 dark:text-zinc-100">
                                  {ls.title}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-zinc-400">
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {formatDurationVi(ls.estimatedMinutes)}
                                  </span>
                                  {(ls.resources ?? []).map((res) => (
                                    <span
                                      key={res.id}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                                    >
                                      {res.type === 'video' ? (
                                        <Video className="w-3 h-3" />
                                      ) : res.type === 'doc' ? (
                                        <FileCode className="w-3 h-3" />
                                      ) : (
                                        <LinkIcon className="w-3 h-3" />
                                      )}
                                      <span className="max-w-[140px] truncate">{res.title}</span>
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemovePreviewLesson(ms.id, ls.id)}
                                className="p-1 text-zinc-400 hover:text-rose-500 shrink-0"
                                title="Bỏ bài này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Term date-range picker before pushing to Timeline */}
              <div className="p-3 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    Thời điểm áp dụng Thời khóa biểu &amp; Lộ trình
                  </p>
                  {termStartDate && termStartDate > getTodayKey() && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                      Còn {daysBetween(getTodayKey(), termStartDate)} ngày đến khai giảng
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Ngày bắt đầu lịch cố định
                    </label>
                    <input
                      type="date"
                      value={termStartDate}
                      onChange={(e) => setTermStartDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Ngày kết thúc kỳ / mục tiêu
                    </label>
                    <input
                      type="date"
                      value={termEndDate}
                      onChange={(e) => setTermEndDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                </div>

                {termStartDate && termStartDate > getTodayKey() && (
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300 leading-relaxed">
                    <strong>Tự động chia giai đoạn:</strong> Từ hôm nay đến trước{' '}
                    <strong>{formatShortDateVi(termStartDate)}</strong> sẽ chạy lịch{' '}
                    <em>Chạy đà (Pre-Term Priming)</em> không chèn sớm tiết học trên lớp; đúng từ{' '}
                    <strong>{formatShortDateVi(termStartDate)}</strong> mới khóa lịch cố định &amp; chạy đều tới{' '}
                    <strong>{formatShortDateVi(termEndDate || addDays(termStartDate, 112))}</strong>.
                  </p>
                )}
              </div>

              {/* Action buttons to push into App */}
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                <button
                  type="button"
                  onClick={() => handleCommit('full-term')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Đẩy vào App &amp; Xếp toàn bộ từ Hôm nay → Hết kỳ (Khoa học)</span>
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCommit('week')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 transition-colors"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Chỉ xếp tuần khai giảng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCommit('save-only')}
                    className="px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    Chỉ lưu Lộ trình &amp; Hồ sơ
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
