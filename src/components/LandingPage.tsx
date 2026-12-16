import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Brain,
  CalendarClock,
  Layers,
  Users,
  ShieldCheck,
  Clock,
  Flame,
  Crown,
  BookOpen,
  ChevronDown,
  Monitor,
  Smartphone,
  Zap,
  Gift,
} from 'lucide-react';
import {
  COMMUNITY_ROADMAP_TEMPLATES,
  CommunityRoadmapTemplate,
} from '../data/communityTemplates';
import { Chronotype } from '../types';
import { HeroInteractiveDemo } from './HeroInteractiveDemo';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register', preselectTemplateId?: string) => void;
  onStartGuestWizard?: () => void;
  onOpenLegalPage?: (slug: 'privacy' | 'terms' | 'delete-account') => void;
  incomingReferralCode?: string | null;
}

type MiniToolTab = 'calculator' | 'chronotype';

const PROTOCOLS = [
  {
    id: 'ultradian-90',
    name: 'Ultradian 90/20',
    focusMin: 90,
    breakMin: 20,
    tag: 'Tốt nhất cho Môn khó / Code / Deep Work',
    cite: 'Kleitman · Chu kỳ siêu ngày 90 phút',
  },
  {
    id: 'pomodoro-50',
    name: 'Pomodoro 50/10',
    focusMin: 50,
    breakMin: 10,
    tag: 'Cân bằng cho đọc tài liệu & viết báo cáo',
    cite: 'Nhịp 50/10 bền bỉ suốt 3–4 giờ',
  },
  {
    id: 'pomodoro-25',
    name: 'Pomodoro 25/5',
    focusMin: 25,
    breakMin: 5,
    tag: 'Chống trì hoãn · Khởi động nhanh môn mới',
    cite: 'Dễ vào guồng, giảm sức ỳ ban đầu',
  },
] as const;

const CHRONO_PROFILES: Record<
  Chronotype,
  {
    label: string;
    emoji: string;
    summary: string;
    peak: string;
    steady: string;
    low: string;
    sleep: string;
  }
> = {
  'early-bird': {
    label: 'Chim sớm (Sáng tỉnh táo nhất)',
    emoji: '🌅',
    summary: 'Não bộ đạt đỉnh tập trung từ 07:30 – 11:00. Nên xếp môn khó/Deep Work buổi sáng.',
    peak: '07:30 – 11:00 (Môn khó · 90p)',
    steady: '14:00 – 16:30 (Môn trung bình · 60p)',
    low: '19:30 – 21:00 (Môn nhẹ / Flashcard SM-2 · 30–45p)',
    sleep: 'Ngủ trước 22:45 để khóa trí nhớ dài hạn',
  },
  'day-balanced': {
    label: 'Cân bằng (Tập trung đều sáng & chiều)',
    emoji: '☀️',
    summary: 'Nhịp năng lượng ổn định hai đỉnh sáng muộn và đầu chiều, phù hợp lịch học/hành chính.',
    peak: '09:00 – 11:30 (Môn khó · 90p)',
    steady: '14:30 – 17:00 (Môn trung bình · 60–75p)',
    low: '20:00 – 21:30 (Ôn ngắt quãng SM-2 · 30–45p)',
    sleep: 'Ngủ khoảng 23:15 (đủ 7.5–8 tiếng)',
  },
  'night-owl': {
    label: 'Cú đêm (Sáng tạo & tập trung tốt chiều tối)',
    emoji: '🦉',
    summary: 'Sáng nên làm việc nhẹ, đẩy môn khó & Deep Work sang chiều muộn hoặc tối yên tĩnh.',
    peak: '19:30 – 22:30 (Môn khó · 90p)',
    steady: '15:00 – 17:30 (Môn trung bình · 60p)',
    low: '09:30 – 11:00 (Đọc lướt / Ôn thẻ SM-2 · 30–45p)',
    sleep: 'Ngủ trước 00:30, tránh thức trắng làm mất củng cố trí nhớ',
  },
};

