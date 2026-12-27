import { useContext, useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";
import { AnimatePresence, cubicBezier, motion, type MotionStyle } from "framer-motion";
import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { EASE, FadeText, Reveal, Words, useMotionOk } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { IntroScrubContext, StaticContext, useWrapped } from "../common/context";
import { resolveAsset } from "../../utils/assets";
import { longestWord } from "../../utils/format";
import { thumbnails } from "../../utils/thumbnail";
import type { Moment } from "../../types/wrapped";
import type { SlideProps } from "./types";

const TITLE = "Best Moments";

/** Sets the numbers in a sentence in the bright ink ("812 commits in 96 days"). */
export function Highlighted({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\d[\d,.:]*)/).map((part, i) =>
        i % 2 ? (
          <strong key={i} className="moments__num">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

/*
 * Cover grid, measured from Spotify Wrapped 2026
 * (github.com/Dhaiwat10/spotify-wrapped-design-language, CoverGrid).
 * All sizes are in pt on a 402 pt wide story.
 */
const COLS = 5;
const ROWS = 11;
const PITCH = 82;
const REST = 25;
const LENS_SPEED = 460;
/** Shortest move between neighbouring tiles, in seconds; each move eases in and out. */
const MIN_HOP = 0.45;
const glide = cubicBezier(0.45, 0, 0.35, 1);
/** The lens roams this long, then settles on the first photo in the middle. */
const ROAM_SECONDS = 4.5;
const MID_ROW = 5;
const pt = (n: number) => `${(n / 402) * 100}cqw`;

interface Tile {
  row: number;
  /** Position from the centre of the slide. */
  x: number;
  y: number;
}

const TILES: Tile[] = Array.from({ length: COLS * ROWS }, (_, i) => {
  const row = Math.floor(i / COLS);
  return { row, x: ((i % COLS) - 2) * PITCH, y: (row - MID_ROW) * PITCH };
});
/** Rows the lens visits: any higher and it lights up photos behind the title. */
const LENS_TILES = TILES.filter((t) => t.row >= MID_ROW && t.row <= 7);

/** Which photo a tile shows: the first in the middle, and never the same one side by side or stacked. */
function photoAt(t: Tile, count: number) {
  const n = t.x / PITCH + (t.row - MID_ROW) * (count > 2 ? 2 : 1);
  return ((n % count) + count) % count;
}

/** Tiles near the lens grow and light up; the rest stay small and dim. */
function lensStyle(t: Tile, lens: { x: number; y: number }) {
  const d = Math.hypot(t.x - lens.x, t.y - lens.y);
  const size = d < 40 ? PITCH : d < 175 ? PITCH - 0.42 * (d - 40) : REST;
  const lit = (size - REST) / (PITCH - REST);
  return { transform: `scale(${(size / PITCH).toFixed(3)})`, opacity: (0.13 + 0.87 * lit).toFixed(3) };
}

/** Every photo's thumbnail, by index; empty until all are ready, so the wall comes in whole. */
function useThumbnails(moments: Moment[], enabled: boolean) {
  const [thumbs, setThumbs] = useState<string[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void thumbnails(moments.map((m) => resolveAsset(m.image) ?? "")).then((t) => alive && setThumbs(t));
    return () => {
      alive = false;
    };
  }, [moments, enabled]);
  return thumbs;
}

interface Opened {
  moment: Moment;
  alt: string;
  seed: string;
  /** Null when the photo is missing and its tile shows generated art. */
  thumb: string | null;
  /** Width over height. */
  aspect: number;
  /** The tile it flies from: offset from the slide's centre (px) and size relative to the open photo. */
  from: { x: number; y: number; scale: number };
}

/** One photo at full size with its caption. A tap anywhere, Escape or Enter closes it. */
function PhotoView({ photo, onClose }: { photo: Opened; onClose: () => void }) {
  const ok = useMotionOk();
  const root = useRef<HTMLDivElement>(null);
  // The light thumbnail does the flying; decoding the original waits until it has landed.
  const [landed, setLanded] = useState(!ok || !photo.thumb);
  useEffect(() => root.current?.focus({ preventScroll: true }), []);
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
  const tile = { ...photo.from, opacity: 0 };
  return (
    <div
      ref={root}
      className="moments-view"
      data-ui
      role="dialog"
      aria-modal="true"
      aria-label={`${photo.alt}. Press Escape to close.`}
      tabIndex={-1}
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key === "Enter") onClose();
        // Nothing else to focus in here, and arrows must not change slide behind it.
        if (e.key === "Tab" || e.key === "Enter") e.preventDefault();
        if (e.key.startsWith("Arrow")) e.stopPropagation();
      }}
    >
      <motion.div className="moments-view__shade" {...fade} transition={{ duration: 0.35 }} />
      <figure className="moments-view__figure">
        <motion.div
          className="moments-view__photo"
          style={{ "--aspect": photo.aspect, backgroundImage: photo.thumb ? `url("${photo.thumb}")` : undefined } as MotionStyle}
          initial={ok ? tile : { opacity: 0 }}
          animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
          exit={ok ? tile : { opacity: 0 }}
          transition={{ duration: 0.5, ease: EASE, opacity: { duration: 0.2 } }}
          onAnimationComplete={() => setLanded(true)}
        >
          {landed && <SafeImage src={photo.moment.image} alt={photo.alt} seed={photo.seed} className="moments-view__full" />}
        </motion.div>
        {photo.moment.caption && (
          <motion.figcaption className="moments-view__caption" {...fade} transition={{ duration: 0.3 }}>
            <Highlighted text={photo.moment.caption} />
          </motion.figcaption>
        )}
      </figure>
    </div>
  );
}

