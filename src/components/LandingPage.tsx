import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Smartphone,
  Video,
  MessageSquare,
  StickyNote,
  Clock,
  RotateCcw,
  Flame,
  Link2,
} from 'lucide-react';
import {
  COMMUNITY_ROADMAP_TEMPLATES,
  CommunityRoadmapTemplate,
} from '../data/communityTemplates';
import { STUDY_ROOM_VIBE_LIST, type StudyRoomThemeId } from '../utils/studyRooms247';
import { StudyRoomBackdropSvg } from './StudyRoomBackdropSvg';
import { PathFlowLogo } from './PathFlowLogo';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register', preselectTemplateId?: string) => void;
  onStartGuestWizard?: () => void;
  onOpenLegalPage?: (slug: 'privacy' | 'terms' | 'delete-account') => void;
  incomingReferralCode?: string | null;
}

type ShowcaseTab = 'timeline' | 'studio' | 'focus';
type DemoScenarioId = 'balanced' | 'hangout' | 'tired' | 'sprint';

const DEMO_SCENARIOS: Record<
  DemoScenarioId,
  {
    label: string;
    score: number;
    risk: number;
    rings: [number, number, number, number];
    note: string;
    blocks: { time: string; title: string; tag: string; accent: string; bg: string }[];
  }
> = {
  balanced: {
    label: '⚡ Ngày chuẩn',
    score: 94,
    risk: 15,
    rings: [88, 82, 76, 84],
    note: 'Môn khó đặt đúng khung giờ tỉnh táo (25/5, 50/10 hoặc 90/20 tùy sức bạn), luôn giữ khoảng thở buổi tối.',
    blocks: [
      {
        time: '08:30–10:00',
        title: 'Học sâu (Môn khó): Cấu trúc dữ liệu & Giải thuật',
        tag: 'Giờ tỉnh táo · 90p',
        accent: 'bg-indigo-500',
        bg: 'bg-indigo-50/75 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-500/25',
      },
      {
        time: '13:30–14:00',
        title: 'Ôn ngắt quãng (+24h): 12 thẻ Flashcard SM-2',
        tag: 'Active Recall',
        accent: 'bg-teal-500',
        bg: 'bg-teal-50/75 dark:bg-teal-500/15 border-teal-200/80 dark:border-teal-500/25',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Lịch cố định trên trường',
        tag: 'Cố định · Không trùng',
        accent: 'bg-emerald-500',
        bg: 'bg-emerald-50/75 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/25',
      },
      {
        time: '19:30–21:00',
        title: 'Thể dục, ăn tối & thư giãn cùng bạn bè',
        tag: 'Khoảng thở',
        accent: 'bg-rose-500',
        bg: 'bg-rose-50/75 dark:bg-rose-500/15 border-rose-200/80 dark:border-rose-500/25',
      },
    ],
  },
  hangout: {
    label: '🎉 Bạn rủ ăn 19h',
    score: 97,
    risk: 11,
    rings: [84, 82, 95, 86],
    note: 'Đã giữ kèo ăn tối 19:00–21:00! Phiên tự học bị trùng tự dời gọn sang sáng mai, không đụng ca làm.',
    blocks: [
      {
        time: '08:30–10:00',
        title: 'Học sâu (Môn khó): Cấu trúc dữ liệu & Giải thuật',
        tag: 'Giữ nguyên giờ vàng',
        accent: 'bg-indigo-500',
        bg: 'bg-indigo-50/75 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-500/25',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Công việc cố định',
        tag: 'Bảo vệ 100%',
        accent: 'bg-emerald-500',
        bg: 'bg-emerald-50/75 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/25',
      },
      {
        time: '19:00–21:00',
        title: 'Đi ăn nướng & cà phê cùng hội bạn thân',
        tag: 'Đi chơi thoải mái ✨',
        accent: 'bg-rose-500',
        bg: 'bg-rose-50/85 dark:bg-rose-500/20 border-rose-300/80 dark:border-rose-500/40',
      },
      {
        time: 'Mai · 09:00',
        title: 'Tự học dự án cá nhân (Cứu Deadline tự dời)',
        tag: 'Tự động dời',
        accent: 'bg-teal-500',
        bg: 'bg-teal-50/75 dark:bg-teal-500/15 border-teal-200/80 dark:border-teal-500/25',
      },
    ],
  },
  tired: {
    label: '😴 Hôm nay mệt',
    score: 95,
    risk: 13,
    rings: [68, 82, 80, 96],
    note: 'Rút gọn phiên nặng 90p → 45p nhẹ nhàng, chèn nghỉ trưa 20p và đẩy việc dư sang ngày mai (có Hoàn tác).',
    blocks: [
      {
        time: '09:00–09:45',
        title: 'Ôn nhẹ sơ đồ kiến thức thay vì nhồi bài mới',
        tag: 'Rút gọn 90p → 45p',
        accent: 'bg-teal-500',
        bg: 'bg-teal-50/75 dark:bg-teal-500/15 border-teal-200/80 dark:border-teal-500/25',
      },
      {
        time: '12:40–13:00',
        title: 'Nghỉ trưa 20 phút + Tiếng mưa nhẹ',
        tag: 'Phục hồi năng lượng',
        accent: 'bg-emerald-500',
        bg: 'bg-emerald-50/85 dark:bg-emerald-500/20 border-emerald-300/80 dark:border-emerald-500/40',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Công việc cố định',
        tag: 'Cố định',
        accent: 'bg-indigo-500',
        bg: 'bg-indigo-50/75 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-500/25',
      },
      {
        time: '21:30–22:30',
        title: 'Ngắt màn hình & Ngủ sớm củng cố trí nhớ',
        tag: 'Giữ nhịp ngủ',
        accent: 'bg-emerald-600',
        bg: 'bg-emerald-50/75 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/25',
      },
    ],
  },
  sprint: {
    label: '🔥 Nước rút thi',
    score: 91,
    risk: 24,
    rings: [96, 75, 65, 82],
    note: 'Tập trung bộ ôn thi từ PDF + lật 20 thẻ SM-2 đến hạn trước ngày thi, vẫn giữ khung giờ ngủ đủ giấc.',
    blocks: [
      {
        time: '08:00–09:30',
        title: 'Ôn tập trọng tâm từ Slide PDF đã trích dẫn',
        tag: 'Phòng Ôn Thi AI · 90p',
        accent: 'bg-indigo-500',
        bg: 'bg-indigo-50/85 dark:bg-indigo-500/20 border-indigo-300/80 dark:border-indigo-500/40',
      },
      {
        time: '10:00–10:30',
        title: 'Lật 20 thẻ Flashcard SM-2 hay quên nhất',
        tag: 'Lặp lại ngắt quãng',
        accent: 'bg-teal-500',
        bg: 'bg-teal-50/75 dark:bg-teal-500/15 border-teal-200/80 dark:border-teal-500/25',
      },
      {
        time: '15:00–16:30',
        title: 'Phòng học chung 24/7 · Chữa các câu sai chi tiết',
        tag: 'Học cùng bạn bè',
        accent: 'bg-emerald-500',
        bg: 'bg-emerald-50/75 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/25',
      },
      {
        time: '22:45–06:30',
        title: 'Ngủ sâu khóa trí nhớ trước ngày thi',
        tag: 'Bảo vệ giờ ngủ',
        accent: 'bg-indigo-400',
        bg: 'bg-indigo-50/70 dark:bg-indigo-500/15 border-indigo-200/75 dark:border-indigo-500/25',
      },
    ],
  },
};

