import { prefersReducedMotion } from './motionEffects';

/**
 * Lightweight zero-dependency Canvas Confetti burst for micro-delight celebrations
 * (Focus Sanctuary completion, Quiz win, SM-2 finish, Lesson completion, 100% daily tasks).
 * Automatically respects `prefers-reduced-motion: reduce` and pauses/cleans up on tab hide.
 */
export function launchCelebrationConfetti(opts?: {
  durationMs?: number;
  particleCount?: number;
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (prefersReducedMotion()) return;
  if (document.visibilityState === 'hidden') return;
  try {
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9999';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }

    const count = Math.min(80, Math.max(20, opts?.particleCount ?? 64));
    const duration = Math.min(2200, Math.max(700, opts?.durationMs ?? 1500));

    const colors = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#38bdf8', '#a855f7'];
    const particles = Array.from({ length: count }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      const speed = 7 + Math.random() * 11;
      return {
        x: canvas.width * (0.3 + Math.random() * 0.4),
        y: canvas.height * 0.65,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        alpha: 1,
      };
    });

    const start = performance.now();
    let rafId = 0;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisChange);
      canvas.remove();
    };

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        cleanup();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    const frame = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28; // gravity
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.alpha = Math.max(0, 1 - elapsed / duration);

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }

      if (elapsed < duration) {
        rafId = requestAnimationFrame(frame);
      } else {
        cleanup();
      }
    };

    rafId = requestAnimationFrame(frame);
  } catch {
    // Ignore in non-DOM test environments
  }
}
