import React, { useState } from 'react';
import { ThemeMascotId } from '../utils/themeEngine';

const MASCOT_QUOTES: Record<Exclude<ThemeMascotId, 'none'>, { name: string; quotes: string[] }> = {
  'mochi-cat': {
    name: 'Mèo Mochi',
    quotes: [
      'Meow~ Hôm nay học một chút rồi thưởng trà sữa nha ✨',
      'Bấm phiên 25p nhẹ nhàng để vào guồng trước nè 🐾',
      'Cậu làm tốt lắm rồi, đừng quên nghỉ mắt 5 phút nhé 🌸',
    ],
  },
  'matcha-fox': {
    name: 'Cáo Matcha',
    quotes: [
      'Hít thở sâu, giữ nhịp đều 90/20 là đỉnh nhất 🍵',
      'Từng bước nhỏ hôm nay sẽ tạo kỳ tích cuối kỳ 🌿',
      'Uống ngụm nước mát rồi tập trung tiếp cùng mình nha ✨',
    ],
  },
  'peach-bear': {
    name: 'Gấu Đào',
    quotes: [
      'Chào ngày mới! Một phiên Focus nữa là lên chuỗi ngay 🍑',
      'Mỗi ngày một chút, đều đặn là thắng rồi nè 💛',
      'Xong việc hôm nay là tha hồ đi chơi không áy náy 🎉',
    ],
  },
  'lofi-owl': {
    name: 'Cú Đêm Lo-Fi',
    quotes: [
      'Bật Piano & Tiếng Mưa lên — đêm nay mình cày cùng cậu 🎧',
      'Tập trung sâu 50p nữa thôi, cây hiếm đang chờ nở hoa 🌙',
      'Nhớ ngủ đủ giấc sau khi chốt xong mục tiêu hôm nay nhé ⭐',
    ],
  },
};

