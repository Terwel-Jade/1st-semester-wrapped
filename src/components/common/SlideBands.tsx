import { useLayoutEffect, useRef } from "react";
import { useMotionOk } from "./motion";
import type { Ink } from "../../utils/inks";
import type { SlideKind } from "../../utils/buildSlides";
import { mountBands, type BandForm } from "../../utils/bands";

/** Which band form each kind of slide sits on; the forms keep the middle (or the hero's ring) clear for content. */
const SLIDE_FORM: Record<SlideKind, BandForm> = {
  opening: "arcs",
  profile: "spot",
  standing: "diagonal",
  quote: "corners",
  achievements: "rings",
  funFact: "glows",
  moments: "corners",
  song: "halo",
  closing: "arcs",
};

interface Props {
  kind: SlideKind;
  /** The slide's ink; the bands use the colourway paired with it (utils/inks.ts). */
  ink: Ink;
  /** Overrides the kind's form, e.g. to vary consecutive slides of one kind. */
  form?: BandForm;
}

/**
 * Full-bleed contour-band art behind a slide's content. Grows in and drifts
 * while motion is on; one settled frame for reduced motion and PNG exports.
 */
export function SlideBands({ kind, ink, form = SLIDE_FORM[kind] }: Props) {
  const ok = useMotionOk();
  const cv = useRef<HTMLCanvasElement>(null);
  // Layout effect: the still frame is painted before the export captures the slide.
  useLayoutEffect(() => (cv.current ? mountBands(cv.current, form, ink, !ok) : undefined), [form, ink, ok]);

  return (
    <>
      <canvas ref={cv} className="slide-bands" aria-hidden="true" />
      <span className="slide-bands__grain" aria-hidden="true" />
    </>
  );
}
