import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export interface TravelingPillRect {
  x: number;
  y: number;
  width: number;
  height: number;
  ready: boolean;
  animated: boolean;
}

/**
 * Measures the active tab/nav button inside a `position: relative` container
 * and drives a GPU-composited `translate3d(...)` Apple Liquid Glass sliding pill.
 * Works seamlessly for horizontal variable-width tab bars, 2x2 mobile grids,
 * and fixed bottom navigation bars, auto-updating on viewport resize.
 */
export function useTravelingPill<T extends HTMLElement = HTMLDivElement>(
  activeKey: string,
  recalcDep?: unknown
) {
  const containerRef = useRef<T | null>(null);
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const hasMountedOnceRef = useRef(false);

  const [rect, setRect] = useState<TravelingPillRect>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    ready: false,
    animated: false,
  });

  const setItemRef = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) {
        itemRefs.current.set(key, el);
      } else {
        itemRefs.current.delete(key);
      }
    },
    []
  );

  const measure = useCallback(
    (allowAnimate: boolean) => {
      const container = containerRef.current;
      const activeEl = itemRefs.current.get(activeKey);
      if (!container || !activeEl) return;

      const nextX = activeEl.offsetLeft;
      const nextY = activeEl.offsetTop;
      const nextW = activeEl.offsetWidth;
      const nextH = activeEl.offsetHeight;
      if (nextW <= 0 || nextH <= 0) return;

      setRect((prev) => {
        if (
          prev.ready &&
          prev.x === nextX &&
          prev.y === nextY &&
          prev.width === nextW &&
          prev.height === nextH
        ) {
          return prev;
        }
        return {
          x: nextX,
          y: nextY,
          width: nextW,
          height: nextH,
          ready: true,
          animated: allowAnimate && prev.ready,
        };
      });
    },
    [activeKey]
  );

  useLayoutEffect(() => {
    measure(hasMountedOnceRef.current);
    hasMountedOnceRef.current = Boolean(containerRef.current);

    const container = containerRef.current;
    if (!container) return;

    const onResize = () => measure(false);
    window.addEventListener('resize', onResize, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure(false));
      ro.observe(container);
    }

    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [measure, recalcDep]);

  return { containerRef, setItemRef, pillRect: rect };
}
