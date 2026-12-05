import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { Pop, Reveal, Words } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { StaticContext, useWrapped } from "../common/context";
import { longestWord, pad2 } from "../../utils/format";
import type { SlideProps } from "./types";

const TITLE = "Best Moments with CeeBee";

/**
 * The student's photos in a carousel. Swipe (touch), drag (mouse), the arrow
 * buttons or the dots move between photos. The carousel is marked data-ui so
 * a swipe on it moves photos rather than slides. Exports show the first photo.
 */
export function MomentsSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const isStatic = useContext(StaticContext);
  const moments = data.moments;
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; id: number } | null>(null);

  const count = moments.length;
  const current = moments[Math.min(index, count - 1)];

  const goTo = useCallback(
    (i: number, smooth = true) => {
      const el = track.current;
      const to = Math.max(0, Math.min(count - 1, i));
      setIndex(to);
      if (el) el.scrollTo({ left: to * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
    },
    [count],
  );

  // Keep the visible photo in place when the slide is resized (rotation, window resize).
  useEffect(() => {
    const el = track.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      el.scrollLeft = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) * el.clientWidth;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onScroll = () => {
    const el = track.current;
    if (!el || drag.current) return;
    const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
    if (i !== index) setIndex(Math.max(0, Math.min(count - 1, i)));
  };

  // Mouse drag (touch and trackpads scroll natively with snapping).
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !track.current) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, id: e.pointerId };
    track.current.setPointerCapture(e.pointerId);
    track.current.classList.add("is-dragging");
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !track.current) return;
    track.current.scrollLeft = d.left - (e.clientX - d.x);
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = track.current;
    if (!d || d.id !== e.pointerId || !el) return;
    drag.current = null;
    el.classList.remove("is-dragging");
    const dx = e.clientX - d.x;
    const w = Math.max(1, el.clientWidth);
    const from = Math.round(d.left / w);
    // A short, deliberate drag is enough to change photo.
    goTo(Math.abs(dx) > w * 0.12 ? from + (dx < 0 ? 1 : -1) : from);
  };

  // With the carousel focused, arrow keys move photos instead of slides.
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    e.stopPropagation();
    goTo(index + (e.key === "ArrowRight" ? 1 : -1));
  };

  if (count === 0) return null;

  return (
    <SlideFrame tone={slide.tone} acid={5}>
      <div className="moments">
        <div className="moments__head">
          <Reveal className="kicker">Camera roll</Reveal>
          <h2 className="mega moments__title" style={fitStyle(longestWord(TITLE))}>
            <Words text={TITLE} delay={0.15} />
          </h2>
        </div>

        <Reveal delay={0.45} y={50} rotate={-2} className="moments__frame">
          <div className="moments__card" data-ui>
            <div
              ref={track}
              className="moments__track"
              onScroll={onScroll}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={onKeyDown}
              tabIndex={isStatic ? -1 : 0}
              role="group"
              aria-roledescription="carousel"
              aria-label={`${TITLE}: photo ${index + 1} of ${count}`}
            >
              {(isStatic ? moments.slice(0, 1) : moments).map((m, i) => (
                <div
                  key={i}
                  className="moments__item"
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${count}`}
                  aria-hidden={i !== index}
                >
                  <SafeImage
                    src={m.image}
                    alt={m.caption ?? `Moment ${i + 1} with CeeBee`}
                    seed={m.caption ?? `${data.achiever.nickname} ${i + 1}`}
                    className="moments__photo"
                  />
                </div>
              ))}
            </div>

            {count > 1 && !isStatic && (
              <>
                <button
                  type="button"
                  className="icon-btn moments__arrow moments__arrow--prev"
                  onClick={() => goTo(index - 1)}
                  disabled={index === 0}
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn moments__arrow moments__arrow--next"
                  onClick={() => goTo(index + 1)}
                  disabled={index === count - 1}
                  aria-label="Next photo"
                >
                  <ChevronRight size={22} aria-hidden="true" />
                </button>
              </>
            )}

            {count > 1 && (
              <Pop delay={0.9} className="sticker moments__count">
                {pad2((isStatic ? 0 : index) + 1)} / {pad2(count)}
              </Pop>
            )}
          </div>
        </Reveal>

        <div className="moments__foot">
          <p className="lede moments__caption" aria-live="polite">
            {(isStatic ? moments[0] : current).caption ?? " "}
          </p>
          {count > 1 && !isStatic && (
            <div className="moments__dots" data-ui role="tablist" aria-label="Choose a photo">
              {moments.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Photo ${i + 1}`}
                  className={`moments__dot${i === index ? " is-active" : ""}`}
                  onClick={() => goTo(i)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}
