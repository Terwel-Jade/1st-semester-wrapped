import { ChevronLeft, ChevronRight } from "lucide-react";
import { pad2 } from "../../utils/format";

interface Props {
  index: number;
  count: number;
  onPrev: () => void;
  onNext: () => void;
}

export function NavControls({ index, count, onPrev, onNext }: Props) {
  return (
    <div className="nav" data-ui>
      <button type="button" className="icon-btn icon-btn--lg" onClick={onPrev} disabled={index === 0} aria-label="Previous slide">
        <ChevronLeft size={26} aria-hidden="true" />
      </button>
      <span className="nav__count" aria-hidden="true">
        {pad2(index + 1)} / {pad2(count)}
      </span>
      <button type="button" className="icon-btn icon-btn--lg" onClick={onNext} disabled={index === count - 1} aria-label="Next slide">
        <ChevronRight size={26} aria-hidden="true" />
      </button>
    </div>
  );
}
