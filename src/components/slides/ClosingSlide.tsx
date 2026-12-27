import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { Link2, RotateCcw } from "lucide-react";
import { SlideFrame } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { useMotionOk } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { StaticContext, useWrapped } from "../common/context";
import { pad2 } from "../../utils/format";
import { shade } from "../../utils/inks";
import type { SlideProps } from "./types";

/*
 * The closing slide: a trading card. It launches up from below like the
 * reference card (black plate, gold tab, photo in a silver ring, name in
 * tall condensed type, degree program and batch). Tapping it spins it twice;
 * it turns holographic and lands on its back: standing, GWA or title award,
 * quote, the fourth fun fact and the song. After that a tap flips it, and the foil follows the
 * pointer.
 *
 * Inside the card everything is laid out in card points on a 349 x 489
 * canvas, and the whole card is scaled to fit the slide.
 */

const CARD_W = 349;
const CARD_H = 489;

type Phase = "sealed" | "reveal" | "done";

interface Stat {
  label: string;
  value: string;
}

/** Letter spacing on the tab line, in card points (see .tc-ord in the CSS). */
const TAB_TRACKING = 2;

/** One line below this share of the full size is too small: wrap instead. */
const WRAP_BELOW = 0.72;
/** Two-line values top out a little below the one-line size. */
const WRAP_MAX = 0.82;

/** The longest line when `words` break into two lines as evenly as possible. */
function longestHalf(words: string[]): string {
  let best = words.join(" ");
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const worse = a.length >= b.length ? a : b;
    if (worse.length < best.length) best = worse;
  }
  return best;
}

interface FitProps {
  as: "dd" | "b" | "div";
  text: string;
  /** Room for the text, in card points. */
  width: number;
  /** Largest font size, in card points. */
  max: number;
  /** Allow two lines when one line would come out too small. */
  wrap?: boolean;
  className?: string;
}

/**
 * Card text sized from its measured width. It is laid out once at `max` on
 * one line, then scaled to `width`. When one line would fall below
 * WRAP_BELOW of `max`, the words split into two balanced lines at a larger
 * size instead (data-wrap, styled in the CSS). Re-measures once fonts load,
 * so exports are sized with the real face.
 */
function Fit({ as: Tag, text, width, max, wrap = true, className }: FitProps) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const run = () => {
      // Natural width at `max` on one line.
      el.removeAttribute("data-wrap");
      el.style.fontSize = `${max}px`;
      el.style.width = "max-content";
      const natural = el.offsetWidth;
      el.style.width = "";
      const n = Math.max(text.length, 1);
      const perPx = Math.max(0.01, natural / max); // glyph width per px of font size
      const one = Math.min(max, width / perPx);
      let size = one;
      const words = text.split(/\s+/).filter(Boolean);
      if (wrap && one < max * WRAP_BELOW && words.length > 1) {
        const half = longestHalf(words);
        const share = half.length / n; // glyph width of the longer line, by its share of the letters
        const two = Math.min(max * WRAP_MAX, width / (perPx * share));
        if (two > one) {
          size = two;
          el.setAttribute("data-wrap", "");
        }
      }
      el.style.fontSize = `${Math.max(1, size)}px`;
    };
    run();
    let alive = true;
    document.fonts?.ready.then(() => alive && run());
    return () => {
      alive = false;
    };
  }, [text, width, max, wrap]);
  return (
    <Tag ref={ref as never} className={className}>
      {text}
    </Tag>
  );
}

/** Longer card text (the quote, the fun fact): wraps, and shrinks until it fits its box. */
function FitBlock({ text, height, max }: { text: string; height: number; max: number }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const run = () => {
      let size = max;
      el.style.fontSize = `${size}px`;
      while (size > 6 && (el.scrollHeight > height || el.scrollWidth > el.clientWidth)) {
        size -= 0.5;
        el.style.fontSize = `${size}px`;
      }
    };
    run();
    let alive = true;
    document.fonts?.ready.then(() => alive && run());
    return () => {
      alive = false;
    };
  }, [text, height, max]);
  return (
    <dd ref={ref} className="tc-text">
      {text}
    </dd>
  );
}

const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Plus-sign dust, densest along a diagonal band through the lower half. */
function Dust({ count, seed }: { count: number; seed: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, n) => {
        const u = rnd(seed + n * 3.1);
        const v = (rnd(seed + n * 7.7) - 0.5) * 0.5;
        return {
          left: 14 + u * 270,
          top: 250 + (1 - u) * 150 + v * 190,
          size: 2 + rnd(seed + n * 1.3) * 5,
          opacity: 0.12 + rnd(seed + n * 9.1) * 0.45,
          delay: `${Math.round(rnd(seed + n * 5.3) * 2600)}ms`,
          twinkle: rnd(seed + n * 2.9) > 0.55,
          hue: ["#fff", "var(--c2)", "var(--c1)"][n % 3],
        };
      }),
    [count, seed],
  );
  return (
    <div className="tc-dust" aria-hidden="true">
      {bits.map((b, n) => (
        <i
          key={n}
          className={b.twinkle ? "tw" : ""}
          style={{ left: b.left, top: b.top, width: b.size, height: b.size, opacity: b.opacity, color: b.hue, animationDelay: b.delay }}
        />
      ))}
    </div>
  );
}

