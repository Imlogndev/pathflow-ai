import React from 'react';
import type { IslandPetId } from '../utils/focusGarden';
import type { PetGrowthStage } from '../data/petQuotes';

/**
 * Pure SVG vector shapes for the 3 Island Pets (shared 1:1 between Tree Island & Today screen).
 * Supports 3 visual growth stages:
 *  - Stage 1 (Bé con): compact cute baby scale
 *  - Stage 2 (Đang lớn): full scale + species accessory (scarf / twin leaf / glasses)
 *  - Stage 3 (Trưởng thành): radiant soft aura + crown/star accent + adult scale
 */
export const IslandPetShapes: React.FC<{
  petId: IslandPetId;
  stage?: PetGrowthStage;
  animate?: boolean;
}> = ({ petId, stage = 1, animate = true }) => {
  const scale = stage === 1 ? 0.88 : stage === 2 ? 1.0 : 1.08;
  return (
    <g transform={`scale(${scale})`}>
      {/* Stage 3 soft golden aura */}
      {stage === 3 && (
        <circle cx="0" cy="-4" r="11.5" fill="rgba(250, 204, 21, 0.16)" stroke="rgba(250, 204, 21, 0.45)" strokeWidth="0.7" />
      )}
      <ellipse cx="0" cy="4" rx="9" ry="3" fill="rgba(15,23,42,0.18)" />
      {petId === 'lofi-cat' && (
        <g style={animate ? { animation: 'garden-float 3.8s ease-in-out infinite' } : undefined}>
          <ellipse cx="0" cy="-3" rx="8" ry="6" fill="#fb923c" />
          <polygon points="-6,-7 -5,-13 -1,-8" fill="#f97316" />
          <polygon points="6,-7 5,-13 1,-8" fill="#f97316" />
          <circle cx="-2.5" cy="-4" r="1.15" fill="#1e1b18" />
          <circle cx="2.5" cy="-4" r="1.15" fill="#1e1b18" />
          <path
            d="M 7 -2 Q 12 -6 10 -10"
            stroke="#f97316"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          {/* Stage 2+ cozy scarf */}
          {stage >= 2 && (
            <>
              <rect x="-5.5" y="0.2" width="11" height="2.4" rx="1.2" fill="#ef4444" />
              <path d="M 3 1.6 L 5.2 4.5 L 2.2 4.3 Z" fill="#dc2626" />
            </>
          )}
          {/* Stage 3 mini crown */}
          {stage === 3 && (
            <polygon points="-3.2,-9.5 -2,-12.8 0,-10.8 2,-12.8 3.2,-9.5" fill="#facc15" stroke="#ca8a04" strokeWidth="0.4" />
          )}
        </g>
      )}
      {petId === 'matcha-fox' && (
        <g style={animate ? { animation: 'garden-float 4.2s ease-in-out 400ms infinite' } : undefined}>
          <ellipse cx="0" cy="-3" rx="8.5" ry="5.5" fill="#ea8a48" />
          <polygon points="-6,-6 -7,-13 -1,-8" fill="#ea580c" />
          <polygon points="6,-6 7,-13 1,-8" fill="#ea580c" />
          <ellipse cx="0" cy="-1" rx="4.5" ry="2.8" fill="#fff7ed" />
          <circle cx="-2.5" cy="-4" r="1.15" fill="#1e1b18" />
          <circle cx="2.5" cy="-4" r="1.15" fill="#1e1b18" />
          <ellipse cx="0" cy="-10" rx="3" ry="1.6" fill="#22c55e" />
          {/* Stage 2+ twin matcha leaf */}
          {stage >= 2 && (
            <ellipse cx="3.2" cy="-10.8" rx="2.4" ry="1.3" transform="rotate(-24 3.2 -10.8)" fill="#16a34a" />
          )}
          {/* Stage 3 golden blossom */}
          {stage === 3 && (
            <circle cx="-3" cy="-10.5" r="1.8" fill="#fde047" stroke="#eab308" strokeWidth="0.4" />
          )}
        </g>
      )}
      {petId === 'night-owl' && (
        <g style={animate ? { animation: 'garden-float 3.5s ease-in-out 700ms infinite' } : undefined}>
          <ellipse cx="0" cy="-5" rx="7" ry="8" fill="#6366f1" />
          <circle cx="-2.6" cy="-7" r="2.4" fill="#fef9c3" />
          <circle cx="2.6" cy="-7" r="2.4" fill="#fef9c3" />
          <circle cx="-2.6" cy="-7" r="1" fill="#1e1b4b" />
          <circle cx="2.6" cy="-7" r="1" fill="#1e1b4b" />
          <polygon points="0,-5 -1.8,-3 1.8,-3" fill="#facc15" />
          {/* Stage 2+ scholarly glasses */}
          {stage >= 2 && (
            <g stroke="#e0e7ff" strokeWidth="0.7" fill="none">
              <circle cx="-2.6" cy="-7" r="2.7" />
              <circle cx="2.6" cy="-7" r="2.7" />
              <line x1="-0.1" y1="-7" x2="0.1" y2="-7" />
            </g>
          )}
          {/* Stage 3 graduation cap / star */}
          {stage === 3 && (
            <polygon points="0,-15.5 4.8,-13.4 0,-11.5 -4.8,-13.4" fill="#facc15" stroke="#ca8a04" strokeWidth="0.4" />
          )}
        </g>
      )}
    </g>
  );
};

export const IslandPetAvatar: React.FC<{
  petId: IslandPetId;
  stage?: PetGrowthStage;
  size?: number;
  animate?: boolean;
  className?: string;
}> = ({ petId, stage = 1, size = 34, animate = true, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="-14 -16 28 24"
    aria-hidden="true"
    className={className}
  >
    <IslandPetShapes petId={petId} stage={stage} animate={animate} />
  </svg>
);
