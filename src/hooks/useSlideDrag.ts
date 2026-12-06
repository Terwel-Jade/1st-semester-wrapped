import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { animate, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls } from "framer-motion";

/** Distance before a press becomes a drag, and the axis is decided. */
const LOCK_PX = 8;
/** A flick this fast (px per ms) changes slide even before halfway. */
const FLICK_SPEED = 0.45;
const FLICK_MIN_PX = 40;
/** Past the first or last slide the track only follows a quarter of the finger. */
const EDGE_RESISTANCE = 0.25;

type Peek = -1 | 0 | 1;

interface Gesture {
  id: number;
  x0: number;
  y0: number;
  width: number;
  mode: "pending" | "drag" | "off";
  samples: { x: number; t: number }[];
}

/**
 * Drag between slides: the slide follows the finger (or mouse) and the
 * neighbouring slide peeks in beside it. Releasing past halfway, or with a
 * quick flick, moves to that slide; otherwise it springs back.
 *
 * Returns the track offset (`x`, for a motion.div wrapping the slides), which
 * neighbour to render (`peek`: -1 previous, 1 next, 0 none) and pointer
 * handlers for the viewport. Presses on controls marked data-ui are ignored.
 * `progress` is how far the neighbour has come into view, from 0 to 1; the
 * peeking slide scrubs its entrance animation with it.
 */
export function useSlideDrag({
  index,
  count,
  enabled,
  onCommit,
}: {
  index: number;
  count: number;
  enabled: boolean;
  /** Called with the new slide index once the track has finished sliding over. */
  onCommit: (to: number) => void;
}) {
  const x = useMotionValue(0);
  const [peek, setPeek] = useState<Peek>(0);
  const gesture = useRef<Gesture | null>(null);
  const settling = useRef<AnimationPlaybackControls | null>(null);
  const reduced = useReducedMotion();
  const width = useRef(1);
  const progress = useTransform(x, (v) => Math.min(1, Math.abs(v) / width.current));

  // Whenever the slide changes (drag commit, keys, taps, buttons), the new slide sits at rest.
  // Layout effect: runs before paint, so the committed slide never flashes off-screen.
  useLayoutEffect(() => {
    settling.current?.stop();
    settling.current = null;
    gesture.current = null;
    x.set(0);
    setPeek(0);
  }, [index, x]);

  const exists = (to: number) => to >= 0 && to < count;

  const settle = (g: Gesture, dx: number, cancelled: boolean) => {
    const dir: Peek = dx < 0 ? 1 : -1;
    const recent = g.samples.filter((s) => s.t > performance.now() - 100);
    const first = recent[0] ?? g.samples[0];
    const last = g.samples[g.samples.length - 1];
    const speed = first && last && last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
    const flick = Math.abs(speed) > FLICK_SPEED && Math.abs(dx) > FLICK_MIN_PX && Math.sign(speed) === Math.sign(dx);
    const commit = !cancelled && exists(index + dir) && (Math.abs(dx) > g.width / 2 || flick);

    settling.current = animate(x, commit ? -dir * g.width : 0, {
      type: "tween",
      duration: reduced ? 0.12 : commit ? 0.34 : 0.28,
      ease: [0.22, 1, 0.36, 1],
      onComplete: () => {
        settling.current = null;
        if (commit) onCommit(index + dir); // the layout effect above then resets the track
        else setPeek(0);
      },
    });
  };

  const end = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    delete e.currentTarget.dataset.dragging;
    if (g.mode === "drag") settle(g, e.clientX - g.x0, cancelled);
  };

  const handlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || settling.current || (e.pointerType === "mouse" && e.button !== 0)) return;
      if ((e.target as Element).closest("[data-ui]")) return;
      width.current = e.currentTarget.clientWidth || 1;
      gesture.current = {
        id: e.pointerId,
        x0: e.clientX,
        y0: e.clientY,
        width: e.currentTarget.clientWidth,
        mode: "pending",
        samples: [{ x: e.clientX, t: performance.now() }],
      };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const g = gesture.current;
      if (!g || g.id !== e.pointerId || g.mode === "off") return;
      const dx = e.clientX - g.x0;
      const dy = e.clientY - g.y0;
      if (g.mode === "pending") {
        if (Math.hypot(dx, dy) < LOCK_PX) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          g.mode = "off"; // mostly vertical: not a slide drag
          return;
        }
        g.mode = "drag";
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.dragging = "";
      }
      const dir: Peek = dx < 0 ? 1 : -1;
      const open = exists(index + dir);
      x.set(open ? dx : dx * EDGE_RESISTANCE);
      const want: Peek = open ? dir : 0;
      if (want !== peek) setPeek(want);
      g.samples.push({ x: e.clientX, t: performance.now() });
      if (g.samples.length > 12) g.samples.shift();
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => end(e, false),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => end(e, true),
  };

  return { x, progress, peek, handlers };
}
