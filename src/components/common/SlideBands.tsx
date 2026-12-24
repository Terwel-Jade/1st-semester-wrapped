import { useLayoutEffect, useRef } from "react";
import { useMotionOk } from "./motion";
import type { Ink } from "../../utils/inks";
import type { SlideKind } from "../../utils/buildSlides";
import { SOFT_FORMS, mountBands, type BandForm } from "../../utils/bands";
import { mountStreaks } from "../../utils/streaks";

/**
 * Which band form each kind of slide sits on. Text slides get forms that keep
 * the middle clear; slides with a hero object (photo, cover, card) get a
 * haze or spot behind it, moved by `y` (pt on the 440 × 956 story) to where the
 * object sits, so the text around it stays on ground.
 */
const SLIDE_ART: Record<SlideKind, { form: BandForm | "streaks"; y?: number }> = {
  opening: { form: "arcs" },
  profile: { form: "diagonal" },
  standing: { form: "streaks" }, // flying out from behind the photo
  quote: { form: "corners" },
  achievements: { form: "rings" },
  funFact: { form: "glows" },
  moments: { form: "corners" },
  gift: { form: "haze" }, // dim, so the gift box and the item stand out
  song: { form: "spot", y: -87 }, // behind the cover
  closing: { form: "sweep" }, // light in two corners only, so the card is the brightest thing on the slide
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
    () => {
      if (!cv.current) return;
      if (art.form === "streaks") return mountStreaks(cv.current, ink, !ok);
      return mountBands(cv.current, art.form, ink, !ok, art.y);
    },
    [art.form, art.y, ink, ok],
  );

  const look = art.form === "streaks" ? " slide-bands--sharp" : SOFT_FORMS.has(art.form) ? " slide-bands--soft" : "";
  const bleed = art.form === "sweep" ? " slide-bands--bleed" : "";

  return (
    <>
      <canvas ref={cv} className={`slide-bands${look}${bleed}`} aria-hidden="true" />
      <span className="slide-bands__grain" aria-hidden="true" />
    </>
  );
}
