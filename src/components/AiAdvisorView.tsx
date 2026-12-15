import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Send,
  Wand2,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  CalendarClock,
  Plus,
  Trash2,
  Loader2,
  Flame,
  Brain,
  CalendarRange,
  AlertTriangle,
  BookMarked,
} from 'lucide-react';
import { AiSettings, AppData, Roadmap, StudyProtocolId, UserAccount } from '../types';
import { formatDurationVi, getWeekDates } from '../utils/date';
import { calculatePillarBreakdown } from '../utils/scheduler';
import { SCIENCE_METHODS, STUDY_PROTOCOLS } from '../data/scienceMethods';
import { PILLAR_META } from '../utils/styles';
import { askAiCoach, generateRoadmapWithAi } from '../services/aiService';
import { checkServerAiStatus } from '../services/serverAiClient';

interface AiAdvisorViewProps {
  account: UserAccount;
  data: AppData;
  selectedDate: string;
  onUpdateAiSettings: (settings: AiSettings) => void;
  onAppendMessages: (userText: string, assistantText: string, engine: 'gemini' | 'offline') => void;
  onClearChat: () => void;
  onAutoGenerateWeek: (forceMonthlyEvent: boolean) => void;
  onOpenTermPlanner: () => void;
  onUpdateStudyMethod: (method: StudyProtocolId) => void;
  onAddGeneratedRoadmap: (roadmap: Roadmap) => void;
  onAiUsed: () => void;
  onOpenUpgrade: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const STUDENT_PROMPTS = [
  'Tư vấn phương pháp học khoa học (Active Recall, Spaced Repetition) áp dụng vào lịch tôi',
  'Lịch học bắt đầu sau hôm nay thì xếp giai đoạn chạy đà → chính khóa → hết kỳ thế nào?',
  'Bạn bè / người yêu rủ đi chơi đột xuất thì xử lý lịch sao không vỡ?',
  'Phân tích cân bằng 4 trụ cột tuần này',
  'Cách chia ca làm không kiệt sức & giữ giấc ngủ củng cố trí nhớ',
];

const PROFESSIONAL_PROMPTS = [
  'Áp dụng Ultradian 90/20 & Active Recall để vừa làm việc vừa học kỹ năng mới hiệu quả',
  'Bạn bè / người yêu rủ đi chơi đột xuất thì xử lý lịch sao không vỡ?',
  'Phân tích cân bằng 4 trụ cột tuần này',
  'Sắp xếp Deep Work trong giờ hành chính tránh bị họp cắt vụn',
  'Tối ưu timeline tuần bận deadline dự án theo quy tắc 70%',
];

function renderFormattedLine(line: string, lineIdx: number): React.ReactNode {
  const isHeading = line.startsWith('### ');
  const content = isHeading ? line.slice(4) : line;

  const tokens = content.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  const rendered = tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-900 text-[11px] font-mono"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={i} className="italic opacity-90">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });

  if (isHeading) {
    return (
      <p key={lineIdx} className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-50 mt-1 mb-1">
        {rendered}
      </p>
    );
  }
  if (!line.trim()) {
    return <div key={lineIdx} className="h-1.5" />;
  }
  return (
    <p key={lineIdx} className="leading-relaxed">
      {rendered}
    </p>
  );
}

export const AiAdvisorView: React.FC<AiAdvisorViewProps> = ({
  account,
  data,
  selectedDate,
  onUpdateAiSettings,
  onAppendMessages,
  onClearChat,
  onAutoGenerateWeek,
  onOpenTermPlanner,
  onUpdateStudyMethod,
  onAddGeneratedRoadmap,
  onAiUsed,
  onOpenUpgrade,
  onNotify,
}) => {
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const breakdown = useMemo(
    () => calculatePillarBreakdown(data.timelineBlocks, weekDates, data.profile),
    [data.timelineBlocks, weekDates, data.profile]
  );

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // API key config
  const [apiKeyDraft, setApiKeyDraft] = useState(data.aiSettings.geminiApiKey);
  const [modelDraft, setModelDraft] = useState(data.aiSettings.model);
  const [showKeyConfig, setShowKeyConfig] = useState(false);

  // AI Roadmap generator
  const [goalTopic, setGoalTopic] = useState('');
  const [goalCategory, setGoalCategory] = useState('Học tập');
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [serverAiReady, setServerAiReady] = useState(false);

  useEffect(() => {
    checkServerAiStatus().then((st) => setServerAiReady(st.configured));
  }, []);

  const hasGeminiKey = Boolean(data.aiSettings.geminiApiKey.trim());
  const isProfessional =
    data.profile.userMode === 'professional' || data.profile.userMode === 'freelancer';
  const activePrompts = isProfessional ? PROFESSIONAL_PROMPTS : STUDENT_PROMPTS;

  const handleSaveAiSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAiSettings({
      geminiApiKey: apiKeyDraft.trim(),
      model: modelDraft,
    });
    setShowKeyConfig(false);
    onNotify(
      apiKeyDraft.trim()
        ? `Đã kích hoạt Gemini API (${modelDraft}).`
        : 'Đã chuyển về chế độ AI nội bộ offline.'
    );
  };