const FAQ_ITEMS = [
  {
    q: 'PathFlow AI khác gì với Notion hay Google Calendar?',
    a: 'Notion và Calendar đòi hỏi bạn tự kéo tay từng khung giờ. PathFlow AI hỗ trợ đọc ảnh TKB & file PDF bài giảng để sinh bộ ôn thi (Tóm tắt, Câu hỏi ôn tập, Flashcard SM-2 có trích dẫn trang), tự xếp môn khó vào giờ tỉnh táo và dời lịch nhanh khi có việc đột xuất.',
  },
  {
    q: 'Không đăng nhập có dùng thử được thật không?',
    a: 'Có. Bấm "Trải nghiệm ngay 30s — Không cần tài khoản" để vào thẳng ứng dụng với lịch theo nhịp sinh học của bạn và dùng thử 2 lượt AI thật mỗi ngày miễn phí mà không cần tạo tài khoản hay nhập thẻ.',
  },
  {
    q: 'Dữ liệu học tập và lịch cá nhân có bị lộ không?',
    a: 'Không. Toàn bộ dữ liệu được lưu tách biệt và bảo vệ riêng cho từng tài khoản trên Cloud, không quảng cáo. Bạn có toàn quyền tải bản sao lưu JSON hoặc xóa vĩnh viễn tài khoản bất cứ lúc nào.',
  },
  {
    q: 'Phòng học chung 24/7 có bắt buộc bật Camera/Mic không?',
    a: 'Không. Khi mới vào phòng, Camera và Micro luôn tắt mặc định để giữ không gian yên tĩnh. Bạn chỉ bật khi muốn học cùng bạn bè hoặc bấm "Xem trực tiếp" khi trong phòng có người mở Cam.',
  },
];

const MiniClock24hSvg: React.FC<{ size?: number }> = ({ size = 84 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className="shrink-0"
    aria-hidden="true"
  >
    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="8" />
    {/* Morning Study arc (08:00-11:00) */}
    <circle
      cx="50"
      cy="50"
      r="42"
      fill="none"
      stroke="#6366F1"
      strokeWidth="8"
      strokeLinecap="round"
      strokeDasharray="38 264"
      strokeDashoffset="-60"
      transform="rotate(-90 50 50)"
    />
    {/* Afternoon Work arc (14:00-17:30) */}
    <circle
      cx="50"
      cy="50"
      r="42"
      fill="none"
      stroke="#14B8A6"
      strokeWidth="8"
      strokeLinecap="round"
      strokeDasharray="44 264"
      strokeDashoffset="-126"
      transform="rotate(-90 50 50)"
    />
    {/* Evening Life/Rest arc (19:30-21:30) */}
    <circle
      cx="50"
      cy="50"
      r="42"
      fill="none"
      stroke="#10B981"
      strokeWidth="8"
      strokeLinecap="round"
      strokeDasharray="28 264"
      strokeDashoffset="-194"
      transform="rotate(-90 50 50)"
    />
    {/* Clock ticks & live needle */}
    <line x1="50" y1="50" x2="68" y2="33" stroke="#0D9488" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="50" cy="50" r="4" fill="#6366F1" />
    <text x="50" y="19" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" opacity="0.55">
      0h
    </text>
    <text x="84" y="53" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" opacity="0.55">
      6h
    </text>
    <text x="50" y="88" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" opacity="0.55">
      12h
    </text>
    <text x="16" y="53" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" opacity="0.55">
      18h
    </text>
  </svg>
);

const MiniIslandArtSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-auto' }) => (
  <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="bentoMeadow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
    </defs>
    {/* Floating rock base */}
    <path d="M 38 86 Q 120 104 202 86 L 176 116 Q 120 128 64 116 Z" fill="#334155" />
    <ellipse cx="120" cy="84" rx="86" ry="18" fill="url(#bentoMeadow)" />
    <ellipse cx="120" cy="88" rx="18" ry="5" fill="#38BDF8" opacity="0.8" />
    {/* Custom Sakura Tree */}
    <g transform="translate(80, 79)">
      <path d="M -2.5 2 Q -1 -12 -3 -24 L 3 -24 Q 2 -12 2.5 2 Z" fill="#78350F" />
      <circle cx="0" cy="-32" r="14" fill="#F472B6" />
      <circle cx="-10" cy="-26" r="9.5" fill="#F9A8D4" />
      <circle cx="10" cy="-25" r="9.5" fill="#EC4899" />
      <circle cx="-4" cy="-36" r="3" fill="#FFF" opacity="0.7" />
    </g>
    {/* Pine Tree */}
    <g transform="translate(162, 80)">
      <rect x="-2.5" y="-10" width="5" height="12" fill="#78350F" />
      <polygon points="0,-42 -13,-21 13,-21" fill="#0D9488" />
      <polygon points="0,-30 -16,-9 16,-9" fill="#10B981" />
    </g>
    {/* Cute Orange Cat Mascot */}
    <g transform="translate(120, 74)">
      <ellipse cx="0" cy="2" rx="11" ry="9" fill="#FB923C" />
      <polygon points="-9,-4 -5,-12 -1,-5" fill="#FB923C" />
      <polygon points="9,-4 5,-12 1,-5" fill="#FB923C" />
      <circle cx="-3.8" cy="1" r="1.4" fill="#0B1220" />
      <circle cx="3.8" cy="1" r="1.4" fill="#0B1220" />
      <path d="M -2 4 Q 0 6 2 4" stroke="#0B1220" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </g>
    {/* Glowing Star Firefly */}
    <circle cx="48" cy="36" r="2.2" fill="#FEF08A" />
    <circle cx="192" cy="32" r="1.8" fill="#5EEAD4" />
    <circle cx="136" cy="22" r="2" fill="#A5B4FC" />
  </svg>
);