/** Light position and a small tilt, from the pointer or a slow idle drift. */
function useFoil(ref: RefObject<HTMLDivElement | null>, on: boolean, drift: boolean) {
  const ptr = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!on) return;
    const t0 = performance.now();
    let raf = 0;
    let cx = 50;
    let cy = 50;
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const tx = ptr.current ? ptr.current.x : drift ? 50 + 40 * Math.sin(t * 0.8) : 38;
      const ty = ptr.current ? ptr.current.y : drift ? 50 + 32 * Math.cos(t * 0.62) : 34;
      cx += (tx - cx) * 0.1;
      cy += (ty - cy) * 0.1;
      const el = ref.current;
      if (el) {
        el.style.setProperty("--mx", `${cx.toFixed(1)}%`);
        el.style.setProperty("--my", `${cy.toFixed(1)}%`);
        el.style.setProperty("--ry", `${(((cx - 50) / 50) * 8).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${((-(cy - 50) / 50) * 6).toFixed(2)}deg`);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, drift, ref]);
  return {
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      ptr.current = { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
    },
    onPointerLeave: () => {
      ptr.current = null;
    },
  };
}

/** A small four-point sparkle for the tab's disc. */
const Mark = () => (
  <svg viewBox="-12 -12 24 24" aria-hidden="true">
    <path d="M0-9C.8-2.6 2.6-.8 9 0 2.6.8.8 2.6 0 9-.8 2.6-2.6.8-9 0-2.6-.8-.8-2.6 0-9Z" />
  </svg>
);