  const handleSend = async (textToSend?: string) => {
    const q = (textToSend ?? input).trim();
    if (!q || sending) return;
    setInput('');
    setSending(true);
    try {
      const res = await askAiCoach(q, account, data, weekDates);
      onAppendMessages(q, res.text, res.engine);
      if (res.engine === 'gemini') onAiUsed();
      if (res.quotaExceeded) {
        onOpenUpgrade();
      }
      if (res.fallbackNotice) {
        onNotify(res.fallbackNotice, 'error');
      }
    } finally {
      setSending(false);
    }
  };

  const handleGenerateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTopic.trim() || generatingRoadmap) return;
    setGeneratingRoadmap(true);
    try {
      const res = await generateRoadmapWithAi(goalTopic, goalCategory, account, data);
      onAddGeneratedRoadmap(res.roadmap);
      if (res.engine === 'gemini') onAiUsed();
      setGoalTopic('');
      if (res.fallbackNotice) {
        onNotify(res.fallbackNotice, 'error');
      } else {
        onNotify(
          `Đã tạo lộ trình "${res.roadmap.title}" bằng ${
            res.engine === 'gemini' ? 'Gemini AI' : 'AI nội bộ'
          }.`
        );
      }
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {serverAiReady
                ? `Đang bật Gemini AI Cloud (${data.aiSettings.model} · Bảo mật phía Server)`
                : hasGeminiKey
                ? `Đang bật Google Gemini cá nhân (${data.aiSettings.model})`
                : 'Chế độ AI nội bộ (Offline) · Có thể gắn Gemini API Key'}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
            AI Cố vấn &amp; Tự động cân bằng lịch
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Phân tích lịch cá nhân của <strong>{account.displayName}</strong> theo 4 trụ cột: Học tập · Kiếm tiền · Sinh hoạt · Nghỉ ngơi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowKeyConfig((v) => !v)}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
        >
          <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
          <span>{hasGeminiKey ? 'Cài đặt Gemini Key' : 'Gắn Gemini API Key'}</span>
        </button>
      </div>

      {/* Collapsible Gemini API settings */}
      {showKeyConfig && (
        <form
          onSubmit={handleSaveAiSettings}
          className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-500" />
                Cấu hình Google Gemini API cho tài khoản này
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                API Key chỉ lưu cục bộ trong trình duyệt của bạn (không gửi đi đâu ngoài Google AI Studio). Để trống nếu muốn dùng AI nội bộ miễn phí.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Gemini API Key
              </label>
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Model Gemini
              </label>
              <select
                value={modelDraft}
                onChange={(e) => setModelDraft(e.target.value as AiSettings['model'])}
                className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="gemini-3.8-flash">gemini-3.8-flash (Nhanh &amp; Cân bằng)</option>
                <option value="gemini-4-argon">gemini-4-argon (Tư duy sâu)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Siêu nhẹ)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowKeyConfig(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Lưu cấu hình AI
            </button>
          </div>
        </form>
      )}

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Auto-scheduler + 4-Pillar Score + AI Roadmap Generator */}
        <div className="lg:col-span-5 space-y-4">
          {/* 4-pillar live balance meter */}
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Cân bằng 4 trụ cột tuần này
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {weekDates[0]} → {weekDates[6]}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {breakdown.balanceScore}
                </span>
                <span className="text-xs text-zinc-400">/100</span>
              </div>
            </div>

            <div className="space-y-2.5">
              {(['study', 'income', 'life', 'rest'] as const).map((pillar) => {
                const meta = PILLAR_META[pillar];
                const mins = breakdown.minutes[pillar];
                const pct =
                  breakdown.totalMinutes === 0
                    ? 0
                    : Math.round((mins / breakdown.totalMinutes) * 100);
                return (
                  <div key={pillar} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-300">
                        <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                      <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
                        {formatDurationVi(mins)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${meta.colorBar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {breakdown.insights.length > 0 && (
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
                {breakdown.insights.map((ins, i) => (
                  <p
                    key={i}
                    className="text-xs text-zinc-600 dark:text-zinc-300 flex items-start gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{ins}</span>
                  </p>
                ))}
              </div>
            )}

            {/* One-click balanced auto-schedule actions */}
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <button
                type="button"
                onClick={onOpenTermPlanner}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
              >
                <CalendarRange className="w-3.5 h-3.5" />
                <span>Xếp cả kỳ (Từ hôm nay → Hết kỳ · Khoa học)</span>
              </button>

              <button
                type="button"
                onClick={() => onAutoGenerateWeek(false)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tự động xếp lịch cân bằng tuần đang xem</span>
              </button>

              {data.profile.monthlyEvents.some((m) => m.enabled) && (
                <button
                  type="button"
                  onClick={() => onAutoGenerateWeek(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-100/70 dark:hover:bg-rose-500/20 transition-colors"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Xếp thử tuần có sự kiện định kỳ tháng</span>
                </button>
              )}
            </div>
          </div>

          {/* AI Roadmap Generator */}
          <form
            onSubmit={handleGenerateRoadmap}
            className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-violet-500" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                AI Tạo lộ trình học mới
              </h2>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Nhập môn học, chứng chỉ hoặc kỹ năng muốn chinh phục — AI sẽ tự chia giai đoạn &amp; bài học.
            </p>
            <input
              type="text"
              required
              value={goalTopic}
              onChange={(e) => setGoalTopic(e.target.value)}
              placeholder="VD: IELTS 7.0, Phân tích dữ liệu Python, Hoàn thành KPI Quý..."
              className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={goalCategory}
                onChange={(e) => setGoalCategory(e.target.value)}
                placeholder="Chủ đề (Lập trình, Ngoại ngữ...)"
                className="flex-1 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              <button
                type="submit"
                disabled={generatingRoadmap}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors shrink-0"
              >
                {generatingRoadmap ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>Tạo lộ trình</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: AI Advisor Chat */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 flex flex-col h-[640px] overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Trợ lý cố vấn cá nhân
                </h2>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Đọc trực tiếp lịch học, ca làm, sự kiện tháng &amp; tiến độ của riêng bạn
                </p>
              </div>
            </div>
            {data.aiMessages.length > 1 && (
              <button
                type="button"
                onClick={onClearChat}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                title="Xoá lịch sử trò chuyện"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {data.aiMessages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-br-sm'
                        : 'bg-zinc-100/90 dark:bg-zinc-800/90 text-zinc-800 dark:text-zinc-100 rounded-bl-sm border border-zinc-200/60 dark:border-zinc-700/60'
                    }`}
                  >
                    {!isUser && msg.engine && (
                      <div className="mb-1.5 inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/80 dark:bg-zinc-900/70 text-indigo-600 dark:text-indigo-400">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>
                          {msg.engine === 'gemini' ? 'Google Gemini AI' : 'AI Cố vấn nội bộ'}
                        </span>
                      </div>
                    )}
                    <div className="space-y-0.5">
                      {msg.content.split('\n').map((line, idx) => renderFormattedLine(line, idx))}
                    </div>
                  </div>
                </div>
              );
            })}
            {sending && (
              <div className="flex justify-start">
                <div className="px-4 py-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-xs text-zinc-500 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                  <span>Đang phân tích lịch trình của bạn...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="px-4 py-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-1.5">
            {activePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                disabled={sending}
                className="px-2.5 py-1 rounded-full text-[11px] border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi AI về cách học chuẩn khoa học, xếp lịch từ hôm nay tới hết kỳ..."
              className="flex-1 px-3.5 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 transition-colors"
              aria-label="Gửi câu hỏi"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Evidence-Based Science Learning & Time-Management Library */}
      <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-600 dark:text-violet-400">
              <Brain className="w-3.5 h-3.5" />
              <span>Cơ sở nghiên cứu tâm lý học nhận thức &amp; khoa học thần kinh</span>
            </div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
              Phương pháp học tập &amp; quản lý thời gian đã được kiểm chứng
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              PathFlow tích hợp trực tiếp các nghiên cứu hàng đầu (Dunlosky 2013, Cepeda 2006, Roediger &amp; Karpicke 2006, Mazza 2016) vào thuật toán xếp lịch và AI Cố vấn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STUDY_PROTOCOLS.map((proto) => {
              const active = (data.profile.studyMethod ?? 'ultradian-90') === proto.id;
              return (
                <button
                  key={proto.id}
                  type="button"
                  onClick={() => onUpdateStudyMethod(proto.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                    active
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                      : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-indigo-300'
                  }`}
                >
                  {proto.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SCIENCE_METHODS.map((item) => {
            const isAvoid = item.utility === 'avoid';
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  isAvoid
                    ? 'border-amber-200/80 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/15'
                    : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/40'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                      {item.name}
                    </h3>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        item.utility === 'very-high'
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : item.utility === 'high'
                          ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                          : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {item.utilityLabel}
                    </span>
                  </div>

                  <p className="text-[11px] font-medium text-violet-600 dark:text-violet-400 flex items-center gap-1">
                    {isAvoid ? (
                      <AlertTriangle className="w-3 h-3 shrink-0 text-amber-500" />
                    ) : (
                      <BookMarked className="w-3 h-3 shrink-0" />
                    )}
                    <span>{item.citation}</span>
                  </p>

                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    <strong>Kết quả nghiên cứu:</strong> {item.finding}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    <strong>Áp dụng thực tế:</strong> {item.howToApply}
                  </p>
                </div>

                <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {item.tags.slice(0, 2).map((t) => (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-700 text-[10px] text-zinc-500 dark:text-zinc-400"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() =>
                      handleSend(
                        `Hãy hướng dẫn tôi áp dụng cụ thể phương pháp "${item.name}" (${item.englishName}) vào thời khóa biểu và lộ trình học hiện tại của tôi.`
                      )
                    }
                    className="shrink-0 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
                  >
                    Hỏi AI cách dùng →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