const RevealSection: React.FC<{
  id?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ id, className = '', children }) => {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      className={`pf-reveal ${visible ? 'pf-reveal-visible' : ''} ${className}`}
    >
      {children}
    </section>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAuth,
  onStartGuestWizard,
  onOpenLegalPage,
  incomingReferralCode,
}) => {
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('timeline');
  const [scenario, setScenario] = useState<DemoScenarioId>('balanced');
  const [bentoFlipped, setBentoFlipped] = useState(false);
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [previewVibeId, setPreviewVibeId] = useState<StudyRoomThemeId>('rain-cafe');
  const [selectedCat, setSelectedCat] = useState<string>('Tất cả');
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const curScenario = DEMO_SCENARIOS[scenario];
  const activeVibe = useMemo(
    () => STUDY_ROOM_VIBE_LIST.find((v) => v.id === previewVibeId) ?? STUDY_ROOM_VIBE_LIST[0],
    [previewVibeId]
  );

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
    <div className="min-h-screen bg-[#FAFAFB] dark:bg-[#090D16] text-zinc-900 dark:text-zinc-100 selection:bg-teal-500/20 overflow-x-clip">
      {/* Referral Banner */}
      {incomingReferralCode && (
        <div className="bg-[#0B1220] border-b border-white/10 text-white text-xs py-2.5 px-4 text-center flex items-center justify-center gap-2 flex-wrap">
          <Gift className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            Mã giới thiệu <strong className="text-teal-300">{incomingReferralCode}</strong> — Tạo
            tài khoản miễn phí để lưu tiến độ lên Cloud và học cùng bạn bè!
          </span>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="underline font-semibold text-emerald-300 hover:text-emerald-200"
          >
            Tạo tài khoản →
          </button>
        </div>
      )}

      {/* Minimal Glass Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-white/10 bg-[#FAFAFB]/85 dark:bg-[#090D16]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('');
            }}
            className="flex items-center gap-2.5 shrink-0 min-h-[44px]"
          >
            <PathFlowLogo size={32} className="shadow-xs rounded-xl shrink-0" />
            <span className="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap text-zinc-900 dark:text-white">
              PathFlow AI
            </span>
          </a>

          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-7 text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            <a
              href="#how"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('how');
              }}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors py-2"
            >
              Tính năng
            </a>
            <a
              href="#system"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('system');
              }}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors py-2"
            >
              Xem trước
            </a>
            <a
              href="#templates"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('templates');
              }}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors py-2"
            >
              Lộ trình mẫu
            </a>
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('pricing');
              }}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors py-2"
            >
              Bảng giá
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[44px] px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
              className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1220] dark:bg-white text-white dark:text-[#0B1220] hover:opacity-92 shadow-sm transition-all active:scale-[0.98] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className="sm:hidden">Dùng thử</span>
              <span className="hidden sm:inline">Dùng thử ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* =================================================================
            1. MODERN 2-COLUMN SPLIT HERO (LEFT COPY + RIGHT VISUAL SHOWCASE)
            ================================================================= */}
        <section
          data-testid="landing-hero-split"
          className="relative overflow-hidden pt-10 pb-14 sm:pt-14 sm:pb-20 px-4 sm:px-6"
        >
          {/* Ambient Brand Mesh */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-32 right-0 w-[44rem] h-[28rem] rounded-full bg-gradient-to-br from-[#6366F1]/20 via-[#14B8A6]/18 to-[#10B981]/18 blur-3xl" />
          </div>

          <div className="relative max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* LEFT COLUMN: Crisp Editorial Copy & CTAs */}
            <div className="lg:col-span-6 space-y-5 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-white/[0.06] border border-zinc-200/90 dark:border-white/12 text-xs font-semibold text-zinc-700 dark:text-zinc-200 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>Phòng học 24/7 · Ôn thi AI từ PDF · Đồng hồ 24h</span>
              </div>

              <h1 className="text-4xl sm:text-5xl xl:text-[54px] font-bold tracking-tight text-zinc-950 dark:text-white leading-[1.08]">
                Học sâu, đi làm gọn —{' '}
                <span className="bg-gradient-to-r from-[#4F46E5] via-[#0D9488] to-[#059669] dark:from-[#818CF8] dark:via-[#2DD4BF] dark:to-[#34D399] bg-clip-text text-transparent">
                  vẫn trọn giờ đi chơi.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 max-w-xl leading-relaxed">
                Tải thời khóa biểu hoặc PDF bài giảng để tạo thẻ SM-2 kèm số trang nguồn, xếp lịch
                thông minh và ngồi học chung cùng bạn bè trong 6 vibe Phòng học 24/7.
              </p>

              {/* 2 Clear 48px CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                {onStartGuestWizard && (
                  <button
                    type="button"
                    data-testid="landing-hero-guest-cta"
                    onClick={onStartGuestWizard}
                    className="h-12 px-5 rounded-2xl text-xs sm:text-[13px] font-bold bg-gradient-to-r from-[#4F46E5] via-[#0D9488] to-[#059669] hover:brightness-105 text-white shadow-lg shadow-teal-600/25 transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Zap className="w-4 h-4 text-amber-200 shrink-0" />
                    <span>Trải nghiệm 30s · Không cần tài khoản</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="landing-hero-register-cta"
                  onClick={() => onOpenAuth('register')}
                  className="h-12 px-5 rounded-2xl text-sm font-semibold border border-zinc-300 dark:border-white/15 bg-white dark:bg-white/[0.05] hover:bg-zinc-50 dark:hover:bg-white/10 text-zinc-900 dark:text-white transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>Tạo tài khoản Cloud</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* 3 Compact Trust Lines */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-zinc-600 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  Dữ liệu riêng tư · Không quảng cáo
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  2 lượt AI thật/ngày cho khách
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  Đồng bộ Cloud an toàn
                </span>
              </div>
            </div>

            {/* RIGHT COLUMN: Layered Glass Visual Showcase (Rain Cafe 24/7 + 24h Clock + Island & Mascot) */}
            <div data-testid="landing-hero-visual" className="lg:col-span-6 relative">
              <div className="relative pt-3 pb-6 sm:pt-4 sm:pb-8 sm:px-3">
                {/* Main Hero Card: Cà phê mưa 24/7 Live Stage */}
                <div className="relative rounded-3xl overflow-hidden border border-white/20 bg-[#0B1220] shadow-[0_28px_70px_-24px_rgba(11,18,32,0.55),inset_0_1px_0_rgba(255,255,255,0.22)] aspect-[16/11]">
                  <StudyRoomBackdropSvg
                    themeId="rain-cafe"
                    phase="focus"
                    className="w-full h-full object-cover opacity-95"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/90 via-[#0B1220]/15 to-[#0B1220]/45" />

                  {/* Top-Left Live Room Pill & Title (zero overlap with bottom-left floating Island card) */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0B1220]/80 border border-white/18 text-emerald-300 backdrop-blur-md">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        42:18 · Đang tập trung
                      </span>
                      <div className="px-2.5 py-1 rounded-xl bg-[#0B1220]/70 border border-white/12 backdrop-blur-md w-fit">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-teal-300">
                          Phòng học 24/7
                        </p>
                        <p className="text-sm font-bold text-white leading-tight">
                          🌧️ Cà phê mưa
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Bottom-Right Member Stack & On-Demand Badge */}
                  <div className="absolute bottom-3.5 right-3.5 flex items-center gap-2">
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#0B1220]/80 border border-white/15 text-zinc-200 backdrop-blur-md">
                      <Video className="w-3 h-3 text-teal-300" />
                      0p LiveKit
                    </span>
                    <div className="flex items-center -space-x-2 shrink-0">
                      {[
                        { label: 'MA', cls: 'bg-indigo-500' },
                        { label: 'HL', cls: 'bg-teal-500' },
                        { label: 'KP', cls: 'bg-emerald-500' },
                      ].map((u) => (
                        <span
                          key={u.label}
                          className={`w-7 h-7 rounded-full ${u.cls} text-[10px] font-bold text-white ring-2 ring-[#0B1220] flex items-center justify-center`}
                        >
                          {u.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Floating Glass Card 1 (Top-Right): Mini 24h Day Clock */}
                <div className="mt-3 sm:mt-0 sm:absolute sm:-top-2 sm:right-0 rounded-2xl border border-zinc-200/90 dark:border-white/15 bg-white/95 dark:bg-[#0F1624]/95 backdrop-blur-xl shadow-xl p-3 flex items-center gap-3">
                  <MiniClock24hSvg size={64} />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                      Đồng hồ 24h
                    </p>
                    <p className="text-xs font-bold text-zinc-950 dark:text-white">
                      Cân bằng 4 trụ cột
                    </p>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                      Học · Làm · Chơi · Nghỉ
                    </p>
                  </div>
                </div>

                {/* Floating Glass Card 2 (Bottom-Left): Bespoke Island + Mascot + Streak */}
                <div className="mt-3 sm:mt-0 sm:absolute sm:bottom-0 sm:left-0 rounded-2xl border border-white/20 bg-[#0B1220]/92 backdrop-blur-xl shadow-2xl shadow-indigo-950/30 p-3 flex items-center gap-3 text-white max-w-full sm:max-w-[270px]">
                  <div className="w-16 shrink-0 rounded-xl bg-white/[0.06] border border-white/10 p-1">
                    <MiniIslandArtSvg className="w-full h-auto" />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                      <Flame className="w-3 h-3" />
                      <span>Chuỗi 7 ngày · Đảo Cây</span>
                    </div>
                    <p className="text-xs font-bold text-white truncate">
                      Mèo Mochi &amp; 12 cây độc bản
                    </p>
                    <p className="text-[10px] text-zinc-300 truncate">
                      Nở cây sau mỗi phiên tập trung thật
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            2. ASYMMETRIC 4-CARD BENTO GRID (#how)
            ================================================================= */}
        <RevealSection
          id="how"
          className="scroll-mt-20 py-14 sm:py-16 px-4 sm:px-6 border-t border-zinc-200/75 dark:border-white/10 bg-white/75 dark:bg-white/[0.02]"
        >
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                  Bốn mảnh ghép làm nên PathFlow
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1 text-zinc-950 dark:text-white">
                  Mọi thứ bạn cần để học sâu mà không kiệt sức
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-md">
                Không cần nhảy qua lại giữa 4 ứng dụng rời rạc — lịch học, ôn thi PDF, phòng học
                chung và động lực nằm chung một nhịp.
              </p>
            </div>

            <div data-testid="landing-bento-grid" className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* BENTO CARD 1 (LARGE — 7 cols, Obsidian): 24/7 Study Rooms + 3 Vibe Mini Previews */}
              <div className="md:col-span-7 rounded-3xl border border-white/12 bg-[#0B1220] text-white p-6 shadow-[0_20px_50px_-24px_rgba(11,18,32,0.7),inset_0_1px_0_rgba(255,255,255,0.14)] flex flex-col justify-between gap-5 overflow-hidden relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-12 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl"
                />
                <div className="relative space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-emerald-300">
                    <Video className="w-3.5 h-3.5" />
                    LiveKit On-Demand · 0p khi học yên tĩnh
                  </span>
                  <h3 className="text-xl font-bold tracking-tight">
                    Phòng học chung 24/7 — 6 vibe từ GenZ đến Cổ điển
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    Vào 1 chạm hoặc tự mở phòng riêng cho nhóm. Cam/Mic tắt mặc định, bật khi cần,
                    kèm Chat realtime, tick Lộ trình và Ghi chú tự lưu lên Cloud.
                  </p>
                </div>

                {/* 3 Mini Visual Vibe Tiles */}
                <div className="relative grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'rain-cafe', label: '🌧️ Cà phê mưa', tag: 'Cổ điển' },
                      { id: 'midnight-genz', label: '⚡ Midnight GenZ', tag: 'GenZ' },
                      { id: 'night-library', label: '🌙 Thư viện đêm', tag: 'Cổ điển' },
                    ] as const
                  ).map((v) => (
                    <div
                      key={v.id}
                      className="relative rounded-2xl overflow-hidden border border-white/15 aspect-[16/11] bg-[#090D16]"
                    >
                      <StudyRoomBackdropSvg
                        themeId={v.id}
                        phase="focus"
                        className="w-full h-full object-cover opacity-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/90 via-transparent to-transparent" />
                      <div className="absolute bottom-2 left-2 right-2">
                        <p className="text-[10px] font-bold text-white truncate">{v.label}</p>
                        <p className="text-[9px] text-teal-300">{v.tag}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* BENTO CARD 2 (5 cols, Light/Glass): PDF AI Study Studio + Interactive Mini Flip Card */}
              <div className="md:col-span-5 rounded-3xl border border-zinc-200/90 dark:border-white/12 bg-white dark:bg-[#0F1624] p-6 shadow-xs flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/25">
                    <FileText className="w-3.5 h-3.5" />
                    PDF → Flashcard SM-2
                  </span>
                  <h3 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-white">
                    Phòng Ôn Thi AI có số trang nguồn
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Thả slide PDF, duyệt thẻ nháp kèm trích dẫn nguồn rồi chảy thẳng vào lịch ôn
                    trước ngày thi.
                  </p>
                </div>

                {/* Mini Flippable Flashcard */}
                <div className="rounded-2xl border border-zinc-200 dark:border-white/12 bg-zinc-50/90 dark:bg-[#0B1220] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                    <span className="text-teal-700 dark:text-teal-300">
                      {bentoFlipped ? 'Mặt sau · Nguồn [Trang 4]' : 'Mặt trước · Câu hỏi'}
                    </span>
                    <button
                      type="button"
                      data-testid="bento-flip-card-btn"
                      onClick={() => setBentoFlipped((v) => !v)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-white/10 border border-zinc-200 dark:border-white/15 text-[11px] font-semibold text-zinc-800 dark:text-white inline-flex items-center gap-1 hover:border-teal-500 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{bentoFlipped ? 'Ẩn' : 'Lật thẻ'}</span>
                    </button>
                  </div>
                  {!bentoFlipped ? (
                    <p className="text-xs font-semibold text-zinc-900 dark:text-white leading-relaxed">
                      Thuật toán lặp lại ngắt quãng SM-2 quyết định ngày ôn tiếp theo dựa vào yếu tố
                      nào?
                    </p>
                  ) : (
                    <p className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed">
                      Dựa vào mức độ nhớ (Quên / Khó / Tốt / Dễ) để nhân hệ số giãn cách — thẻ hay
                      quên sẽ quay lại sớm hơn.{' '}
                      <strong className="text-teal-700 dark:text-teal-300">[Trang 4]</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* BENTO CARD 3 (5 cols, Light/Glass): Smart Schedule, Cứu Deadline & Mini 24h Clock */}
              <div className="md:col-span-5 rounded-3xl border border-zinc-200/90 dark:border-white/12 bg-white dark:bg-[#0F1624] p-6 shadow-xs flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 border border-teal-200/80 dark:border-teal-500/25">
                    <Clock className="w-3.5 h-3.5" />
                    Cứu Deadline · Đồng hồ 24h
                  </span>
                  <h3 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-white">
                    Xếp lịch thông minh &amp; Cứu Deadline 1 chạm
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Xem trọn ngày trên mặt đồng hồ tròn 24h. Lỡ giờ hay có kèo đột xuất? Bấm sắp lại
                    với bản xem trước &amp; Hoàn tác, không bao giờ tự xóa việc.
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/80 dark:bg-[#0B1220] p-3.5 flex items-center gap-4">
                  <MiniClock24hSvg size={82} />
                  <div className="space-y-1.5 min-w-0 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#6366F1] shrink-0" />
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                        08:30 · Học sâu
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#14B8A6] shrink-0" />
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                        14:30 · Ca làm cố định
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                        19:30 · Đi chơi &amp; Nghỉ
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* BENTO CARD 4 (LARGE — 7 cols, Rich Obsidian + Emerald/Teal glow): Bespoke Tree Island, Mascot & /@username */}
              <div className="md:col-span-7 rounded-3xl border border-white/12 bg-gradient-to-br from-[#0B1220] via-[#0F1B2E] to-[#0A1C20] text-white p-6 shadow-[0_20px_50px_-24px_rgba(11,18,32,0.7),inset_0_1px_0_rgba(255,255,255,0.14)] grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-7 space-y-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                    <Trees className="w-3.5 h-3.5" />
                    Đảo Cây · Linh vật · /@username
                  </span>
                  <h3 className="text-xl font-bold tracking-tight">
                    Đảo Cây Độc Bản, Linh vật &amp; Link-in-Bio học tập
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    Tự thiết kế dáng cây riêng, chăm thú cưng nói câu động lực mỗi ngày, giữ chuỗi
                    với Khiên bảo vệ và chia sẻ hồ sơ công khai tại{' '}
                    <code className="px-1.5 py-0.5 rounded bg-white/10 text-teal-300 text-[11px]">
                      /@username
                    </code>
                    .
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-amber-200">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      Chuỗi 14 ngày · 1 Khiên
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-teal-200">
                      <Link2 className="w-3.5 h-3.5 text-teal-300" />
                      pathflower.vercel.app/@minhanh
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-5 rounded-2xl border border-white/15 bg-[#090D16]/70 p-3 shadow-inner">
                  <MiniIslandArtSvg className="w-full h-auto" />
                </div>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* =================================================================
            3. UNIFIED INTERACTIVE 3-TAB V12 LIVE PREVIEW (#system)
            ================================================================= */}
        <RevealSection id="system" className="scroll-mt-20 py-14 sm:py-16 px-4 sm:px-6 border-t border-zinc-200/75 dark:border-white/10">
          <div className="max-w-5xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-6 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                Chạm thử ngay không cần đăng nhập
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
                Trải nghiệm nhanh 3 không gian cốt lõi
              </h2>
            </div>

            {/* 3-Tab Switcher */}
            <div className="flex justify-center mb-4">
              <div
                role="tablist"
                aria-label="Xem trước 3 tính năng chính"
                className="inline-flex flex-wrap justify-center gap-1 p-1.5 rounded-2xl bg-zinc-200/70 dark:bg-white/[0.06] border border-zinc-200 dark:border-white/10"
              >
                {(
                  [
                    {
                      id: 'timeline',
                      label: '1. Xếp lịch thông minh & Cứu Deadline',
                      icon: CalendarClock,
                    },
                    {
                      id: 'studio',
                      label: '2. Phòng Ôn Thi AI (PDF → Flashcard SM-2)',
                      icon: FileText,
                    },
                    {
                      id: 'focus',
                      label: '3. Phòng học chung 24/7 & Đảo Cây',
                      icon: Trees,
                    },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = showcaseTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`landing-preview-tab-${t.id}`}
                      onClick={() => setShowcaseTab(t.id)}
                      className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                        active
                          ? 'bg-white dark:bg-[#0B1220] text-zinc-950 dark:text-white shadow-xs ring-1 ring-black/5 dark:ring-white/15'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Glass Inset App Chrome Frame */}
            <div className="rounded-3xl border border-zinc-200/90 dark:border-white/12 bg-white dark:bg-[#0F1624] shadow-[0_24px_70px_-28px_rgba(11,18,32,0.18),inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[0_24px_70px_-28px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.10)] overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-200/80 dark:border-white/10 bg-zinc-50/90 dark:bg-[#0B1220] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
                </div>
                <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                  pathflower.vercel.app · Xem trước tương tác
                </span>
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25 shrink-0">
                  Live Preview
                </span>
              </div>

              {/* TAB 1 */}
              {showcaseTab === 'timeline' && (
                <div className="pf-view-enter p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                        Bấm đổi kịch bản thực tế để xem lịch tự thích ứng:
                      </p>
                      <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                        Rủi ro quá tải: {curScenario.risk}%
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(DEMO_SCENARIOS) as DemoScenarioId[]).map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setScenario(id)}
                          className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                            scenario === id
                              ? 'bg-[#0B1220] dark:bg-teal-500 text-white dark:text-[#0B1220] shadow-sm'
                              : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-white/12'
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
                          <div
                            className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${b.accent}`}
                          />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {b.title}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mt-0.5">
                              {b.time}
                            </p>
                          </div>
                          <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/95 dark:bg-[#0B1220]/90 text-zinc-700 dark:text-zinc-200 border border-black/5 dark:border-white/10">
                            {b.tag}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B1220] border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] text-zinc-100 text-xs flex items-start gap-2.5">
                      <Zap className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">
                        <strong className="text-emerald-300">Cứu Deadline 1 chạm:</strong>{' '}
                        {curScenario.note}
                      </span>
                    </div>
                  </div>

                  {/* Right: 4-Pillar Balance Ring */}
                  <div className="lg:col-span-5 rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/80 dark:bg-[#0B1220]/70 p-6 flex flex-col items-center text-center space-y-5">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                        Vòng Cân Bằng 4 Trụ Cột
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                        Cập nhật trực tiếp theo từng thay đổi lịch
                      </p>
                    </div>

                    <div className="relative w-44 h-44 flex items-center justify-center">
                      <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90" aria-hidden="true">
                        {[
                          { r: 74, c: '#6366F1', p: curScenario.rings[0] },
                          { r: 58, c: '#14B8A6', p: curScenario.rings[1] },
                          { r: 42, c: '#F43F5E', p: curScenario.rings[2] },
                          { r: 26, c: '#10B981', p: curScenario.rings[3] },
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
                                strokeOpacity="0.18"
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
                                className="transition-all duration-500"
                              />
                            </g>
                          );
                        })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold tabular-nums text-zinc-950 dark:text-white">
                          {curScenario.score}
                        </span>
                        <span className="text-[10px] text-zinc-500 dark:text-zinc-400">/100 điểm</span>
                      </div>
                    </div>

                    <div className="w-full grid grid-cols-2 gap-2 text-left text-[11px]">
                      {[
                        { label: 'Học tập', dot: 'bg-[#6366F1]', pct: curScenario.rings[0] },
                        { label: 'Công việc', dot: 'bg-[#14B8A6]', pct: curScenario.rings[1] },
                        { label: 'Đi chơi', dot: 'bg-rose-500', pct: curScenario.rings[2] },
                        { label: 'Nghỉ ngơi', dot: 'bg-[#10B981]', pct: curScenario.rings[3] },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="px-2.5 py-2 rounded-lg bg-white dark:bg-white/[0.05] border border-zinc-200/80 dark:border-white/10 flex items-center justify-between"
                        >
                          <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 font-medium">
                            <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                            {row.label}
                          </span>
                          <span className="font-bold tabular-nums text-zinc-900 dark:text-white">
                            {row.pct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2 */}
              {showcaseTab === 'studio' && (
                <div className="pf-view-enter p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-5 rounded-2xl border border-dashed border-teal-400/70 dark:border-teal-500/40 bg-teal-50/40 dark:bg-teal-950/20 p-5 space-y-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0B1220] dark:bg-teal-500 text-white dark:text-[#0B1220]">
                      Bước 1 · Tải PDF &amp; Chọn khoảng trang
                    </span>
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#0B1220] border border-zinc-200/90 dark:border-white/10 flex items-center gap-3 shadow-2xs">
                      <FileText className="w-8 h-8 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate text-zinc-900 dark:text-white">
                          Slide_Chuong3_MangMayTinh.pdf
                        </p>
                        <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                          Trang 1–15 · Ngày thi: còn 10 ngày · Tối đa 45p/ngày
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      Chọn đúng chương cần ôn — AI tạo thẻ nháp kèm <strong>số trang nguồn</strong>{' '}
                      để bạn sửa, duyệt rồi mới lưu vào kho SM-2 và chia sẻ qua 1 link cho cả lớp.
                    </p>
                    {onStartGuestWizard && (
                      <button
                        type="button"
                        onClick={onStartGuestWizard}
                        className="w-full h-12 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4F46E5] to-[#0D9488] hover:brightness-105 text-white inline-flex items-center justify-center gap-1.5 transition-all"
                      >
                        <span>Thử thả PDF của bạn (2 lượt AI miễn phí)</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                        Bước 2 &amp; 3 · Duyệt thẻ kèm nguồn → Chảy vào Lịch ôn SM-2
                      </h3>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25">
                        <Share2 className="w-3 h-3" />
                        Chia sẻ cả lớp 1 link
                      </span>
                    </div>

                    <div className="rounded-2xl border border-zinc-200/90 dark:border-white/12 bg-zinc-50/80 dark:bg-[#0B1220] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                          {previewFlipped
                            ? 'Mặt sau · Đáp án & Nguồn trích dẫn'
                            : 'Mặt trước · Câu hỏi (ẩn đáp án)'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewFlipped((v) => !v)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-white dark:bg-white/10 border border-zinc-200 dark:border-white/15 text-xs font-semibold text-zinc-800 dark:text-white inline-flex items-center gap-1.5 hover:border-teal-500 transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{previewFlipped ? 'Xem mặt trước' : 'Lật xem đáp án'}</span>
                        </button>
                      </div>

                      {!previewFlipped ? (
                        <p className="text-sm font-semibold text-zinc-900 dark:text-white leading-relaxed py-2">
                          Khác biệt cốt lõi giữa giao thức TCP và UDP ở tầng Giao vận (Transport
                          Layer) là gì?
                        </p>
                      ) : (
                        <div className="space-y-2 py-1">
                          <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-100 leading-relaxed">
                            <strong>TCP</strong> hướng kết nối (bắt tay 3 bước SYN → SYN-ACK → ACK),
                            đảm bảo thứ tự gói tin. <strong>UDP</strong> không kết nối, header 8
                            byte, độ trễ thấp.
                          </p>
                          <p className="text-[11px] px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 border border-teal-200/70 dark:border-teal-500/25">
                            Trích dẫn <strong>[Trang 4]</strong>: “TCP guarantees reliable in-order
                            delivery via 3-way handshake; UDP prioritizes low latency.”
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {[
                        { day: 'Hôm nay', slot: '20:00 · 30p', note: '12 thẻ mới (Trang 1–6)' },
                        { day: '+2 ngày', slot: '13:30 · 25p', note: 'Ôn SM-2 + Trang 7–11' },
                        { day: 'Trước thi 1N', slot: '09:00 · 40p', note: 'Tổng ôn thẻ hay quên' },
                      ].map((s) => (
                        <div
                          key={s.day}
                          className="p-3 rounded-xl border border-zinc-200/80 dark:border-white/10 bg-white dark:bg-white/[0.04] space-y-1"
                        >
                          <p className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                            {s.day} · {s.slot}
                          </p>
                          <p className="text-xs text-zinc-700 dark:text-zinc-300">{s.note}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3 */}
              {showcaseTab === 'focus' && (
                <div className="pf-view-enter p-5 sm:p-7 bg-[#0B1220] text-white grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-6 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-emerald-300">
                        <Video className="w-3.5 h-3.5" />
                        LiveKit On-Demand · Cam/Mic bật khi cần
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/25 text-[11px] font-semibold text-indigo-200">
                        <Clock className="w-3 h-3" />
                        Đồng hồ ngày 24h
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold leading-snug">
                      6 vibe Phòng học chung 24/7 — học yên tĩnh hoặc mở Cam, lưu Note Cloud &amp;
                      nuôi Đảo Cây độc bản.
                    </h3>

                    <div className="flex flex-wrap gap-1.5">
                      {STUDY_ROOM_VIBE_LIST.map((vibe) => {
                        const selected = vibe.id === previewVibeId;
                        return (
                          <button
                            key={vibe.id}
                            type="button"
                            onClick={() => setPreviewVibeId(vibe.id)}
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                              selected
                                ? 'bg-white text-[#0B1220] border-white shadow-sm'
                                : 'bg-white/[0.06] text-zinc-200 border-white/12 hover:bg-white/12'
                            }`}
                          >
                            {vibe.emoji} {vibe.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-zinc-200 pt-1">
                      <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10 flex items-center gap-2">
                        <Video className="w-4 h-4 text-teal-300 shrink-0" />
                        <span>Cam/Mic tắt mặc định</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-indigo-300 shrink-0" />
                        <span>Chat &amp; Cổ vũ realtime</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10 flex items-center gap-2">
                        <StickyNote className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>Ghi chú tự lưu Cloud</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10 flex items-center gap-2">
                        <Trees className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Trồng Đảo Cây độc bản</span>
                      </div>
                    </div>

                    {onStartGuestWizard && (
                      <button
                        type="button"
                        onClick={onStartGuestWizard}
                        className="h-12 px-5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#6366F1] via-[#14B8A6] to-[#10B981] hover:brightness-105 text-white inline-flex items-center gap-2 shadow-lg shadow-teal-500/20"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Vào sảnh 6 Phòng học 24/7 ngay</span>
                      </button>
                    )}
                  </div>

                  <div className="lg:col-span-6">
                    <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.18)] aspect-[16/10] bg-[#090D16]">
                      <StudyRoomBackdropSvg
                        themeId={activeVibe.id}
                        phase="focus"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/95 via-[#0B1220]/30 to-[#0B1220]/45" />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/70 border border-white/15 text-emerald-300">
                          ● Tiết kiệm · 0p LiveKit mặc định
                        </span>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-black/70 border border-white/15 text-zinc-200">
                          {activeVibe.conceptTag}
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-base font-bold text-white truncate">
                            {activeVibe.emoji} {activeVibe.label}
                          </p>
                          <p className="text-[11px] text-zinc-300 truncate">
                            {activeVibe.soundLabel}
                            {activeVibe.secondaryAudioLabel
                              ? ` · ${activeVibe.secondaryAudioLabel}`
                              : ''}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white/15 border border-white/20 text-[10px] font-semibold text-white shrink-0">
                          24/7
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </RevealSection>

        {/* =================================================================
            4. CURATED 12 COMMUNITY ROADMAPS (/#templates)
            ================================================================= */}
        <RevealSection
          id="templates"
          className="scroll-mt-20 py-16 px-4 sm:px-6 border-t border-zinc-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.02]"
        >
          <div className="max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                  Kho mẫu chuẩn hóa ({COMMUNITY_ROADMAP_TEMPLATES.length} lộ trình)
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1 text-zinc-950 dark:text-white">
                  Nhân bản lộ trình hay nhất trong 1 chạm
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCat(cat)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      selectedCat === cat
                        ? 'bg-[#0B1220] dark:bg-white text-white dark:text-[#0B1220]'
                        : 'bg-zinc-200/70 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300/70 dark:hover:bg-white/12'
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
                    className="p-5 rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#0F1624] flex flex-col justify-between gap-4 hover:border-teal-500/60 dark:hover:border-teal-400/50 transition-colors shadow-2xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-500/25">
                          {tpl.category}
                        </span>
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {tpl.durationLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold leading-snug text-zinc-950 dark:text-white">
                        {tpl.title}
                      </h3>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                        {tpl.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-white/10">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400 inline-flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" />
                        {lessonCount} bài học
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCloneCta(tpl)}
                        className="min-h-[44px] sm:min-h-0 px-2 py-2 sm:py-0 text-xs font-bold text-indigo-600 dark:text-teal-300 hover:underline inline-flex items-center gap-1"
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
                  className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#0F1624] hover:bg-zinc-50 dark:hover:bg-white/10 text-zinc-800 dark:text-zinc-100 transition-colors"
                >
                  {showAllTemplates
                    ? 'Thu gọn ↑'
                    : `Xem đầy đủ ${filteredTemplates.length} lộ trình mẫu ↓`}
                </button>
              </div>
            )}
          </div>
        </RevealSection>

        {/* =================================================================
            5. HONEST 2-CARD PRICING (/#pricing — FREE & PRO COMING SOON)
            ================================================================= */}
        <RevealSection
          id="pricing"
          className="scroll-mt-20 py-16 px-4 sm:px-6 border-t border-zinc-200/70 dark:border-white/10"
        >
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-2.5 mb-8">
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                Minh bạch · Không quảng cáo
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
                Miễn phí trải nghiệm đầy đủ tính năng cốt lõi
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Free Card */}
              <div className="p-6 sm:p-7 rounded-3xl border border-zinc-200/90 dark:border-white/12 bg-white dark:bg-[#0F1624] flex flex-col justify-between gap-6 shadow-xs">
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                    PathFlow Miễn phí
                  </h3>
                  <div>
                    <span className="text-4xl font-bold tracking-tight text-zinc-950 dark:text-white">
                      0đ
                    </span>
                    <span className="text-xs text-zinc-600 dark:text-zinc-400 block mt-1">
                      Bắt đầu ngay · Không cần thẻ ngân hàng
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300 pt-2">
                    {[
                      'Xếp lịch thông minh, Cứu Deadline 1 chạm & Đồng hồ ngày 24h',
                      'Phòng Ôn Thi AI từ PDF kèm Flashcard SM-2 (khách 2 lượt/ngày)',
                      'Phòng học chung 24/7 đa vibe (Cam/Mic bật khi cần) & Đảo Cây',
                      'Đồng bộ Cloud an toàn, xuất & khôi phục bản sao lưu JSON',
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
                  className="w-full h-12 rounded-xl text-xs font-bold bg-[#0B1220] dark:bg-white hover:opacity-92 text-white dark:text-[#0B1220] transition-opacity"
                >
                  Bắt đầu miễn phí ngay
                </button>
              </div>

              {/* Pro Coming Soon Card — No price or payment button */}
              <div
                data-testid="pricing-pro-coming-soon-card"
                className="p-6 sm:p-7 rounded-3xl border border-teal-500/35 dark:border-teal-400/30 bg-gradient-to-b from-teal-50/40 via-white to-white dark:from-teal-500/[0.08] dark:via-[#0F1624] dark:to-[#0F1624] flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-sm font-bold flex items-center gap-1.5 text-zinc-950 dark:text-white">
                      <Crown className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      PathFlow Pro
                    </h3>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 border border-teal-200/80 dark:border-teal-500/30">
                      Sắp ra mắt · Hiện miễn phí trải nghiệm
                    </span>
                  </div>
                  <div>
                    <span className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                      Sắp ra mắt
                    </span>
                    <span className="text-xs text-zinc-600 dark:text-zinc-400 block mt-1">
                      Hiện chưa mở thanh toán — bạn có thể trải nghiệm miễn phí trọn bộ tính năng
                      đang mở.
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300 pt-2">
                    {[
                      'Hạn mức lượt ôn thi AI từ PDF mở rộng cho mùa thi cao điểm',
                      'Không giới hạn số lượng lộ trình học & bộ ôn tập lưu trên Cloud',
                      'Bộ sưu tập giao diện, phụ kiện Đảo Cây & tùy biến nâng cao',
                      'Công bố rõ quyền lợi & chi phí trước khi ra mắt — không tự động trừ tiền',
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="w-full h-12 rounded-xl border border-dashed border-zinc-300 dark:border-white/20 bg-zinc-50/90 dark:bg-white/[0.04] text-xs font-semibold text-zinc-600 dark:text-zinc-300 flex items-center justify-center px-4 text-center">
                  Sắp ra mắt · Hiện miễn phí trải nghiệm
                </div>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* =================================================================
            6. SMOOTH FAQ ACCORDION + OBSIDIAN FINAL CTA BANNER
            ================================================================= */}
        <RevealSection className="py-16 px-4 sm:px-6 border-t border-zinc-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.02]">
          <div className="max-w-3xl mx-auto space-y-12">
            <div className="space-y-2.5">
              <h2 className="text-xl sm:text-2xl font-bold text-center mb-5 text-zinc-950 dark:text-white">
                Câu hỏi nhanh
              </h2>
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#0F1624] overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full min-h-[48px] px-5 py-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white hover:bg-zinc-50/70 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-zinc-500 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-teal-600 dark:text-teal-400' : ''
                        }`}
                      />
                    </button>
                    <div
                      className={`grid transition-all duration-200 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 pb-4 text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                          {item.a}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Final Obsidian (#0B1220) CTA Banner with Inset Glass Rim */}
            <div className="relative overflow-hidden rounded-3xl bg-[#0B1220] border border-white/12 shadow-[0_28px_70px_-28px_rgba(11,18,32,0.75),inset_0_1px_0_rgba(255,255,255,0.14)] text-white p-8 sm:p-11 text-center space-y-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[30rem] h-48 rounded-full bg-gradient-to-r from-[#6366F1]/30 via-[#14B8A6]/25 to-[#10B981]/25 blur-3xl"
              />
              <p className="relative text-xs font-semibold uppercase tracking-wider text-teal-300 inline-flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                Dùng mượt trên Web &amp; Điện thoại (PWA)
              </p>
              <h2 className="relative text-2xl sm:text-3xl font-bold tracking-tight">
                Sẵn sàng sắp lại cả tuần thật nhẹ nhàng?
              </h2>
              <p className="relative text-xs sm:text-sm text-zinc-300 max-w-lg mx-auto leading-relaxed">
                Vào trải nghiệm ngay không cần tạo tài khoản — giữ trọn thời gian học sâu, làm gọn
                và đi chơi cùng bạn bè.
              </p>
              <div className="relative pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
                  className="w-full sm:w-auto h-12 px-7 rounded-2xl text-sm font-bold bg-gradient-to-r from-[#6366F1] via-[#14B8A6] to-[#10B981] hover:brightness-105 text-white shadow-lg shadow-teal-500/25 transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
                >
                  <Zap className="w-4 h-4 text-amber-200" />
                  <span>Trải nghiệm ngay miễn phí</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="w-full sm:w-auto h-12 px-6 rounded-2xl text-sm font-semibold border border-white/20 bg-white/[0.06] hover:bg-white/12 text-white transition-colors"
                >
                  Tạo tài khoản Cloud
                </button>
              </div>
            </div>
          </div>
        </RevealSection>
      </main>

      {/* Minimal Footer */}
      <footer className="py-7 px-4 sm:px-6 border-t border-zinc-200/80 dark:border-white/10 text-xs text-zinc-600 dark:text-zinc-400">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <PathFlowLogo size={22} />
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">PathFlow AI</span>
            <span>· Học thông minh, làm hiệu quả, sống cân bằng.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('privacy')}
              className="min-h-[44px] sm:min-h-0 hover:text-zinc-950 dark:hover:text-white"
            >
              Chính sách bảo mật
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('terms')}
              className="min-h-[44px] sm:min-h-0 hover:text-zinc-950 dark:hover:text-white"
            >
              Điều khoản sử dụng
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('delete-account')}
              className="min-h-[44px] sm:min-h-0 hover:text-zinc-950 dark:hover:text-white"
            >
              Xóa tài khoản
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[44px] sm:min-h-0 hover:text-zinc-950 dark:hover:text-white"
            >
              Đăng nhập
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
