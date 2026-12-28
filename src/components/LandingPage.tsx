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
import {
  EXTERNAL_VIBE_LIST,
  EXTERNAL_VIBES,
  loadExternalVibe,
  saveExternalVibe,
  type ExternalVibeId,
} from '../utils/externalVibe';
import { StudyRoomBackdropSvg } from './StudyRoomBackdropSvg';
import { PathFlowLogo } from './PathFlowLogo';
import { useTravelingPill } from '../hooks/useTravelingPill';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register', preselectTemplateId?: string) => void;
  onStartGuestWizard?: () => void;
  onOpenLegalPage?: (slug: 'privacy' | 'terms' | 'delete-account') => void;
  onOpenFeedback?: () => void;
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
    blocks: { time: string; title: string; tag: string; accent: string }[];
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
        accent: '#2F7A50',
      },
      {
        time: '13:30–14:00',
        title: 'Ôn ngắt quãng (+24h): 12 thẻ Flashcard SM-2',
        tag: 'Active Recall',
        accent: '#D97706',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Lịch cố định trên trường',
        tag: 'Cố định · Không trùng',
        accent: '#0F766E',
      },
      {
        time: '19:30–21:00',
        title: 'Thể dục, ăn tối & thư giãn cùng bạn bè',
        tag: 'Khoảng thở',
        accent: '#C2593E',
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
        accent: '#2F7A50',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Công việc cố định',
        tag: 'Bảo vệ 100%',
        accent: '#0F766E',
      },
      {
        time: '19:00–21:00',
        title: 'Đi ăn nướng & cà phê cùng hội bạn thân',
        tag: 'Đi chơi thoải mái ✨',
        accent: '#C2593E',
      },
      {
        time: 'Mai · 09:00',
        title: 'Tự học dự án cá nhân (Cứu Deadline tự dời)',
        tag: 'Tự động dời',
        accent: '#D97706',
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
        accent: '#D97706',
      },
      {
        time: '12:40–13:00',
        title: 'Nghỉ trưa 20 phút + Tiếng mưa nhẹ',
        tag: 'Phục hồi năng lượng',
        accent: '#2F7A50',
      },
      {
        time: '14:30–17:30',
        title: 'Ca làm việc / Công việc cố định',
        tag: 'Cố định',
        accent: '#0F766E',
      },
      {
        time: '21:30–22:30',
        title: 'Ngắt màn hình & Ngủ sớm củng cố trí nhớ',
        tag: 'Giữ nhịp ngủ',
        accent: '#4F8A6B',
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
        accent: '#2F7A50',
      },
      {
        time: '10:00–10:30',
        title: 'Lật 20 thẻ Flashcard SM-2 hay quên nhất',
        tag: 'Lặp lại ngắt quãng',
        accent: '#D97706',
      },
      {
        time: '15:00–16:30',
        title: 'Phòng học chung 24/7 · Chữa các câu sai chi tiết',
        tag: 'Học cùng bạn bè',
        accent: '#0F766E',
      },
      {
        time: '22:45–06:30',
        title: 'Ngủ sâu khóa trí nhớ trước ngày thi',
        tag: 'Bảo vệ giờ ngủ',
        accent: '#4F8A6B',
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
    a: 'Có. Bấm "Trải nghiệm 30s · Không cần tài khoản" để vào thẳng ứng dụng với lịch theo nhịp sinh học của bạn và dùng thử 2 lượt AI thật mỗi ngày miễn phí mà không cần tạo tài khoản hay nhập thẻ.',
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

const MiniClock24hSvg: React.FC<{
  size?: number;
  colors?: [string, string, string, string];
}> = ({ size = 84, colors = ['#2F7A50', '#D97706', '#C2593E', '#4F8A6B'] }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className="shrink-0"
    aria-hidden="true"
  >
    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="8" />
    <circle
      cx="50"
      cy="50"
      r="42"
      fill="none"
      stroke={colors[0]}
      strokeWidth="8"
      strokeLinecap="round"
      strokeDasharray="38 264"
      strokeDashoffset="-60"
      transform="rotate(-90 50 50)"
    />
    <circle
      cx="50"
      cy="50"
      r="42"
      fill="none"
      stroke={colors[1]}
      strokeWidth="8"
      strokeLinecap="round"
      strokeDasharray="44 264"
      strokeDashoffset="-126"
      transform="rotate(-90 50 50)"
    />
    <circle
      cx="50"
      cy="50"
      r="42"
      fill="none"
      stroke={colors[2]}
      strokeWidth="8"
      strokeLinecap="round"
      strokeDasharray="28 264"
      strokeDashoffset="-194"
      transform="rotate(-90 50 50)"
    />
    <line x1="50" y1="50" x2="68" y2="33" stroke={colors[0]} strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="50" cy="50" r="4" fill={colors[1]} />
    <text x="50" y="19" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" opacity="0.6">
      0h
    </text>
    <text x="84" y="53" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" opacity="0.6">
      6h
    </text>
    <text x="50" y="88" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" opacity="0.6">
      12h
    </text>
    <text x="16" y="53" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" opacity="0.6">
      18h
    </text>
  </svg>
);

const MiniIslandArtSvg: React.FC<{
  className?: string;
  treeColor?: string;
  ornament?: 'star' | 'lantern' | 'butterfly';
}> = ({ className = 'w-full h-auto', treeColor = '#F472B6', ornament = 'star' }) => (
  <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="bentoMeadow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#4F9D69" />
        <stop offset="100%" stopColor="#2F7A50" />
      </linearGradient>
    </defs>
    <path d="M 38 86 Q 120 104 202 86 L 176 116 Q 120 128 64 116 Z" fill="#3B4F43" />
    <ellipse cx="120" cy="84" rx="86" ry="18" fill="url(#bentoMeadow)" />
    <ellipse cx="120" cy="88" rx="18" ry="5" fill="#67B7A6" opacity="0.82" />
    {/* Customizable Focal Tree */}
    <g transform="translate(80, 79)">
      <path d="M -2.5 2 Q -1 -12 -3 -24 L 3 -24 Q 2 -12 2.5 2 Z" fill="#78350F" />
      <circle cx="0" cy="-32" r="14" fill={treeColor} />
      <circle cx="-10" cy="-26" r="9.5" fill={treeColor} opacity="0.85" />
      <circle cx="10" cy="-25" r="9.5" fill={treeColor} opacity="0.92" />
      <circle cx="-4" cy="-36" r="3" fill="#FFF" opacity="0.55" />
      {ornament === 'star' && (
        <polygon
          points="0,-54 2.6,-48.2 9,-47.5 4.2,-43.4 5.5,-37 0,-40.2 -5.5,-37 -4.2,-43.4 -9,-47.5 -2.6,-48.2"
          fill="#FDE047"
        />
      )}
      {ornament === 'lantern' && (
        <g transform="translate(15, -24)">
          <line x1="-5" y1="-2" x2="0" y2="-2" stroke="#FCD34D" strokeWidth="1.5" />
          <circle cx="0" cy="4" r="7" fill="rgba(251,191,36,0.28)" />
          <rect x="-3" y="0" width="6" height="8" rx="2.5" fill="#F59E0B" />
        </g>
      )}
      {ornament === 'butterfly' && (
        <g transform="translate(17, -40)">
          <ellipse cx="-3.5" cy="0" rx="4" ry="2.6" fill="#67E8F9" transform="rotate(-24 -3.5 0)" />
          <ellipse cx="3.5" cy="0" rx="4" ry="2.6" fill="#A5F3FC" transform="rotate(24 3.5 0)" />
          <circle cx="0" cy="0" r="1.2" fill="#FFF" />
        </g>
      )}
    </g>
    {/* Pine Tree */}
    <g transform="translate(162, 80)">
      <rect x="-2.5" y="-10" width="5" height="12" fill="#78350F" />
      <polygon points="0,-42 -13,-21 13,-21" fill="#2F7A50" />
      <polygon points="0,-30 -16,-9 16,-9" fill="#4F9D69" />
    </g>
    {/* Cute Orange Cat Mascot */}
    <g transform="translate(120, 74)">
      <ellipse cx="0" cy="2" rx="11" ry="9" fill="#F59E0B" />
      <polygon points="-9,-4 -5,-12 -1,-5" fill="#F59E0B" />
      <polygon points="9,-4 5,-12 1,-5" fill="#F59E0B" />
      <circle cx="-3.8" cy="1" r="1.4" fill="#102119" />
      <circle cx="3.8" cy="1" r="1.4" fill="#102119" />
      <path d="M -2 4 Q 0 6 2 4" stroke="#102119" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </g>
    <circle cx="48" cy="36" r="2.2" fill="#FDE68A" />
    <circle cx="192" cy="32" r="1.8" fill="#A7F3D0" />
    <circle cx="136" cy="22" r="2" fill="#FCD34D" />
  </svg>
);

const RevealSection: React.FC<{
  id?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ id, className = '', style, children }) => {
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
      style={style}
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
  onOpenFeedback,
  incomingReferralCode,
}) => {
  const [vibeId, setVibeId] = useState<ExternalVibeId>(() => loadExternalVibe());
  const [heroRoomVibeId, setHeroRoomVibeId] = useState<'rain-cafe' | 'midnight-genz' | 'snow-cabin'>('rain-cafe');
  const [heroCheers, setHeroCheers] = useState<{ id: number; emoji: string; leftPct: number }[]>([]);
  const [heroCheerCount, setHeroCheerCount] = useState(0);
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('timeline');
  const {
    containerRef: demoTabsContainerRef,
    setItemRef: setDemoTabRef,
    pillRect: demoTabPill,
  } = useTravelingPill(showcaseTab, vibeId);
  const [scenario, setScenario] = useState<DemoScenarioId>('balanced');
  const [bentoFlipped, setBentoFlipped] = useState(false);
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [sm2Rating, setSm2Rating] = useState<'again' | 'hard' | 'good' | null>(null);
  const [previewVibeId, setPreviewVibeId] = useState<StudyRoomThemeId>('rain-cafe');
  const [demoTreeColor, setDemoTreeColor] = useState<string>('#2F7A50');
  const [demoOrnament, setDemoOrnament] = useState<'star' | 'lantern' | 'butterfly'>('star');
  const [selectedCat, setSelectedCat] = useState<string>('Tất cả');
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const vibe = EXTERNAL_VIBES[vibeId];
  const curScenario = DEMO_SCENARIOS[scenario];
  const activeHeroRoom = useMemo(
    () => STUDY_ROOM_VIBE_LIST.find((v) => v.id === heroRoomVibeId) ?? STUDY_ROOM_VIBE_LIST[0],
    [heroRoomVibeId]
  );
  const activeRoomVibe = useMemo(
    () => STUDY_ROOM_VIBE_LIST.find((v) => v.id === previewVibeId) ?? STUDY_ROOM_VIBE_LIST[0],
    [previewVibeId]
  );

  const triggerHeroCheer = () => {
    const base = Date.now();
    const burst = [
      { id: base + 1, emoji: '🔥', leftPct: 30 + (heroCheerCount % 3) * 8 },
      { id: base + 2, emoji: '✨', leftPct: 50 + (heroCheerCount % 2) * 10 },
      { id: base + 3, emoji: '👏', leftPct: 68 - (heroCheerCount % 3) * 6 },
    ];
    setHeroCheerCount((c) => c + 1);
    setHeroCheers((prev) => [...prev.slice(-6), ...burst]);
    window.setTimeout(() => {
      const ids = new Set(burst.map((b) => b.id));
      setHeroCheers((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 2150);
  };

  const jumpToDemoTab = (tab: ShowcaseTab) => {
    setShowcaseTab(tab);
    scrollToSection('system');
  };

  const handleSelectExternalVibe = (next: ExternalVibeId) => {
    setVibeId(next);
    saveExternalVibe(next);
  };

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
    <div
      data-external-vibe={vibe.id}
      className="min-h-screen overflow-x-clip transition-colors duration-200"
      style={{
        backgroundColor: vibe.bg,
        backgroundImage: vibe.bgPattern,
        backgroundSize: '100% 100%, 100% 100%, 22px 22px',
        color: vibe.text,
      }}
    >
      {/* Referral Banner */}
      {incomingReferralCode && (
        <div
          className="text-white text-xs py-2.5 px-4 text-center flex items-center justify-center gap-2 flex-wrap border-b"
          style={{ backgroundColor: vibe.darkPanel, borderColor: vibe.darkBorder }}
        >
          <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>
            Mã giới thiệu <strong className="text-emerald-300">{incomingReferralCode}</strong> — Tạo
            tài khoản miễn phí để lưu tiến độ lên Cloud và học cùng bạn bè!
          </span>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="underline font-semibold text-amber-200 hover:text-white"
          >
            Tạo tài khoản →
          </button>
        </div>
      )}

      {/* Sticky Signature Navbar with Built-in 3-Vibe Switcher */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-200"
        style={{ backgroundColor: vibe.navBg, borderColor: vibe.border }}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('');
            }}
            className="flex items-center gap-2 shrink-0 min-h-[44px]"
          >
            <PathFlowLogo size={32} className="shadow-xs rounded-xl shrink-0" />
            <span className="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap">
              PathFlow AI
            </span>
          </a>

          <nav
            aria-label="Điều hướng chính"
            className="hidden lg:flex items-center gap-6 text-xs font-semibold"
            style={{ color: vibe.muted }}
          >
            {[
              { id: 'how', label: 'Tính năng' },
              { id: 'system', label: 'Xem trước' },
              { id: 'templates', label: 'Lộ trình mẫu' },
              { id: 'pricing', label: 'Bảng giá' },
            ].map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.id);
                }}
                className="py-2 hover:opacity-100 opacity-85 transition-opacity"
                style={{ color: vibe.text }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop 3-Vibe Switcher Pill */}
          <div
            role="group"
            aria-label="Chọn giao diện thử nhanh"
            data-testid="landing-vibe-switcher-desktop"
            className="hidden md:inline-flex items-center p-1 rounded-full border gap-0.5 shrink-0"
            style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
          >
            {EXTERNAL_VIBE_LIST.map((item) => {
              const active = item.id === vibeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`landing-vibe-btn-${item.id}`}
                  onClick={() => handleSelectExternalVibe(item.id)}
                  className="min-h-[34px] px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-[transform,opacity,background-color,border-color] whitespace-nowrap"
                  style={
                    active
                      ? { backgroundColor: vibe.accent, color: vibe.accentFg }
                      : { color: vibe.muted }
                  }
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-80 whitespace-nowrap"
              style={{ color: vibe.text }}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
              className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold shadow-xs transition-[transform,opacity,background-color,border-color] active:scale-[0.98] inline-flex items-center gap-1.5 whitespace-nowrap hover:brightness-95"
              style={{ backgroundColor: vibe.accent, color: vibe.accentFg }}
            >
              <span className="sm:hidden">Dùng thử</span>
              <span className="hidden sm:inline">Dùng thử ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile Compact 3-Icon Vibe Bar (>= 44x44px touch targets, 0 overflow at 390px) */}
        <div
          className="md:hidden border-t px-3 py-1.5 flex items-center justify-between gap-2"
          style={{ borderColor: vibe.border }}
        >
          <span className="text-[11px] font-semibold truncate" style={{ color: vibe.muted }}>
            Thử giao diện:
          </span>
          <div
            role="group"
            aria-label="Chọn giao diện thử nhanh trên điện thoại"
            data-testid="landing-vibe-switcher-mobile"
            className="inline-flex items-center p-0.5 rounded-full border gap-1 shrink-0"
            style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
          >
            {EXTERNAL_VIBE_LIST.map((item) => {
              const active = item.id === vibeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Giao diện ${item.label}`}
                  aria-pressed={active}
                  data-testid={`landing-vibe-mobile-btn-${item.id}`}
                  onClick={() => handleSelectExternalVibe(item.id)}
                  className="min-h-[44px] min-w-[44px] px-2.5 rounded-full text-sm font-bold inline-flex items-center justify-center gap-1 transition-[transform,opacity,background-color,border-color]"
                  style={
                    active
                      ? { backgroundColor: vibe.accent, color: vibe.accentFg }
                      : { color: vibe.muted }
                  }
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  {active && <span className="text-[11px]">{item.shortLabel}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main>
        {/* =================================================================
            1. MODERN 2-COLUMN SPLIT HERO (SIGNATURE MATCHA / SAKURA / LO-FI)
            ================================================================= */}
        <section
          data-testid="landing-hero-split"
          className="relative overflow-hidden pt-8 pb-14 sm:pt-14 sm:pb-20 px-4 sm:px-6"
        >
          <div className="relative max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* LEFT COLUMN: Warm Botanical Editorial Copy & CTAs */}
            <div className="lg:col-span-6 space-y-5 text-left">
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold shadow-2xs"
                style={{
                  backgroundColor: vibe.card,
                  borderColor: vibe.border,
                  color: vibe.text,
                }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: vibe.accent }}
                />
                <span>Phòng học 24/7 · Ôn thi AI từ PDF · Đồng hồ 24h</span>
              </div>

              <h1 className="text-4xl sm:text-5xl xl:text-[54px] font-bold tracking-tight leading-[1.09]">
                Học sâu, đi làm gọn —{' '}
                <span
                  className="underline decoration-4 underline-offset-4"
                  style={{
                    color: vibe.accent,
                    textDecorationColor: `${vibe.warmAccent}55`,
                  }}
                >
                  vẫn trọn giờ đi chơi.
                </span>
              </h1>

              <p className="text-sm sm:text-base max-w-xl leading-relaxed" style={{ color: vibe.muted }}>
                Tải thời khóa biểu hoặc PDF bài giảng để tạo thẻ SM-2 kèm số trang nguồn, xếp lịch
                thông minh và ngồi học chung cùng bạn bè trong 6 vibe Phòng học 24/7.
              </p>

              {/* 2 Clear 48px CTA Buttons (Solid Signature Matcha — zero purple AI gradient) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                {onStartGuestWizard && (
                  <button
                    type="button"
                    data-testid="landing-hero-guest-cta"
                    onClick={onStartGuestWizard}
                    className="h-12 px-5 rounded-2xl text-xs sm:text-[13px] font-bold shadow-md transition-[transform,opacity,background-color,border-color] active:scale-[0.98] inline-flex items-center justify-center gap-2 whitespace-nowrap hover:brightness-95"
                    style={{
                      backgroundColor: vibe.accent,
                      color: vibe.accentFg,
                      boxShadow: `0 12px 26px -10px ${vibe.pillRing}`,
                    }}
                  >
                    <Zap className="w-4 h-4 shrink-0" style={{ color: vibe.isDark ? '#151320' : '#FDE68A' }} />
                    <span>Trải nghiệm 30s · Không cần tài khoản</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="landing-hero-register-cta"
                  onClick={() => onOpenAuth('register')}
                  className="h-12 px-5 rounded-2xl text-sm font-semibold border transition-[transform,opacity,background-color,border-color] inline-flex items-center justify-center gap-1.5 shrink-0 hover:brightness-95"
                  style={{
                    backgroundColor: vibe.card,
                    borderColor: vibe.border,
                    color: vibe.text,
                  }}
                >
                  <span>Tạo tài khoản Cloud</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* 3 Compact Trust Lines */}
              <div
                className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium"
                style={{ color: vibe.muted }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: vibe.accent }} />
                  Dữ liệu riêng tư · Không quảng cáo
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: vibe.warmAccent }} />
                  2 lượt AI thật/ngày cho khách
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: vibe.accent }} />
                  Đồng bộ Cloud an toàn
                </span>
              </div>
            </div>

            {/* RIGHT COLUMN: Interactive Visual Showcase (3-Vibe Room + Cheer + Clickable 24h Clock & Island) */}
            <div data-testid="landing-hero-visual" className="lg:col-span-6 relative">
              <div className="relative pt-3 sm:pt-4 sm:px-2 space-y-3">
                {/* Main Hero Card: Interactive 24/7 Study Room Stage + Dedicated Bottom Interactive Dock */}
                <div
                  className="relative rounded-3xl overflow-hidden border shadow-2xl"
                  style={{
                    backgroundColor: vibe.darkPanel,
                    borderColor: vibe.darkBorder,
                  }}
                >
                  <div className="relative aspect-[16/10]">
                    <StudyRoomBackdropSvg
                      themeId={activeHeroRoom.id}
                      phase="focus"
                      className="w-full h-full object-cover opacity-95 transition-opacity duration-200"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `linear-gradient(to top, ${vibe.darkPanel}D9 0%, transparent 45%, ${vibe.darkPanel}78 100%)`,
                      }}
                    />

                    {/* Floating Emoji Cheers (respects prefers-reduced-motion via .pf-cheer-float) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden z-20"
                    >
                      {heroCheers.map((c) => (
                        <span
                          key={c.id}
                          className="pf-cheer-float absolute bottom-6 text-2xl drop-shadow-md select-none"
                          style={{ left: `${c.leftPct}%` }}
                        >
                          {c.emoji}
                        </span>
                      ))}
                    </div>

                    {/* Top-Left Live Room Pill & Active Vibe Title */}
                    <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex items-start justify-between gap-2">
                      <div className="space-y-1.5">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border text-emerald-300 backdrop-blur-md"
                          style={{ backgroundColor: `${vibe.darkPanel}CC`, borderColor: vibe.darkBorder }}
                        >
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          42:18 · Đang tập trung
                        </span>
                        <div
                          data-testid="hero-active-room-label"
                          className="px-2.5 py-1 rounded-xl border backdrop-blur-md w-fit"
                          style={{ backgroundColor: `${vibe.darkPanel}C2`, borderColor: vibe.darkBorder }}
                        >
                          <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                            Phòng học 24/7 · {activeHeroRoom.conceptTag}
                          </p>
                          <p className="text-sm font-bold text-white leading-tight">
                            {activeHeroRoom.emoji} {activeHeroRoom.label}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dedicated Interactive Dock Bar (zero overlap with artwork or floating cards) */}
                  <div
                    className="px-3 py-2.5 border-t flex flex-wrap items-center justify-between gap-2"
                    style={{ backgroundColor: vibe.darkPanelAlt, borderColor: vibe.darkBorder }}
                  >
                    <div
                      role="group"
                      aria-label="Đổi nhanh không gian phòng học"
                      className="inline-flex items-center gap-1 p-0.5 rounded-full border"
                      style={{ backgroundColor: `${vibe.darkPanel}CC`, borderColor: vibe.darkBorder }}
                    >
                      {(
                        [
                          { id: 'rain-cafe', label: '🌧️ Cà phê mưa', short: '🌧️ Mưa' },
                          { id: 'midnight-genz', label: '⚡ Midnight Cram', short: '⚡ GenZ' },
                          { id: 'snow-cabin', label: '❄️ Phòng tuyết', short: '❄️ Tuyết' },
                        ] as const
                      ).map((opt) => {
                        const active = heroRoomVibeId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            data-testid={`hero-room-vibe-${opt.id}`}
                            onClick={() => setHeroRoomVibeId(opt.id)}
                            className="min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-bold transition-[transform,opacity,background-color,border-color] whitespace-nowrap"
                            style={
                              active
                                ? { backgroundColor: '#FFFFFF', color: '#102119' }
                                : { color: '#E4EFE7' }
                            }
                          >
                            <span className="sm:hidden">{opt.short}</span>
                            <span className="hidden sm:inline">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      data-testid="hero-cheer-btn"
                      onClick={triggerHeroCheer}
                      className="min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold bg-amber-400 hover:bg-amber-300 shadow-md transition-transform active:scale-95 inline-flex items-center gap-1 whitespace-nowrap"
                      style={{ color: '#102119' }}
                    >
                      <span>🔥 Thử cổ vũ</span>
                      {heroCheerCount > 0 && (
                        <span
                          data-testid="hero-cheer-count"
                          className="px-1.5 py-0.5 rounded-full bg-[#102119]/15 text-[10px] tabular-nums"
                        >
                          +{heroCheerCount}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Floating Card 1 (Top-Right): Clickable Mini 24h Day Clock -> scrolls to Tab 1 */}
                <button
                  type="button"
                  data-testid="hero-floating-clock-btn"
                  onClick={() => jumpToDemoTab('timeline')}
                  className="w-full sm:w-auto text-left sm:absolute sm:-top-2 sm:right-0 z-20 rounded-2xl border backdrop-blur-xl shadow-lg p-3 flex items-center gap-3 transition-transform hover:-translate-y-0.5 cursor-pointer"
                  style={{
                    backgroundColor: vibe.card,
                    borderColor: vibe.border,
                    color: vibe.text,
                  }}
                >
                  <MiniClock24hSvg size={64} colors={vibe.ringColors} />
                  <div className="min-w-0">
                    <p
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: vibe.accent }}
                    >
                      Đồng hồ 24h →
                    </p>
                    <p className="text-xs font-bold">Cân bằng 4 trụ cột</p>
                    <p className="text-[11px]" style={{ color: vibe.muted }}>
                      Học · Làm · Chơi · Nghỉ
                    </p>
                  </div>
                </button>

                {/* Bottom Card 2: Clickable Bespoke Island -> scrolls to Tab 3 (zero overlap, zero truncation!) */}
                <button
                  type="button"
                  data-testid="hero-floating-island-btn"
                  onClick={() => jumpToDemoTab('focus')}
                  className="w-full text-left rounded-2xl border shadow-xl p-3 flex items-center justify-between gap-3 text-white transition-transform hover:-translate-y-0.5 cursor-pointer"
                  style={{
                    backgroundColor: `${vibe.darkPanel}F5`,
                    borderColor: vibe.darkBorder,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 shrink-0 rounded-xl bg-white/[0.07] border border-white/12 p-1">
                      <MiniIslandArtSvg className="w-full h-auto" treeColor={demoTreeColor} ornament={demoOrnament} />
                    </div>
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                        <Flame className="w-3 h-3 shrink-0" />
                        <span>Chuỗi 7 ngày · Đảo Cây</span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Cáo Matcha &amp; 12 cây độc bản
                      </p>
                      <p className="text-[11px]" style={{ color: vibe.darkMuted }}>
                        Bấm để thử đổi màu tán cây &amp; xem thẻ Story 9:16
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-300 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            2. ASYMMETRIC 4-CARD BENTO GRID (#how)
            ================================================================= */}
        <RevealSection
          id="how"
          className="scroll-mt-24 py-14 sm:py-16 px-4 sm:px-6 border-t"
          style={{ backgroundColor: vibe.sectionAlt, borderColor: vibe.border }}
        >
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: vibe.accent }}
                >
                  Bốn mảnh ghép làm nên PathFlow
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                  Mọi thứ bạn cần để học sâu mà không kiệt sức
                </h2>
              </div>
              <p className="text-xs sm:text-sm max-w-md" style={{ color: vibe.muted }}>
                Không cần nhảy qua lại giữa 4 ứng dụng rời rạc — lịch học, ôn thi PDF, phòng học
                chung và động lực nằm chung một nhịp.
              </p>
            </div>

            <div data-testid="landing-bento-grid" className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* BENTO CARD 1 (LARGE — 7 cols, Forest Night): 24/7 Study Rooms + 3 Vibe Mini Previews */}
              <div
                className="md:col-span-7 rounded-3xl border text-white p-6 shadow-xl flex flex-col justify-between gap-5 overflow-hidden relative"
                style={{
                  backgroundColor: vibe.darkPanel,
                  borderColor: vibe.darkBorder,
                }}
              >
                <div className="relative space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-emerald-300">
                    <Video className="w-3.5 h-3.5" />
                    LiveKit On-Demand · 0p khi học yên tĩnh
                  </span>
                  <h3 className="text-xl font-bold tracking-tight">
                    Phòng học chung 24/7 — 6 vibe từ GenZ đến Cổ điển
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: vibe.darkMuted }}>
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
                      className="relative rounded-2xl overflow-hidden border border-white/15 aspect-[16/11]"
                      style={{ backgroundColor: vibe.darkPanelAlt }}
                    >
                      <StudyRoomBackdropSvg
                        themeId={v.id}
                        phase="focus"
                        className="w-full h-full object-cover opacity-90"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: `linear-gradient(to top, ${vibe.darkPanel}EB 0%, transparent 65%)`,
                        }}
                      />
                      <div className="absolute bottom-2 left-2 right-2">
                        <p className="text-[10px] font-bold text-white truncate">{v.label}</p>
                        <p className="text-[9px] text-amber-300">{v.tag}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* BENTO CARD 2 (5 cols): PDF AI Study Studio + Interactive Mini Flip Card */}
              <div
                className="md:col-span-5 rounded-3xl border p-6 shadow-xs flex flex-col justify-between gap-4"
                style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
              >
                <div className="space-y-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                    style={{
                      backgroundColor: vibe.accentSoft,
                      borderColor: vibe.border,
                      color: vibe.accent,
                    }}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    PDF → Flashcard SM-2
                  </span>
                  <h3 className="text-lg font-bold tracking-tight">
                    Phòng Ôn Thi AI có số trang nguồn
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: vibe.muted }}>
                    Thả slide PDF, duyệt thẻ nháp kèm trích dẫn nguồn rồi chảy thẳng vào lịch ôn
                    trước ngày thi.
                  </p>
                </div>

                {/* Mini Flippable Flashcard */}
                <div
                  className="rounded-2xl border p-4 space-y-2.5"
                  style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                    <span style={{ color: vibe.accent }}>
                      {bentoFlipped ? 'Mặt sau · Nguồn [Trang 4]' : 'Mặt trước · Câu hỏi'}
                    </span>
                    <button
                      type="button"
                      data-testid="bento-flip-card-btn"
                      onClick={() => setBentoFlipped((v) => !v)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                      style={{
                        backgroundColor: vibe.card,
                        borderColor: vibe.border,
                        color: vibe.text,
                      }}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{bentoFlipped ? 'Ẩn' : 'Lật thẻ'}</span>
                    </button>
                  </div>
                  {!bentoFlipped ? (
                    <p className="text-xs font-semibold leading-relaxed">
                      Thuật toán lặp lại ngắt quãng SM-2 quyết định ngày ôn tiếp theo dựa vào yếu tố
                      nào?
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed" style={{ color: vibe.muted }}>
                      Dựa vào mức độ nhớ (Quên / Khó / Tốt / Dễ) để nhân hệ số giãn cách — thẻ hay
                      quên sẽ quay lại sớm hơn.{' '}
                      <strong style={{ color: vibe.accent }}>[Trang 4]</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* BENTO CARD 3 (5 cols): Smart Schedule, Cứu Deadline & Mini 24h Clock */}
              <div
                className="md:col-span-5 rounded-3xl border p-6 shadow-xs flex flex-col justify-between gap-4"
                style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
              >
                <div className="space-y-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                    style={{
                      backgroundColor: vibe.accentSoft,
                      borderColor: vibe.border,
                      color: vibe.accent,
                    }}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Cứu Deadline · Đồng hồ 24h
                  </span>
                  <h3 className="text-lg font-bold tracking-tight">
                    Xếp lịch thông minh &amp; Cứu Deadline 1 chạm
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: vibe.muted }}>
                    Xem trọn ngày trên mặt đồng hồ tròn 24h. Lỡ giờ hay có kèo đột xuất? Bấm sắp lại
                    với bản xem trước &amp; Hoàn tác, không bao giờ tự xóa việc.
                  </p>
                </div>

                <div
                  className="rounded-2xl border p-3.5 flex items-center gap-4"
                  style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
                >
                  <MiniClock24hSvg size={82} colors={vibe.ringColors} />
                  <div className="space-y-1.5 min-w-0 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: vibe.ringColors[0] }}
                      />
                      <span className="font-semibold truncate">08:30 · Học sâu</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: vibe.ringColors[1] }}
                      />
                      <span className="font-semibold truncate">14:30 · Ca làm cố định</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: vibe.ringColors[2] }}
                      />
                      <span className="font-semibold truncate">19:30 · Đi chơi &amp; Nghỉ</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* BENTO CARD 4 (LARGE — 7 cols, Deep Forest Night): Bespoke Tree Island, Mascot & /@username */}
              <div
                className="md:col-span-7 rounded-3xl border text-white p-6 shadow-xl grid grid-cols-1 sm:grid-cols-12 gap-5 items-center"
                style={{
                  background: `linear-gradient(135deg, ${vibe.darkPanel} 0%, ${vibe.darkPanelAlt} 100%)`,
                  borderColor: vibe.darkBorder,
                }}
              >
                <div className="sm:col-span-7 space-y-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                    <Trees className="w-3.5 h-3.5" />
                    Đảo Cây · Linh vật · /@username
                  </span>
                  <h3 className="text-xl font-bold tracking-tight">
                    Đảo Cây Độc Bản, Linh vật &amp; Link-in-Bio học tập
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: vibe.darkMuted }}>
                    Tự thiết kế dáng cây riêng, chăm thú cưng nói câu động lực mỗi ngày, giữ chuỗi
                    với Khiên bảo vệ và chia sẻ hồ sơ công khai tại{' '}
                    <code className="px-1.5 py-0.5 rounded bg-white/10 text-amber-200 text-[11px]">
                      /@username
                    </code>
                    .
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-amber-200">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      Chuỗi 14 ngày · 1 Khiên
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 text-emerald-200">
                      <Link2 className="w-3.5 h-3.5 text-emerald-300" />
                      pathflower.vercel.app/@minhanh
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-5 rounded-2xl border border-white/15 bg-black/25 p-3">
                  <MiniIslandArtSvg className="w-full h-auto" />
                </div>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* =================================================================
            3. UNIFIED INTERACTIVE 3-TAB LIVE PREVIEW (#system)
            ================================================================= */}
        <RevealSection
          id="system"
          className="scroll-mt-24 py-14 sm:py-16 px-4 sm:px-6 border-t"
          style={{ borderColor: vibe.border }}
        >
          <div className="max-w-5xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-6 space-y-1.5">
              <p
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: vibe.accent }}
              >
                Chạm thử ngay không cần đăng nhập
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Trải nghiệm nhanh 3 không gian cốt lõi
              </h2>
            </div>

            {/* 3-Tab Switcher */}
            <div className="flex justify-center mb-4">
              <div
                ref={demoTabsContainerRef}
                role="tablist"
                aria-label="Xem trước 3 tính năng chính"
                className="relative inline-flex flex-wrap justify-center gap-1 p-1.5 rounded-2xl border"
                style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
              >
                {demoTabPill.ready && (
                  <span
                    aria-hidden="true"
                    data-testid="landing-demo-traveling-pill"
                    className={`pf-traveling-pill rounded-xl ${
                      demoTabPill.animated ? 'pf-traveling-pill-animated' : ''
                    }`}
                    style={{
                      width: demoTabPill.width,
                      height: demoTabPill.height,
                      transform: `translate3d(${demoTabPill.x}px, ${demoTabPill.y}px, 0)`,
                      backgroundColor: vibe.accent,
                      backgroundImage:
                        'linear-gradient(155deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.04) 55%, rgba(255, 255, 255, 0.14) 100%)',
                      borderColor: 'rgba(255, 255, 255, 0.32)',
                    }}
                  />
                )}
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
                      label: '3. Phòng học 24/7 & Custom Cây Độc Bản',
                      icon: Trees,
                    },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = showcaseTab === t.id;
                  return (
                    <button
                      key={t.id}
                      ref={setDemoTabRef(t.id)}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`landing-preview-tab-${t.id}`}
                      onClick={() => setShowcaseTab(t.id)}
                      className="relative z-10 min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color]"
                      style={
                        active
                          ? {
                              backgroundColor: demoTabPill.ready ? 'transparent' : vibe.accent,
                              color: vibe.accentFg,
                            }
                          : { color: vibe.muted }
                      }
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* App Chrome Frame */}
            <div
              className="rounded-3xl border shadow-xl overflow-hidden"
              style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
            >
              <div
                className="px-4 py-3 border-b flex items-center justify-between gap-2"
                style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
              >
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/90" />
                </div>
                <span className="text-[11px] font-mono truncate" style={{ color: vibe.muted }}>
                  pathflower.vercel.app · Xem trước tương tác
                </span>
                <span
                  className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0"
                  style={{
                    backgroundColor: vibe.accentSoft,
                    borderColor: vibe.border,
                    color: vibe.accent,
                  }}
                >
                  Live Preview
                </span>
              </div>

              {/* TAB 1 */}
              {showcaseTab === 'timeline' && (
                <div className="pf-view-enter p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold" style={{ color: vibe.muted }}>
                        Bấm đổi kịch bản thực tế để xem lịch tự thích ứng:
                      </p>
                      <span className="text-[11px] font-bold" style={{ color: vibe.accent }}>
                        Rủi ro quá tải: {curScenario.risk}%
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(DEMO_SCENARIOS) as DemoScenarioId[]).map((id) => {
                        const active = scenario === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setScenario(id)}
                            className="min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-[transform,opacity,background-color,border-color]"
                            style={
                              active
                                ? {
                                    backgroundColor: vibe.accent,
                                    borderColor: vibe.accent,
                                    color: vibe.accentFg,
                                  }
                                : {
                                    backgroundColor: vibe.cardMuted,
                                    borderColor: vibe.border,
                                    color: vibe.text,
                                  }
                            }
                          >
                            {DEMO_SCENARIOS[id].label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2">
                      {curScenario.blocks.map((b) => (
                        <div
                          key={`${scenario}-${b.time}`}
                          className="relative rounded-xl border p-3 pl-4 flex items-center justify-between gap-3 transition-[transform,opacity,background-color,border-color]"
                          style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
                        >
                          <div
                            className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl"
                            style={{ backgroundColor: b.accent }}
                          />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-[13px] font-semibold truncate">{b.title}</p>
                            <p className="text-[11px] font-mono mt-0.5" style={{ color: vibe.muted }}>
                              {b.time}
                            </p>
                          </div>
                          <span
                            className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border"
                            style={{
                              backgroundColor: vibe.card,
                              borderColor: vibe.border,
                              color: vibe.text,
                            }}
                          >
                            {b.tag}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div
                      className="p-3.5 rounded-xl border text-white text-xs flex items-start gap-2.5"
                      style={{ backgroundColor: vibe.darkPanel, borderColor: vibe.darkBorder }}
                    >
                      <Zap className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">
                        <strong className="text-emerald-300">Cứu Deadline 1 chạm:</strong>{' '}
                        {curScenario.note}
                      </span>
                    </div>
                  </div>

                  {/* Right: 4-Pillar Balance Ring */}
                  <div
                    className="lg:col-span-5 rounded-2xl border p-6 flex flex-col items-center text-center space-y-5"
                    style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
                  >
                    <div>
                      <p
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: vibe.accent }}
                      >
                        Vòng Cân Bằng 4 Trụ Cột
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: vibe.muted }}>
                        Cập nhật trực tiếp theo từng thay đổi lịch
                      </p>
                    </div>

                    <div className="relative w-44 h-44 flex items-center justify-center">
                      <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90" aria-hidden="true">
                        {[
                          { r: 74, c: vibe.ringColors[0], p: curScenario.rings[0] },
                          { r: 58, c: vibe.ringColors[1], p: curScenario.rings[1] },
                          { r: 42, c: vibe.ringColors[2], p: curScenario.rings[2] },
                          { r: 26, c: vibe.ringColors[3], p: curScenario.rings[3] },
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
                                className="transition-[stroke-dashoffset,stroke] duration-500"
                              />
                            </g>
                          );
                        })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold tabular-nums">{curScenario.score}</span>
                        <span className="text-[10px]" style={{ color: vibe.muted }}>
                          /100 điểm
                        </span>
                      </div>
                    </div>

                    <div className="w-full grid grid-cols-2 gap-2 text-left text-[11px]">
                      {[
                        { label: 'Học tập', dot: vibe.ringColors[0], pct: curScenario.rings[0] },
                        { label: 'Công việc', dot: vibe.ringColors[1], pct: curScenario.rings[1] },
                        { label: 'Đi chơi', dot: vibe.ringColors[2], pct: curScenario.rings[2] },
                        { label: 'Nghỉ ngơi', dot: vibe.ringColors[3], pct: curScenario.rings[3] },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="px-2.5 py-2 rounded-lg border flex items-center justify-between"
                          style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
                        >
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: row.dot }}
                            />
                            {row.label}
                          </span>
                          <span className="font-bold tabular-nums">{row.pct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2 */}
              {showcaseTab === 'studio' && (
                <div className="pf-view-enter p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div
                    className="lg:col-span-5 rounded-2xl border border-dashed p-5 space-y-4"
                    style={{ backgroundColor: vibe.accentSoft, borderColor: vibe.accent }}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold"
                      style={{ backgroundColor: vibe.accent, color: vibe.accentFg }}
                    >
                      Bước 1 · Tải PDF &amp; Chọn khoảng trang
                    </span>
                    <div
                      className="p-3.5 rounded-xl border flex items-center gap-3 shadow-2xs"
                      style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
                    >
                      <FileText className="w-8 h-8 shrink-0" style={{ color: vibe.accent }} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">Slide_Chuong3_MangMayTinh.pdf</p>
                        <p className="text-[11px]" style={{ color: vibe.muted }}>
                          Trang 1–15 · Ngày thi: còn 10 ngày · Tối đa 45p/ngày
                        </p>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: vibe.text }}>
                      Chọn đúng chương cần ôn — AI tạo thẻ nháp kèm <strong>số trang nguồn</strong>{' '}
                      để bạn sửa, duyệt rồi mới lưu vào kho SM-2 và chia sẻ qua 1 link cho cả lớp.
                    </p>
                    {onStartGuestWizard && (
                      <button
                        type="button"
                        onClick={onStartGuestWizard}
                        className="w-full h-12 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-[transform,opacity,background-color,border-color] hover:brightness-95"
                        style={{ backgroundColor: vibe.accent, color: vibe.accentFg }}
                      >
                        <span>Thử thả PDF của bạn (2 lượt AI miễn phí)</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold">
                        Bước 2 &amp; 3 · Duyệt thẻ kèm nguồn → Chảy vào Lịch ôn SM-2
                      </h3>
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                        style={{
                          backgroundColor: vibe.accentSoft,
                          borderColor: vibe.border,
                          color: vibe.accent,
                        }}
                      >
                        <Share2 className="w-3 h-3" />
                        Chia sẻ cả lớp 1 link
                      </span>
                    </div>

                    <div
                      className="rounded-2xl border p-4 space-y-3"
                      style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold" style={{ color: vibe.accent }}>
                          {previewFlipped
                            ? 'Mặt sau · Đáp án & Nguồn trích dẫn'
                            : 'Mặt trước · Câu hỏi (ẩn đáp án)'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewFlipped((v) => !v)}
                          className="min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                          style={{
                            backgroundColor: vibe.card,
                            borderColor: vibe.border,
                            color: vibe.text,
                          }}
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{previewFlipped ? 'Xem mặt trước' : 'Lật xem đáp án'}</span>
                        </button>
                      </div>

                      {!previewFlipped ? (
                        <p className="text-sm font-semibold leading-relaxed py-2">
                          Khác biệt cốt lõi giữa giao thức TCP và UDP ở tầng Giao vận (Transport
                          Layer) là gì?
                        </p>
                      ) : (
                        <div className="space-y-2.5 py-1">
                          <p className="text-xs sm:text-sm leading-relaxed">
                            <strong>TCP</strong> hướng kết nối (bắt tay 3 bước SYN → SYN-ACK → ACK),
                            đảm bảo thứ tự gói tin. <strong>UDP</strong> không kết nối, header 8
                            byte, độ trễ thấp.
                          </p>
                          <p
                            className="text-[11px] px-2.5 py-1.5 rounded-lg border"
                            style={{
                              backgroundColor: vibe.accentSoft,
                              borderColor: vibe.border,
                              color: vibe.text,
                            }}
                          >
                            Trích dẫn <strong style={{ color: vibe.accent }}>[Trang 4]</strong>:
                            “TCP guarantees reliable in-order delivery via 3-way handshake; UDP
                            prioritizes low latency.”
                          </p>

                          {/* Interactive SM-2 Rating Demo */}
                          <div className="pt-1 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-semibold" style={{ color: vibe.muted }}>
                              Thử đánh giá SM-2:
                            </span>
                            {(
                              [
                                { id: 'again', label: 'Quên (Hôm nay)' },
                                { id: 'hard', label: 'Khó (+1 ngày)' },
                                { id: 'good', label: 'Nhớ tốt (+3 ngày)' },
                              ] as const
                            ).map((r) => {
                              const active = sm2Rating === r.id;
                              return (
                                <button
                                  key={r.id}
                                  type="button"
                                  data-testid={`preview-sm2-${r.id}-btn`}
                                  onClick={() => setSm2Rating(r.id)}
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-[transform,opacity,background-color,border-color]"
                                  style={
                                    active
                                      ? {
                                          backgroundColor: vibe.accent,
                                          borderColor: vibe.accent,
                                          color: vibe.accentFg,
                                        }
                                      : {
                                          backgroundColor: vibe.card,
                                          borderColor: vibe.border,
                                          color: vibe.text,
                                        }
                                  }
                                >
                                  {r.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div
                      data-testid="preview-sm2-schedule"
                      className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                    >
                      {(sm2Rating === 'good'
                        ? [
                            { day: 'Hôm nay', slot: '20:00 · 25p', note: '11 thẻ còn lại (Trang 1–6)', highlight: false },
                            { day: '+3 ngày · SM-2', slot: '13:30 · 20p', note: 'Đã đẩy thẻ TCP/UDP (+3 ngày) ✓', highlight: true },
                            { day: 'Trước thi 1N', slot: '09:00 · 40p', note: 'Tổng ôn thẻ hay quên', highlight: false },
                          ]
                        : sm2Rating === 'hard'
                        ? [
                            { day: 'Hôm nay', slot: '20:00 · 30p', note: '11 thẻ mới (Trang 1–6)', highlight: false },
                            { day: '+1 ngày · SM-2', slot: '13:30 · 25p', note: 'Ôn lại sớm thẻ TCP/UDP (+1 ngày)', highlight: true },
                            { day: 'Trước thi 1N', slot: '09:00 · 40p', note: 'Tổng ôn thẻ hay quên', highlight: false },
                          ]
                        : sm2Rating === 'again'
                        ? [
                            { day: 'Hôm nay · SM-2', slot: '20:00 · 35p', note: 'Lặp lại ngay thẻ TCP/UDP tối nay', highlight: true },
                            { day: '+2 ngày', slot: '13:30 · 25p', note: 'Ôn SM-2 + Trang 7–11', highlight: false },
                            { day: 'Trước thi 1N', slot: '09:00 · 40p', note: 'Tổng ôn thẻ hay quên', highlight: false },
                          ]
                        : [
                            { day: 'Hôm nay', slot: '20:00 · 30p', note: '12 thẻ mới (Trang 1–6)', highlight: false },
                            { day: '+2 ngày', slot: '13:30 · 25p', note: 'Ôn SM-2 + Trang 7–11', highlight: false },
                            { day: 'Trước thi 1N', slot: '09:00 · 40p', note: 'Tổng ôn thẻ hay quên', highlight: false },
                          ]
                      ).map((s) => (
                        <div
                          key={s.day}
                          className="p-3 rounded-xl border space-y-1 transition-[transform,opacity,background-color,border-color]"
                          style={
                            s.highlight
                              ? {
                                  backgroundColor: vibe.accentSoft,
                                  borderColor: vibe.accent,
                                }
                              : {
                                  backgroundColor: vibe.cardMuted,
                                  borderColor: vibe.border,
                                }
                          }
                        >
                          <p className="text-[11px] font-bold" style={{ color: vibe.accent }}>
                            {s.day} · {s.slot}
                          </p>
                          <p
                            className="text-xs font-medium"
                            style={{ color: s.highlight ? vibe.text : vibe.muted }}
                          >
                            {s.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: 24/7 ROOM VIBES + INTERACTIVE CUSTOM TREE + MINI 9:16 STORY CARD */}
              {showcaseTab === 'focus' && (
                <div
                  className="pf-view-enter p-5 sm:p-7 text-white grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                  style={{ backgroundColor: vibe.darkPanel }}
                >
                  {/* Left: 6 Room Vibes + Live StudyRoomBackdropSvg */}
                  <div className="lg:col-span-6 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-emerald-300">
                        <Video className="w-3.5 h-3.5" />
                        LiveKit On-Demand · Cam/Mic bật khi cần
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold leading-snug">
                      Chọn 6 vibe Phòng học 24/7 &amp; Custom Cây Độc Bản
                    </h3>

                    <div className="flex flex-wrap gap-1.5">
                      {STUDY_ROOM_VIBE_LIST.map((item) => {
                        const selected = item.id === previewVibeId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setPreviewVibeId(item.id)}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold border transition-[transform,opacity,background-color,border-color]"
                            style={
                              selected
                                ? { backgroundColor: '#FFFFFF', color: '#102119', borderColor: '#FFFFFF' }
                                : { backgroundColor: 'rgba(255,255,255,0.07)', color: '#E4EFE7', borderColor: 'rgba(255,255,255,0.16)' }
                            }
                          >
                            {item.emoji} {item.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl aspect-[16/10] bg-[#102119]">
                      <StudyRoomBackdropSvg
                        themeId={activeRoomVibe.id}
                        phase="focus"
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: `linear-gradient(to top, ${vibe.darkPanel}F2 0%, transparent 55%, ${vibe.darkPanel}70 100%)`,
                        }}
                      />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/70 border border-white/15 text-emerald-300">
                          ● Tiết kiệm · 0p LiveKit mặc định
                        </span>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-black/70 border border-white/15 text-zinc-200">
                          {activeRoomVibe.conceptTag}
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-base font-bold text-white truncate">
                            {activeRoomVibe.emoji} {activeRoomVibe.label}
                          </p>
                          <p className="text-[11px] truncate" style={{ color: vibe.darkMuted }}>
                            {activeRoomVibe.soundLabel}
                            {activeRoomVibe.secondaryAudioLabel
                              ? ` · ${activeRoomVibe.secondaryAudioLabel}`
                              : ''}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white/15 border border-white/20 text-[10px] font-semibold text-white shrink-0">
                          Chat · Note Cloud
                        </span>
                      </div>
                    </div>

                    {onStartGuestWizard && (
                      <button
                        type="button"
                        onClick={onStartGuestWizard}
                        className="h-12 px-5 rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-lg hover:brightness-95"
                        style={{ backgroundColor: vibe.accent, color: vibe.accentFg }}
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Vào sảnh 6 Phòng học 24/7 ngay</span>
                      </button>
                    )}
                  </div>

                  {/* Right: Live Custom Tree Controls + Mini 9:16 Story / TikTok Card Preview */}
                  <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-6 space-y-3.5">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                          Thử Custom Cây ngay
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: vibe.darkMuted }}>
                          Đổi màu tán &amp; phụ kiện — xem cập nhật trực tiếp lên thẻ 9:16:
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-zinc-200 block">
                          Màu tán cây
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { hex: '#2F7A50', name: 'Matcha' },
                            { hex: '#EC4899', name: 'Anh đào' },
                            { hex: '#D97706', name: 'Thu vàng' },
                            { hex: '#38BDF8', name: 'Pha lê' },
                          ].map((sw) => {
                            const active = demoTreeColor === sw.hex;
                            return (
                              <button
                                key={sw.hex}
                                type="button"
                                aria-label={`Màu tán ${sw.name}`}
                                aria-pressed={active}
                                data-testid={`preview-tree-color-${sw.name}`}
                                onClick={() => setDemoTreeColor(sw.hex)}
                                className="min-h-[36px] px-2.5 py-1 rounded-xl text-[11px] font-bold border inline-flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color]"
                                style={
                                  active
                                    ? { backgroundColor: '#FFFFFF', color: '#102119', borderColor: '#FFFFFF' }
                                    : { backgroundColor: 'rgba(255,255,255,0.07)', color: '#E4EFE7', borderColor: 'rgba(255,255,255,0.16)' }
                                }
                              >
                                <span
                                  className="w-3 h-3 rounded-full shrink-0"
                                  style={{ backgroundColor: sw.hex }}
                                />
                                <span>{sw.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-zinc-200 block">
                          Phụ kiện trang trí
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { id: 'star', label: '✨ Sao đỉnh' },
                              { id: 'lantern', label: '🏮 Đèn lồng' },
                              { id: 'butterfly', label: '🦋 Bướm sáng' },
                            ] as const
                          ).map((orn) => {
                            const active = demoOrnament === orn.id;
                            return (
                              <button
                                key={orn.id}
                                type="button"
                                aria-pressed={active}
                                data-testid={`preview-tree-ornament-${orn.id}`}
                                onClick={() => setDemoOrnament(orn.id)}
                                className="min-h-[36px] px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-[transform,opacity,background-color,border-color]"
                                style={
                                  active
                                    ? { backgroundColor: '#FBBF24', color: '#102119', borderColor: '#FCD34D' }
                                    : { backgroundColor: 'rgba(255,255,255,0.07)', color: '#E4EFE7', borderColor: 'rgba(255,255,255,0.16)' }
                                }
                              >
                                {orn.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-zinc-200 pt-1">
                        <span className="px-2 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 inline-flex items-center gap-1">
                          <MessageSquare className="w-3 h-3 text-amber-300 shrink-0" />
                          Chat &amp; Cổ vũ
                        </span>
                        <span className="px-2 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 inline-flex items-center gap-1">
                          <StickyNote className="w-3 h-3 text-emerald-300 shrink-0" />
                          Note Cloud
                        </span>
                      </div>
                    </div>

                    {/* Mini 9:16 Story / TikTok Achievement Card */}
                    <div className="sm:col-span-6 flex justify-center">
                      <div
                        data-testid="preview-story-916-card"
                        className="w-full max-w-[210px] rounded-2xl border border-white/20 p-3.5 flex flex-col justify-between gap-2.5 shadow-2xl"
                        style={{
                          aspectRatio: '9 / 15',
                          background: `linear-gradient(160deg, ${vibe.darkPanelAlt} 0%, #0D1B14 60%, #152E22 100%)`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white">
                            <PathFlowLogo size={16} />
                            PathFlow
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-400/20 text-amber-200 border border-amber-300/30">
                            Story 9:16
                          </span>
                        </div>

                        <div className="rounded-xl bg-black/25 border border-white/10 p-2">
                          <MiniIslandArtSvg
                            className="w-full h-auto"
                            treeColor={demoTreeColor}
                            ornament={demoOrnament}
                          />
                        </div>

                        <div className="space-y-1.5 text-center">
                          <p className="text-[11px] font-bold text-white">
                            Tuần tập trung của bạn
                          </p>
                          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                            <div className="rounded-lg bg-white/10 py-1.5 px-1">
                              <p className="font-bold text-emerald-300">14.5 giờ</p>
                              <p className="text-[9px] text-zinc-300">Học sâu</p>
                            </div>
                            <div className="rounded-lg bg-white/10 py-1.5 px-1">
                              <p className="font-bold text-amber-300">32 thẻ</p>
                              <p className="text-[9px] text-zinc-300">Đã thuộc</p>
                            </div>
                          </div>
                        </div>

                        <div className="pt-1.5 border-t border-white/12 text-center">
                          <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-200">
                            <Link2 className="w-2.5 h-2.5" />
                            pathflower.vercel.app/@tenban
                          </span>
                        </div>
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
          className="scroll-mt-24 py-16 px-4 sm:px-6 border-t"
          style={{ backgroundColor: vibe.sectionAlt, borderColor: vibe.border }}
        >
          <div className="max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: vibe.accent }}
                >
                  Kho mẫu chuẩn hóa ({COMMUNITY_ROADMAP_TEMPLATES.length} lộ trình)
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                  Nhân bản lộ trình hay nhất trong 1 chạm
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const active = selectedCat === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCat(cat)}
                      className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: vibe.accent,
                              borderColor: vibe.accent,
                              color: vibe.accentFg,
                            }
                          : {
                              backgroundColor: vibe.card,
                              borderColor: vibe.border,
                              color: vibe.text,
                            }
                      }
                    >
                      {cat} ({categoryCounts[cat] ?? 0})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {visibleTemplates.map((tpl) => {
                const lessonCount = tpl.milestones.reduce((s, m) => s + m.lessons.length, 0);
                return (
                  <div
                    key={tpl.id}
                    className="p-5 rounded-2xl border flex flex-col justify-between gap-4 shadow-2xs transition-transform duration-150 hover:-translate-y-0.5"
                    style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                          style={{
                            backgroundColor: vibe.accentSoft,
                            borderColor: vibe.border,
                            color: vibe.accent,
                          }}
                        >
                          {tpl.category}
                        </span>
                        <span className="text-[11px]" style={{ color: vibe.muted }}>
                          {tpl.durationLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold leading-snug">{tpl.title}</h3>
                      <p className="text-xs leading-relaxed line-clamp-2" style={{ color: vibe.muted }}>
                        {tpl.description}
                      </p>
                    </div>

                    <div
                      className="flex items-center justify-between pt-3 border-t"
                      style={{ borderColor: vibe.border }}
                    >
                      <span
                        className="text-[11px] inline-flex items-center gap-1"
                        style={{ color: vibe.muted }}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {lessonCount} bài học
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCloneCta(tpl)}
                        className="min-h-[44px] sm:min-h-0 px-2 py-2 sm:py-0 text-xs font-bold hover:underline inline-flex items-center gap-1"
                        style={{ color: vibe.accent }}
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
                  className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold border transition-colors hover:brightness-95"
                  style={{
                    backgroundColor: vibe.card,
                    borderColor: vibe.border,
                    color: vibe.text,
                  }}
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
          className="scroll-mt-24 py-16 px-4 sm:px-6 border-t"
          style={{ borderColor: vibe.border }}
        >
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-2.5 mb-8">
              <p
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: vibe.accent }}
              >
                Minh bạch · Không quảng cáo
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Miễn phí trải nghiệm đầy đủ tính năng cốt lõi
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Free Card */}
              <div
                className="p-6 sm:p-7 rounded-3xl border flex flex-col justify-between gap-6 shadow-xs"
                style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
              >
                <div className="space-y-4">
                  <h3 className="text-sm font-bold">PathFlow Miễn phí</h3>
                  <div>
                    <span className="text-4xl font-bold tracking-tight">0đ</span>
                    <span className="text-xs block mt-1" style={{ color: vibe.muted }}>
                      Bắt đầu ngay · Không cần thẻ ngân hàng
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-xs pt-2" style={{ color: vibe.muted }}>
                    {[
                      'Xếp lịch thông minh, Cứu Deadline 1 chạm & Đồng hồ ngày 24h',
                      'Phòng Ôn Thi AI từ PDF kèm Flashcard SM-2 (khách 2 lượt/ngày)',
                      'Phòng học chung 24/7 đa vibe (Cam/Mic bật khi cần) & Đảo Cây',
                      'Đồng bộ Cloud an toàn, xuất & khôi phục bản sao lưu JSON',
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: vibe.accent }}
                        />
                        <span style={{ color: vibe.text }}>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
                  className="w-full h-12 rounded-xl text-xs font-bold transition-[transform,opacity,background-color,border-color] hover:brightness-95"
                  style={{ backgroundColor: vibe.accent, color: vibe.accentFg }}
                >
                  Bắt đầu miễn phí ngay
                </button>
              </div>

              {/* Pro Coming Soon Card — No price or payment button */}
              <div
                data-testid="pricing-pro-coming-soon-card"
                className="p-6 sm:p-7 rounded-3xl border flex flex-col justify-between gap-6"
                style={{ backgroundColor: vibe.cardMuted, borderColor: vibe.border }}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-sm font-bold flex items-center gap-1.5">
                      <Crown className="w-4 h-4" style={{ color: vibe.warmAccent }} />
                      PathFlow Pro
                    </h3>
                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                      style={{
                        backgroundColor: vibe.accentSoft,
                        borderColor: vibe.border,
                        color: vibe.accent,
                      }}
                    >
                      Sắp ra mắt · Hiện miễn phí trải nghiệm
                    </span>
                  </div>
                  <div>
                    <span className="text-2xl font-bold tracking-tight">Sắp ra mắt</span>
                    <span className="text-xs block mt-1" style={{ color: vibe.muted }}>
                      Hiện chưa mở thanh toán — bạn có thể trải nghiệm miễn phí trọn bộ tính năng
                      đang mở.
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-xs pt-2">
                    {[
                      'Hạn mức lượt ôn thi AI từ PDF mở rộng cho mùa thi cao điểm',
                      'Không giới hạn số lượng lộ trình học & bộ ôn tập lưu trên Cloud',
                      'Bộ sưu tập giao diện, phụ kiện Đảo Cây & tùy biến nâng cao',
                      'Công bố rõ quyền lợi & chi phí trước khi ra mắt — không tự động trừ tiền',
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: vibe.warmAccent }}
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div
                  className="w-full h-12 rounded-xl border border-dashed text-xs font-semibold flex items-center justify-center px-4 text-center"
                  style={{
                    backgroundColor: vibe.card,
                    borderColor: vibe.border,
                    color: vibe.muted,
                  }}
                >
                  Sắp ra mắt · Hiện miễn phí trải nghiệm
                </div>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* =================================================================
            6. SMOOTH FAQ ACCORDION + FOREST NIGHT FINAL CTA BANNER
            ================================================================= */}
        <RevealSection
          className="py-16 px-4 sm:px-6 border-t"
          style={{ backgroundColor: vibe.sectionAlt, borderColor: vibe.border }}
        >
          <div className="max-w-3xl mx-auto space-y-12">
            <div className="space-y-2.5">
              <h2 className="text-xl sm:text-2xl font-bold text-center mb-5">Câu hỏi nhanh</h2>
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border overflow-hidden"
                    style={{ backgroundColor: vibe.card, borderColor: vibe.border }}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full min-h-[48px] px-5 py-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        style={{ color: isOpen ? vibe.accent : vibe.muted }}
                      />
                    </button>
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div
                          className="px-5 pb-4 text-xs sm:text-[13px] leading-relaxed"
                          style={{ color: vibe.muted }}
                        >
                          {item.a}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Final Deep Forest Night CTA Banner (#102119 / #162B21) */}
            <div
              className="relative overflow-hidden rounded-3xl border text-white p-8 sm:p-11 text-center space-y-4 shadow-2xl"
              style={{
                background: `linear-gradient(135deg, ${vibe.darkPanel} 0%, ${vibe.darkPanelAlt} 100%)`,
                borderColor: vibe.darkBorder,
              }}
            >
              <p className="relative text-xs font-semibold uppercase tracking-wider text-amber-300 inline-flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                Dùng mượt trên Web &amp; Điện thoại (PWA)
              </p>
              <h2 className="relative text-2xl sm:text-3xl font-bold tracking-tight">
                Sẵn sàng sắp lại cả tuần thật nhẹ nhàng?
              </h2>
              <p
                className="relative text-xs sm:text-sm max-w-lg mx-auto leading-relaxed"
                style={{ color: vibe.darkMuted }}
              >
                Vào trải nghiệm ngay không cần tạo tài khoản — giữ trọn thời gian học sâu, làm gọn
                và đi chơi cùng bạn bè.
              </p>
              <div className="relative pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => (onStartGuestWizard ? onStartGuestWizard() : onOpenAuth('register'))}
                  className="w-full sm:w-auto h-12 px-7 rounded-2xl text-sm font-bold shadow-lg transition-[transform,opacity,background-color,border-color] active:scale-[0.98] inline-flex items-center justify-center gap-2 hover:brightness-95"
                  style={{ backgroundColor: vibe.accent, color: vibe.accentFg }}
                >
                  <Zap className="w-4 h-4" />
                  <span>Trải nghiệm ngay miễn phí</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="w-full sm:w-auto h-12 px-6 rounded-2xl text-sm font-semibold border border-white/25 bg-white/[0.08] hover:bg-white/15 text-white transition-colors"
                >
                  Tạo tài khoản Cloud
                </button>
              </div>
            </div>
          </div>
        </RevealSection>
      </main>

      {/* Minimal Footer */}
      <footer
        className="py-7 px-4 sm:px-6 border-t text-xs"
        style={{ borderColor: vibe.border, color: vibe.muted }}
      >
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <PathFlowLogo size={22} />
            <span className="font-semibold" style={{ color: vibe.text }}>
              PathFlow AI
            </span>
            <span>· Học thông minh, làm hiệu quả, sống cân bằng.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {onOpenFeedback && (
              <button
                type="button"
                data-testid="landing-footer-feedback-btn"
                onClick={onOpenFeedback}
                className="min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-lg border font-semibold transition-colors hover:brightness-95"
                style={{
                  borderColor: vibe.border,
                  backgroundColor: vibe.card,
                  color: vibe.accent,
                }}
              >
                💬 Góp ý &amp; Báo lỗi
              </button>
            )}
            <a
              href="https://web.facebook.com/im.logn2202"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="landing-footer-fb-link"
              className="min-h-[44px] sm:min-h-0 inline-flex items-center font-medium hover:underline"
              style={{ color: vibe.text }}
            >
              Facebook hỗ trợ
            </a>
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('privacy')}
              className="min-h-[44px] sm:min-h-0 hover:underline"
            >
              Chính sách bảo mật
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('terms')}
              className="min-h-[44px] sm:min-h-0 hover:underline"
            >
              Điều khoản sử dụng
            </button>
            <button
              type="button"
              onClick={() => onOpenLegalPage?.('delete-account')}
              className="min-h-[44px] sm:min-h-0 hover:underline"
            >
              Xóa tài khoản
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[44px] sm:min-h-0 hover:underline"
            >
              Đăng nhập
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
