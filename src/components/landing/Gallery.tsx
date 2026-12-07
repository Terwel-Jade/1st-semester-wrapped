import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Maximize2, X } from "lucide-react";
import type { GalleryPhoto } from "../../brand";
import { resolveAsset } from "../../utils/assets";
import { hash } from "../../utils/format";
import { ACID } from "../../utils/theme";

/** How far a swipe must travel to change photo, in pixels. */
const SWIPE_PX = 60;

/** Acid pairings for the fallback art: dominant, support, accent. */
const COMBOS: [string, string, string][] = [
  [ACID.coral, ACID.yellow, ACID.violet],
  [ACID.violet, ACID.blue, ACID.lime],
  [ACID.blue, ACID.coral, ACID.violet],
  [ACID.lime, ACID.violet, ACID.blue],
];

function orbStyle(seed: string, i: number): CSSProperties {
  const h = hash(`${seed}-${i}`);
  const [o1, o2, o3] = COMBOS[i % COMBOS.length];
  return { "--o1": o1, "--o2": o2, "--o3": o3, "--from": `${(h >> 2) % 360}deg` } as CSSProperties;
}

/** The photo, or generated colour art while the file is missing or fails to load. */
function Photo({ photo, index, className, alt }: { photo: GalleryPhoto; index: number; className: string; alt: string }) {
  const url = resolveAsset(photo.image);
  const [failed, setFailed] = useState(!url);
  return failed ? (
    <span className={`orb ${className}`} style={orbStyle(photo.title, index)} role="img" aria-label={alt} />
  ) : (
    <img className={className} src={url} alt={alt} draggable={false} decoding="async" onError={() => setFailed(true)} />
  );
}

/** How long the strip takes to glide to the next photo or back, in ms (matches the CSS). */
const SETTLE_MS = 320;

/**
 * Gallery cards for the "Wrapped for you" shelf. Tapping a card opens the
 * photo in a popup (Escape, the close button or a tap outside closes it).
 *
 * In the popup the photos sit side by side on a strip. Dragging sideways
 * (finger or mouse) moves the strip with the pointer, so the neighbouring
 * photo peeks in, growing and brightening as it comes; past SWIPE_PX (or a
 * quick flick) the strip glides over to it, otherwise it springs back. The
 * arrow keys glide the same way.
 */
export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const count = photos.length;

  const [dragX, setDragX] = useState(0);
  const [settling, setSettling] = useState(false);
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const drag = useRef<{ id: number; x: number; y: number; t: number; horizontal: boolean | null } | null>(null);
  const swiped = useRef(false);

  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    busy.current = false;
    drag.current = null;
    setSettling(false);
    setDragX(0);
    setOpen((i) => {
      if (i !== null) cards.current[i]?.focus({ preventScroll: true });
      return null;
    });
  }, []);

  /** Glide the strip to `to` px, then run `done` once it has arrived. */
  const settle = useCallback((to: number, done?: () => void) => {
    busy.current = true;
    setSettling(true);
    setDragX(to);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      // Swap in the new photo and reset the strip in the same render, so the
      // photo that just slid into the middle stays exactly where it is.
      setSettling(false);
      setDragX(0);
      done?.();
      busy.current = false;
    }, SETTLE_MS);
  }, []);

  const step = useCallback(
    (d: 1 | -1) => {
      if (count < 2 || busy.current) return;
      const width = box.current?.clientWidth ?? window.innerWidth;
      settle(-d * width, () => setOpen((i) => (i === null ? i : (i + d + count) % count)));
    },
    [count, settle],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onPointerDown = (e: ReactPointerEvent) => {
    // Every new press starts as a tap (even one that can't swipe), so an
    // earlier swipe never stops a later tap from closing the popup.
    swiped.current = false;
    if (count < 2 || busy.current || (e.target as Element).closest("button")) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), horizontal: null };
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (d.horizontal === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      d.horizontal = Math.abs(dx) > Math.abs(dy);
      if (d.horizontal) {
        try {
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
        } catch {
          // The pointer is already gone; the swipe still works without capture.
        }
      }
    }
    if (d.horizontal) {
      swiped.current = true;
      setDragX(dx);
    }
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.horizontal) return;
    const dx = e.clientX - d.x;
    const fast = Math.abs(dx) / Math.max(1, performance.now() - d.t) > 0.5;
    if (Math.abs(dx) > SWIPE_PX || (fast && Math.abs(dx) > 20)) step(dx < 0 ? 1 : -1);
    else settle(0);
  };

  useEffect(() => {
    if (open === null) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Tab") {
        // The close button is the only control: keep focus on it.
        e.preventDefault();
        closeBtn.current?.focus();
      }
    };
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open === null, close, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = open === null ? undefined : photos[open];
  const width = box.current?.clientWidth || window.innerWidth;
  /** How far through the swipe we are, 0 to 1: drives the peek's scale and fade. */
  const progress = Math.min(1, Math.abs(dragX) / width);
  const offsets = count > 1 ? [-1, 0, 1] : [0];

  return (
    <>
      {photos.map((p, i) => (
        <button
          key={`${p.image}-${i}`}
          ref={(el) => {
            cards.current[i] = el;
          }}
          type="button"
          className="sp-card"
          style={orbStyle(p.title, i)}
          onClick={() => setOpen(i)}
          aria-label={`Open photo: ${p.title}${p.caption ? `, ${p.caption}` : ""}`}
        >
          <Photo photo={p} index={i} className="sp-card__art" alt="" />
          <span className="sp-card__glass">
            <span className="sp-card__text">
              <span className="sp-card__name">{p.title}</span>
              {p.caption && <span className="sp-card__tag">{p.caption}</span>}
            </span>
            <span className="sp-card__play" aria-hidden="true">
              <Maximize2 size={15} />
            </span>
          </span>
        </button>
      ))}

      {current && open !== null && (
        <div
          ref={box}
          className={`lightbox${settling ? " is-settling" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          aria-roledescription={count > 1 ? "Photo viewer. Swipe or use the arrow keys for other photos." : undefined}
          style={{ "--drag": `${dragX}px`, "--p": progress } as CSSProperties}
          onClick={(e) => {
            // A tap anywhere but on the photo itself closes the popup (the
            // backdrop, the space around the photo, the caption). A swipe that
            // ends there is not a tap.
            if (swiped.current || (e.target as Element).closest(".lightbox__img")) return;
            close();
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {offsets.map((o) => {
            const i = (open + o + count) % count;
            const p = photos[i];
            return (
              <div
                // Keyed by photo, so the photo that slides into the middle keeps its
                // element (no reload flash). Two photos would repeat, so key by position.
                key={count > 2 ? i : o}
                className={`lightbox__slide${o === 0 ? " is-current" : ""}`}
                style={{ "--o": o } as CSSProperties}
                aria-hidden={o !== 0 || undefined}
              >
                <figure className="lightbox__figure">
                  <Photo key={i} photo={p} index={i} className="lightbox__img" alt={p.caption ?? p.title} />
                  <figcaption className="lightbox__caption">
                    <strong>{p.title}</strong>
                    {p.caption && <span>{p.caption}</span>}
                    {count > 1 && (
                      <span className="lightbox__count">
                        {i + 1} / {count}
                      </span>
                    )}
                  </figcaption>
                </figure>
              </div>
            );
          })}
          <button ref={closeBtn} type="button" className="lightbox__btn lightbox__close" onClick={close} aria-label="Close photo">
            <X size={22} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
