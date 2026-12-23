import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Gift,
  CalendarClock,
  FileText,
  Trees,
  BookOpen,
  Crown,
  ChevronDown,
  Play,
  Share2,
  Music,
  Smartphone,
} from 'lucide-react';
import {
  COMMUNITY_ROADMAP_TEMPLATES,
  CommunityRoadmapTemplate,
} from '../data/communityTemplates';
import { PathFlowLogo } from './PathFlowLogo';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register', preselectTemplateId?: string) => void;
  onStartGuestWizard?: () => void;
  onOpenLegalPage?: (slug: 'privacy' | 'terms' | 'delete-account') => void;
  incomingReferralCode?: string | null;
}

type ShowcaseTab = 'timeline' | 'studio' | 'focus';
type DemoScenarioId = 'balanced' | 'hangout' | 'tired' | 'sprint';
type BillingCycle = 'monthly' | 'semester' | 'yearly';

const DEMO_SCENARIOS: Record<
  DemoScenarioId,
  {
    label: string;
    score: number;
    risk: number;
    rings: [number, number, number, number]; // study, work, life, rest %
    note: string;
    blocks: { time: string; title: string; tag: string; accent: string; bg: string }[];
  }
> = {
  balanced: {
    label: '⚡ Ngày chuẩn',
    score: 94,
    risk: 15,
    rings: [88, 82, 76, 84],
    note: 'Môn khó đặt đúng khung giờ tỉnh táo (gợi ý linh hoạt 25/5, 50/10 hoặc 90/20 tùy sức bạn), chừa khoảng thở thư giãn buổi tối.',
    blocks: [
      {
        time: '08:30–10:00',
        title: 'Học sâu (Môn khó): Cấu trúc dữ liệu & Giải thuật',
        tag: 'Đỉnh năng lượng · 90p',
        accent: 'bg-indigo-500',
        bg: 'bg-indigo-50/70 dark:bg-indigo-500/15 border-indigo-200/70 dark:border-indigo-500/25',
      },
      {
        time: '13:30–14:00',
        title: 'Ôn ngắt quãng (+24h): 12 thẻ Flashcard SM-2',
        tag: 'Active Recall',
        accent: 'bg-violet-500',
        bg: 'bg-violet-50/70 dark:bg-violet-500/15 border-violet-200/70 dark:border-violet-500/25',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Công việc cố định',
        tag: 'Cố định · Không trùng',
        accent: 'bg-emerald-500',
        bg: 'bg-emerald-50/70 dark:bg-emerald-500/15 border-emerald-200/70 dark:border-emerald-500/25',
      },
      {
        time: '19:30–21:00',
        title: 'Thể dục, ăn tối & thư giãn cùng bạn bè',
        tag: 'Khoảng thở 30%',
        accent: 'bg-pink-500',
        bg: 'bg-pink-50/70 dark:bg-pink-500/15 border-pink-200/70 dark:border-pink-500/25',
      },
    ],
  },
  hangout: {
    label: '🎉 Bạn rủ ăn 19h',
    score: 97,
    risk: 11,
    rings: [84, 82, 95, 86],
    note: 'Đã khóa kèo ăn nướng 19:00–21:00! Phiên tự học bị trùng tự dời gọn sang sáng mai, không đụng ca làm.',
    blocks: [
      {
        time: '08:30–10:00',
        title: 'Học sâu (Môn khó): Cấu trúc dữ liệu & Giải thuật',
        tag: 'Giữ nguyên giờ vàng',
        accent: 'bg-indigo-500',
        bg: 'bg-indigo-50/70 dark:bg-indigo-500/15 border-indigo-200/70 dark:border-indigo-500/25',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Công việc cố định',
        tag: 'Bảo vệ 100%',
        accent: 'bg-emerald-500',
        bg: 'bg-emerald-50/70 dark:bg-emerald-500/15 border-emerald-200/70 dark:border-emerald-500/25',
      },
      {
        time: '19:00–21:00',
        title: 'Đi ăn nướng & cà phê cùng hội bạn thân',
        tag: 'Đi chơi không áy náy ✨',
        accent: 'bg-rose-500',
        bg: 'bg-rose-50/85 dark:bg-rose-500/20 border-rose-300/80 dark:border-rose-500/40',
      },
      {
        time: 'Mai · 09:00',
        title: 'Tự học dự án cá nhân (AI tự dời gọn)',
        tag: 'Auto-Shifted',
        accent: 'bg-sky-500',
        bg: 'bg-sky-50/70 dark:bg-sky-500/15 border-sky-200/70 dark:border-sky-500/25',
      },
    ],
  },
  tired: {
    label: '😴 Hôm nay mệt',
    score: 95,
    risk: 13,
    rings: [68, 82, 80, 96],
    note: 'AI tự rút phiên nặng 90p → 45p nhẹ nhàng, chèn Power Nap 20p buổi trưa để tránh kiệt sức.',
    blocks: [
      {
        time: '09:00–09:45',
        title: 'Ôn nhẹ sơ đồ kiến thức thay vì nhồi bài mới',
        tag: 'Rút gọn 90p → 45p',
        accent: 'bg-sky-500',
        bg: 'bg-sky-50/70 dark:bg-sky-500/15 border-sky-200/70 dark:border-sky-500/25',
      },
      {
        time: '12:40–13:00',
        title: 'Power Nap 20 phút + Nhạc Piano & Mưa rơi',
        tag: 'Phục hồi tự động',
        accent: 'bg-emerald-500',
        bg: 'bg-emerald-50/85 dark:bg-emerald-500/20 border-emerald-300/80 dark:border-emerald-500/40',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Công việc cố định',
        tag: 'Cố định',
        accent: 'bg-amber-500',
        bg: 'bg-amber-50/70 dark:bg-amber-500/15 border-amber-200/70 dark:border-amber-500/25',
      },
      {
        time: '21:30–22:30',
        title: 'Ngắt màn hình & Ngủ sớm củng cố trí nhớ',
        tag: 'Burnout -50%',
        accent: 'bg-violet-500',
        bg: 'bg-violet-50/70 dark:bg-violet-500/15 border-violet-200/70 dark:border-violet-500/25',
      },
    ],
  },
  sprint: {
    label: '🔥 Nước rút thi',
    score: 91,
    risk: 24,
    rings: [96, 75, 65, 82],
    note: 'Chuyển sang chế độ Thi thử bấm giờ + Ôn 20 thẻ SM-2 hay quên nhất, vẫn giữ ngủ đủ 7.5 tiếng.',
    blocks: [
      {
        time: '08:00–09:30',
        title: 'Thi thử bấm giờ: Đề tổng hợp từ Slide PDF',
        tag: 'Study Studio AI · 90p',
        accent: 'bg-indigo-500',
        bg: 'bg-indigo-50/85 dark:bg-indigo-500/20 border-indigo-300/80 dark:border-indigo-500/40',
      },
      {
        time: '10:00–10:30',
        title: 'Lật 20 thẻ Flashcard SM-2 trọng tâm ra thi',
        tag: 'Spaced Repetition',
        accent: 'bg-violet-500',
        bg: 'bg-violet-50/70 dark:bg-violet-500/15 border-violet-200/70 dark:border-violet-500/25',
      },
      {
        time: '15:00–16:30',
        title: 'Phòng Focus Nhóm · Chữa các câu sai chi tiết',
        tag: 'Piano & Tiếng Mưa',
        accent: 'bg-emerald-500',
        bg: 'bg-emerald-50/70 dark:bg-emerald-500/15 border-emerald-200/70 dark:border-emerald-500/25',
      },
      {
        time: '22:45–06:30',
        title: 'Ngủ sâu khóa trí nhớ dài hạn trước ngày thi',
        tag: 'Sleep Consolidation',
        accent: 'bg-sky-500',
        bg: 'bg-sky-50/70 dark:bg-sky-500/15 border-sky-200/70 dark:border-sky-500/25',
      },
    ],
  },
};