export const MascotAvatarSvg: React.FC<{ mascot: Exclude<ThemeMascotId, 'none'>; className?: string }> = ({
  mascot,
  className = 'w-11 h-11',
}) => {
  if (mascot === 'matcha-fox') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <circle cx="32" cy="34" r="22" fill="#d9f0df" />
        {/* Fox ears */}
        <path d="M16 26 L18 11 L29 21 Z" fill="#e07a3d" />
        <path d="M48 26 L46 11 L35 21 Z" fill="#e07a3d" />
        <path d="M18.5 23 L19.5 14.5 L26 21 Z" fill="#fde6d2" />
        <path d="M45.5 23 L44.5 14.5 L38 21 Z" fill="#fde6d2" />
        {/* Face */}
        <ellipse cx="32" cy="36" rx="18" ry="15" fill="#ea8a48" />
        <path d="M16 38 Q32 52 48 38 Q40 49 32 50 Q24 49 16 38 Z" fill="#fffaf2" />
        {/* Matcha leaf on head */}
        <ellipse cx="32" cy="20" rx="5" ry="2.8" transform="rotate(-15 32 20)" fill="#2f7a50" />
        {/* Eyes & nose */}
        <circle cx="25" cy="35" r="2.2" fill="#231915" />
        <circle cx="39" cy="35" r="2.2" fill="#231915" />
        <circle cx="25.7" cy="34.3" r="0.7" fill="#fff" />
        <circle cx="39.7" cy="34.3" r="0.7" fill="#fff" />
        <ellipse cx="32" cy="39" rx="2.4" ry="1.6" fill="#231915" />
        <circle cx="21" cy="39" r="2.3" fill="#f7a8a8" opacity="0.55" />
        <circle cx="43" cy="39" r="2.3" fill="#f7a8a8" opacity="0.55" />
      </svg>
    );
  }

  if (mascot === 'peach-bear') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <circle cx="32" cy="34" r="22" fill="#ffe5d9" />
        {/* Bear ears */}
        <circle cx="19" cy="21" r="7" fill="#d98c64" />
        <circle cx="45" cy="21" r="7" fill="#d98c64" />
        <circle cx="19" cy="21" r="3.8" fill="#fbd2bf" />
        <circle cx="45" cy="21" r="3.8" fill="#fbd2bf" />
        {/* Face */}
        <ellipse cx="32" cy="36" rx="18" ry="15.5" fill="#e59e77" />
        <ellipse cx="32" cy="40" rx="8.5" ry="6.5" fill="#fff5ee" />
        {/* Eyes & snout */}
        <circle cx="24.5" cy="33.5" r="2.2" fill="#2b1b14" />
        <circle cx="39.5" cy="33.5" r="2.2" fill="#2b1b14" />
        <circle cx="25.2" cy="32.8" r="0.7" fill="#fff" />
        <circle cx="40.2" cy="32.8" r="0.7" fill="#fff" />
        <ellipse cx="32" cy="38.2" rx="2.6" ry="1.8" fill="#4a2c1e" />
        <path d="M29.5 41.2 Q32 43.2 34.5 41.2" stroke="#4a2c1e" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="20.5" cy="38.5" r="2.6" fill="#ff8f8f" opacity="0.55" />
        <circle cx="43.5" cy="38.5" r="2.6" fill="#ff8f8f" opacity="0.55" />
      </svg>
    );
  }

  if (mascot === 'lofi-owl') {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
        <circle cx="32" cy="34" r="22" fill="#241c38" />
        {/* Headphones band */}
        <path d="M14 34 A18 18 0 0 1 50 34" stroke="#a78bfa" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="11" y="30" width="5" height="11" rx="2.5" fill="#c084fc" />
        <rect x="48" y="30" width="5" height="11" rx="2.5" fill="#c084fc" />
        {/* Owl body */}
        <ellipse cx="32" cy="37" rx="16" ry="15" fill="#6d597a" />
        <circle cx="25.5" cy="34" r="6" fill="#f8edeb" />
        <circle cx="38.5" cy="34" r="6" fill="#f8edeb" />
        <circle cx="25.5" cy="34" r="2.7" fill="#1e1b2e" />
        <circle cx="38.5" cy="34" r="2.7" fill="#1e1b2e" />
        <circle cx="26.5" cy="33" r="0.9" fill="#fff" />
        <circle cx="39.5" cy="33" r="0.9" fill="#fff" />
        <polygon points="32,37 29,41 35,41" fill="#fbbf24" />
      </svg>
    );
  }

  // Default: mochi-cat
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="34" r="22" fill="#fce7f3" />
      {/* Cat ears */}
      <path d="M16 28 L18 13 L29 22 Z" fill="#fffaf8" stroke="#e2cbd5" strokeWidth="1.5" />
      <path d="M48 28 L46 13 L35 22 Z" fill="#fffaf8" stroke="#e2cbd5" strokeWidth="1.5" />
      <path d="M19 24 L20 16.5 L26 22 Z" fill="#f9a8d4" />
      <path d="M45 24 L44 16.5 L38 22 Z" fill="#f9a8d4" />
      {/* Chubby mochi face */}
      <ellipse cx="32" cy="36" rx="18" ry="14.5" fill="#fffaf8" stroke="#e2cbd5" strokeWidth="1.5" />
      <circle cx="24.5" cy="34.5" r="2.2" fill="#2d2028" />
      <circle cx="39.5" cy="34.5" r="2.2" fill="#2d2028" />
      <circle cx="25.2" cy="33.8" r="0.7" fill="#fff" />
      <circle cx="40.2" cy="33.8" r="0.7" fill="#fff" />
      <path d="M29.5 38.5 Q32 40.5 34.5 38.5" stroke="#db4b84" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="20.5" cy="38.5" r="2.8" fill="#f472b6" opacity="0.45" />
      <circle cx="43.5" cy="38.5" r="2.8" fill="#f472b6" opacity="0.45" />
    </svg>
  );
};

export const ThemeMascotCompanion: React.FC<{ mascot: ThemeMascotId }> = ({ mascot }) => {
  const [quoteIdx, setQuoteIdx] = useState(0);
  if (mascot === 'none') return null;

  const meta = MASCOT_QUOTES[mascot];
  const quote = meta.quotes[quoteIdx % meta.quotes.length];

  return (
    <button
      type="button"
      onClick={() => setQuoteIdx((i) => i + 1)}
      title={`Bấm để ${meta.name} động viên câu mới`}
      className="group inline-flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/80 bg-white/85 dark:bg-zinc-900/80 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-[transform,opacity,background-color,border-color] text-left shadow-2xs max-w-full"
    >
      <div className="shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105">
        <MascotAvatarSvg mascot={mascot} className="w-9 h-9" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300 leading-none">
          {meta.name}
        </p>
        <p className="text-[11px] font-medium text-zinc-700 dark:text-zinc-200 leading-snug mt-1">
          {quote}
        </p>
      </div>
    </button>
  );
};
