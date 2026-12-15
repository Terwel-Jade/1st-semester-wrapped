import { useLayoutEffect, useRef } from "react";
import { useMotionOk } from "./motion";
import type { Ink } from "../../utils/inks";
import type { SlideKind } from "../../utils/buildSlides";
import { mountBands, type BandForm } from "../../utils/bands";

/**
 * Which band form each kind of slide sits on. Text slides get forms that keep
 * the middle clear; slides with a hero object (photo, cover, card) get a halo
 * or spot behind it, moved by `y` (pt on the 440 × 956 story) to where the
 * object sits, so the text around it stays on ground.
 */
const SLIDE_ART: Record<SlideKind, { form: BandForm; y?: number }> = {
  opening: { form: "arcs" },
  profile: { form: "diagonal" },
  standing: { form: "halo", y: -90 }, // behind the photo
  quote: { form: "corners" },
  achievements: { form: "rings" },
  funFact: { form: "glows" },
  moments: { form: "corners" },
  song: { form: "spot", y: -87 }, // behind the cover
  closing: { form: "spot", y: 40 }, // behind the card; the steep edge keeps the title and buttons on ground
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
export function SlideBands({ kind, ink, form }: Props) {
  const ok = useMotionOk();
  const cv = useRef<HTMLCanvasElement>(null);
  const art = form ? { form } : SLIDE_ART[kind];
  // Layout effect: the still frame is painted before the export captures the slide.
  useLayoutEffect(
    () => (cv.current ? mountBands(cv.current, art.form, ink, !ok, art.y) : undefined),
    [art.form, art.y, ink, ok],
  );

  return (
    <>
      <canvas ref={cv} className="slide-bands" aria-hidden="true" />
      <span className="slide-bands__grain" aria-hidden="true" />
    </>
  );
}
