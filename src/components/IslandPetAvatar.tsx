import React from 'react';
import type { IslandPetId } from '../utils/focusGarden';

/**
 * Pure SVG vector shapes for the 3 Island Pets (shared 1:1 between Tree Island & Today screen).
 * Coordinates are centered around (0, -4) within a ~24x22 box.
 */
export const IslandPetShapes: React.FC<{ petId: IslandPetId; animate?: boolean }> = ({
  petId,
  animate = true,
}) => {
  return (
    <g>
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
        </g>
      )}
    </g>
  );
};

export const IslandPetAvatar: React.FC<{
  petId: IslandPetId;
  size?: number;
  animate?: boolean;
  className?: string;
}> = ({ petId, size = 34, animate = true, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="-14 -16 28 24"
    aria-hidden="true"
    className={className}
  >
    <IslandPetShapes petId={petId} animate={animate} />
  </svg>
);