/**
 * The student's photos as a full-screen wall of small, dim tiles, repeated to
 * fill it, with a lens of full-size tiles roaming across until it settles in
 * the middle. Tapping a tile flies its photo up to full size, with its caption
 * if it has one. Swipes on the wall still change slide. Exports show the
 * settled wall.
 */
export function MomentsSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const isStatic = useContext(StaticContext);
  const intro = useContext(IntroScrubContext);
  const ok = useMotionOk();
  const moments = data.moments;
  const count = moments.length;
  const thumbs = useThumbnails(moments, !isStatic);
  const grid = useRef<HTMLDivElement>(null);
  const press = useRef({ x: 0, y: 0 });
  const opener = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState<Opened | null>(null);
  const paused = useRef(false);
  const ready = isStatic || thumbs.length === count;

  // The lens waits for the photos, and while the slide is still being dragged into view.
  const roaming = ok && ready && (!intro || intro.live);
  useEffect(() => {
    const el = grid.current;
    if (!roaming || !el) return;
    let from = { x: 0, y: 0 };
    let to = from;
    let hop = 0; // seconds into this hop
    let hopTime = 0;
    let elapsed = 0;
    let last = performance.now();
    let raf = requestAnimationFrame(function frame(now) {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      raf = requestAnimationFrame(frame);
      if (paused.current) return; // a photo is open
      elapsed += dt;
      hop += dt;
      if (hop >= hopTime) {
        if (elapsed >= ROAM_SECONDS && to.x === 0 && to.y === 0) cancelAnimationFrame(raf); // settled
        else {
          from = to;
          const others = LENS_TILES.filter((t) => t.x !== from.x || t.y !== from.y);
          to = elapsed >= ROAM_SECONDS ? { x: 0, y: 0 } : others[Math.floor(Math.random() * others.length)];
          hop = 0;
          hopTime = Math.max(MIN_HOP, Math.hypot(to.x - from.x, to.y - from.y) / LENS_SPEED);
        }
      }
      const p = glide(Math.min(1, hop / hopTime));
      const lens = { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p };
      TILES.forEach((t, i) => Object.assign((el.children[i].firstElementChild as HTMLElement).style, lensStyle(t, lens)));
    });
    return () => cancelAnimationFrame(raf);
  }, [roaming]);

  if (count === 0) return null;

  const show = (e: ReactMouseEvent<HTMLButtonElement>, photo: number) => {
    // A swipe that began on a tile is not a tap (keyboard clicks have detail 0).
    if (e.detail > 0 && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) return;
    const tile = e.currentTarget.firstElementChild!.getBoundingClientRect();
    const wall = e.currentTarget.parentElement!.getBoundingClientRect();
    const img = e.currentTarget.querySelector("img");
    const aspect = img?.naturalWidth ? img.naturalWidth / img.naturalHeight : 1;
    // The open photo's width, as set in CSS (.moments-view__photo).
    const width = Math.min(0.88 * wall.width, 0.64 * wall.height * aspect);
    opener.current = e.currentTarget;
    paused.current = true;
    setOpen({
      moment: moments[photo],
      alt: alt(photo),
      seed: seed(photo),
      thumb: img ? thumbs[photo] : null,
      aspect,
      from: {
        x: tile.left + tile.width / 2 - (wall.left + wall.width / 2),
        y: tile.top + tile.height / 2 - (wall.top + wall.height / 2),
        scale: tile.width / width,
      },
    });
  };
  const close = () => {
    setOpen(null);
    paused.current = false;
    // After the wall stops being inert.
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  };

  const seed = (i: number) => moments[i].caption ?? `${data.achiever.nickname} ${i + 1}`;
  const alt = (i: number) => moments[i].caption ?? `Moment ${i + 1} with CeeBee`;
  /** Screen readers and the Tab key get each photo once, not every copy. */
  const firstCopy = moments.map((_, i) => TILES.findIndex((t) => t.row >= MID_ROW && photoAt(t, count) === i));

  return (
    <SlideFrame background={<SlideBands kind={slide.kind} />}>
      <Reveal delay={0.1} y={0} className="moments-wall">
        <div
          ref={grid}
          className={`moments-wall__grid${ready ? " is-ready" : ""}`}
          onPointerDown={(e) => (press.current = { x: e.clientX, y: e.clientY })}
          {...(open ? { inert: "" } : {})}
        >
          {TILES.map((t, i) => {
            const photo = photoAt(t, count);
            const main = firstCopy[photo] === i;
            return (
              <button
                key={i}
                type="button"
                className="moments-wall__tile"
                style={{ left: `calc(50% + ${pt(t.x)})`, top: `calc(50% + ${pt(t.y)})` }}
                tabIndex={main && !isStatic ? 0 : -1}
                aria-hidden={!main}
                aria-label={`Open photo ${photo + 1} of ${count}${moments[photo].caption ? `: ${moments[photo].caption}` : ""}`}
                onClick={(e) => show(e, photo)}
              >
                <span className="moments-wall__lens" style={lensStyle(t, { x: 0, y: 0 }) as CSSProperties}>
                  <SafeImage
                    src={isStatic ? moments[photo].image : thumbs[photo]}
                    alt=""
                    seed={seed(photo)}
                    className="moments-wall__photo"
                    fallback={ready ? undefined : <span />}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      <div className="moments">
        <h2 className="moments__title" style={fitStyle(longestWord(TITLE), 1.02)}>
          <Words text={TITLE} delay={0.15} />
        </h2>
        {!isStatic && (
          <p className="moments__hint">
            <FadeText text="Tap a photo to open it" delay={ROAM_SECONDS} />
          </p>
        )}
      </div>

      <AnimatePresence>{open && <PhotoView key="view" photo={open} onClose={close} />}</AnimatePresence>
    </SlideFrame>
  );
}
