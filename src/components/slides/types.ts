import type { SlideDef } from "../../utils/buildSlides";

export interface SlideProps {
  slide: SlideDef;
  /** Advance to the next slide (opening slide button). Omitted in exports. */
  onNext?: () => void;
  /** Jump back to the first slide (closing slide button). Omitted in exports. */
  onReplay?: () => void;
  /** Share the person's Wrapped URL (closing slide button). Omitted in exports. */
  onShareWrapped?: () => void;
  /** Side of the closing card to draw. Exports only; defaults to the back. */
  cardSide?: "front" | "back";
}
