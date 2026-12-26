import React from 'react';
import type { StudyRoomThemeId } from '../utils/studyRooms247';

interface StudyRoomBackdropSvgProps {
  themeId: StudyRoomThemeId;
  phase?: 'focus' | 'break';
  className?: string;
}

/**
 * 100% original inline SVG atmospheric backdrops for the 4 quiet 24/7 Study Rooms.
 * Zero external image dependencies, crisp on Retina displays, respects prefers-reduced-motion.
 */
export const StudyRoomBackdropSvg: React.FC<StudyRoomBackdropSvgProps> = ({
  themeId,
  phase = 'focus',
  className = '',
}) => {
  const isBreak = phase === 'break';

  if (themeId === 'rain-cafe') {
    return (
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={className}
      >
        <defs>
          <linearGradient id="rc-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isBreak ? '#1e293b' : '#0f172a'} />
            <stop offset="60%" stopColor={isBreak ? '#312e81' : '#1e1b4b'} />
            <stop offset="100%" stopColor="#1c1917" />
          </linearGradient>
          <radialGradient id="rc-lamp" cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="640" height="360" fill="url(#rc-sky)" />
        {/* Distant city bokeh lights through rain window */}
        <circle cx="110" cy="185" r="18" fill="#38bdf8" opacity="0.18" />
        <circle cx="170" cy="210" r="12" fill="#f59e0b" opacity="0.24" />
        <circle cx="290" cy="170" r="22" fill="#818cf8" opacity="0.16" />
        <circle cx="470" cy="195" r="16" fill="#fb923c" opacity="0.22" />
        <circle cx="535" cy="160" r="20" fill="#2dd4bf" opacity="0.16" />
        {/* Soft slanted raindrops */}
        <g stroke="#bae6fd" strokeWidth="1.5" strokeLinecap="round" opacity="0.32">
          <line x1="78" y1="24" x2="64" y2="70" />
          <line x1="152" y1="52" x2="138" y2="98" />
          <line x1="230" y1="18" x2="216" y2="66" />
          <line x1="342" y1="40" x2="328" y2="88" />
          <line x1="436" y1="22" x2="422" y2="72" />
          <line x1="518" y1="54" x2="504" y2="104" />
          <line x1="590" y1="30" x2="576" y2="78" />
          <line x1="114" y1="118" x2="100" y2="162" />
          <line x1="274" y1="108" x2="260" y2="154" />
          <line x1="484" y1="116" x2="470" y2="160" />
        </g>
        {/* Cafe window mullions */}
        <rect x="0" y="0" width="640" height="16" fill="#18120e" opacity="0.85" />
        <rect x="210" y="0" width="10" height="260" fill="#18120e" opacity="0.7" />
        <rect x="424" y="0" width="10" height="260" fill="#18120e" opacity="0.7" />
        {/* Warm hanging cafe lamp glow */}
        <circle cx="320" cy="120" r="165" fill="url(#rc-lamp)" />
        <line x1="320" y1="0" x2="320" y2="48" stroke="#44403c" strokeWidth="2.5" />
        <path d="M 294 64 Q 320 42 346 64 Z" fill="#292524" stroke="#f59e0b" strokeOpacity="0.45" />
        <ellipse cx="320" cy="65" rx="18" ry="4" fill="#fde68a" opacity="0.85" />
        {/* Wooden cafe counter & steaming mug silhouette */}
        <rect x="0" y="256" width="640" height="104" fill="#1c1410" />
        <rect x="0" y="256" width="640" height="5" fill="#78350f" opacity="0.55" />
        <rect x="526" y="226" width="28" height="30" rx="5" fill="#fef3c7" opacity="0.88" />
        <path d="M 554 233 Q 565 233 565 241 Q 565 249 554 249" fill="none" stroke="#fef3c7" strokeWidth="3" opacity="0.85" />
        <path d="M 535 218 Q 539 208 534 198" fill="none" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
        <path d="M 545 216 Q 549 206 544 196" fill="none" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
      </svg>
    );
  }

  if (themeId === 'night-library') {
    return (
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={className}
      >
        <defs>
          <linearGradient id="nl-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#071318" />
            <stop offset="65%" stopColor={isBreak ? '#0f2933' : '#0b1d24'} />
            <stop offset="100%" stopColor="#091114" />
          </linearGradient>
          <radialGradient id="nl-greenlamp" cx="50%" cy="62%" r="52%">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.36" />
            <stop offset="55%" stopColor="#10b981" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="640" height="360" fill="url(#nl-bg)" />
        {/* Arched night window with crescent moon & stars */}
        <path d="M 245 245 L 245 105 A 75 75 0 0 1 395 105 L 395 245 Z" fill="#0f172a" stroke="#1e293b" strokeWidth="6" />
        <circle cx="348" cy="86" r="14" fill="#fef08a" opacity="0.88" />
        <circle cx="354" cy="82" r="12" fill="#0f172a" />
        <g fill="#e2e8f0" opacity="0.65">
          <circle cx="282" cy="76" r="1.5" />
          <circle cx="305" cy="112" r="1.2" />
          <circle cx="368" cy="126" r="1.4" />
          <circle cx="274" cy="138" r="1" />
        </g>
        {/* Left & Right wooden bookshelves */}
        <g fill="#162229" stroke="#1e2f38" strokeWidth="1.5">
          <rect x="20" y="34" width="185" height="222" rx="6" />
          <rect x="435" y="34" width="185" height="222" rx="6" />
        </g>
        {/* Minimal stylized book spines */}
        <g opacity="0.65">
          <rect x="34" y="54" width="14" height="44" rx="2" fill="#334155" />
          <rect x="52" y="60" width="12" height="38" rx="2" fill="#0f766e" />
          <rect x="68" y="50" width="16" height="48" rx="2" fill="#4338ca" />
          <rect x="88" y="58" width="13" height="40" rx="2" fill="#92400e" />
          <rect x="112" y="54" width="15" height="44" rx="2" fill="#1e3a5f" />
          <rect x="452" y="56" width="15" height="42" rx="2" fill="#0f766e" />
          <rect x="472" y="48" width="14" height="50" rx="2" fill="#334155" />
          <rect x="492" y="60" width="16" height="38" rx="2" fill="#7c2d12" />
          <rect x="514" y="52" width="13" height="46" rx="2" fill="#3730a3" />
          <rect x="38" y="130" width="16" height="42" rx="2" fill="#475569" />
          <rect x="58" y="124" width="14" height="48" rx="2" fill="#115e59" />
          <rect x="456" y="128" width="14" height="44" rx="2" fill="#1e293b" />
          <rect x="476" y="122" width="16" height="50" rx="2" fill="#065f46" />
        </g>
        {/* Banker's emerald desk lamp glow */}
        <circle cx="320" cy="215" r="180" fill="url(#nl-greenlamp)" />
        <rect x="0" y="254" width="640" height="106" fill="#12181c" />
        <rect x="0" y="254" width="640" height="4" fill="#10b981" opacity="0.32" />
        {/* Banker's lamp silhouette on right desk */}
        <rect x="518" y="246" width="44" height="8" rx="3" fill="#b45309" opacity="0.85" />
        <rect x="537" y="206" width="6" height="40" fill="#d97706" opacity="0.8" />
        <path d="M 510 208 Q 540 186 570 208 Z" fill="#10b981" stroke="#6ee7b7" strokeWidth="1.2" />
      </svg>
    );
  }

  if (themeId === 'ocean-morning') {
    return (
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={className}
      >
        <defs>
          <linearGradient id="om-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isBreak ? '#0c4a6e' : '#082f49'} />
            <stop offset="48%" stopColor="#0369a1" />
            <stop offset="76%" stopColor="#38bdf8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="om-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0e7490" />
            <stop offset="100%" stopColor="#082f49" />
          </linearGradient>
        </defs>
        <rect width="640" height="220" fill="url(#om-sky)" />
        {/* Rising morning sun & soft halo */}
        <circle cx="320" cy="196" r="76" fill="#fef08a" opacity="0.16" />
        <circle cx="320" cy="196" r="38" fill="#fef3c7" opacity="0.82" />
        {/* Soft coastal clouds */}
        <g fill="#e0f2fe" opacity="0.22">
          <ellipse cx="140" cy="86" rx="68" ry="14" />
          <ellipse cx="508" cy="108" rx="76" ry="16" />
        </g>
        {/* Ocean horizon & shimmering sunlight */}
        <rect x="0" y="206" width="640" height="154" fill="url(#om-sea)" />
        <g stroke="#fde68a" strokeLinecap="round" opacity="0.5">
          <line x1="274" y1="222" x2="366" y2="222" strokeWidth="3" />
          <line x1="286" y1="238" x2="354" y2="238" strokeWidth="2.5" />
          <line x1="296" y1="254" x2="344" y2="254" strokeWidth="2" />
          <line x1="306" y1="270" x2="334" y2="270" strokeWidth="1.5" />
        </g>
        {/* Gentle rolling wave curves */}
        <path d="M 0 246 Q 160 236 320 246 T 640 246" fill="none" stroke="#7dd3fc" strokeWidth="1.8" opacity="0.3" />
        <path d="M 0 284 Q 160 274 320 284 T 640 284" fill="none" stroke="#bae6fd" strokeWidth="1.6" opacity="0.24" />
        {/* Minimal balcony deck foreground */}
        <rect x="0" y="314" width="640" height="46" fill="#0f172a" opacity="0.82" />
        <rect x="0" y="312" width="640" height="4" fill="#38bdf8" opacity="0.35" />
      </svg>
    );
  }

  if (themeId === 'midnight-genz') {
    return (
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={className}
      >
        <defs>
          <linearGradient id="mg-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#09071a" />
            <stop offset="55%" stopColor={isBreak ? '#2e1065' : '#1e103d'} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <radialGradient id="mg-neon" cx="72%" cy="32%" r="52%">
            <stop offset="0%" stopColor="#e879f9" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="640" height="360" fill="url(#mg-sky)" />
        <rect width="640" height="360" fill="url(#mg-neon)" />
        {/* Stylized cyberpunk city skyline */}
        <g fill="#120d26" opacity="0.9">
          <rect x="28" y="136" width="54" height="142" rx="3" />
          <rect x="92" y="102" width="66" height="176" rx="3" />
          <rect x="172" y="152" width="48" height="126" rx="3" />
          <rect x="420" y="114" width="62" height="164" rx="3" />
          <rect x="494" y="142" width="52" height="136" rx="3" />
          <rect x="556" y="96" width="60" height="182" rx="3" />
        </g>
        {/* Glowing neon window dots */}
        <g fill="#38bdf8" opacity="0.45">
          <rect x="44" y="156" width="8" height="6" rx="1" />
          <rect x="60" y="178" width="8" height="6" rx="1" />
          <rect x="110" y="128" width="10" height="6" rx="1" />
          <rect x="132" y="150" width="10" height="6" rx="1" />
          <rect x="438" y="138" width="10" height="6" rx="1" />
          <rect x="574" y="124" width="10" height="6" rx="1" />
        </g>
        <g fill="#e879f9" opacity="0.45">
          <rect x="110" y="168" width="10" height="6" rx="1" />
          <rect x="188" y="176" width="8" height="6" rx="1" />
          <rect x="456" y="164" width="8" height="6" rx="1" />
          <rect x="512" y="166" width="10" height="6" rx="1" />
        </g>
        {/* Desk LED strip foreground */}
        <rect x="0" y="274" width="640" height="86" fill="#0b0914" />
        <rect x="0" y="272" width="640" height="4" fill="#c084fc" opacity="0.65" />
      </svg>
    );
  }

  if (themeId === 'zen-moon') {
    return (
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={className}
      >
        <defs>
          <linearGradient id="zm-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b1020" />
            <stop offset="65%" stopColor={isBreak ? '#1e293b' : '#141c2f'} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <radialGradient id="zm-moon" cx="50%" cy="34%" r="36%">
            <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.4" />
            <stop offset="60%" stopColor="#fde68a" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="640" height="360" fill="url(#zm-sky)" />
        <rect width="640" height="360" fill="url(#zm-moon)" />
        {/* Full moon */}
        <circle cx="320" cy="118" r="46" fill="#fef3c7" opacity="0.88" />
        {/* Ink-wash distant mountains */}
        <path d="M 0 250 Q 150 185 320 235 T 640 218 L 640 360 L 0 360 Z" fill="#1e293b" opacity="0.65" />
        <path d="M 0 282 Q 210 245 430 278 T 640 266 L 640 360 L 0 360 Z" fill="#0f172a" opacity="0.92" />
        {/* Minimal bamboo silhouettes on edges */}
        <g stroke="#090d16" strokeWidth="6" strokeLinecap="round" opacity="0.85">
          <line x1="66" y1="360" x2="82" y2="72" />
          <line x1="106" y1="360" x2="96" y2="110" />
          <line x1="564" y1="360" x2="548" y2="86" />
          <line x1="598" y1="360" x2="588" y2="128" />
        </g>
        <g fill="#090d16" opacity="0.8">
          <ellipse cx="102" cy="118" rx="18" ry="4" transform="rotate(-22 102 118)" />
          <ellipse cx="64" cy="158" rx="16" ry="4" transform="rotate(18 64 158)" />
          <ellipse cx="534" cy="134" rx="18" ry="4" transform="rotate(20 534 134)" />
          <ellipse cx="574" cy="176" rx="16" ry="4" transform="rotate(-16 574 176)" />
        </g>
      </svg>
    );
  }

  // 'snow-cabin'
  return (
    <svg
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="58%" stopColor={isBreak ? '#312e81' : '#1e293b'} />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <radialGradient id="sc-hearth" cx="12%" cy="88%" r="48%">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.42" />
          <stop offset="60%" stopColor="#f97316" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="360" fill="url(#sc-sky)" />
      {/* Snowy hills */}
      <path d="M 0 250 Q 170 205 340 242 T 640 225 L 640 360 L 0 360 Z" fill="#cbd5e1" opacity="0.22" />
      <path d="M 0 272 Q 210 232 420 264 T 640 256 L 640 360 L 0 360 Z" fill="#e2e8f0" opacity="0.28" />
      {/* Pine tree silhouettes */}
      <g fill="#0f172a" opacity="0.72">
        <polygon points="96,178 72,248 120,248" />
        <polygon points="142,196 122,252 162,252" />
        <polygon points="500,174 474,248 526,248" />
        <polygon points="552,192 532,250 572,250" />
      </g>
      {/* Gentle snowflakes */}
      <g fill="#f8fafc" opacity="0.7">
        <circle cx="84" cy="54" r="2.2" />
        <circle cx="168" cy="96" r="1.8" />
        <circle cx="246" cy="48" r="2.4" />
        <circle cx="326" cy="112" r="2" />
        <circle cx="412" cy="64" r="2.5" />
        <circle cx="486" cy="104" r="1.8" />
        <circle cx="574" cy="58" r="2.2" />
        <circle cx="122" cy="146" r="1.6" />
        <circle cx="364" cy="158" r="1.7" />
        <circle cx="534" cy="144" r="2" />
      </g>
      {/* Cabin wooden window frame + warm hearth glow */}
      <rect x="0" y="0" width="640" height="360" fill="url(#sc-hearth)" />
      <rect x="0" y="0" width="640" height="16" fill="#271c19" opacity="0.82" />
      <rect x="0" y="274" width="640" height="86" fill="#1e1512" opacity="0.92" />
      <rect x="0" y="274" width="640" height="5" fill="#9a3412" opacity="0.45" />
    </svg>
  );
};
