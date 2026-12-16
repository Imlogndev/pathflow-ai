import React, { useState } from 'react';
import {
  Sparkles,
  PartyPopper,
  BatteryLow,
  Flame,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

type DemoScenarioId = 'balanced' | 'hangout' | 'tired' | 'sprint';

interface DemoBlock {
  id: string;
  time: string;
  title: string;
  badge: string;
  tone: string;
  movedNote?: string;
}

const SCENARIOS: Record<
  DemoScenarioId,
  {
    pillLabel: string;
    score: number;
    burnoutRisk: number;
    aiBubble: string;
    blocks: DemoBlock[];
  }
> = {
  balanced: {
    pillLabel: '⚡ Ngày chuẩn',
    score: 92,
    burnoutRisk: 16,
    aiBubble:
      'Môn khó được đặt vào giờ Đỉnh năng lượng 08:30 (90p), tự chèn ôn SM-2 sau 24h và chừa 30% khoảng thở buổi tối.',
    blocks: [
      {
        id: 'b1',
        time: '08:30 – 10:00',
        title: 'Học sâu (Môn khó): Giải thuật & Cây',
        badge: 'Đỉnh năng lượng · 90p',
        tone: 'border-l-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15',
      },
      {
        id: 'b2',
        time: '13:30 – 14:00',
        title: 'Ôn ngắt quãng (+24h): 12 thẻ Flashcard SM-2',
        badge: 'Spaced +24h',
        tone: 'border-l-violet-500 bg-violet-50/70 dark:bg-violet-500/15',
      },
      {
        id: 'b3',
        time: '14:30 – 17:30',
        title: 'Công việc chính / Ca làm việc',
        badge: 'Cố định · Không trùng',
        tone: 'border-l-amber-500 bg-amber-50/70 dark:bg-amber-500/15',
      },
      {
        id: 'b4',
        time: '19:30 – 21:00',
        title: 'Tự học dự án cá nhân & đọc tài liệu',
        badge: 'Linh hoạt · 90p',
        tone: 'border-l-sky-500 bg-sky-50/70 dark:bg-sky-500/15',
      },
    ],
  },
  hangout: {
    pillLabel: '🎉 Bạn rủ ăn 19h!',
    score: 96,
    burnoutRisk: 12,
    aiBubble:
      'Đã khóa kèo ăn nướng 19:00–21:00! Phiên "Tự học dự án" bị trùng đã tự động dời gọn sang 14:30 ngày mai mà không đụng ca làm.',
    blocks: [
      {
        id: 'b1',
        time: '08:30 – 10:00',
        title: 'Học sâu (Môn khó): Giải thuật & Cây',
        badge: 'Giữ nguyên Giờ Vàng',
        tone: 'border-l-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15',
      },
      {
        id: 'b2',
        time: '14:30 – 17:30',
        title: 'Công việc chính / Ca làm việc',
        badge: 'Cố định · Bảo vệ 100%',
        tone: 'border-l-amber-500 bg-amber-50/70 dark:bg-amber-500/15',
      },
      {
        id: 'b3',
        time: '19:00 – 21:00',
        title: 'Đi ăn nướng & cà phê cùng hội bạn thân',
        badge: 'Guilt-Free Social ✨',
        tone: 'border-l-rose-500 bg-rose-50/80 dark:bg-rose-500/20 ring-1 ring-rose-400/40',
      },
      {
        id: 'b4',
        time: 'Ngày mai · 14:30',
        title: 'Tự học dự án cá nhân (Đã tự dời gọn)',
        badge: 'AI Auto-Shifted',
        tone: 'border-l-emerald-500 bg-emerald-50/70 dark:bg-emerald-500/15 opacity-90',
        movedNote: 'Không mất bài · Không áp lực',
      },
    ],
  },
  tired: {
    pillLabel: '😴 Hôm nay mệt',
    score: 94,
    burnoutRisk: 14,
    aiBubble:
      'Phát hiện năng lượng thấp! AI tự rút phiên môn khó từ 90p → 45p nhẹ nhàng, chèn Power Nap 20p buổi trưa và đẩy giờ ngủ sớm 22:30.',
    blocks: [
      {
        id: 'b1',
        time: '09:00 – 09:45',
        title: 'Học nhẹ: Xem lại sơ đồ Giải thuật (45p)',
        badge: 'Rút gọn 90p → 45p',
        tone: 'border-l-sky-500 bg-sky-50/70 dark:bg-sky-500/15',
      },
      {
        id: 'b2',
        time: '12:45 – 13:05',
        title: 'Power Nap phục hồi trí nhớ + Nhạc mưa rơi',
        badge: 'Chèn tự động · 20p',
        tone: 'border-l-emerald-500 bg-emerald-50/80 dark:bg-emerald-500/20 ring-1 ring-emerald-400/40',
      },
      {
        id: 'b3',
        time: '14:30 – 17:30',
        title: 'Công việc chính / Ca làm việc',
        badge: 'Cố định',
        tone: 'border-l-amber-500 bg-amber-50/70 dark:bg-amber-500/15',
      },
      {
        id: 'b4',
        time: '21:30 – 22:30',
        title: 'Thư giãn không màn hình & Ngủ sớm phục hồi',
        badge: 'Burnout -50%',
        tone: 'border-l-violet-500 bg-violet-50/70 dark:bg-violet-500/15',
      },
    ],
  },
  sprint: {
    pillLabel: '🔥 Nước rút thi',
    score: 90,
    burnoutRisk: 28,
    aiBubble:
      'Kích hoạt chế độ Exam Sprint: chuyển sang Practice Testing (giải đề bấm giờ) + ôn sâu 20 thẻ SM-2 yếu nhất, vẫn giữ ngủ đủ 7.5h.',
    blocks: [
      {
        id: 'b1',
        time: '08:00 – 09:30',
        title: 'Practice Testing: Giải đề tổng hợp không nhìn tài liệu',
        badge: 'Testing Effect · 90p',
        tone: 'border-l-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/20 ring-1 ring-indigo-400/40',
      },
      {
        id: 'b2',
        time: '10:00 – 10:30',
        title: 'Ôn tăng cường 20 thẻ Flashcard SM-2 hay quên nhất',
        badge: 'Active Recall',
        tone: 'border-l-violet-500 bg-violet-50/70 dark:bg-violet-500/15',
      },
      {
        id: 'b3',
        time: '15:00 – 16:30',
        title: 'Phòng Focus Nhóm 3 người · Chữa lỗi đề sai',
        badge: 'Focus Pod + Nhạc 40Hz',
        tone: 'border-l-emerald-500 bg-emerald-50/70 dark:bg-emerald-500/15',
      },
      {
        id: 'b4',
        time: '22:45 – 06:30',
        title: 'Sleep Consolidation (Khóa trí nhớ dài hạn)',
        badge: 'Bảo vệ giấc ngủ',
        tone: 'border-l-sky-500 bg-sky-50/70 dark:bg-sky-500/15',
      },
    ],
  },
};

interface HeroInteractiveDemoProps {
  onStartWizard?: () => void;
}

export const HeroInteractiveDemo: React.FC<HeroInteractiveDemoProps> = ({
  onStartWizard,
}) => {
  const [scenario, setScenario] = useState<DemoScenarioId>('balanced');
  const current = SCENARIOS[scenario];

  return (
    <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 shadow-2xl shadow-indigo-500/10 p-5 space-y-4 transition-all">
      {/* Header + Live Score */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Bấm thử kịch bản trực tiếp bên dưới
          </p>
          <p className="text-sm font-bold mt-0.5 text-zinc-900 dark:text-zinc-100">
            AI tự sắp xếp lại cả ngày trong 0.5 giây
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 tabular-nums transition-all">
            {current.score}/100 Cân bằng
          </span>
          <p className="text-[10px] text-zinc-400 mt-0.5 tabular-nums">
            Rủi ro quá tải: {current.burnoutRisk}%
          </p>
        </div>
      </div>

      {/* Interactive Scenario Trigger Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {(
          [
            { id: 'balanced', icon: RotateCcw },
            { id: 'hangout', icon: PartyPopper },
            { id: 'tired', icon: BatteryLow },
            { id: 'sprint', icon: Flame },
          ] as const
        ).map(({ id }) => {
          const active = scenario === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setScenario(id)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all text-center ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30 scale-[1.02]'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 hover:text-indigo-700 dark:hover:text-indigo-300'
              }`}
            >
              {SCENARIOS[id].pillLabel}
            </button>
          );
        })}
      </div>

      {/* Live Animated Timeline Blocks */}
      <div className="space-y-2">
        {current.blocks.map((blk) => (
          <div
            key={`${scenario}-${blk.id}`}
            className={`p-3 rounded-xl border border-zinc-200/70 dark:border-zinc-800 border-l-4 transition-all duration-300 ${blk.tone}`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="font-mono font-semibold">{blk.time}</span>
              <span className="px-2 py-0.5 rounded-full bg-white/85 dark:bg-zinc-900/85 text-[10px] font-semibold text-zinc-700 dark:text-zinc-200">
                {blk.badge}
              </span>
            </div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
              {blk.title}
            </p>
            {blk.movedNote && (
              <p className="text-[10px] text-emerald-700 dark:text-emerald-300 mt-0.5 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                {blk.movedNote}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* AI Explanation Speech Bubble */}
      <div className="p-3 rounded-xl bg-zinc-900 dark:bg-zinc-950 text-zinc-100 text-[11px] leading-relaxed flex items-start justify-between gap-3 border border-zinc-800">
        <div className="flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
          <span>{current.aiBubble}</span>
        </div>
        {onStartWizard && (
          <button
            type="button"
            onClick={onStartWizard}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-[10px] inline-flex items-center gap-1 transition-colors"
          >
            Thử lịch bạn
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
