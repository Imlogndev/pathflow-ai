import React, { useId } from 'react';

interface PathFlowLogoProps {
  size?: number;
  withContainer?: boolean;
  className?: string;
}

export const PATHFLOW_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="pf-bg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#141E33"/>
      <stop offset="100%" stop-color="#0B1220"/>
    </linearGradient>
    <linearGradient id="pf-rim" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#64748B" stop-opacity="0.55"/>
      <stop offset="50%" stop-color="#334155" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#1E293B" stop-opacity="0.5"/>
    </linearGradient>
    <linearGradient id="pf-ribbon" x1="18" y1="50" x2="48" y2="14" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6366F1"/>
      <stop offset="52%" stop-color="#14B8A6"/>
      <stop offset="100%" stop-color="#10B981"/>
    </linearGradient>
    <linearGradient id="pf-stem" x1="20" y1="50" x2="28" y2="20" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6366F1"/>
      <stop offset="100%" stop-color="#38BDF8"/>
    </linearGradient>
    <linearGradient id="pf-leaf" x1="38" y1="26" x2="50" y2="12" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#14B8A6"/>
      <stop offset="100%" stop-color="#10B981"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#pf-bg)" stroke="url(#pf-rim)" stroke-width="1.5"/>
  <path d="M25.5 34.5 H33.5 C39.5 34.5 43.5 30.8 43.5 25.8 C43.5 20.6 39.2 17 33.2 17 C26.6 17 21.5 21.6 21.5 28.2 V47.5 C21.5 48.6 22.3 49.4 23.4 49.3 C25.9 49 27.5 47 27.5 44.2 V28.5 C27.5 25.1 30 22.6 33.2 22.6 C36.2 22.6 38.2 24.4 38.2 26.8 C38.2 29.2 36.2 30.8 33.2 30.8 H25.5 Z" fill="url(#pf-ribbon)"/>
  <path d="M21.5 28.2 C21.5 22.8 25 18.6 30.2 17.4 C26.2 19.6 25.5 23.6 25.5 28.5 V44.5 C25.5 47 24.2 48.8 22.4 49.2 C21.8 48.9 21.5 48.2 21.5 47.4 Z" fill="url(#pf-stem)" opacity="0.9"/>
  <path d="M39.2 23.8 C38.8 18.2 42.6 13.5 49.2 13 C49.4 19.8 45.6 24.2 39.2 23.8 Z" fill="url(#pf-leaf)"/>
  <path d="M39.5 23.4 C41.6 20 44.6 17 48.2 14.3" stroke="#A7F3D0" stroke-width="1.1" stroke-linecap="round" opacity="0.65"/>
</svg>`;

export const PathFlowLogo: React.FC<PathFlowLogoProps> = ({
  size = 32,
  withContainer = true,
  className = '',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bgId = `pf-bg-${uid}`;
  const rimId = `pf-rim-${uid}`;
  const ribbonId = `pf-rib-${uid}`;
  const stemId = `pf-stm-${uid}`;
  const leafId = `pf-lf-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="PathFlow AI"
      role="img"
    >
      <defs>
        <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#141E33" />
          <stop offset="100%" stopColor="#0B1220" />
        </linearGradient>
        <linearGradient id={rimId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.55" />
          <stop offset="50%" stopColor="#334155" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#1E293B" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id={ribbonId} x1="18" y1="50" x2="48" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="52%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id={stemId} x1="20" y1="50" x2="28" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id={leafId} x1="38" y1="26" x2="50" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      {withContainer && (
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill={`url(#${bgId})`}
          stroke={`url(#${rimId})`}
          strokeWidth="1.6"
        />
      )}

      {/* Flowing geometric "P" path ribbon */}
      <path
        d="M25.5 34.5 H33.5 C39.5 34.5 43.5 30.8 43.5 25.8 C43.5 20.6 39.2 17 33.2 17 C26.6 17 21.5 21.6 21.5 28.2 V47.5 C21.5 48.6 22.3 49.4 23.4 49.3 C25.9 49 27.5 47 27.5 44.2 V28.5 C27.5 25.1 30 22.6 33.2 22.6 C36.2 22.6 38.2 24.4 38.2 26.8 C38.2 29.2 36.2 30.8 33.2 30.8 H25.5 Z"
        fill={`url(#${ribbonId})`}
      />

      {/* Inner dimensional ribbon fold */}
      <path
        d="M21.5 28.2 C21.5 22.8 25 18.6 30.2 17.4 C26.2 19.6 25.5 23.6 25.5 28.5 V44.5 C25.5 47 24.2 48.8 22.4 49.2 C21.8 48.9 21.5 48.2 21.5 47.4 Z"
        fill={`url(#${stemId})`}
        opacity="0.92"
      />

      {/* Sprouting emerald leaf */}
      <path
        d="M39.2 23.8 C38.8 18.2 42.6 13.5 49.2 13 C49.4 19.8 45.6 24.2 39.2 23.8 Z"
        fill={`url(#${leafId})`}
      />
      <path
        d="M39.5 23.4 C41.6 20 44.6 17 48.2 14.3"
        stroke="#A7F3D0"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
};
