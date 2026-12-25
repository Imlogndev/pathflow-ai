import React, { useEffect, useRef, useState } from 'react';
import {
  AmbientOverlayMode,
  prefersReducedMotion,
  shouldAnimateAmbientEffects,
} from '../utils/motionEffects';

interface AmbientEffectOverlayProps {
  mode: AmbientOverlayMode;
}

interface DropParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

/**
 * Optional ambient snow / rain / fireflies Canvas overlay:
 * - OFF ('none') by default
 * - Strictly `pointer-events: none` (never intercepts clicks or taps)
 * - Auto-pauses completely when tab is hidden (`visibilitychange`) or `prefers-reduced-motion: reduce`
 * - Lightweight 28–36 particles max for smooth mobile performance
 */
export const AmbientEffectOverlay: React.FC<AmbientEffectOverlayProps> = ({ mode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visibilityState, setVisibilityState] = useState<string>(() =>
    typeof document !== 'undefined' ? document.visibilityState : 'visible'
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    const onVis = () => setVisibilityState(document.visibilityState);
    document.addEventListener('visibilitychange', onVis);

    let mq: MediaQueryList | null = null;
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mq.matches);
      mq.addEventListener?.('change', onMq);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      mq?.removeEventListener?.('change', onMq);
    };
  }, []);

  const isActive = shouldAnimateAmbientEffects({ mode, visibilityState, reducedMotion });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isActive) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = mode === 'rain' ? 36 : mode === 'snow' ? 28 : 22;
    const particles: DropParticle[] = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: mode === 'rain' ? -1.4 : mode === 'snow' ? (Math.random() - 0.5) * 0.6 : (Math.random() - 0.5) * 0.45,
      vy: mode === 'rain' ? 9 + Math.random() * 5 : mode === 'snow' ? 0.7 + Math.random() * 1.1 : (Math.random() - 0.5) * 0.4,
      size: mode === 'rain' ? 12 + Math.random() * 8 : mode === 'snow' ? 2 + Math.random() * 2.5 : 2 + Math.random() * 2.2,
      alpha: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(34, ts - lastTs) / 16.67;
      lastTs = ts;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.phase += 0.04 * dt;

        if (mode === 'snow') {
          p.x += Math.sin(p.phase) * 0.35 * dt;
        } else if (mode === 'fireflies') {
          p.x += Math.cos(p.phase) * 0.3 * dt;
          p.y += Math.sin(p.phase * 0.8) * 0.25 * dt;
        }

        if (p.y > canvas.height + 16) {
          p.y = -12;
          p.x = Math.random() * canvas.width;
        } else if (p.y < -16) {
          p.y = canvas.height + 12;
        }
        if (p.x > canvas.width + 16) p.x = -12;
        else if (p.x < -16) p.x = canvas.width + 12;

        if (mode === 'rain') {
          ctx.strokeStyle = `rgba(148, 197, 255, ${p.alpha * 0.7})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.2, p.y + p.size);
          ctx.stroke();
        } else if (mode === 'snow') {
          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const pulse = 0.45 + 0.55 * Math.sin(p.phase * 1.4);
          ctx.fillStyle = `rgba(253, 224, 71, ${p.alpha * pulse})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [isActive, mode]);

  if (!isActive) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="ambient-effect-overlay"
      data-mode={mode}
      className="pointer-events-none fixed inset-0 z-20"
    />
  );
};
