import { useContext, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
// The light build: SVG renderer only, no expression engine (so no `eval`) and a smaller bundle.
import lottie from "lottie-web/build/player/lottie_light";
import { useMotionOk } from "./motion";
import { IntroScrubContext } from "./context";
import { useWrapped } from "./context";
import type { Tone } from "../../utils/theme";
import { COLOURWAY, type Ink } from "../../utils/inks";
import { recolorLottie } from "../../utils/recolorLottie";
import type { SlideKind } from "../../utils/buildSlides";
import { useSlideLottie } from "./lottieAssets";

interface Props {
  /**
   * Which slide this is; its animation (see lottieAssets.ts) loads on demand.
   * Author animations at 9:16, e.g. 1080×1920, with no expressions (the light
   * engine ignores them).
   */
  kind: SlideKind;
  /**
   * Colorama-style recolour: blacks stay black, and the brighter a colour is,
   * the further it climbs the slide tone's three acid colours (dominant →
   * support → accent), so each student's Lottie takes on their own colours.
   * Omit to show the file's own colours.
   */
  tone?: Tone;
  /**
   * The slide's ink. When given, the art is recoloured with the band
   * colourway paired with it (see utils/inks.ts) instead of the tone, so the
   * art blends with the text. Takes precedence over `tone`.
   */
  ink?: Ink;
  /** Blur radius in cqmin (1 ≈ 1% of the frame's short side, so it scales with the slide and export). 0 for none. */
  blur?: number;
  /**
   * Small acid finish, matching the acid background art: saturate + contrast
   * like the acid pools, a slow liquid drift with a slight hue shimmer, and the
   * acid grain on top. Drift and shimmer stop for reduced motion and exports.
   */
  acid?: boolean;
  /** Fraction (0–1) of the timeline to freeze on for exports and reduced motion. */
  still?: number;
  /** Play forward, then in reverse back to the start, then forward again, forever. False plays once. */
  pingPong?: boolean;
}

/**
 * Where the background art last was (0–1 through its timeline, and which way it
 * was playing). The next slide's art picks up from here instead of frame 0, so
 * the motion carries across a slide change; two slides sharing a file simply
 * keep playing. `kind` is the last slide that arrived by the normal transition.
 */
const playhead = { p: 0, dir: 1 as 1 | -1, kind: "" };

/**
 * Full-bleed Lottie behind a slide's content. Cover-fits the 9:16 frame,
 * ping-pongs, and holds one still frame when motion is off (reduced motion,
 * PNG export). SVG renderer, so html-to-image captures it.
 */
export function SlideLottie({ kind, tone, ink, blur = 3, acid = true, still = 0.4, pingPong = true }: Props) {
  const ok = useMotionOk();
  const { tones } = useWrapped();
  const box = useRef<HTMLDivElement>(null);
  const t = tone ? tones[tone] : null;
  const data = useSlideLottie(kind);
  // A slide being dragged (or already dragged in) is on screen as it is: only a
  // normal transition blooms the art in, and not when the previous slide used the same art.
  const dragging = useContext(IntroScrubContext) !== null;
  const [bloom] = useState(() => !dragging && playhead.kind !== kind);
  useEffect(() => {
    if (!dragging) playhead.kind = kind;
  }, [kind, dragging]);
  // Rewrites the animation's own colour values, so the recolour is part of the artwork (and of PNG exports).
  const animation = useMemo(
    () => (data && ink ? recolorLottie(data, COLOURWAY[ink]) : data && t ? recolorLottie(data, [t.hl, t.alt, t.alt2]) : data),
    [data, ink, t?.hl, t?.alt, t?.alt2], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    const el = box.current;
    if (!el || !animation) return;
    const anim = lottie.loadAnimation({
      container: el,
      renderer: "svg",
      loop: false,
      autoplay: ok,
      animationData: JSON.parse(JSON.stringify(animation)), // lottie-web mutates what it is given
      rendererSettings: { preserveAspectRatio: "xMidYMid slice" },
    });
    // Draw only the file's own frames (24 fps) instead of interpolating one per
    // display refresh (60–120 Hz): far fewer repaints of a blurred background,
    // which keeps phones smooth and cool, with no visible difference.
    anim.setSubframe(false);
    if (!ok) {
      anim.addEventListener("DOMLoaded", () => anim.goToAndStop(Math.round(anim.totalFrames * still), true));
    } else if (pingPong) {
      let dir = playhead.dir;
      anim.addEventListener("DOMLoaded", () => {
        anim.setDirection(dir);
        anim.goToAndPlay(Math.min(anim.totalFrames - 1, playhead.p * anim.totalFrames), true);
      });
      anim.addEventListener("enterFrame", () => {
        playhead.p = anim.currentFrame / anim.totalFrames;
        playhead.dir = dir;
      });
      // Reached an end: turn around. The reversed run ends back at frame 0 and flips again.
      anim.addEventListener("complete", () => {
        dir = dir === 1 ? -1 : 1;
        anim.setDirection(dir);
        anim.play();
      });
    }
    return () => anim.destroy();
  }, [animation, ok, pingPong, still]);

  return (
    <>
      <div className={`slide-lottie${acid ? " slide-lottie--acid" : ""}`} aria-hidden="true" style={blurStyle(blur)}>
        <div ref={box} className={`slide-lottie__art${ok && bloom ? " slide-lottie__art--in" : ""}`} />
      </div>
      {acid && <span className="slide-lottie__grain" aria-hidden="true" />}
    </>
  );
}

/**
 * Blur radius as a CSS variable (the filter itself is in CSS, so the acid finish
 * can add to it). The box overhangs the slide by twice the blur radius (see
 * .slide-lottie) so the faded edge, and the drift, stay off-screen.
 */
function blurStyle(blur: number): CSSProperties {
  return { "--blur": `${Math.max(0, blur)}cqmin`, "--overhang": `${Math.max(blur * 2, 4)}cqmin` } as CSSProperties;
}