const FAQ_ITEMS = [
  {
    q: 'PathFlow AI khác gì với Notion, Google Calendar hay app To-do thông thường?',
    a: 'Notion và Calendar đòi hỏi bạn tự ngồi kéo tay từng giờ và dễ quá tải. PathFlow AI tích hợp sẵn khoa học nhận thức: tự xếp môn khó vào giờ đỉnh năng lượng theo nhịp sinh học, tự tạo phiên ôn Spaced Repetition +24h, tự chừa khoảng thở (Quy tắc 70%) và dời lịch linh hoạt 1 chạm khi có kèo đi chơi đột xuất.',
  },
  {
    q: 'Gói Miễn phí (Free) có bị giới hạn khó chịu hay gắn quảng cáo không?',
    a: 'Không hề có quảng cáo. Gói Free cho phép tạo tối đa 3 lộ trình, 5 lượt AI Cloud/ngày, xếp lịch tuần tự động, học Flashcard SM-2, chia sẻ giờ rảnh chung và đồng bộ Cloud đa thiết bị miễn phí mãi mãi. Bạn cũng có thể mời 1 bạn để nhận thêm 7 ngày dùng thử Pro miễn phí.',
  },
  {
    q: 'Dữ liệu lịch trình và tài liệu cá nhân của tôi có bị lộ cho người khác không?',
    a: 'Không. Mọi tài khoản đều được tách biệt hoàn toàn ở tầng cơ sở dữ liệu Supabase Row-Level Security (RLS). Ngay cả khi bạn dùng tính năng Tìm giờ rảnh chung với bạn bè, hệ thống chỉ mã hóa khung giờ bận ẩn danh — tuyệt đối không lộ tên sự kiện hay ghi chú cá nhân.',
  },
  {
    q: 'Người đã đi làm hoặc Freelancer có dùng được không hay chỉ dành cho sinh viên?',
    a: 'PathFlow hỗ trợ đầy đủ 3 chế độ: Người đi làm (giờ hành chính, Deep Work, OKR/KPI), Sinh viên (lịch học, ca làm thêm, chạy đà kỳ học) và Freelancer (khung dự án linh hoạt). Mọi thuật toán xếp lịch tự thích nghi theo hồ sơ bạn chọn.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAuth,
  onStartGuestWizard,
  onOpenLegalPage,
  incomingReferralCode,
}) => {
  const [toolTab, setToolTab] = useState<MiniToolTab>(() => {
    if (typeof window !== 'undefined') {
      const t = new URLSearchParams(window.location.search).get('tool');
      if (t === 'chronotype') return 'chronotype';
    }
    return 'calculator';
  });

  // Mini-Tool 1 state: Study session calculator
  const [hoursAvailable, setHoursAvailable] = useState<number>(3);
  const [protocolId, setProtocolId] = useState<(typeof PROTOCOLS)[number]['id']>('ultradian-90');

  // Mini-Tool 2 state: Chronotype planner
  const [chronotype, setChronotype] = useState<Chronotype>('day-balanced');

  // Templates filter
  const [selectedCat, setSelectedCat] = useState<string>('Tất cả');
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const selectedProtocol =
    PROTOCOLS.find((p) => p.id === protocolId) ?? PROTOCOLS[0];

  const calcResult = useMemo(() => {
    const totalMins = Math.round(hoursAvailable * 60);
    const cycle = selectedProtocol.focusMin + selectedProtocol.breakMin;
    const fullBlocks = Math.max(1, Math.floor((totalMins + selectedProtocol.breakMin) / cycle));
    const focusTotal = Math.min(totalMins, fullBlocks * selectedProtocol.focusMin);
    const breakTotal = Math.max(0, (fullBlocks - 1) * selectedProtocol.breakMin);
    const recallReserve = Math.round(focusTotal * 0.2);
    return {
      fullBlocks,
      focusTotal,
      breakTotal,
      recallReserve,
    };
  }, [hoursAvailable, selectedProtocol]);

  const categories = useMemo(() => {
    const set = new Set<string>(['Tất cả']);
    COMMUNITY_ROADMAP_TEMPLATES.forEach((t) => set.add(t.category));
    return Array.from(set);
  }, []);

  const filteredTemplates = useMemo(() => {
    return selectedCat === 'Tất cả'
      ? COMMUNITY_ROADMAP_TEMPLATES
      : COMMUNITY_ROADMAP_TEMPLATES.filter((t) => t.category === selectedCat);
  }, [selectedCat]);

  const visibleTemplates = useMemo(
    () => (showAllTemplates ? filteredTemplates : filteredTemplates.slice(0, 6)),
    [filteredTemplates, showAllTemplates]
  );

  const chronoInfo = CHRONO_PROFILES[chronotype];

  const handleCloneCta = (tpl: CommunityRoadmapTemplate) => {
    onOpenAuth('register', tpl.id);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Referral Welcome Strip */}
      {incomingReferralCode && (
        <div className="bg-indigo-600 text-white text-xs py-2 px-4 text-center flex items-center justify-center gap-2 flex-wrap">
          <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>
            Bạn được mời tham gia qua mã giới thiệu <strong>{incomingReferralCode}</strong> — Đăng ký miễn phí để nhận ngay <strong>7 ngày dùng thử PathFlow Pro + 200 điểm thưởng</strong>!
          </span>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="underline font-semibold hover:text-amber-200"
          >
            Nhận ưu đãi ngay →
          </button>
        </div>
      )}

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-sm sm:text-base tracking-tight block leading-none truncate">
                PathFlow AI
              </span>
              <span className="hidden sm:block text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                Lộ trình &amp; Timeline chuẩn khoa học
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <a href="#features" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Tính năng
            </a>
            <a href="#free-tools" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Công cụ miễn phí
            </a>
            <a href="#templates" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              12 Lộ trình mẫu
            </a>
            <a href="#pricing" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Bảng giá
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              Dùng miễn phí
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section — Aurora Mesh Depth + Interactive Schedule Simulator */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-6">
        {/* Multi-layered soft Aurora Mesh Backdrop */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-32 left-1/4 w-[34rem] h-[26rem] rounded-full bg-indigo-400/20 dark:bg-indigo-600/20 blur-3xl" />
          <div className="absolute -top-20 right-1/6 w-[28rem] h-[24rem] rounded-full bg-violet-400/18 dark:bg-violet-600/18 blur-3xl" />
          <div className="absolute top-32 left-1/2 -translate-x-1/2 w-[30rem] h-[18rem] rounded-full bg-emerald-300/15 dark:bg-emerald-500/10 blur-3xl" />
        </div>
        <div className="relative max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-indigo-500/15 backdrop-blur-sm border border-indigo-200/80 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-medium shadow-2xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Dành cho Sinh viên &amp; GenZ · Phòng Ôn Thi AI kiểu NotebookLM</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-white leading-[1.12]">
              Thả ảnh TKB &amp; Slide PDF —{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 dark:from-indigo-400 dark:via-violet-400 dark:to-emerald-400 bg-clip-text text-transparent">
                AI tự xếp lịch &amp; ôn thi
              </span>{' '}
              vẫn trọn giờ đi làm, đi chơi.
            </h1>

            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
              Không cần ngồi kéo tay như Notion. Ném ảnh thời khóa biểu, ca làm thêm và file PDF bài giảng vào <strong>PathFlow AI</strong>: tự tạo <strong>Tóm tắt + Sơ đồ + Đề thi thử + Flashcard SM-2</strong>, chia sẻ 1 link cho cả lớp và rải lịch ôn tự né ca làm thêm. Tặng sẵn <strong>2 lượt Gemini AI thật miễn phí</strong> — Pro Sinh viên chỉ từ <strong>29.000đ/tháng</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {onStartGuestWizard && (
                <button
                  type="button"
                  onClick={onStartGuestWizard}
                  className="px-6 py-3 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-md shadow-indigo-500/20 inline-flex items-center gap-2"
                >
                  <Zap className="w-4 h-4" />
                  Trải nghiệm ngay 30s (Không cần đăng nhập)
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="px-5 py-3 rounded-xl text-sm font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 transition-opacity shadow-sm inline-flex items-center gap-2"
              >
                Tạo tài khoản Cloud
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#free-tools"
                className="px-4 py-3 rounded-xl text-sm font-medium border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
              >
                Công cụ miễn phí ↓
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Không cần thẻ tín dụng
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                Bảo mật riêng tư từng tài khoản (RLS)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-sky-500" />
                PWA Mobile & Chrome Extension
              </span>
            </div>
          </div>

          {/* Live Interactive Hero Schedule Simulator (Motion-style 3-second WOW!) */}
          <div className="lg:col-span-5">
            <HeroInteractiveDemo onStartWizard={onStartGuestWizard} />
          </div>
        </div>
      </section>

      {/* Visual Before vs After Comparison Bento (Instant Value Clarity) */}
      <section className="py-10 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Before Card */}
            <div className="rounded-2xl border border-rose-200/70 dark:border-rose-500/20 bg-gradient-to-br from-rose-50/60 via-white to-white dark:from-rose-950/20 dark:via-zinc-900/80 dark:to-zinc-900/80 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
                  Cách xếp lịch thủ công cũ
                </span>
                <span className="text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  Rủi ro quá tải 86%
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { time: '08:00–12:00', text: 'Nhồi liên tục 4 tiếng không nghỉ → tụt năng lượng sớm', bar: 'w-full bg-rose-400/70' },
                  { time: '19:30–23:30', text: 'Gần deadline thức khuya học nhồi môn khó → quên sạch sau 48h', bar: 'w-11/12 bg-amber-400/70' },
                  { time: 'Cuối tuần', text: 'Bạn rủ đi chơi → vỡ toàn bộ lịch hoặc hủy kèo đầy áy náy', bar: 'w-5/6 bg-zinc-400/60' },
                ].map((row) => (
                  <div
                    key={row.time}
                    className="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-950/60 border border-rose-100 dark:border-zinc-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                        {row.time}
                      </span>
                      <span className="text-[11px] text-zinc-600 dark:text-zinc-400 text-right">
                        {row.text}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div className={`h-full rounded-full ${row.bar}`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* After Card (PathFlow AI) */}
            <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/70 via-white to-emerald-50/40 dark:from-indigo-950/30 dark:via-zinc-900/90 dark:to-emerald-950/20 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-600 text-white inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Với PathFlow AI
                </span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  Cân bằng 96/100 · Rủi ro 18%
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { time: '09:00–10:30', text: 'Môn khó / Deep Work đặt đúng Đỉnh Sóng Năng Lượng (Ultradian 90/20)', bar: 'w-11/12 bg-indigo-500' },
                  { time: '16:00–16:30', text: 'Tự sinh phiên ôn SM-2 +24h & trồng cây trên Đảo Năng Lượng', bar: 'w-4/5 bg-emerald-500' },
                  { time: '19:30–21:30', text: 'Bảo vệ 30% khoảng thở · Đi chơi cùng bạn bè — AI dời việc 1 chạm', bar: 'w-3/4 bg-sky-500' },
                ].map((row) => (
                  <div
                    key={row.time}
                    className="p-2.5 rounded-xl bg-white/90 dark:bg-zinc-950/70 border border-indigo-100 dark:border-indigo-500/20 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                        {row.time}
                      </span>
                      <span className="text-[11px] text-zinc-700 dark:text-zinc-200 text-right font-medium">
                        {row.text}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div className={`h-full rounded-full ${row.bar}`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Value Pillars */}
      <section id="features" className="py-14 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900 bg-zinc-50/60 dark:bg-zinc-900/30">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Hệ sinh thái học & làm trọn vẹn
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1.5 tracking-tight">
              Mọi công cụ bạn cần — kết nối chặt chẽ trong 1 không gian duy nhất
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Brain,
                title: 'Xếp lịch theo Đỉnh Năng Lượng',
                desc: 'Tự xếp môn khó/Deep Work 90 phút vào giờ tỉnh táo nhất, môn nhẹ 45 phút vào giờ thấp năng lượng — tự học theo thói quen riêng.',
              },
              {
                icon: Layers,
                title: 'Đẩy nhiều PDF/Slide → Lộ trình + Đề thi',
                desc: 'Tải lên cùng lúc nhiều tài liệu môn học hoặc dự án. AI tự tách chương, sinh thẻ Flashcard SM-2, đề trắc nghiệm và rải vào lịch cả kỳ.',
              },
              {
                icon: CalendarClock,
                title: 'Kéo-thả 7 ngày & Dời lịch đi chơi 1 chạm',
                desc: 'Đột xuất có hẹn bạn bè/gia đình? Nhập giờ hẹn, PathFlow tự dời các việc linh hoạt sang khe trống mà không đụng lịch cố định.',
              },
              {
                icon: Users,
                title: 'Phòng Focus Nhóm & Tìm giờ rảnh ẩn danh',
                desc: 'Học/làm cùng nhóm bạn 3–5 người giữ Streak chung, hoặc gửi link ẩn danh tìm khung giờ rảnh chung mà không lộ lịch cá nhân.',
              },
              {
                icon: Flame,
                title: 'Tích điểm, Đổi thưởng & Weekly Wrapped 9:16',
                desc: 'Hoàn thành phiên tập trung, Quiz và SM-2 để tích điểm đổi phần thưởng tự chọn, xuất thẻ tổng kết tuần đẹp mắt chia sẻ Story.',
              },
              {
                icon: Monitor,
                title: 'Đồng bộ Google Calendar, Telegram & Chrome',
                desc: 'Nhận nhắc lịch sáng qua Telegram Bot, đồng bộ Google/Apple Calendar và cài tiện ích Chrome Tab mới xem ngay lịch hôm nay.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 space-y-2.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Free Mini-Tools (SEO + Conversion Magnet) */}
      <section id="free-tools" className="py-16 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              <Zap className="w-3.5 h-3.5" />
              Dùng thử ngay không cần đăng nhập
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2 tracking-tight">
              Công cụ Tính nhịp học Khoa học miễn phí
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1.5">
              Trải nghiệm trước cách PathFlow AI chia phiên tập trung và chọn giờ vàng theo nhịp sinh học của bạn.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap gap-2 pb-5 border-b border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setToolTab('calculator')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  toolTab === 'calculator'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Máy tính chia phiên Ultradian / Pomodoro
              </button>
              <button
                type="button"
                onClick={() => setToolTab('chronotype')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  toolTab === 'chronotype'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Brain className="w-3.5 h-3.5" />
                Tìm Giờ Vàng theo Nhịp Sinh Học
              </button>
            </div>

            {toolTab === 'calculator' ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-5 items-start">
                <div className="md:col-span-6 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                      <span>Quỹ thời gian học/làm hôm nay</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                        {hoursAvailable} giờ ({Math.round(hoursAvailable * 60)} phút)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      step={0.5}
                      value={hoursAvailable}
                      onChange={(e) => setHoursAvailable(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium">Chọn phương pháp khoa học:</p>
                    {PROTOCOLS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setProtocolId(p.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors ${
                          protocolId === p.id
                            ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/10'
                            : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">{p.name}</span>
                          <span className="text-[11px] text-zinc-500">
                            {p.focusMin}p tập trung / {p.breakMin}p nghỉ
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {p.tag}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-6 p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 space-y-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Kế hoạch phiên tối ưu đề xuất
                    </p>
                    <p className="text-xl font-bold mt-1">
                      {calcResult.fullBlocks} phiên × {selectedProtocol.focusMin} phút
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {selectedProtocol.cite}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800">
                      <p className="text-base font-bold text-indigo-600 dark:text-indigo-400">
                        {calcResult.focusTotal}p
                      </p>
                      <p className="text-[10px] text-zinc-500">Tập trung sâu</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800">
                      <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {calcResult.breakTotal}p
                      </p>
                      <p className="text-[10px] text-zinc-500">Nghỉ hồi phục</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800">
                      <p className="text-base font-bold text-violet-600 dark:text-violet-400">
                        {calcResult.recallReserve}p
                      </p>
                      <p className="text-[10px] text-zinc-500">Active Recall</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    Đưa khung này vào Timeline PathFlow AI miễn phí
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-5 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(Object.keys(CHRONO_PROFILES) as Chronotype[]).map((key) => {
                    const item = CHRONO_PROFILES[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setChronotype(key)}
                        className={`p-3.5 rounded-xl border text-left transition-colors ${
                          chronotype === key
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                            : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                        }`}
                      >
                        <span className="text-lg">{item.emoji}</span>
                        <p className="text-xs font-semibold mt-1">{item.label}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 space-y-3">
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">
                    {chronoInfo.summary}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-indigo-200/70 dark:border-indigo-500/30">
                      <span className="text-[10px] font-semibold uppercase text-indigo-600 dark:text-indigo-400">
                        Đỉnh Năng Lượng (Peak)
                      </span>
                      <p className="text-xs font-semibold mt-1">{chronoInfo.peak}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-amber-200/70 dark:border-amber-500/30">
                      <span className="text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400">
                        Năng Lượng Ổn Định
                      </span>
                      <p className="text-xs font-semibold mt-1">{chronoInfo.steady}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-emerald-200/70 dark:border-emerald-500/30">
                      <span className="text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400">
                        Ôn Tập Nhẹ / SM-2
                      </span>
                      <p className="text-xs font-semibold mt-1">{chronoInfo.low}</p>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      💤 {chronoInfo.sleep}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 inline-flex items-center gap-1.5 shrink-0"
                    >
                      Áp dụng tự động vào lịch của tôi
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 12 Community Roadmaps Showcase */}
      <section id="templates" className="py-16 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900 bg-zinc-50/60 dark:bg-zinc-900/30">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Kho Lộ trình Cộng đồng ({COMMUNITY_ROADMAP_TEMPLATES.length} bộ mẫu chuẩn)
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold mt-1 tracking-tight">
                Nhân bản lộ trình hay nhất chỉ với 1 chạm
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    selectedCat === cat
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                      : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleTemplates.map((tpl) => {
              const lessonCount = tpl.milestones.reduce((s, m) => s + m.lessons.length, 0);
              return (
                <div
                  key={tpl.id}
                  className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                        {tpl.category}
                      </span>
                      <span className="text-[11px] text-zinc-500">{tpl.durationLabel}</span>
                    </div>
                    <h3 className="text-sm font-semibold leading-snug">{tpl.title}</h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      {tpl.milestones.length} chặng · {lessonCount} bài
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCloneCta(tpl)}
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                    >
                      Nhân bản miễn phí
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredTemplates.length > 6 && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setShowAllTemplates((v) => !v)}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                {showAllTemplates
                  ? 'Thu gọn danh sách ↑'
                  : `Xem đầy đủ toàn bộ ${filteredTemplates.length} lộ trình mẫu ↓`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Transparent Dual-Tier Pricing Section */}
      <section id="pricing" className="py-16 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Minh bạch · Không trừ tiền tự động
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1 tracking-tight">
              Bắt đầu miễn phí, nâng cấp khi bạn thực sự cần AI không giới hạn
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                name: 'PathFlow Free',
                price: '0đ',
                period: 'Miễn phí mãi mãi',
                badge: undefined,
                highlight: false,
                features: [
                  'Tối đa 3 lộ trình cá nhân',
                  '5 lượt Gemini AI Cloud / ngày',
                  'Xếp lịch tuần chuẩn khoa học + SM-2',
                  'Tìm giờ rảnh chung & Phòng Focus nhóm',
                  'Đồng bộ Cloud & PWA Mobile',
                ],
                cta: 'Bắt đầu miễn phí',
              },
              {
                name: 'Pro Sinh viên · Gói Học Kỳ',
                price: '69.000đ',
                period: '/ 3 tháng (hoặc 29k/tháng · 199k/năm)',
                badge: 'Phổ biến nhất',
                highlight: true,
                features: [
                  'Không giới hạn Lộ trình & Tài liệu',
                  'Không giới hạn lượt Gemini AI Cloud',
                  'Đẩy nhiều PDF/Slide → Lộ trình + Đề thi',
                  'Xếp lịch trọn kỳ 3 giai đoạn tự động',
                  'Thanh toán 1 chạm VietQR (không gia hạn ẩn)',
                ],
                cta: 'Dùng thử & Nâng cấp',
              },
              {
                name: 'Pro Đi làm / Freelancer',
                price: '59.000đ',
                period: '/ tháng (hoặc 499k/năm)',
                badge: 'Hiệu suất tối đa',
                highlight: false,
                features: [
                  'Toàn bộ quyền lợi PathFlow Pro',
                  'Model tư duy sâu AI (gemini-4-argon)',
                  'Quản lý đa dự án OKR/KPI & Deep Work',
                  'Nhắc lịch Telegram Bot & Google Calendar',
                  'Ưu tiên hỗ trợ & xuất báo cáo tuần',
                ],
                cta: 'Bắt đầu với Pro Đi làm',
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`p-6 rounded-2xl border flex flex-col justify-between gap-6 ${
                  tier.highlight
                    ? 'border-indigo-500 ring-1 ring-indigo-500/30 bg-indigo-50/30 dark:bg-indigo-950/20'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold flex items-center gap-1.5">
                      {tier.highlight && <Crown className="w-4 h-4 text-amber-500" />}
                      {tier.name}
                    </h3>
                    {tier.badge && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-600 text-white">
                        {tier.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-3xl font-bold">{tier.price}</span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 block mt-0.5">
                      {tier.period}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-zinc-700 dark:text-zinc-300">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    tier.highlight
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      : 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90'
                  }`}
                >
                  {tier.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-14 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900 bg-zinc-50/50 dark:bg-zinc-900/20">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6">
            Câu hỏi thường gặp
          </h2>
          <div className="space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-zinc-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="py-8 px-4 sm:px-6 border-t border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500" />
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              PathFlow AI
            </span>
            <span>· Học thông minh, làm hiệu quả, sống cân bằng.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('privacy')}
              className="hover:text-zinc-900 dark:hover:text-white"
            >
              Quyền riêng tư (Privacy)
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('terms')}
              className="hover:text-zinc-900 dark:hover:text-white"
            >
              Điều khoản (Terms)
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('delete-account')}
              className="hover:text-zinc-900 dark:hover:text-white"
            >
              Xóa tài khoản
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-zinc-900 dark:hover:text-white"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="hover:text-zinc-900 dark:hover:text-white font-medium"
            >
              Đăng ký miễn phí
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
