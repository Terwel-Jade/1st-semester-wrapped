import { ArrowRight } from "lucide-react";
import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import { Reveal, Words } from "../common/motion";
import { useWrapped } from "../common/context";
import { longestWord } from "../../utils/format";
import type { SlideProps } from "./types";

export function OpeningSlide({ slide, onNext }: SlideProps) {
  const { data } = useWrapped();
  const name = data.achiever.nickname;
  const intro = data.intro ?? "Your semester, in full color.";

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} background={<SlideLottie kind={slide.kind} tone={slide.tone} ink={slide.ink} />}>
      <div className="open">
        <Reveal className="kicker" delay={0.1}>
          {data.semester ?? data.year}
        </Reveal>
        <div className="open__stack">
          <Reveal className="open__year" x={-60} y={0} delay={0.05}>
            <span aria-hidden="true">{data.year}</span>
          </Reveal>
          <h1 className="mega open__name" style={fitStyle(longestWord(name), 1)}>
            <Words text={name} delay={0.2} />
          </h1>
        </div>
        <Reveal className="lede open__intro" delay={0.8}>
          {intro}
        </Reveal>
        {onNext && (
          <Reveal delay={1.1} className="open__cta">
            <button type="button" data-ui className="btn btn--primary btn--lg btn--pulse" onClick={onNext}>
              Unwrap your semester
              <span className="btn__well">
                <ArrowRight size={20} aria-hidden="true" />
              </span>
            </button>
          </Reveal>
        )}
      </div>
    </SlideFrame>
  );
}
