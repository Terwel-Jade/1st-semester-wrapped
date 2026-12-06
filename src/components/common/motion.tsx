import { Fragment, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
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

export const EASE = [0.16, 1, 0.3, 1] as const;
const easeOut = cubicBezier(...EASE);
/** Overshoots a little past 1, like the springy Pop. */
const easeBack = cubicBezier(0.34, 1.56, 0.64, 1);

/**
 * Overall pace of slide entrances. Delays (and staggers) are stretched more
 * than durations, so elements come in one after another rather than together.
 */
const DELAY_PACE = 1.6;
const DURATION_PACE = 1.2;
const at = (delay: number) => delay * DELAY_PACE;
const lasting = (duration: number) => duration * DURATION_PACE;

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

/** Fade + slide in. Renders a plain div when motion is off. */
export function Reveal({ children, delay = 0, y = 36, x = 0, scale = 1, rotate = 0, className, style }: RevealProps) {
  const ok = useMotionOk();
  const p = useScrub(at(delay), lasting(0.9));
  if (!ok) {
    const still = rotate || scale !== 1 ? { transform: `rotate(${rotate}deg) scale(${scale})`, ...style } : style;
    return <div className={className} style={still}>{children}</div>;
  }
  if (p) {
    return (
      <ScrubReveal p={p} y={y} x={x} scale={scale} rotate={rotate} className={className} style={style}>
        {children}
      </ScrubReveal>
    );
  }
  return (
    <motion.div
      className={className}
      style={style as MotionStyle}
      initial={{ opacity: 0, y, x, scale: scale * 0.9, rotate: rotate - 8 }}
      animate={{ opacity: 1, y: 0, x: 0, scale, rotate }}
      transition={{ duration: lasting(0.9), delay: at(delay), ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function ScrubReveal({ p, children, y, x, scale, rotate, className, style }: { p: MotionValue<number> } & Required<Pick<RevealProps, "y" | "x" | "scale" | "rotate">> & RevealProps) {
  const opacity = useTransform(p, (v) => clamp01(v));
  const ty = useTransform(p, (v) => mix(y, 0, v));
  const tx = useTransform(p, (v) => mix(x, 0, v));
  const s = useTransform(p, (v) => mix(scale * 0.9, scale, v));
  const r = useTransform(p, (v) => mix(rotate - 8, rotate, v));
  return (
    <motion.div className={className} style={{ ...(style as MotionStyle), opacity, y: ty, x: tx, scale: s, rotate: r }}>
      {children}
    </motion.div>
  );
}

interface WordsProps {
  text: string;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  stagger?: number;
}

/** Headline where each word rises out of a mask. Keeps the text as one accessible string. */
export function Words({ text, className, style, delay = 0, stagger = 0.07 }: WordsProps) {
  const ok = useMotionOk();
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span className={className} style={style} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="word-mask" aria-hidden="true">
            {ok ? <RisingWord word={w} delay={at(delay + i * stagger)} /> : <span className="word-inner">{w}</span>}
          </span>
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </span>
  );
}

function RisingWord({ word, delay }: { word: string; delay: number }) {
  const p = useScrub(delay, lasting(0.85));
  const idle = useMotionValue(0);
  const y = useTransform(p ?? idle, (v) => `${mix(135, 0, v)}%`);
  if (p) {
    return (
      <motion.span className="word-inner" style={{ y }}>
        {word}
      </motion.span>
    );
  }
  return (
    <motion.span className="word-inner" initial={{ y: "135%" }} animate={{ y: "0%" }} transition={{ duration: lasting(0.85), delay, ease: EASE }}>
      {word}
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

/** Counts up from 0. Shows the final value immediately when motion is off. */
export function Counter({ value, format = (n) => String(Math.round(n)), duration = 2, delay = 0.3, className, style }: CounterProps) {
  const ok = useMotionOk();
  const p = useScrub(at(delay), lasting(duration));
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
      duration: lasting(duration),
      delay: at(delay),
      ease: EASE,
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
  const p = useScrub(at(delay), lasting(0.6), easeBack);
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
      transition={{ type: "spring", stiffness: 420, damping: 13, delay: at(delay) }}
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

interface FadeWordsProps {
  text: string;
  delay?: number;
  /** Whole reveal stays under this many seconds, however long the text is. */
  maxDuration?: number;
}

/** Body text where words fade up one after another. Plain text when motion is off. */
export function FadeWords({ text, delay = 0, maxDuration = 1.4 }: FadeWordsProps) {
  const ok = useMotionOk();
  if (!ok) return <>{text}</>;
  const words = text.split(/\s+/).filter(Boolean);
  const stagger = Math.min(0.08, maxDuration / Math.max(words.length, 1));
  return (
    <span aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <FadingWord word={w} delay={at(delay + i * stagger)} />
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </span>
  );
}

function FadingWord({ word, delay }: { word: string; delay: number }) {
  const p = useScrub(delay, lasting(0.6));
  const idle = useMotionValue(0);
  const src = p ?? idle;
  const opacity = useTransform(src, (v) => clamp01(v));
  const y = useTransform(src, (v) => `${mix(0.35, 0, v)}em`);
  const filter = useTransform(src, (v) => `blur(${mix(6, 0, clamp01(v))}px)`);
  if (p) {
    return (
      <motion.span aria-hidden="true" style={{ display: "inline-block", opacity, y, filter }}>
        {word}
      </motion.span>
    );
  }
  return (
    <motion.span
      aria-hidden="true"
      style={{ display: "inline-block" }}
      initial={{ opacity: 0, y: "0.35em", filter: "blur(6px)" }}
      animate={{ opacity: 1, y: "0em", filter: "blur(0px)" }}
      transition={{ duration: lasting(0.6), delay, ease: EASE }}
    >
      {word}
    </motion.span>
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
            <BurstDot alt={i % 2 === 1} delay={at(delay) + (i % 3) * 0.03} />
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
      wait: at(delay) + Math.random() * 0.9,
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
export function Equalizer({ bars = 4 }: { bars?: number }) {
  return (
    <span className="eq" aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} className="eq__bar" style={{ "--i": i } as CSSProperties} />
      ))}
    </span>
  );
}
