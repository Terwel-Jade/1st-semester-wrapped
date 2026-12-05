import { ArrowRight } from "lucide-react";
import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { Reveal, Words } from "../common/motion";
import { useWrapped } from "../common/context";
import { longestWord } from "../../utils/format";
import type { SlideProps } from "./types";

export function OpeningSlide({ slide, onNext }: SlideProps) {
  const { data } = useWrapped();
  const name = data.achiever.nickname;
  const intro = data.intro ?? "Here is how your semester went.";
  const tape = Array.from({ length: 8 }, () => `Semester Wrapped ✺ `).join("");

  return (
    <SlideFrame tone={slide.tone} shapes={0}>
      <div className="open">
        <Reveal className="kicker" delay={0.1}>
          Semester Wrapped · {data.semester ?? data.year}
        </Reveal>
        <div className="open__stack">
          <Reveal className="open__year" x={-60} y={0} delay={0.05}>
            <span aria-hidden="true">{data.year}</span>
          </Reveal>
          <h1 className="mega open__name" style={fitStyle(longestWord(name), 30, 0.7)}>
            <Words text={name} delay={0.2} />
          </h1>
        </div>
        <Reveal className="serif open__intro" delay={0.8}>
          {intro}
        </Reveal>
        <Reveal className="tape" rotate={-3} x={-120} y={0} delay={0.55}>
          <div className="tape__track" aria-hidden="true">{tape}</div>
        </Reveal>
        {onNext && (
          <Reveal delay={1.1} className="open__cta">
            <button type="button" data-ui className="btn btn--hl btn--lg btn--pulse" onClick={onNext}>
              Unwrap your semester <ArrowRight size={22} aria-hidden="true" />
            </button>
          </Reveal>
        )}
      </div>
    </SlideFrame>
  );
}
