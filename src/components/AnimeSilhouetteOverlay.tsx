import React from 'react';

interface AnimeSilhouetteOverlayProps {
  themeId: string;
}

const ANIME_SILHOUETTE_IDS = new Set([
  'anime-leaf',
  'anime-cursed',
  'anime-scout',
  'anime-dragon',
  'anime-reaper',
]);

export function isAnimeSilhouetteTheme(themeId: string): boolean {
  return ANIME_SILHOUETTE_IDS.has(themeId);
}

/**
 * Copyright-clean original artistic vector silhouettes & emblems anchored at
 * bottom-right (`pointer-events-none`) so fans recognize the vibe in 1 second
 * without blocking clicks or obscuring readable content.
 */
export const AnimeSilhouetteOverlay: React.FC<AnimeSilhouetteOverlayProps> = ({ themeId }) => {
  if (!isAnimeSilhouetteTheme(themeId)) return null;

  return (
    <div
      aria-hidden="true"
      data-testid={`anime-silhouette-${themeId}`}
      className="pointer-events-none select-none fixed bottom-2 right-2 sm:bottom-4 sm:right-5 z-0 w-36 h-36 sm:w-52 sm:h-52 opacity-22 sm:opacity-30 transition-opacity duration-300"
    >
      {themeId === 'anime-leaf' && (
        /* Làng Lá: Ninja silhouette with fluttering headband ribbons + swirling blue chakra orb + autumn leaves */
        <svg viewBox="0 0 240 240" className="w-full h-full">
          <defs>
            <radialGradient id="leafOrb" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="45%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Swirling energy orb */}
          <circle cx="74" cy="142" r="34" fill="url(#leafOrb)" />
          <path
            d="M58 142 C58 130 88 128 88 142 C88 154 64 154 66 142"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Ninja silhouette & spiky hair */}
          <g fill="#7C2D12">
            <path d="M138 78 L128 60 L144 68 L152 50 L160 67 L176 58 L168 78 C172 90 166 104 152 106 C138 106 132 94 138 78 Z" />
            {/* Flowing headband ribbons */}
            <path
              d="M168 82 Q198 76 226 62 Q204 86 171 90 Z"
              fill="#D9531E"
            />
            <path
              d="M169 89 Q194 92 216 86 Q194 102 168 96 Z"
              fill="#D9531E"
            />
            {/* Cloaked agile stance */}
            <path d="M134 112 L170 112 L188 164 L198 228 L154 228 L148 184 L132 228 L96 228 L112 162 L88 148 L98 134 L124 140 Z" />
          </g>
          {/* Drifting leaf silhouettes */}
          <path d="M40 76 Q52 64 62 76 Q50 86 40 76 Z" fill="#15803D" />
          <path d="M192 128 Q204 118 214 130 Q202 138 192 128 Z" fill="#D9531E" />
        </svg>
      )}

      {themeId === 'anime-cursed' && (
        /* Chú Lực Đêm Sâu: Blindfolded silhouette + converging Blue & Red glowing rings */
        <svg viewBox="0 0 240 240" className="w-full h-full">
          <defs>
            <radialGradient id="cursedBlue" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="cursedRed" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Intersecting Blue & Red convergence spheres */}
          <circle cx="84" cy="96" r="40" fill="url(#cursedBlue)" />
          <circle cx="122" cy="96" r="40" fill="url(#cursedRed)" />
          <circle cx="84" cy="96" r="24" fill="none" stroke="#7DD3FC" strokeWidth="1.8" opacity="0.85" />
          <circle cx="122" cy="96" r="24" fill="none" stroke="#FDA4AF" strokeWidth="1.8" opacity="0.85" />
          <circle cx="103" cy="96" r="10" fill="#A855F7" opacity="0.9" />
          {/* Tall blindfolded sorcerer silhouette */}
          <g fill="#E2E8F0">
            <path d="M150 96 L142 74 L156 80 L164 64 L173 79 L188 70 L182 94 C184 108 176 118 164 118 C152 118 146 108 150 96 Z" />
            {/* Dark blindfold band */}
            <rect x="147" y="92" width="35" height="9" rx="3" fill="#0B0D18" />
            {/* High-collar coat silhouette */}
            <path d="M142 122 L186 122 L202 232 L126 232 Z" />
            {/* Raised hand pointing toward spheres */}
            <path d="M144 134 L112 120 L118 111 L150 124 Z" />
          </g>
        </svg>
      )}

      {themeId === 'anime-scout' && (
        /* Đôi Cánh Trinh Sát: Cloaked scout atop stone rampart + twin wings emblem */
        <svg viewBox="0 0 240 240" className="w-full h-full">
          {/* Twin wings emblem in sky */}
          <g fill="#2E5339" opacity="0.65">
            <path d="M116 66 C86 38 48 34 26 52 C48 56 68 68 84 88 C68 82 52 84 38 94 C62 96 86 104 108 118 Z" />
            <path d="M124 66 C154 38 192 34 214 52 C192 56 172 68 156 88 C172 82 188 84 202 94 C178 96 154 104 132 118 Z" />
          </g>
          {/* Cloaked scout standing on rampart */}
          <g fill="#2E5339">
            <circle cx="144" cy="116" r="12" />
            <path d="M132 130 L158 130 L178 184 L120 184 L128 154 L102 168 L112 142 Z" />
            {/* Wind-swept cape tail */}
            <path d="M132 132 Q102 136 74 152 Q104 158 130 150 Z" fill="#7C4A2D" />
          </g>
          {/* Tall fortress rampart wall */}
          <path
            d="M42 184 H228 V236 H42 Z M56 172 H82 V184 H56 Z M106 172 H132 V184 H106 Z M158 172 H184 V184 H158 Z M202 172 H224 V184 H202 Z"
            fill="#4A3B31"
          />
        </svg>
      )}

      {themeId === 'anime-dragon' && (
        /* Chiến Binh Rồng: Spiky-haired warrior silhouette + blazing golden-orange flame aura */
        <svg viewBox="0 0 240 240" className="w-full h-full">
          <defs>
            <radialGradient id="kiAura" cx="50%" cy="60%" r="52%">
              <stop offset="0%" stopColor="#FACC15" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#F97316" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Outer blazing flame aura */}
          <path
            d="M126 232 C76 220 56 172 78 134 C66 112 84 82 106 72 C110 42 132 24 142 18 C154 40 166 56 164 78 C188 86 202 118 188 144 C206 176 184 222 142 232 Z"
            fill="url(#kiAura)"
          />
          {/* Floating golden energy orbs */}
          <circle cx="64" cy="96" r="7" fill="#FACC15" />
          <circle cx="196" cy="82" r="5" fill="#F97316" />
          <circle cx="188" cy="148" r="6" fill="#FDE047" />
          {/* Warrior silhouette with iconic upright spiky hair */}
          <g fill="#F8FAFC">
            <path d="M114 96 L96 76 L112 78 L108 52 L124 66 L134 40 L144 66 L162 52 L156 78 L174 78 L156 98 C156 112 146 122 134 122 C122 122 114 112 114 96 Z" />
            <path d="M108 126 L160 126 L176 176 L164 232 L104 232 L92 176 Z" />
          </g>
        </svg>
      )}

      {themeId === 'anime-reaper' && (
        /* Mực Đêm Tử Thần: Flowing dark cloak + giant blade silhouette before silver full moon */
        <svg viewBox="0 0 240 240" className="w-full h-full">
          {/* Luminous silver moon backdrop */}
          <circle cx="136" cy="98" r="68" fill="#F8FAFC" opacity="0.72" />
          {/* Diagonal crimson/ice spirit slash */}
          <path
            d="M34 196 Q118 120 212 48"
            fill="none"
            stroke="#E11D48"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M42 204 Q124 130 216 62"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.75"
          />
          {/* Giant blade over shoulder + flowing haori cloak */}
          <g fill="#0A0A0F">
            <path d="M46 150 L182 54 L196 66 L70 166 Z" />
            <circle cx="128" cy="108" r="13" />
            <path d="M112 124 L148 124 L178 232 L82 232 L98 168 L74 194 L92 140 Z" />
          </g>
        </svg>
      )}
    </div>
  );
};
