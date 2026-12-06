import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

/** Controls inside a slide that handle their own clicks; taps on them never change slide. */
const INTERACTIVE = "[data-ui], a, button, input, textarea, select, label, [role=button], [role=tab]";

/**
 * Current-slide state, keyboard shortcuts and tap zones (tap the left half of
 * a slide to go back, the right half to go forward). Dragging between slides
 * lives in useSlideDrag, which calls `jump` when a drag lands on a slide.
 * `direction` (+1 / -1) drives the slide transition; `arrival` says whether
 * the current slide arrived with the animated transition or was dragged in.
 */
export function useSlideNavigation(count: number, enabled = true) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [arrival, setArrival] = useState<"animated" | "dragged">("animated");

  const go = useCallback(
    (to: number) => {
      setIndex((current) => {
        const next = Math.max(0, Math.min(count - 1, to));
        if (next !== current) setDirection(next > current ? 1 : -1);
        return next;
      });
      setArrival("animated");
    },
    [count],
  );
  /** Go to a slide that was already dragged fully into view: no transition. */
  const jump = useCallback(
    (to: number) => {
      go(to);
      setArrival("dragged");
    },
    [go],
  );
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);
  const replay = useCallback(() => {
    setDirection(-1);
    setIndex(0);
    setArrival("animated");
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

  // Tap zones: attach the returned handlers to the slide viewport.
  // Movement is measured from press to release, not to the click: on touch
  // screens the browser moves the click toward the nearest text ("touch
  // adjustment"), which would make a still tap look like a small drag.
  const press = useRef<{ x: number; y: number; t: number } | null>(null);
  const tapAt = useRef<number | null>(null);
  const half = (clientX: number, el: Element) => {
    const r = el.getBoundingClientRect();
    return clientX - r.left < r.width / 2 ? "prev" : "next";
  };
  // Press hint: while a press is held on a side that can navigate, that edge
  // darkens (CSS reads data-press), so it is clear which way the tap will go.
  const clearPress = (e: ReactPointerEvent<HTMLElement>) => {
    delete e.currentTarget.dataset.press;
  };
  const tap = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      press.current = { x: e.clientX, y: e.clientY, t: Date.now() };
      tapAt.current = null;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const el = e.currentTarget;
      const dir = half(e.clientX, el);
      const possible = dir === "prev" ? index > 0 : index < count - 1;
      const onControl = Boolean((e.target as Element).closest(INTERACTIVE));
      if (enabled && possible && !onControl) el.dataset.press = dir;
    },
    onPointerCancel: clearPress,
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      clearPress(e);
      const p = press.current;
      press.current = null;
      // Only a quick, still tap counts: not a swipe, drag or long press.
      const still = p && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= 10 && Date.now() - p.t <= 600;
      tapAt.current = still ? p.x : null;
    },
    onClick: (e: ReactMouseEvent<HTMLElement>) => {
      const x = tapAt.current;
      tapAt.current = null;
      if (!enabled || x === null) return;
      if ((e.target as Element).closest(INTERACTIVE)) return;
      if (window.getSelection()?.toString()) return;
      half(x, e.currentTarget) === "prev" ? prev() : next();
    },
    // Desktop hint: the cursor shows which way a click goes (none at either end).
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse") return;
      const el = e.currentTarget;
      const dir = half(e.clientX, el);
      const onControl = Boolean((e.target as Element).closest(INTERACTIVE));
      const possible = dir === "prev" ? index > 0 : index < count - 1;
      el.dataset.tap = enabled && possible && !onControl ? dir : "";
    },
    onPointerLeave: (e: ReactPointerEvent<HTMLElement>) => {
      e.currentTarget.dataset.tap = "";
      clearPress(e);
    },
  };

  return { index, direction, arrival, go, jump, next, prev, replay, tap };
}
