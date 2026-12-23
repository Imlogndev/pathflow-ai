import React, { useId } from 'react';
import {
  FreeformStickerKind,
  FreeformTreeDesign,
  resolveTreeGrowthVisuals,
  sanitizeFreeformDesign,
} from '../utils/freeformTree';
import { CustomTreeBaseId, CustomTreeTopperId } from '../utils/treeCustomizer';

interface FreeformTreeSvgProps {
  design?: Partial<FreeformTreeDesign> | null;
  topperId?: CustomTreeTopperId;
  baseId?: CustomTreeBaseId;
  glowIntensity?: number;
  growthPercent?: number;
  className?: string;
  interactive?: boolean;
  onCanvasPlace?: (x: number, y: number) => void;
}

const StickerSvg: React.FC<{ kind: FreeformStickerKind; x: number; y: number; scale: number }> = ({
  kind,
  x,
  y,
  scale,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`} className="pointer-events-none">
    {kind === 'lantern' && (
      <g>
        <line x1="0" y1="-10" x2="0" y2="-5" stroke="#fcd34d" strokeWidth="1.5" />
        <ellipse cx="0" cy="1" rx="6.5" ry="7.5" fill="#ef4444" stroke="#fde047" strokeWidth="1.2" />
        <ellipse cx="0" cy="1" rx="3" ry="6" fill="#fb923c" opacity="0.65" />
        <rect x="-3" y="-6.5" width="6" height="2" rx="1" fill="#fde047" />
        <rect x="-2.5" y="7.5" width="5" height="2" rx="1" fill="#fde047" />
        <line x1="0" y1="9.5" x2="0" y2="13" stroke="#fcd34d" strokeWidth="1.4" />
      </g>
    )}
    {kind === 'blossom' && (
      <g>
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-5"
            rx="3.4"
            ry="5"
            fill="#fbcfe8"
            stroke="#f472b6"
            strokeWidth="0.8"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="2.6" fill="#fde047" />
      </g>
    )}
    {kind === 'star' && (
      <polygon
        points="0,-9 2.6,-3 9,-2.4 4.2,1.8 5.6,8 0,4.8 -5.6,8 -4.2,1.8 -9,-2.4 -2.6,-3"
        fill="#fde047"
        stroke="#fffbeb"
        strokeWidth="0.9"
      />
    )}
    {kind === 'bow' && (
      <g>
        <ellipse cx="-5.5" cy="0" rx="5.5" ry="3.8" fill="#fb7185" transform="rotate(-14 -5.5 0)" />
        <ellipse cx="5.5" cy="0" rx="5.5" ry="3.8" fill="#fb7185" transform="rotate(14 5.5 0)" />
        <circle cx="0" cy="0" r="2.6" fill="#ffe4e6" />
        <path d="M-1 2 L-4.5 9 M1 2 L4.5 9" stroke="#f43f5e" strokeWidth="2" strokeLinecap="round" />
      </g>
    )}
    {kind === 'mushroom' && (
      <g>
        <rect x="-2.8" y="0" width="5.6" height="7" rx="2.2" fill="#fef3c7" />
        <path d="M-8 1 Q0 -9 8 1 Z" fill="#f43f5e" />
        <circle cx="-3" cy="-2.5" r="1.4" fill="#fff" />
        <circle cx="2.5" cy="-3.5" r="1.5" fill="#fff" />
      </g>
    )}
    {kind === 'butterfly' && (
      <g>
        <ellipse cx="-5" cy="-2.5" rx="5.2" ry="4" fill="#38bdf8" opacity="0.9" transform="rotate(-22 -5 -2.5)" />
        <ellipse cx="5" cy="-2.5" rx="5.2" ry="4" fill="#38bdf8" opacity="0.9" transform="rotate(22 5 -2.5)" />
        <ellipse cx="-4" cy="3.5" rx="3.5" ry="2.8" fill="#a78bfa" opacity="0.9" />
        <ellipse cx="4" cy="3.5" rx="3.5" ry="2.8" fill="#a78bfa" opacity="0.9" />
        <line x1="0" y1="-5" x2="0" y2="6" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    )}
    {kind === 'snow' && (
      <g stroke="#e0f2fe" strokeWidth="1.6" strokeLinecap="round">
        <line x1="0" y1="-7" x2="0" y2="7" />
        <line x1="-6" y1="-3.5" x2="6" y2="3.5" />
        <line x1="-6" y1="3.5" x2="6" y2="-3.5" />
        <circle cx="0" cy="0" r="2" fill="#ffffff" stroke="none" />
      </g>
    )}
    {kind === 'heart' && (
      <path
        d="M0 7 C-7 2 -9 -3 -5.5 -6.2 C-3 -8.2 0 -6 0 -3.5 C0 -6 3 -8.2 5.5 -6.2 C9 -3 7 2 0 7 Z"
        fill="#fb7185"
        stroke="#ffe4e6"
        strokeWidth="0.9"
      />
    )}
  </g>
);

export const FreeformTreeSvg: React.FC<FreeformTreeSvgProps> = ({
  design,
  topperId = 'star',
  baseId = 'wood',
  glowIntensity = 75,
  growthPercent = 100,
  className = 'w-56 h-64',
  interactive = false,
  onCanvasPlace,
}) => {
  const safe = sanitizeFreeformDesign(design);
  const growth = resolveTreeGrowthVisuals(growthPercent);
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const glowId = `ff-glow-${rawUid}`;
  const glowOpacity = Math.max(0.15, Math.min(0.85, glowIntensity / 100));

  const wScale = safe.canopyWidth / 100;
  const hScale = safe.trunkHeight / 100;
  const baseY = 206;
  const trunkTopY = Math.round(baseY - 72 * hScale);
  const canopyBottomY = Math.round(baseY - 34 * hScale);
  const canopySpan = Math.round(106 * (0.82 + safe.layers * 0.06));
  const topperY = Math.max(22, canopyBottomY - canopySpan - 12);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onCanvasPlace) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * 220;
    const svgY = ((e.clientY - rect.top) / rect.height) * 250;
    onCanvasPlace(svgX, svgY);
  };

  const renderBase = () => (
    <g>
      <ellipse cx="110" cy="224" rx="58" ry="10" fill="rgba(0,0,0,0.34)" />
      {baseId === 'ceramic' && (
        <>
          <polygon points="84,205 136,205 129,226 91,226" fill="#d97757" />
          <rect x="80" y="201" width="60" height="7" rx="3" fill="#ea8a6a" />
        </>
      )}
      {baseId === 'island' && (
        <>
          <path d="M62 214 Q110 232 158 214 L142 230 Q110 238 78 230 Z" fill="#475569" />
          <ellipse cx="110" cy="213" rx="50" ry="10" fill="#10b981" />
        </>
      )}
      {baseId === 'snow-base' && (
        <ellipse cx="110" cy="217" rx="58" ry="13" fill="#e2e8f0" opacity="0.9" />
      )}
      {baseId === 'wood' && (
        <rect x="96" y="203" width="28" height="20" rx="5" fill={safe.trunkColor} opacity="0.9" />
      )}
    </g>
  );

  const renderTrunk = () => {
    if (safe.trunkStyle === 'bonsai') {
      return (
        <g>
          <path
            d={`M110 ${baseY + 4} C94 ${baseY - 22 * hScale}, 134 ${baseY - 46 * hScale}, 108 ${trunkTopY}`}
            stroke={safe.trunkColor}
            strokeWidth="15"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M112 ${baseY - 38 * hScale} Q136 ${baseY - 52 * hScale} 148 ${baseY - 62 * hScale}`}
            stroke={safe.trunkColor}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M106 ${baseY - 48 * hScale} Q84 ${baseY - 60 * hScale} 72 ${baseY - 70 * hScale}`}
            stroke={safe.trunkColor}
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    }
    if (safe.trunkStyle === 'twin') {
      return (
        <g>
          <path
            d={`M105 ${baseY + 4} Q94 ${baseY - 34 * hScale} 84 ${trunkTopY + 8}`}
            stroke={safe.trunkColor}
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M115 ${baseY + 4} Q126 ${baseY - 34 * hScale} 136 ${trunkTopY + 4}`}
            stroke={safe.trunkColor}
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    }
    if (safe.trunkStyle === 'crystal') {
      return (
        <g>
          <polygon
            points={`110,${trunkTopY - 8} 122,${baseY + 4} 98,${baseY + 4}`}
            fill={safe.trunkColor}
          />
          <polygon
            points={`110,${trunkTopY - 8} 122,${baseY + 4} 110,${baseY + 4}`}
            fill={safe.glowColor}
            opacity="0.35"
          />
        </g>
      );
    }
    // classic
    return (
      <path
        d={`M102 ${baseY + 4} L106 ${trunkTopY} L114 ${trunkTopY} L118 ${baseY + 4} Z`}
        fill={safe.trunkColor}
      />
    );
  };

  const renderCanopy = () => {
    const indices = Array.from({ length: safe.layers }, (_, i) => i);
    return (
      <g>
        {indices.map((i) => {
          const t = i / Math.max(1, safe.layers - 1); // 0 = bottom, 1 = top
          const yCenter = canopyBottomY - t * (canopySpan * 0.78);
          const halfW = (66 - t * 34) * wScale;
          const tierH = (44 - t * 10);
          const fill = i % 2 === 0 ? safe.canopySecondary : safe.canopyPrimary;

          if (safe.canopyStyle === 'pine') {
            return (
              <g key={i}>
                <path
                  d={`M110 ${yCenter - tierH} L${110 + halfW} ${yCenter + 8} Q110 ${yCenter + 16} ${110 - halfW} ${yCenter + 8} Z`}
                  fill={fill}
                />
                <path
                  d={`M110 ${yCenter - tierH} L${110 + halfW * 0.48} ${yCenter - tierH * 0.25} Q110 ${yCenter - tierH * 0.05} ${110 - halfW * 0.48} ${yCenter - tierH * 0.25} Z`}
                  fill={safe.glowColor}
                  opacity="0.24"
                />
              </g>
            );
          }

          if (safe.canopyStyle === 'crystal') {
            return (
              <g key={i}>
                <polygon
                  points={`110,${yCenter - tierH} ${110 + halfW},${yCenter + 4} 110,${yCenter + 14} ${110 - halfW},${yCenter + 4}`}
                  fill={fill}
                  opacity="0.94"
                />
                <polygon
                  points={`110,${yCenter - tierH} ${110 + halfW},${yCenter + 4} 110,${yCenter + 14}`}
                  fill={safe.glowColor}
                  opacity="0.22"
                />
              </g>
            );
          }

          if (safe.canopyStyle === 'sakura') {
            const rx = Math.max(20, halfW * 0.62);
            const ry = Math.max(16, tierH * 0.6);
            return (
              <g key={i}>
                <ellipse cx={110 - halfW * 0.42} cy={yCenter} rx={rx * 0.72} ry={ry * 0.8} fill={safe.canopySecondary} opacity="0.92" />
                <ellipse cx={110 + halfW * 0.42} cy={yCenter - 2} rx={rx * 0.72} ry={ry * 0.8} fill={safe.canopySecondary} opacity="0.92" />
                <ellipse cx={110} cy={yCenter - 8} rx={rx} ry={ry} fill={safe.canopyPrimary} />
                <ellipse cx={110 - 6} cy={yCenter - 13} rx={rx * 0.55} ry={ry * 0.45} fill={safe.glowColor} opacity="0.25" />
              </g>
            );
          }

          // cloud
          const r = Math.max(20, halfW * 0.54);
          return (
            <g key={i}>
              <circle cx={110 - halfW * 0.45} cy={yCenter} r={r * 0.78} fill={fill} />
              <circle cx={110 + halfW * 0.45} cy={yCenter} r={r * 0.78} fill={fill} />
              <circle cx={110} cy={yCenter - 10} r={r} fill={safe.canopyPrimary} />
            </g>
          );
        })}
      </g>
    );
  };

  const renderTopper = () => (
    <g transform={`translate(110, ${topperY})`} filter={`url(#${glowId})`}>
      {topperId === 'star' && (
        <polygon
          points="0,-14 4,-4 14,-4 6,2 9,12 0,6 -9,12 -6,2 -14,-4 -4,-4"
          fill={safe.glowColor}
        />
      )}
      {topperId === 'moon' && (
        <path d="M5 -12 A12 12 0 1 0 5 12 A9 9 0 1 1 5 -12 Z" fill={safe.glowColor} />
      )}
      {topperId === 'crown' && (
        <path d="M-12 6 L-14 -7 L-5 0 L0 -10 L5 0 L14 -7 L12 6 Z" fill={safe.glowColor} />
      )}
      {topperId === 'bow' && (
        <g>
          <ellipse cx="-8" cy="0" rx="8" ry="5" fill="#fb7185" transform="rotate(-15 -8 0)" />
          <ellipse cx="8" cy="0" rx="8" ry="5" fill="#fb7185" transform="rotate(15 8 0)" />
          <circle cx="0" cy="0" r="3.5" fill={safe.glowColor} />
        </g>
      )}
      {topperId === 'halo' && (
        <ellipse cx="0" cy="0" rx="14" ry="4.5" fill="none" stroke={safe.glowColor} strokeWidth="2.8" />
      )}
    </g>
  );

  return (
    <svg
      viewBox="0 0 220 250"
      className={`${className} ${interactive ? 'cursor-crosshair select-none' : ''}`}
      fill="none"
      onClick={handleSvgClick}
      role="img"
      aria-label="Cây độc bản tự thiết kế"
    >
      <defs>
        <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient Aura (lights up at Stage 4: 75%+) */}
      {growth.showGlow && (
        <circle cx="110" cy="126" r="76" fill={safe.glowColor} opacity={glowOpacity * 0.22} />
      )}

      {renderBase()}

      {/* Stage 1 (0–19%): Cute sprouting seedling */}
      {growth.stage === 1 ? (
        <g style={{ transition: 'transform 450ms ease' }}>
          <path d="M110 206 Q110 186 110 176" stroke="#16a34a" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="99" cy="176" rx="12" ry="6" transform="rotate(-24 99 176)" fill={safe.canopyPrimary} />
          <ellipse cx="121" cy="176" rx="12" ry="6" transform="rotate(24 121 176)" fill={safe.canopySecondary} />
        </g>
      ) : (
        <g
          transform={`translate(110 206) scale(${growth.trunkScale}) translate(-110 -206)`}
          style={{ transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        >
          {renderTrunk()}
          {growth.showCanopy && (
            <g
              transform={`translate(110 ${canopyBottomY}) scale(${growth.canopyScale}) translate(-110 ${-canopyBottomY})`}
              style={{ transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)' }}
            >
              {renderCanopy()}
            </g>
          )}
          {growth.showGlow && renderTopper()}
        </g>
      )}

      {/* User-placed interactive stickers (bloom at Stage 5: 100%) */}
      {growth.showStickers &&
        safe.stickers.map((stk) => (
          <StickerSvg key={stk.id} kind={stk.kind} x={stk.x} y={stk.y} scale={stk.scale} />
        ))}
    </svg>
  );
};
