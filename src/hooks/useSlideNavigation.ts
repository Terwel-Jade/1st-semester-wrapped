import { useCallback, useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from "react";

/**
 * Current-slide state, keyboard shortcuts and swipe gestures.
 * `direction` (+1 / -1) drives the slide transition.
 */
export function useSlideNavigation(count: number, enabled = true) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const go = useCallback(
    (to: number) => {
      setIndex((current) => {
        const next = Math.max(0, Math.min(count - 1, to));
        if (next !== current) setDirection(next > current ? 1 : -1);
        return next;
      });
    },
    [count],
  );
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);
  const replay = useCallback(() => {
    setDirection(-1);
    setIndex(0);
  }, []);

  // Keyboard
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      switch (e.key) {
        case "ArrowRight":
        case "PageDown":
          e.preventDefault();
          next();
          break;
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          prev();
          break;
        case "Home":
          e.preventDefault();
          go(0);
          break;
        case "End":
          e.preventDefault();
          go(count - 1);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, next, prev, go, count]);

  // Swipe: attach the returned handlers to the slide viewport.
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const swipe = {
    onTouchStart: (e: ReactTouchEvent) => {
      if ((e.target as HTMLElement).closest("[data-ui]")) return (start.current = null);
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY, t: Date.now() };
    },
    onTouchEnd: (e: ReactTouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s || !enabled) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - s.t < 800) {
        dx < 0 ? next() : prev();
      }
    },
  };

  return { index, direction, go, next, prev, replay, swipe };
}
