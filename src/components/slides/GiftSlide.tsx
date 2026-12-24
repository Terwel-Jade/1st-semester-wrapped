import { useContext, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { Reveal, Words, useMotionOk } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { IntroScrubContext, StaticContext, useWrapped } from "../common/context";
import { Highlighted } from "./MomentsSlide";
import { longestWord } from "../../utils/format";
import { playGiftSound } from "../../utils/giftSound";
import { SEMESTER_ITEMS, type PlaceholderShape } from "../../utils/semesterItems";
import type { SlideProps } from "./types";

const HEADLINE = "The semester left you a gift";

type Phase = "closed" | "opening" | "open";

/** Seconds from the tap until the item, sitting on the open box, starts to grow. */
const OPEN_SECONDS = 1.4;
/** How high the lid lifts (viewBox units): enough to clear the item sitting on the box. */
const LID_LIFT = 130;

/*
 * Chrome stops taken from the reference's heart box: red-orange sides with a
 * dark reflection band and a green glint at the far edge, a teal top running
 * into blue, hot-pink rims and ribbon. The same on every slide, so the box
 * reads as a real lit object rather than tinted by the slide's ink.
 * `dir` is the gradient direction: "v" top to bottom, "h" left to right, else diagonal.
 */
type Stops = [number, string][];
const CHROME: Record<string, { stops: Stops; dir?: "v" | "h" }> = {
  left: { stops: [[0, "#FF7A45"], [0.3, "#E8432E"], [0.52, "#4A0E1C"], [0.68, "#D8392C"], [1, "#FF8A4F"]], dir: "v" },
  right: { stops: [[0, "#E8432E"], [0.4, "#B92A28"], [0.68, "#2A0912"], [0.86, "#3FBF6A"], [1, "#A6E86A"]], dir: "h" },
  lidTop: { stops: [[0, "#4CCB9E"], [0.5, "#2E9C78"], [0.82, "#2A7FD0"], [1, "#4A5CF0"]] },
  lidLeft: { stops: [[0, "#FF5A8A"], [1, "#E8432E"]], dir: "h" },
  lidRight: { stops: [[0, "#E8432E"], [0.6, "#7A1A22"], [1, "#3FBF6A"]], dir: "h" },
  inside: { stops: [[0, "#FF9AC8"], [0.5, "#D9478E"], [1, "#6A1A4A"]], dir: "v" },
  ribbon: { stops: [[0, "#FFA0C8"], [0.5, "#E8508A"], [1, "#FF8AB8"]], dir: "v" },
  ribbonTop: { stops: [[0, "#FFA0C8"], [1, "#D9346F"]] },
  bow: { stops: [[0, "#FF9AC4"], [0.35, "#D9346F"], [0.55, "#3A0A20"], [0.75, "#E8432E"], [1, "#FF9A5A"]], dir: "h" },
};

const RIM = "#FF6FA0";

/** Defines every CHROME gradient once per SVG, under ids `${prefix}-${name}`. */
function ChromeDefs({ prefix }: { prefix: string }) {
  return (
    <>
      {Object.entries(CHROME).map(([name, { stops, dir }]) => (
        <linearGradient key={name} id={`${prefix}-${name}`} x1="0" y1="0" x2={dir === "v" ? 0 : 1} y2={dir === "h" ? 0 : 1}>
          {stops.map(([o, c]) => (
            <stop key={o} offset={o} stopColor={c} />
          ))}
        </linearGradient>
      ))}
    </>
  );
}

/*
 * The box in a three-quarter view (viewBox 240 x 240). The body is a cube
 * whose open top is a rhombus. Opening lifts the lid straight up and lights
 * the inside; the item then appears on the box (drawn by GiftSlide).
 */
function GiftBox({ phase, onOpened }: { phase: Phase; onOpened: () => void }) {
  const p = useId().replace(/:/g, "");
  const g = (name: string) => `url(#${p}-${name})`;
  const opening = phase === "opening";
  const shut = phase === "closed";
  const t = { duration: OPEN_SECONDS, ease: [0.65, 0, 0.35, 1] as const };

  return (
    <svg viewBox="0 0 240 240" className="gift__svg" aria-hidden="true">
      <defs>
        <ChromeDefs prefix={p} />
      </defs>

      <g transform="translate(0 14)">
        {/* Body: left and right faces, ribbons, the reference's thin grooves, a pink front edge. */}
        <polygon points="44,104 120,130 120,216 44,190" fill={g("left")} />
        <polygon points="120,130 196,104 196,190 120,216" fill={g("right")} />
        <polygon points="73,114 91,120.2 91,206.2 73,200" fill={g("ribbon")} />
        <polygon points="149,120.2 167,114 167,200 149,206.2" fill={g("ribbon")} />
        <g fill="none" stroke={RIM} strokeOpacity="0.7" strokeWidth="1.4">
          <polyline points="44,168 120,194 196,168" />
          <polyline points="44,175 120,201 196,175" />
        </g>
        <line x1="120" y1="131" x2="120" y2="215" stroke={RIM} strokeOpacity="0.8" strokeWidth="1.6" />

        {/* Inside of the box: dark, then lit pink as it opens. */}
        <polygon points="44,104 120,78 196,104 120,130" fill="#2A0A1E" />
        <motion.polygon
          points="44,104 120,78 196,104 120,130"
          fill={g("inside")}
          initial={false}
          animate={{ opacity: opening ? [0, 0, 0.9] : shut ? 0 : 0.9 }}
          transition={{ ...t, times: [0, 0.35, 1] }}
        />

        {/* Lid with ribbon and bow: lifts straight up, then hovers while the item appears beneath it. */}
        <motion.g
          initial={false}
          animate={{ y: opening ? [0, -LID_LIFT, -LID_LIFT] : shut ? 0 : -LID_LIFT }}
          transition={{ ...t, times: [0, 0.4, 1] }}
          onAnimationComplete={() => opening && onOpened()}
        >
          <polygon points="38,80 120,110 120,132 38,102" fill={g("lidLeft")} />
          <polygon points="120,110 202,80 202,102 120,132" fill={g("lidRight")} />
          <polygon points="38,80 120,50 202,80 120,110" fill={g("lidTop")} />
          <polygon points="72,92.4 92,99.8 92,121.8 72,114.4" fill={g("ribbon")} />
          <polygon points="148,99.8 168,92.4 168,114.4 148,121.8" fill={g("ribbon")} />
          <polygon points="72,92.4 92,99.8 168,67.6 148,60.2" fill={g("ribbonTop")} />
          <polygon points="148,99.8 168,92.4 92,60.2 72,67.6" fill={g("ribbonTop")} />
          <polyline points="38,80 120,110 202,80" fill="none" stroke={RIM} strokeWidth="1.8" strokeLinejoin="round" />
          <polyline points="38,80 120,50 202,80" fill="none" stroke={RIM} strokeOpacity="0.6" strokeWidth="1.2" strokeLinejoin="round" />
          <g fill="none" stroke={g("bow")} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
            <path d="M118 78 C 98 40, 58 38, 64 64 C 68 82, 100 82, 118 78" />
            <path d="M122 78 C 142 40, 182 38, 176 64 C 172 82, 140 82, 122 78" />
          </g>
          <rect x="109" y="68" width="22" height="18" rx="7" fill={g("bow")} />
        </motion.g>
      </g>
    </svg>
  );
}

const SHAPES: Record<PlaceholderShape, JSX.Element> = {
  orb: <circle cx="100" cy="100" r="74" />,
  star: <polygon points="100,22 121,76 178,78 133,113 149,170 100,137 51,170 67,113 22,78 79,76" />,
  diamond: <polygon points="100,22 172,100 100,178 28,100" />,
  hexagon: <polygon points="100,24 166,62 166,138 100,176 34,138 34,62" />,
  triangle: <polygon points="100,30 172,162 28,162" />,
  clover: (
    <>
      <circle cx="100" cy="66" r="40" />
      <circle cx="64" cy="124" r="40" />
      <circle cx="136" cy="124" r="40" />
    </>
  ),
};

/**
 * Shown when the item's image (utils/semesterItems.ts) is missing or fails to load.
 * Same chrome as the box: a dark extruded side, a banded face, a pink rim.
 */
function PlaceholderItem({ shape }: { shape: PlaceholderShape }) {
  const p = useId().replace(/:/g, "");
  const round = { strokeWidth: 12, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 200 200" className="gift__svg" aria-hidden="true">
      <defs>
        <ChromeDefs prefix={p} />
        <clipPath id={`${p}-face`}>{SHAPES[shape]}</clipPath>
      </defs>
      <g transform="translate(7 9)" fill="#2A0912" stroke="#2A0912" {...round}>
        {SHAPES[shape]}
      </g>
      <g fill={`url(#${p}-left)`} stroke={RIM} {...round}>
        {SHAPES[shape]}
      </g>
      <g clipPath={`url(#${p}-face)`}>
        <ellipse cx="80" cy="72" rx="22" ry="11" fill="#fff" opacity="0.4" transform="rotate(-32 80 72)" />
      </g>
    </svg>
  );
}

/**
 * "Semester item": a gift box to drag about and tap open. Dragging only moves
 * it (it springs home); a tap, click or Enter opens it, kept minimal: the lid
 * lifts, the item appears sitting on the box, then it grows to full size as
 * the box fades into the background. Exports show the opened item.
 */
export function GiftSlide({ slide }: SlideProps) {
  const { data, muted } = useWrapped();
  const isStatic = useContext(StaticContext);
  const ok = useMotionOk();
  const [phase, setPhase] = useState<Phase>(isStatic ? "open" : "closed");
  const dragged = useRef(false);
  const stopSound = useRef<(() => void) | undefined>(undefined);
  const x = useMotionValue(0);
  const tilt = useTransform(x, [-160, 160], [-14, 14]);
  // Cut the whoosh when the visitor mutes or leaves the slide.
  useEffect(() => () => stopSound.current?.(), [muted]);
  const item = SEMESTER_ITEMS.find((i) => i.id === data.semesterItem);
  if (!item) return null;

  const open = () => {
    if (dragged.current || phase !== "closed") return;
    setPhase(ok ? "opening" : "open");
    if (!muted) stopSound.current = playGiftSound();
  };

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} color={slide.color} background={<SlideBands kind={slide.kind} ink={slide.ink} />}>
      <div className="gift" style={{ "--gift-glow": item.glow } as CSSProperties}>
        <div className="gift__head" aria-live="polite">
          {phase === "open" ? (
            // Mounted after the intro has run: animate on its own clock, not the slide's scrubbed one.
            <IntroScrubContext.Provider value={null}>
              <Reveal delay={1.0} className="gift__sub">
                {item.subtitle}
              </Reveal>
              <h2 className="gift__title" style={fitStyle(longestWord(item.title), 1.02)}>
                <Words text={item.title} delay={1.1} />
              </h2>
            </IntroScrubContext.Provider>
          ) : (
            <motion.div initial={false} animate={{ opacity: phase === "closed" ? 1 : 0 }} transition={{ duration: 0.3 }}>
              <h2 className="gift__headline" style={fitStyle(longestWord(HEADLINE), 1.02)}>
                <Words text={HEADLINE} delay={0.1} />
              </h2>
            </motion.div>
          )}
        </div>

        <div className="gift__stage">
          {ok && (
            <motion.span
              className="gift__glow"
              aria-hidden="true"
              initial={false}
              animate={{ opacity: phase === "closed" ? 0 : 0.55, scale: phase === "closed" ? 0.5 : 1 }}
              transition={{ duration: 1.2, ease: "easeOut" }}
            />
          )}

          <AnimatePresence>
            {phase !== "open" && (
              <motion.div
                key="box"
                className="gift__box-wrap"
                // Fades back into the background as the item grows in front of it.
                exit={{ opacity: 0, scale: 0.9, filter: "blur(8px)", transition: { duration: 1.4, ease: [0.4, 0, 0.2, 1] } }}
              >
                <Reveal delay={0.3} y={50} rotate={-4} className="gift__fill">
                  <motion.button
                    type="button"
                    className="gift__box"
                    data-ui
                    aria-label="Open the gift"
                    disabled={phase !== "closed"}
                    drag={phase === "closed"}
                    dragSnapToOrigin
                    dragElastic={0.9}
                    dragTransition={{ bounceStiffness: 260, bounceDamping: 14 }}
                    whileDrag={{ scale: 1.06 }}
                    whileTap={{ scale: 0.96 }}
                    style={{ x, rotate: tilt }}
                    onPointerDown={() => (dragged.current = false)}
                    onDragStart={() => (dragged.current = true)}
                    onClick={open}
                  >
                    <div className={phase === "closed" && ok ? "gift__float" : "gift__fill"}>
                      <GiftBox phase={phase} onOpened={() => setPhase("open")} />
                    </div>
                  </motion.button>
                </Reveal>
              </motion.div>
            )}
          </AnimatePresence>

          {phase !== "closed" && (
            <motion.div
              className="gift__item"
              // Opening: rises a little out of the box and sits on it, small. Open: grows to full size
              // in the centre as the box fades behind it.
              initial={ok ? { opacity: 0, y: "-8%", scale: 0.3 } : false}
              animate={phase === "opening" ? { opacity: 1, y: "-22%", scale: 0.4 } : { opacity: 1, y: 0, scale: 1 }}
              transition={
                phase === "opening"
                  ? { delay: OPEN_SECONDS * 0.32, duration: 0.55, ease: [0.16, 1, 0.3, 1] }
                  : { duration: 1.8, ease: [0.4, 0, 0.15, 1] } // relaxed: eases in gently, long soft landing
              }
            >
              <SafeImage src={item.image} alt={item.title} seed={item.title} className="gift__img" fallback={<PlaceholderItem shape={item.shape} />} />
            </motion.div>
          )}
        </div>

        <div className="gift__foot">
          {phase === "open" ? (
            <IntroScrubContext.Provider value={null}>
              <Reveal delay={1.5} y={6} className="gift__desc">
                <p>
                  <Highlighted text={item.description} />
                </p>
              </Reveal>
            </IntroScrubContext.Provider>
          ) : (
            <motion.div initial={false} animate={{ opacity: phase === "closed" ? 1 : 0 }} transition={{ duration: 0.3 }}>
              <Reveal delay={0.9} y={6} className="gift__hint">
                Tap to open it.
              </Reveal>
            </motion.div>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}