/** A four-point chrome star: concave sides, taller than wide. */
function Star({ x, y, w, delay }: { x: number; y: number; w: number; delay: number }) {
  const [p, s, a] = useWrapped().palette;
  const id = `st${Math.round(x)}-${Math.round(y)}`;
  return (
    <svg
      className={`tc-star${w < 20 ? " tw" : ""}`}
      viewBox="-30 -50 60 100"
      width={w}
      height={w * 1.667}
      style={{ left: x - w / 2, top: y - w * 0.833, animationDelay: `${delay}ms, ${delay + 500}ms` }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={a} />
          <stop offset=".2" stopColor={shade(p, 0.45)} />
          <stop offset=".4" stopColor={s} />
          <stop offset=".5" stopColor="#F4EEDC" />
          <stop offset=".62" stopColor={p} />
          <stop offset=".85" stopColor={shade(p, 0.45)} />
          <stop offset="1" stopColor={a} />
        </linearGradient>
        <linearGradient id={`${id}v`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4EEDC" stopOpacity=".95" />
          <stop offset=".35" stopColor="#F4EEDC" stopOpacity="0" />
          <stop offset=".65" stopColor={a} stopOpacity="0" />
          <stop offset="1" stopColor={a} stopOpacity=".9" />
        </linearGradient>
      </defs>
      <path d="M0-48C2.4-12 7-3.6 29 0 7 3.6 2.4 12 0 48-2.4 12-7 3.6-29 0-7-3.6-2.4-12 0-48Z" fill={`url(#${id})`} stroke="#2B2B2B" strokeWidth=".8" />
      <path d="M0-48C2.4-12 7-3.6 29 0 7 3.6 2.4 12 0 48-2.4 12-7 3.6-29 0-7-3.6-2.4-12 0-48Z" fill={`url(#${id}v)`} />
      <path d="M0-30C.8-8 2.4-2 12 0 2.4 2 .8 8 0 30-.8 8-2.4 2-12 0-2.4-2-.8-8 0-30Z" fill="#fff" opacity=".85" />
    </svg>
  );
}

/** Stars around the revealed card, in card points: x, y, width (big ones last). */
const STARS: [number, number, number][] = [
  [268, 25, 57], [18, 207, 57], [272, 479, 57], [28, 9, 30], [38, 180, 28], [318, 474, 30],
  [362, -80, 18], [372, -15, 16], [372, 199, 18], [15, 334, 16], [-30, 360, 15], [177, -40, 14],
];

function Shapes() {
  return (
    <div className="tc-shapes">
      <div className="tc-plate">
        <div className="h-base" />
        <div className="h-foil" />
        <div className="h-lines" />
        <div className="h-glitter" />
        <div className="h-glare" />
        <div className="tc-sheen" />
      </div>
      <div className="tc-tab" />
    </div>
  );
}

function Tab({ year, line, score }: { year: number; line: string; score: string }) {
  return (
    <div className="tc-tabtext" aria-hidden="true">
      <span className="tc-disc">
        <Mark />
      </span>
      <span className="tc-wm">
        <b>{year}</b>CEEBEE
      </span>
      <span className="tc-ord" style={{ fontSize: Math.min(12, (140 - TAB_TRACKING * line.length) / (line.length * 0.86)) }}>
        {line}
      </span>
      <span className="tc-score">{score}</span>
    </div>
  );
}

export function ClosingSlide({ slide, onReplay, onShareWrapped, cardSide = "back" }: SlideProps) {
  const { data, palette } = useWrapped();
  const isStatic = useContext(StaticContext);
  const motionOk = useMotionOk();
  const { achiever: a, standing: s, achievements, funFacts, moments } = data;
  const closing = data.closingMessage ?? "See you next semester.";
  // The card wears the student's own colours, the three every slide uses
  // (theme primary, secondary, accent): tab, foil, glow and dust.
  const cardColors = { "--c1": palette[0], "--c2": palette[1], "--c3": palette[2] } as CSSProperties;

  // Exports show one side (cardSide), already holographic.
  const [phase, setPhase] = useState<Phase>(isStatic ? "done" : "sealed");
  const [holo, setHolo] = useState(isStatic);
  const [turn, setTurn] = useState(isStatic && cardSide === "back" ? 180 : 0);
  const [scale, setScale] = useState(0.7);
  const fit = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const foil = useFoil(card, !isStatic && phase === "done", motionOk);

  // Scale the 349 x 489 card to the room the slide leaves for it.
  const measure = useCallback(() => {
    const el = fit.current;
    if (!el) return;
    const k = Math.min((el.clientWidth * 0.9) / CARD_W, el.clientHeight / CARD_H);
    if (k > 0) setScale(k);
  }, []);
  useEffect(() => {
    const el = fit.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);
  // The heading changes with the phase (and may wrap to two lines): re-measure
  // before paint so the card never overlaps it, without waiting on the observer.
  useLayoutEffect(measure, [measure, phase]);

  // The spin: plate turns holographic part-way, and the stars come at the end.
  useEffect(() => {
    if (phase !== "reveal") return;
    const a = window.setTimeout(() => setHolo(true), 1500);
    const b = window.setTimeout(() => setPhase("done"), 2350);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [phase]);

  const activate = () => {
    if (isStatic) return;
    if (phase === "sealed") {
      // The resting turn changes now, under the spin, so it ends on the back with no jump.
      setTurn(180);
      if (motionOk) setPhase("reveal");
      else {
        setHolo(true);
        setPhase("done");
      }
    } else if (phase === "done") {
      setTurn((t) => t + 180);
    }
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    activate();
  };

  // ---- What the card says ----
  const gwa = s.gwa !== undefined ? s.gwa.toFixed(s.gwaDecimals) : undefined;
  const program = a.degreeProgram ?? a.college;
  const front: Stat[] = [
    ...(program ? [{ label: "Program", value: program }] : []),
    ...(a.batch ? [{ label: "Batch", value: a.batch }] : []),
  ];
  const fullName = [a.nickname, a.surname].filter(Boolean).join(" ").toUpperCase();
  // Survivors get their title award where honorific scholars get their GWA.
  const result: Stat | undefined = gwa ? { label: "GWA", value: gwa } : s.award ? { label: "Title award", value: s.award } : undefined;
  const quote = data.hiddenSlides.includes("quote") ? undefined : s.quote;
  const fact = data.hiddenSlides.includes("funFacts") ? undefined : funFacts[3];
  const song = data.hiddenSlides.includes("song") ? undefined : data.song;
  // A GWA is short and sits beside the standing; a title award needs its own
  // row, which leaves less height for the quote and the fun fact.
  const stacked = result !== undefined && !gwa;
  const score = pad2(achievements.length + funFacts.length + moments.length);
  const line = s.label.toUpperCase();

  const showStars = phase === "done" && !isStatic && motionOk;
  const hint = phase === "sealed" ? "Tap the card to reveal your semester" : phase === "done" ? "Tap to flip" : " ";

  return (
    <SlideFrame background={<SlideBands kind={slide.kind} />}>
      <div className={`finale ph-${phase}`}>
        <div className="finale__head">
          <h2 key={phase === "done" ? "done" : "sealed"} className="finale__title">
            {phase === "done" ? "Your semester, wrapped" : "One last card"}
          </h2>
          <p className="finale__sub">{phase === "done" ? closing : (data.semester ?? `${data.year}`)}</p>
        </div>

        <div className="finale__fit" ref={fit}>
          <div className="finale__box" style={{ width: CARD_W * scale, height: CARD_H * scale }}>
            <div className="finale__scale" style={{ transform: `scale(${scale})` }}>
              <div className="finale__glow" aria-hidden="true" style={cardColors} />
              <div className="tc-launch">
                <div
                  className={`tc-flip${phase === "reveal" ? " spin" : ""}${turn % 360 === 180 ? " turned" : ""}`}
                  style={{ transform: isStatic ? "none" : `rotateY(${turn}deg)` }}
                  data-ui
                  role="button"
                  tabIndex={isStatic ? -1 : 0}
                  aria-label={phase === "sealed" ? "Reveal your semester card" : "Flip the card"}
                  onClick={activate}
                  onKeyDown={onKey}
                  onPointerMove={foil.onPointerMove}
                  onPointerLeave={foil.onPointerLeave}
                >
                  <div ref={card} className={`tc${holo ? " holo" : ""}${isStatic ? " flat" : ""}`} style={cardColors}>
                    {/* Front: like the reference card. The PNG renderer ignores 3D flips, so
                        exports draw only the side they ask for, flat. */}
                    {(!isStatic || cardSide === "front") && (
                      <div className="tc-face front">
                        <Shapes />
                        <Dust count={46} seed={3} />
                        <div className="tc-photo">
                          <SafeImage src={s.photo} alt={`Photo of ${a.nickname}`} seed={a.nickname} className="tc-photo__img" />
                        </div>
                        <Fit as="div" className="tc-name" text={a.nickname} width={262} max={70} wrap={false} />
                        <div className="tc-rule" />
                        <dl className="tc-stats">
                          {front.map((st) => (
                            <div key={st.label}>
                              <dt>{st.label}</dt>
                              <Fit as="dd" text={st.value} width={st.label === "Batch" ? 80 : 160} max={44} />
                            </div>
                          ))}
                        </dl>
                        <Tab year={data.year} line={fullName} score={score} />
                      </div>
                    )}

                    {/* Back: standing, GWA or award, quote, the fourth fun fact and the song. */}
                    {(!isStatic || cardSide === "back") && (
                      <div className="tc-face back">
                        <Shapes />
                        <Dust count={18} seed={11} />
                        <Fit as="div" className="tc-name" text={a.nickname} width={256} max={58} wrap={false} />
                        <div className="tc-rule" />
                        <div className="tc-body">
                          <dl className={`tc-stats${result && !stacked ? " tc-stats--pair" : ""}`}>
                            <div>
                              <dt>Standing</dt>
                              <Fit as="dd" text={s.label} width={result && !stacked ? 170 : 262} max={30} />
                            </div>
                            {result && (
                              <div>
                                <dt>{result.label}</dt>
                                <Fit as="dd" text={result.value} width={stacked ? 262 : 82} max={30} />
                              </div>
                            )}
                          </dl>
                          {quote && (
                            <dl>
                              <dt>Quote</dt>
                              <FitBlock text={`“${quote}”`} height={stacked ? 48 : 72} max={17} />
                            </dl>
                          )}
                          {fact && (
                            <dl>
                              <dt>{fact.title ?? "Fun fact"}</dt>
                              <FitBlock text={fact.text} height={stacked ? 48 : 72} max={17} />
                            </dl>
                          )}
                          {song && (
                            <div className="tc-song">
                              <SafeImage src={song.image} alt="" seed={song.album ?? song.title} className="tc-song__img" />
                              <dl>
                                <dt>Song of the semester</dt>
                                <Fit as="dd" text={song.title} width={200} max={24} wrap={false} />
                                {song.artist && <dd className="tc-song__artist">{song.artist}</dd>}
                              </dl>
                            </div>
                          )}
                        </div>
                        <Tab year={data.year} line={line} score={score} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {showStars && STARS.map(([x, y, w], n) => <Star key={n} x={x} y={y} w={w} delay={w > 40 ? 380 + n * 90 : n * 60} />)}
            </div>
          </div>
        </div>

        <div className="finale__foot">
          {!isStatic && (
            <p key={phase} className="finale__hint" aria-live="polite">
              {hint}
            </p>
          )}
          {(onReplay || onShareWrapped) && (
            <div className="finale__actions">
              {onReplay && (
                <button type="button" data-ui className="btn btn--ghost" onClick={onReplay}>
                  <RotateCcw size={18} aria-hidden="true" /> Replay
                </button>
              )}
              {onShareWrapped && (
                <button type="button" data-ui className="btn btn--primary" onClick={onShareWrapped}>
                  Share your Wrapped
                  <span className="btn__well">
                    <Link2 size={17} aria-hidden="true" />
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}
