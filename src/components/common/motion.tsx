import { Fragment, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  animate,
  cubicBezier,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "framer-motion";
import { IntroScrubContext, StaticContext } from "./context";

/** Animations run only when not exporting and the visitor hasn't asked for reduced motion. */
export function useMotionOk(): boolean {
  const isStatic = useContext(StaticContext);
  const reduced = useReducedMotion();
  return !isStatic && !reduced;
}

/*
 * Entrance choreography follows the wrapped-2026-design skill (references/art-and-motion.md 8):
 * headline at about +0.1 s, the band art growing from +0.1 to +1.2 s, the aside at +0.9 s,
 * rows 100 ms apart. Text only rises and fades, as one block: no scale, bounce or blur.
 * Objects (photos, covers, stickers) may tilt and spring. Delays at call sites are in seconds.
 */
export const EASE = [0.16, 1, 0.3, 1] as const;
const easeOut = cubicBezier(...EASE);
/** Overshoots a little past 1, like the springy Pop. */
const easeBack = cubicBezier(0.34, 1.56, 0.64, 1);
/** rise-in: 500 to 700 ms. */
const RISE = 0.65;
/** fade-only: body text, 0 to 6 pt of rise. */
const FADE = 0.6;

/**
 * How much of a slide's entrance timeline (in seconds) a full drag plays.
 * Half a drag shows the first element or two; the rest come in one by one
 * after the slide has landed, as the timeline carries on at normal speed.
 */
export const INTRO_DRAG_SECONDS = 1;
/** By this point on the timeline every entrance has finished. */
export const INTRO_END_SECONDS = 7;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const mix = (from: number, to: number, p: number) => from + (to - from) * p;

/**
 * Progress (0–1, eased) of one animation that starts at `delay` and lasts
 * `duration` seconds (both already paced), when the slide's timeline is driven
 * from outside (see IntroScrubContext). Null when it isn't, and the animation
 * plays over time on its own instead.
 */
function useScrub(delay: number, duration: number, ease: (t: number) => number = easeOut): MotionValue<number> | null {
  const intro = useContext(IntroScrubContext);
  const idle = useMotionValue(INTRO_END_SECONDS);
  const progress = useTransform(intro?.time ?? idle, (t) => ease(clamp01((t - delay) / duration)));
  return intro ? progress : null;
}

interface RevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  scale?: number;
  rotate?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Rise + fade in. An object (given a `rotate` or `scale`) also settles from a
 * slight tilt and shrink; text just rises. Renders a plain div when motion is off.
 */
export function Reveal({ children, delay = 0, y = 36, x = 0, scale = 1, rotate = 0, className, style }: RevealProps) {
  const ok = useMotionOk();
  const p = useScrub(delay, RISE);
  const object = rotate !== 0 || scale !== 1;
  if (!ok) {
    const still = rotate || scale !== 1 ? { transform: `rotate(${rotate}deg) scale(${scale})`, ...style } : style;
    return <div className={className} style={still}>{children}</div>;
  }
  if (p) {
    return (
      <ScrubReveal p={p} y={y} x={x} scale={scale} rotate={rotate} object={object} className={className} style={style}>
        {children}
      </ScrubReveal>
    );
  }
  return (
    <motion.div
      className={className}
      style={style as MotionStyle}
      initial={{ opacity: 0, y, x, scale: object ? scale * 0.9 : scale, rotate: object ? rotate - 8 : rotate }}
      animate={{ opacity: 1, y: 0, x: 0, scale, rotate }}
      transition={{ duration: RISE, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function ScrubReveal({ p, children, y, x, scale, rotate, object, className, style }: { p: MotionValue<number>; object: boolean } & Required<Pick<RevealProps, "y" | "x" | "scale" | "rotate">> & RevealProps) {
  const opacity = useTransform(p, (v) => clamp01(v));
  const ty = useTransform(p, (v) => mix(y, 0, v));
  const tx = useTransform(p, (v) => mix(x, 0, v));
  const s = useTransform(p, (v) => mix(object ? scale * 0.9 : scale, scale, v));
  const r = useTransform(p, (v) => mix(object ? rotate - 8 : rotate, rotate, v));
  return (
    <motion.div className={className} style={{ ...(style as MotionStyle), opacity, y: ty, x: tx, scale: s, rotate: r }}>
      {children}
    </motion.div>
  );
}

interface WordsProps {
  text: string;
  delay?: number;
}

/**
 * Headline that rises in as one block, however many lines it wraps to. Each
 * word stays an unbreakable box, so a long word never splits mid-way.
 * Keeps the text as one accessible string.
 */
export function Words({ text, delay = 0 }: WordsProps) {
  const ok = useMotionOk();
  const words = text.split(/\s+/).filter(Boolean);
  const content = words.map((w, i) => (
    <Fragment key={i}>
      <span className="word-mask" aria-hidden="true">
        <span className="word-inner">{w}</span>
      </span>
      {i < words.length - 1 ? " " : ""}
    </Fragment>
  ));
  if (!ok) return <span aria-label={text}>{content}</span>;
  return (
    <Rise delay={delay} y={48} duration={RISE} label={text}>
      {content}
    </Rise>
  );
}

/** Seconds between one line of a FadeLines slide starting to fade in and the next. */
const LINE_STEP = 0.3;
/** Each line's own fade: slow and even, so neighbouring lines overlap. */
const LINE_FADE = 1.4;
const LINE_EASE = [0.4, 0, 0.4, 1] as const;
const lineEase = cubicBezier(...LINE_EASE);

/**
 * Text that fades in line by line, as the lines actually wrap. Lines are counted
 * from the top of the slide across every FadeLines on it, so the whole slide
 * reads as one top-to-bottom sequence however long each text is.
 */
export function FadeLines({ text }: { text: string }) {
  const ok = useMotionOk();
  const ref = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<number[] | null>(null);
  const words = text.split(/\s+/).filter(Boolean);

  // Layout effect: the lines are known before the first paint, so nothing flashes.
  useLayoutEffect(() => {
    const top = (el: Element) => (el as HTMLElement).offsetTop;
    const all = ref.current?.closest(".stage__content")?.querySelectorAll("[data-line-word]");
    if (!ref.current || !all) return;
    const tops = [...new Set(Array.from(all, top))].sort((a, b) => a - b);
    setLines(Array.from(ref.current.querySelectorAll("[data-line-word]"), (el) => tops.indexOf(top(el))));
  }, [text, ok]);

  if (!ok) return <>{text}</>;
  return (
    <span ref={ref} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="word-inner" data-line-word aria-hidden="true">
            {lines ? <FadeWord word={w} delay={0.1 + (lines[i] ?? 0) * LINE_STEP} /> : <span style={{ opacity: 0 }}>{w}</span>}
          </span>
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </span>
  );
}

/** One word of a FadeLines line; scrubbed when the slide is being dragged. */
function FadeWord({ word, delay }: { word: string; delay: number }) {
  const p = useScrub(delay, LINE_FADE, lineEase);
  if (p) return <motion.span style={{ opacity: p }}>{word}</motion.span>;
  // CSS, not framer-motion: framer drops the opacity to 0 for a frame as each fade ends.
  return <span style={{ animation: `line-fade ${LINE_FADE}s cubic-bezier(${LINE_EASE.join()}) ${delay}s both` }}>{word}</span>;
}

/** A block of text rising (and fading) in as one unit; scrubbed when the slide is being dragged. */
function Rise({ children, delay, y, duration, label }: { children: ReactNode; delay: number; y: number; duration: number; label: string }) {
  const p = useScrub(delay, duration);
  const idle = useMotionValue(0);
  const opacity = useTransform(p ?? idle, (v) => clamp01(v));
  const ty = useTransform(p ?? idle, (v) => mix(y, 0, v));
  // Block, not inline: an inline box cannot be moved, and the block keeps the parent's centring.
  if (p) {
    return (
      <motion.span aria-label={label} style={{ display: "block", opacity, y: ty }}>
        {children}
      </motion.span>
    );
  }
  return (
    <motion.span
      aria-label={label}
      style={{ display: "block" }}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration, delay, ease: EASE }}
    >
      {children}
    </motion.span>
  );
}

interface CounterProps {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}

/** single count-up: ease-in-out with a long tail, holding at the end with no snap. */
const COUNT_EASE = [0.45, 0, 0.2, 1] as const;
const countEase = cubicBezier(...COUNT_EASE);

/** Counts up from 0 (skill default: 1.73 s). Shows the final value immediately when motion is off. */
export function Counter({ value, format = (n) => String(Math.round(n)), duration = 1.73, delay = 0.3, className, style }: CounterProps) {
  const ok = useMotionOk();
  const p = useScrub(delay, duration, countEase);
  const idle = useMotionValue(0);
  const [shown, setShown] = useState(() => (!ok ? value : p ? value * p.get() : 0));

  useEffect(() => {
    if (!ok) {
      setShown(value);
      return;
    }
    if (p) {
      setShown(value * p.get());
      return;
    }
    setShown(0);
    const controls = animate(0, value, {
      duration,
      delay,
      ease: COUNT_EASE,
      onUpdate: (v: number) => setShown(v),
    });
    return () => controls.stop();
  }, [value, ok, p, duration, delay]);

  useMotionValueEvent(p ?? idle, "change", (v) => ok && setShown(value * v));

  return (
    <span className={className} style={style} aria-label={format(value)}>
      {format(shown)}
    </span>
  );
}

interface PopProps {
  children: ReactNode;
  delay?: number;
  /** Resting rotation in degrees (stickers are tilted in CSS; motion overrides CSS transforms, so pass it here). */
  rotate?: number;
  className?: string;
  as?: "span" | "div";
}

/** Springy scale-in with a little overshoot, for stickers and badges. */
export function Pop({ children, delay = 0, rotate = -3, className, as = "span" }: PopProps) {
  const ok = useMotionOk();
  const p = useScrub(delay, 0.6, easeBack);
  if (!ok) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }
  const M = as === "div" ? motion.div : motion.span;
  if (p) {
    return (
      <ScrubPop p={p} rotate={rotate} className={className} as={as}>
        {children}
      </ScrubPop>
    );
  }
  return (
    <M
      className={className}
      initial={{ opacity: 0, scale: 0.2, rotate: rotate - 25 }}
      animate={{ opacity: 1, scale: 1, rotate }}
      transition={{ type: "spring", stiffness: 420, damping: 13, delay }}
    >
      {children}
    </M>
  );
}

function ScrubPop({ p, children, rotate, className, as }: { p: MotionValue<number>; children: ReactNode; rotate: number; className?: string; as: "span" | "div" }) {
  const opacity = useTransform(p, (v) => clamp01(v * 3));
  const scale = useTransform(p, (v) => mix(0.2, 1, v));
  const r = useTransform(p, (v) => mix(rotate - 25, rotate, v));
  const M = as === "div" ? motion.div : motion.span;
  return (
    <M className={className} style={{ opacity, scale, rotate: r }}>
      {children}
    </M>
  );
}

/** Body text that fades in as one block with a few px of rise (fade-only). Plain text when motion is off. */
export function FadeText({ text, delay = 0 }: { text: string; delay?: number }) {
  const ok = useMotionOk();
  if (!ok) return <>{text}</>;
  return (
    <Rise delay={delay} y={6} duration={FADE} label={text}>
      {text}
    </Rise>
  );
}

/** Small burst of rays that shoots out once from the centre of its (positioned) parent. */
export function Burst({ delay = 0, count = 10, className = "" }: { delay?: number; count?: number; className?: string }) {
  const ok = useMotionOk();
  if (!ok) return null;
  return (
    <span className={`burst ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const angle = (360 / count) * i;
        return (
          <span key={i} className="burst__ray" style={{ transform: `rotate(${angle}deg)` }}>
            <BurstDot alt={i % 2 === 1} delay={delay + (i % 3) * 0.03} />
          </span>
        );
      })}
    </span>
  );
}

function BurstDot({ alt, delay }: { alt: boolean; delay: number }) {
  const p = useScrub(delay, 0.9, (t) => t);
  const idle = useMotionValue(0);
  const src = p ?? idle;
  // The same three keyframes as the timed version: out, peak, gone.
  const x = useTransform(src, (v) => `${v < 0.5 ? mix(0, 9, v * 2) : mix(9, 13, (v - 0.5) * 2)}cqmin`);
  const scale = useTransform(src, (v) => (v < 0.5 ? mix(0, 1.2, v * 2) : mix(1.2, 0, (v - 0.5) * 2)));
  const opacity = useTransform(src, (v) => (v < 0.5 ? 1 : mix(1, 0, (v - 0.5) * 2)));
  const cls = `burst__dot ${alt ? "burst__dot--alt" : ""}`;
  if (p) return <motion.span className={cls} style={{ x, scale, opacity }} />;
  return (
    <motion.span
      className={cls}
      initial={{ x: 0, scale: 0, opacity: 1 }}
      animate={{ x: ["0cqmin", "9cqmin", "13cqmin"], scale: [0, 1.2, 0], opacity: [1, 1, 0] }}
      transition={{ duration: 0.9, delay, ease: "easeOut" }}
    />
  );
}

/**
 * One-off confetti shower across the slide. Renders nothing when motion is off.
 * It can't sensibly be scrubbed, so a slide being dragged in has none; it
 * falls once the slide has landed.
 */
export function Confetti({ count = 26, delay = 0.4 }: { count?: number; delay?: number }) {
  const ok = useMotionOk();
  const intro = useContext(IntroScrubContext);
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      x: Math.random() * 100,
      drift: (Math.random() - 0.5) * 30,
      spin: (Math.random() - 0.5) * 720,
      size: 1.2 + Math.random() * 1.6,
      dur: 2.2 + Math.random() * 1.6,
      wait: delay + Math.random() * 0.9,
      color: ["var(--hl)", "var(--alt)", "var(--alt2)", "var(--fg)"][i % 4],
      round: i % 3 === 0,
    })),
  );
  if (!ok || (intro && !intro.live)) return null;
  return (
    <span className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="confetti__bit"
          style={{
            left: `${p.x}%`,
            width: `${p.size}cqmin`,
            height: `${p.round ? p.size : p.size * 0.5}cqmin`,
            borderRadius: p.round ? "50%" : "1px",
            background: p.color,
          }}
          initial={{ y: "-10cqh", x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: "115cqh", x: `${p.drift}cqmin`, rotate: p.spin, opacity: [1, 1, 0] }}
          transition={{ duration: p.dur, delay: p.wait, ease: [0.3, 0.1, 0.6, 1] }}
        />
      ))}
    </span>
  );
}

/** Little bouncing equalizer. Static bars (CSS) when exporting or with reduced motion. */
// Lives in its own module (no framer-motion) so the landing page can use it; re-exported for the slides.
export { Equalizer } from "./Equalizer";
