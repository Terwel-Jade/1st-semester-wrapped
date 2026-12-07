import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import type { GalleryPhoto } from "../../brand";
import { resolveAsset } from "../../utils/assets";
import { hash } from "../../utils/format";
import { ACID } from "../../utils/theme";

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

/**
 * Gallery cards for the "Wrapped for you" shelf. Tapping a card opens the
 * photo in a popup (Escape, the close button or a tap outside closes it;
 * the arrows or arrow keys move between photos).
 */
export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const count = photos.length;

  const close = useCallback(() => {
    setOpen((i) => {
      if (i !== null) cards.current[i]?.focus({ preventScroll: true });
      return null;
    });
  }, []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + count) % count)), [count]);

  useEffect(() => {
    if (open === null) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Tab") {
        // Keep focus inside the popup.
        const items = [...document.querySelectorAll<HTMLElement>(".lightbox button")];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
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
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={current.title} onClick={close}>
          <figure className="lightbox__figure" onClick={(e) => e.stopPropagation()}>
            <Photo key={open} photo={current} index={open} className="lightbox__img" alt={current.caption ?? current.title} />
            <figcaption className="lightbox__caption">
              <strong>{current.title}</strong>
              {current.caption && <span>{current.caption}</span>}
              {count > 1 && (
                <span className="lightbox__count">
                  {open + 1} / {count}
                </span>
              )}
            </figcaption>
          </figure>
          <button ref={closeBtn} type="button" className="lightbox__btn lightbox__close" onClick={close} aria-label="Close photo">
            <X size={22} aria-hidden="true" />
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                className="lightbox__btn lightbox__nav lightbox__nav--prev"
                onClick={(e) => {
                  e.stopPropagation();
                  step(-1);
                }}
                aria-label="Previous photo"
              >
                <ChevronLeft size={24} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="lightbox__btn lightbox__nav lightbox__nav--next"
                onClick={(e) => {
                  e.stopPropagation();
                  step(1);
                }}
                aria-label="Next photo"
              >
                <ChevronRight size={24} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
