import { Fragment, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { animate, motion, useReducedMotion, type MotionStyle } from "framer-motion";
import { StaticContext } from "./context";

/** Animations run only when not exporting and the visitor hasn't asked for reduced motion. */
export function useMotionOk(): boolean {
  const isStatic = useContext(StaticContext);
  const reduced = useReducedMotion();
  return !isStatic && !reduced;
}

export const EASE = [0.16, 1, 0.3, 1] as const;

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
  if (!ok) {
    const still = rotate || scale !== 1 ? { transform: `rotate(${rotate}deg) scale(${scale})`, ...style } : style;
    return <div className={className} style={still}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      style={style as MotionStyle}
      initial={{ opacity: 0, y, x, scale: scale * 0.9, rotate: rotate - 8 }}
      animate={{ opacity: 1, y: 0, x: 0, scale, rotate }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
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
            {ok ? (
              <motion.span
                className="word-inner"
                initial={{ y: "135%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.85, delay: delay + i * stagger, ease: EASE }}
              >
                {w}
              </motion.span>
            ) : (
              <span className="word-inner">{w}</span>
            )}
          </span>
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </span>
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
  const [shown, setShown] = useState(ok ? 0 : value);

  useEffect(() => {
    if (!ok) {
      setShown(value);
      return;
    }
    setShown(0);
    const controls = animate(0, value, {
      duration,
      delay,
      ease: EASE,
      onUpdate: (v: number) => setShown(v),
    });
    return () => controls.stop();
  }, [value, ok, duration, delay]);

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
  if (!ok) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }
  const M = as === "div" ? motion.div : motion.span;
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
          <motion.span
            aria-hidden="true"
            style={{ display: "inline-block" }}
            initial={{ opacity: 0, y: "0.35em", filter: "blur(6px)" }}
            animate={{ opacity: 1, y: "0em", filter: "blur(0px)" }}
            transition={{ duration: 0.6, delay: delay + i * stagger, ease: EASE }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </span>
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
            <motion.span
              className={`burst__dot ${i % 2 ? "burst__dot--alt" : ""}`}
              initial={{ x: 0, scale: 0, opacity: 1 }}
              animate={{ x: ["0cqmin", "9cqmin", "13cqmin"], scale: [0, 1.2, 0], opacity: [1, 1, 0] }}
              transition={{ duration: 0.9, delay: delay + (i % 3) * 0.03, ease: "easeOut" }}
            />
          </span>
        );
      })}
    </span>
  );
}

/** One-off confetti shower across the slide. Renders nothing when motion is off. */
export function Confetti({ count = 26, delay = 0.4 }: { count?: number; delay?: number }) {
  const ok = useMotionOk();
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
  if (!ok) return null;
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