const PRO_BILLING: Record<
  BillingCycle,
  { label: string; price: string; sub: string; badge?: string }
> = {
  monthly: { label: 'Tháng', price: '29.000đ', sub: '/ tháng · nhẹ ví như 1 ly trà sữa' },
  semester: {
    label: 'Học kỳ (3T)',
    price: '69.000đ',
    sub: '/ 3 tháng · chỉ ~23k/tháng',
    badge: 'Phổ biến nhất',
  },
  yearly: {
    label: 'Năm (12T)',
    price: '199.000đ',
    sub: '/ năm · tiết kiệm 43%',
    badge: 'Tiết kiệm nhất',
  },
};

const FAQ_ITEMS = [
  {
    q: 'PathFlow AI khác gì với Notion hay Google Calendar?',
    a: 'Notion và Calendar đòi hỏi bạn tự kéo tay từng khung giờ. PathFlow AI tự đọc ảnh TKB & file PDF bài giảng để sinh bộ ôn thi (Tóm tắt, Đề thi thử, Flashcard SM-2), tự xếp môn khó vào giờ đỉnh năng lượng và dời lịch 1 chạm khi có kèo đi chơi.',
  },
  {
    q: 'Không đăng nhập có dùng thử được thật không?',
    a: 'Có. Bấm "Trải nghiệm ngay 30s" để vào thẳng ứng dụng với lịch mẫu theo nhịp sinh học của bạn và dùng thử 2 lượt Gemini AI thật miễn phí mà không cần tạo tài khoản hay nhập thẻ.',
  },
  {
    q: 'Dữ liệu học tập và lịch cá nhân có bị lộ không?',
    a: 'Không. Toàn bộ dữ liệu được cô lập từng tài khoản bằng Supabase Row-Level Security (RLS). Bạn có toàn quyền xuất JSON hoặc xóa vĩnh viễn tài khoản bất cứ lúc nào.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAuth,
  onStartGuestWizard,
  onOpenLegalPage,
  incomingReferralCode,
}) => {
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('timeline');
  const [scenario, setScenario] = useState<DemoScenarioId>('balanced');
  const [billing, setBilling] = useState<BillingCycle>('semester');
  const [selectedCat, setSelectedCat] = useState<string>('Tất cả');
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const curScenario = DEMO_SCENARIOS[scenario];
  const curBilling = PRO_BILLING[billing];

  const categories = useMemo(() => {
    const set = new Set<string>(['Tất cả']);
    COMMUNITY_ROADMAP_TEMPLATES.forEach((t) => set.add(t.category));
    return Array.from(set);
  }, []);

  const filteredTemplates = useMemo(
    () =>
      selectedCat === 'Tất cả'
        ? COMMUNITY_ROADMAP_TEMPLATES
        : COMMUNITY_ROADMAP_TEMPLATES.filter((t) => t.category === selectedCat),
    [selectedCat]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 'Tất cả': COMMUNITY_ROADMAP_TEMPLATES.length };
    COMMUNITY_ROADMAP_TEMPLATES.forEach((t) => {
      counts[t.category] = (counts[t.category] ?? 0) + 1;
    });
    return counts;
  }, []);

  const visibleTemplates = useMemo(
    () =>
      selectedCat !== 'Tất cả' || showAllTemplates
        ? filteredTemplates
        : filteredTemplates.slice(0, 3),
    [filteredTemplates, selectedCat, showAllTemplates]
  );

  const scrollToSection = (sectionId: string) => {
    if (typeof window === 'undefined') return;
    if (!sectionId) {
      window.history.replaceState({}, '', '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      if (window.location.hash !== `#${sectionId}`) {
        window.history.replaceState({}, '', `/#${sectionId}`);
      }
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash.replace(/^#/, '').trim();
    if (!hash) return;
    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleCloneCta = (tpl: CommunityRoadmapTemplate) => {
    if (typeof window !== 'undefined') {
      if (window.location.hash) {
        window.history.replaceState({}, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    onOpenAuth('register', tpl.id);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 selection:bg-indigo-500/20">
      {/* Referral Banner */}
      {incomingReferralCode && (
        <div className="bg-indigo-600 text-white text-xs py-2 px-4 text-center flex items-center justify-center gap-2 flex-wrap">
          <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>
            Mã giới thiệu <strong>{incomingReferralCode}</strong> — Đăng ký miễn phí để nhận ngay{' '}
            <strong>7 ngày PathFlow Pro + 200 điểm thưởng</strong>!
          </span>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="underline font-semibold hover:text-amber-200"
          >
            Nhận ngay →
          </button>
        </div>
      )}

      {/* Minimal Glass Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/70 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-15 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('');
            }}
            className="flex items-center gap-2 shrink-0"
          >
            <PathFlowLogo size={30} className="shadow-xs rounded-xl shrink-0" />
            <span className="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap">
              PathFlow AI
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <a
              href="#system"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('system');
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Hệ thống
            </a>
            <a
              href="#how"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('how');
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Cách hoạt động
            </a>
            <a
              href="#templates"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('templates');
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Lộ trình mẫu
            </a>
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('pricing');
              }}
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Bảng giá
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[44px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
              className="min-h-[44px] sm:min-h-0 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 shadow-xs transition-all active:scale-[0.98] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className="sm:hidden">Dùng thử</span>
              <span className="hidden sm:inline">Dùng thử miễn phí</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* =================================================================
          1. CENTERED EDITORIAL HERO + INTERACTIVE APP WINDOW SHOWCASE
          ================================================================= */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-18 sm:pb-24 px-4 sm:px-6">
        {/* Soft Atmospheric Aurora Mesh */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[56rem] h-[28rem] rounded-full bg-gradient-to-r from-indigo-500/18 via-violet-500/16 to-emerald-400/14 dark:from-indigo-500/20 dark:via-violet-500/20 dark:to-emerald-500/12 blur-3xl" />
        </div>

        <div className="relative max-w-5xl mx-auto">
          {/* Centered Crisp Copy — Zero Clutter */}
          <div className="text-center max-w-3xl mx-auto space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200/90 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Phòng Ôn Thi AI từ PDF · Lộ trình Active Recall &amp; Timeline linh hoạt cho Sinh viên &amp; GenZ</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-zinc-900 dark:text-white leading-[1.08]">
              Học sâu, đi làm gọn —{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 dark:from-indigo-400 dark:via-violet-400 dark:to-emerald-400 bg-clip-text text-transparent">
                vẫn trọn giờ đi chơi.
              </span>
            </h1>

            <p className="text-sm sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
              Thả ảnh TKB hoặc file PDF bài giảng vào <strong>PathFlow AI</strong> — hệ thống tự dựng đề ôn thi, Flashcard SM-2 và xếp lịch cân bằng cả tuần theo nhịp sinh học của bạn.
            </p>

            {/* Clear 2-Button CTA Hierarchy */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              {onStartGuestWizard && (
                <button
                  type="button"
                  onClick={onStartGuestWizard}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>Trải nghiệm ngay 30s (Không cần đăng nhập)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-sm font-semibold border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <span>Tạo tài khoản Cloud miễn phí</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Miễn phí mãi mãi · Không cần thẻ
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                Tặng 2 lượt Gemini AI thật cho khách
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                Bảo mật riêng tư từng tài khoản (RLS)
              </span>
            </div>
          </div>

          {/* UNIFIED INTERACTIVE PRODUCT SHOWCASE WINDOW (macOS / Linear-grade frame) */}
          <div id="system" className="mt-12 sm:mt-14 scroll-mt-20">
            {/* System Switcher Pills */}
            <div className="flex justify-center mb-4">
              <div className="inline-flex flex-wrap justify-center gap-1 p-1.5 rounded-2xl bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                {(
                  [
                    { id: 'timeline', label: '1. AI Xếp Lịch 0.5s', icon: CalendarClock },
                    { id: 'studio', label: '2. Phòng Ôn Thi AI (PDF)', icon: FileText },
                    { id: 'focus', label: '3. Phòng Focus & Đảo Cây', icon: Trees },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = showcaseTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setShowcaseTab(t.id)}
                      className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                        active
                          ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* App Chrome Frame */}
            <div className="rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 shadow-2xl shadow-indigo-500/10 overflow-hidden">
              {/* macOS Window Bar */}
              <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/70 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
                </div>
                <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                  pathflower.vercel.app · Không gian học &amp; làm việc thông minh
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  Live Preview
                </span>
              </div>

              {/* SHOWCASE TAB 1: INTERACTIVE TIMELINE + LIVE 4-PILLAR RINGS */}
              {showcaseTab === 'timeline' && (
                <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        Bấm đổi kịch bản thực tế để xem AI tự sắp lại ngày:
                      </p>
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Rủi ro quá tải: {curScenario.risk}%
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(DEMO_SCENARIOS) as DemoScenarioId[]).map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setScenario(id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                            scenario === id
                              ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15'
                          }`}
                        >
                          {DEMO_SCENARIOS[id].label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2">
                      {curScenario.blocks.map((b) => (
                        <div
                          key={`${scenario}-${b.time}`}
                          className={`relative rounded-xl border p-3 pl-4 flex items-center justify-between gap-3 transition-all ${b.bg}`}
                        >
                          <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${b.accent}`} />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {b.title}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                              {b.time}
                            </p>
                          </div>
                          <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/90 dark:bg-zinc-900/90 text-zinc-700 dark:text-zinc-200 border border-black/5">
                            {b.tag}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 rounded-xl bg-zinc-900 dark:bg-zinc-950 text-zinc-100 text-xs flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{curScenario.note}</span>
                    </div>
                  </div>

                  {/* Right: Live Animated Apple-Watch 4-Pillar Balance Ring */}
                  <div className="lg:col-span-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-6 flex flex-col items-center text-center space-y-5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Vòng Cân Bằng 4 Trụ Cột
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Tự tính lại trực tiếp theo từng thay đổi lịch
                      </p>
                    </div>

                    <div className="relative w-44 h-44 flex items-center justify-center">
                      <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                        {[
                          { r: 74, c: '#6366f1', p: curScenario.rings[0] },
                          { r: 58, c: '#10b981', p: curScenario.rings[1] },
                          { r: 42, c: '#f43f5e', p: curScenario.rings[2] },
                          { r: 26, c: '#0ea5e9', p: curScenario.rings[3] },
                        ].map((ring) => {
                          const circ = 2 * Math.PI * ring.r;
                          return (
                            <g key={ring.r}>
                              <circle
                                cx="90"
                                cy="90"
                                r={ring.r}
                                fill="none"
                                stroke={ring.c}
                                strokeOpacity="0.16"
                                strokeWidth="10"
                              />
                              <circle
                                cx="90"
                                cy="90"
                                r={ring.r}
                                fill="none"
                                stroke={ring.c}
                                strokeWidth="10"
                                strokeLinecap="round"
                                strokeDasharray={circ}
                                strokeDashoffset={circ * (1 - ring.p / 100)}
                                className="transition-all duration-700"
                              />
                            </g>
                          );
                        })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
                          {curScenario.score}
                        </span>
                        <span className="text-[10px] text-zinc-400">/100 điểm</span>
                      </div>
                    </div>

                    <div className="w-full grid grid-cols-2 gap-2 text-left text-[11px]">
                      {[
                        { label: 'Học tập', dot: 'bg-indigo-500', pct: curScenario.rings[0] },
                        { label: 'Công việc', dot: 'bg-emerald-500', pct: curScenario.rings[1] },
                        { label: 'Đi chơi', dot: 'bg-rose-500', pct: curScenario.rings[2] },
                        { label: 'Nghỉ ngơi', dot: 'bg-sky-500', pct: curScenario.rings[3] },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between"
                        >
                          <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 font-medium">
                            <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                            {row.label}
                          </span>
                          <span className="font-bold tabular-nums">{row.pct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SHOWCASE TAB 2: NOTEBOOKLM-STYLE PDF STUDY STUDIO */}
              {showcaseTab === 'studio' && (
                <div className="pf-view-enter p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-5 rounded-2xl border border-dashed border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/40 dark:bg-indigo-950/20 p-6 space-y-4">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                      Đầu vào: Slide PDF / Đề cương
                    </span>
                    <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-indigo-200/80 dark:border-zinc-800 flex items-center gap-3 shadow-2xs">
                      <FileText className="w-8 h-8 text-indigo-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">Slide_Chuong3_MangMayTinh.pdf</p>
                        <p className="text-[11px] text-zinc-500">25 trang · Đọc trực tiếp trên trình duyệt</p>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      Thả file bài giảng của bất kỳ môn nào — Gemini AI tự trích xuất kiến thức cốt lõi, sinh đề thi thử giải thích chi tiết và chia sẻ <strong>1 link cho cả lớp</strong> ôn chung.
                    </p>
                    {onStartGuestWizard && (
                      <button
                        type="button"
                        onClick={onStartGuestWizard}
                        className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center justify-center gap-1.5"
                      >
                        <span>Thử thả PDF của bạn (2 lượt AI miễn phí)</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold">
                        Kết quả tự động sau 4 giây (Phòng Ôn Thi AI)
                      </h3>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        <Share2 className="w-3 h-3" />
                        Chia sẻ cả lớp 1 link
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1.5">
                        <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                          📄 Tóm tắt &amp; Mindmap 3 nhánh
                        </p>
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          • TCP hướng kết nối, bắt tay 3 bước SYN → ACK.<br />
                          • UDP không kết nối, header 8 byte, tối ưu livestream.
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1.5">
                        <p className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                          📝 Thi thử bấm giờ + Giải thích
                        </p>
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          Chấm điểm tức thì, chỉ rõ câu sai trích dẫn từ [Trang 2] &amp; tự tạo thẻ ôn SM-2.
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1.5">
                        <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                          🔥 Đếm ngược ngày thi
                        </p>
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          Còn 10 ngày thi → tự rải 4 buổi ôn lên Timeline, tự né ca làm thêm.
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1.5">
                        <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          🌐 Kho Đề Cộng Đồng (UGC)
                        </p>
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          Tìm và nhân bản bộ ôn thi chất lượng do sinh viên cùng ngành chia sẻ.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SHOWCASE TAB 3: IMMERSIVE FOCUS SANCTUARY + FLOATING ISLAND */}
              {showcaseTab === 'focus' && (
                <div className="pf-view-enter p-5 sm:p-7 bg-gradient-to-br from-slate-950 via-indigo-950 to-zinc-950 text-white grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-6 space-y-4">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-amber-200">
                      <Music className="w-3.5 h-3.5" />
                      Nhạc Piano &amp; Tiếng Mưa · Trộn âm Offline
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold leading-snug">
                      Vào trạng thái Flow sâu — hoàn thành phiên để trồng thêm cây lên Đảo Năng Lượng.
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Nghe trực tiếp nhạc <strong>Piano &amp; Tiếng Mưa</strong>, <strong>Lofi Study</strong> hoặc trộn âm thanh offline không quảng cáo. Hệ thống bảo vệ công bằng: cần tập trung thực tối thiểu 80% phiên mới nở cây &amp; nhận điểm thưởng.
                    </p>
                    {onStartGuestWizard && (
                      <button
                        type="button"
                        onClick={onStartGuestWizard}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-500 hover:bg-indigo-400 text-white inline-flex items-center gap-2 shadow-md shadow-indigo-500/30"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Mở Phòng Focus Đắm Chìm ngay</span>
                      </button>
                    )}
                  </div>

                  {/* Mini Floating Island Preview SVG */}
                  <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
                    <svg viewBox="0 0 360 190" className="w-full h-auto block" role="img" aria-label="Minh họa Đảo Năng Lượng">
                      <defs>
                        <linearGradient id="lpSky" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0f172a" />
                          <stop offset="100%" stopColor="#1e1b4b" />
                        </linearGradient>
                        <linearGradient id="lpMeadow" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#34d399" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                      </defs>
                      <rect width="360" height="190" fill="url(#lpSky)" />
                      <circle cx="302" cy="36" r="14" fill="#fef08a" opacity="0.92" />
                      <circle cx="308" cy="33" r="12" fill="#0f172a" />
                      {[[45, 28], [105, 42], [178, 22], [244, 38], [326, 68]].map(([x, y], i) => (
                        <circle key={i} cx={x} cy={y} r="1.5" fill="#fff" opacity="0.8" />
                      ))}
                      <path d="M 54 134 Q 180 154 306 134 L 266 172 Q 180 188 94 172 Z" fill="#475569" />
                      <ellipse cx="180" cy="130" rx="130" ry="26" fill="url(#lpMeadow)" />
                      <ellipse cx="180" cy="136" rx="24" ry="7" fill="#38bdf8" opacity="0.78" />
                      {/* Sakura Tree */}
                      <g transform="translate(122, 122)">
                        <path d="M -2 3 Q -1 -12 -3 -24 L 3 -24 Q 2 -12 3 3 Z" fill="#78350f" />
                        <circle cx="0" cy="-32" r="15" fill="#f472b6" />
                        <circle cx="-11" cy="-26" r="10" fill="#f9a8d4" />
                        <circle cx="11" cy="-25" r="10" fill="#ec4899" />
                      </g>
                      {/* Pine Tree */}
                      <g transform="translate(244, 124)">
                        <rect x="-2.5" y="-10" width="5" height="13" fill="#78350f" />
                        <polygon points="0,-44 -14,-22 14,-22" fill="#059669" />
                        <polygon points="0,-32 -17,-10 17,-10" fill="#10b981" />
                      </g>
                      {/* Lantern */}
                      <g transform="translate(184, 114)">
                        <line x1="0" y1="3" x2="0" y2="-24" stroke="#92400e" strokeWidth="2.5" />
                        <line x1="0" y1="-24" x2="9" y2="-24" stroke="#92400e" strokeWidth="2" />
                        <circle cx="9" cy="-17" r="11" fill="rgba(251, 191, 36, 0.3)" />
                        <rect x="5" y="-22" width="8" height="11" rx="3" fill="#fbbf24" />
                      </g>
                    </svg>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          2. CLEAN 3-STEP SYSTEM FLOW ("CÁCH PATHFLOW VẬN HÀNH")
          ================================================================= */}
      <section id="how" className="scroll-mt-20 py-16 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900 bg-zinc-50/50 dark:bg-zinc-900/25">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Hệ thống khép kín trong 3 bước
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1.5">
              Từ mớ lịch rối rắm đến 1 tuần nhẹ tênh
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: '01',
                title: 'Ném TKB, ca làm & Slide PDF vào',
                desc: 'Không cần nhập tay từng dòng. Tải ảnh thời khóa biểu hoặc file PDF bài giảng để AI tự đọc và phân loại.',
              },
              {
                num: '02',
                title: 'AI xếp lịch & dựng bộ ôn thi',
                desc: 'Môn khó đặt đúng giờ đỉnh năng lượng, tự sinh đề thi thử, Flashcard SM-2 và bảo vệ 30% khoảng thở đi chơi.',
              },
              {
                num: '03',
                title: 'Tập trung sâu & thích ứng 1 chạm',
                desc: 'Học trong Phòng Focus nhạc Piano & Mưa để trồng cây; đột xuất có kèo hay mệt chỉ cần 1 chạm để AI dời lịch.',
              },
            ].map((s) => (
              <div
                key={s.num}
                className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 space-y-3"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-mono text-xs font-bold">
                  {s.num}
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {s.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          3. CURATED COMMUNITY ROADMAPS (Compact 3-card default, expandable)
          ================================================================= */}
      <section id="templates" className="scroll-mt-20 py-16 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Kho mẫu chuẩn hóa ({COMMUNITY_ROADMAP_TEMPLATES.length} lộ trình)
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                Nhân bản lộ trình hay nhất trong 1 chạm
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    selectedCat === cat
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                      : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70'
                  }`}
                >
                  {cat} ({categoryCounts[cat] ?? 0})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {visibleTemplates.map((tpl) => {
              const lessonCount = tpl.milestones.reduce((s, m) => s + m.lessons.length, 0);
              return (
                <div
                  key={tpl.id}
                  className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col justify-between gap-4 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                        {tpl.category}
                      </span>
                      <span className="text-[11px] text-zinc-400">{tpl.durationLabel}</span>
                    </div>
                    <h3 className="text-sm font-bold leading-snug">{tpl.title}</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <span className="text-[11px] text-zinc-400 inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      {lessonCount} bài học
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCloneCta(tpl)}
                      className="min-h-[44px] sm:min-h-0 px-2 py-2 sm:py-0 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                    >
                      Nhân bản miễn phí
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredTemplates.length > 3 && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setShowAllTemplates((v) => !v)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                {showAllTemplates
                  ? 'Thu gọn ↑'
                  : `Xem đầy đủ ${filteredTemplates.length} lộ trình mẫu ↓`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* =================================================================
          4. CRYSTAL-CLEAR 2-CARD PRICING WITH BILLING CYCLE TOGGLE
          ================================================================= */}
      <section id="pricing" className="scroll-mt-20 py-16 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900 bg-zinc-50/50 dark:bg-zinc-900/25">
        <div className="max-w-4xl mx-auto">
          <div className="text-center space-y-3 mb-8">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Minh bạch · Không trừ tiền tự động
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Miễn phí để bắt đầu, nhẹ ví khi nâng cấp
            </h2>

            {/* Clean Billing Cycle Switch */}
            <div className="inline-flex p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              {(Object.keys(PRO_BILLING) as BillingCycle[]).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setBilling(cycle)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    billing === cycle
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {PRO_BILLING[cycle].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Free Card */}
            <div className="p-6 sm:p-7 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  PathFlow Free
                </h3>
                <div>
                  <span className="text-4xl font-bold tracking-tight">0đ</span>
                  <span className="text-xs text-zinc-500 block mt-1">
                    Miễn phí mãi mãi · Đủ dùng cho nhu cầu hằng ngày
                  </span>
                </div>
                <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300 pt-2">
                  {[
                    'Tối đa 3 lộ trình cá nhân & 5 lượt Gemini AI / ngày',
                    'Xếp lịch tuần linh hoạt theo sức bạn + Flashcard SM-2',
                    'Phòng Focus Đắm Chìm nhạc Piano & Mưa + Đảo Cây',
                    'Đồng bộ Cloud bảo mật & dùng trên điện thoại (PWA)',
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
                className="w-full py-3 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white transition-colors"
              >
                Bắt đầu miễn phí ngay
              </button>
            </div>

            {/* Pro Student Highlight Card */}
            <div className="p-6 sm:p-7 rounded-3xl border-2 border-indigo-500 bg-white dark:bg-zinc-900 shadow-xl shadow-indigo-500/10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold flex items-center gap-1.5 text-zinc-900 dark:text-white">
                    <Crown className="w-4 h-4 text-amber-500" />
                    PathFlow Pro Sinh viên
                  </h3>
                  {curBilling.badge && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                      {curBilling.badge}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-4xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
                    {curBilling.price}
                  </span>
                  <span className="text-xs text-zinc-500 block mt-1">{curBilling.sub}</span>
                </div>
                <ul className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-200 pt-2">
                  {[
                    'Không giới hạn Lộ trình & Phòng Ôn Thi AI từ PDF',
                    'Không giới hạn lượt Gemini AI Cloud & Hỏi đáp tài liệu',
                    'Xếp lịch trọn kỳ 3 giai đoạn & Nhắc lịch Telegram',
                    'Thanh toán 1 lần qua VietQR — không tự động gia hạn',
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="w-full py-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20 transition-colors"
              >
                Tạo tài khoản &amp; Nâng cấp Pro
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Compact FAQ + Final Dark Aurora CTA */}
      <section className="py-16 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-900">
        <div className="max-w-3xl mx-auto space-y-12">
          <div className="space-y-2.5">
            <h2 className="text-xl font-bold text-center mb-5">Câu hỏi nhanh</h2>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-zinc-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Final High-Conversion Dark CTA Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-zinc-900 text-white p-8 sm:p-10 text-center space-y-4 shadow-2xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 right-0 w-64 h-64 rounded-full bg-indigo-500/25 blur-3xl"
            />
            <p className="relative text-xs font-semibold uppercase tracking-wider text-indigo-300 inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              Web · Mobile PWA · Android · Chrome Extension
            </p>
            <h2 className="relative text-2xl sm:text-3xl font-bold tracking-tight">
              Sẵn sàng sắp lại cả tuần chỉ trong 30 giây?
            </h2>
            <p className="relative text-xs sm:text-sm text-slate-300 max-w-lg mx-auto">
              Vào trải nghiệm ngay không cần tạo tài khoản — giữ trọn thời gian học sâu, kiếm tiền và đi chơi.
            </p>
            <div className="relative pt-2">
              <button
                type="button"
                onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
                className="px-7 py-3.5 rounded-2xl text-sm font-bold bg-white text-zinc-950 hover:bg-indigo-50 shadow-lg transition-all active:scale-[0.98] inline-flex items-center gap-2"
              >
                <Zap className="w-4 h-4 text-indigo-600" />
                <span>Trải nghiệm ngay miễn phí</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="py-7 px-4 sm:px-6 border-t border-zinc-200/70 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <PathFlowLogo size={20} />
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">PathFlow AI</span>
            <span>· Học thông minh, làm hiệu quả, sống cân bằng.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onOpenLegalPage?.('privacy')} className="hover:text-zinc-900 dark:hover:text-white">
              Privacy
            </button>
            <button type="button" onClick={() => onOpenLegalPage?.('terms')} className="hover:text-zinc-900 dark:hover:text-white">
              Terms
            </button>
            <button type="button" onClick={() => onOpenLegalPage?.('delete-account')} className="hover:text-zinc-900 dark:hover:text-white">
              Xóa tài khoản
            </button>
            <button type="button" onClick={() => onOpenAuth('login')} className="hover:text-zinc-900 dark:hover:text-white">
              Đăng nhập
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
