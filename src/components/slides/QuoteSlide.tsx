import { SlideFrame } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { FadeText, Pop, Reveal } from "../common/motion";
import { useWrapped } from "../common/context";
import { startsWithQuote } from "../../utils/format";
import type { SlideProps } from "./types";

/** The student's "yap mo": motto, quote, joke or pun about the semester. */
export function QuoteSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const quote = data.standing.quote;
  if (!quote) return null;

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} color={slide.color} background={<SlideBands kind={slide.kind} ink={slide.ink} />}>
      <div className="message">
        <Pop as="div" delay={0.1} rotate={0} className="message__mark mega">
          “
        </Pop>
        <div className={`lede message__text${startsWithQuote(quote) ? " hang" : ""}`}>
          <FadeText text={quote} delay={0.15} />
        </div>
        <Reveal delay={0.9} className="message__sign">
          — {data.achiever.nickname}
        </Reveal>
      </div>
    </SlideFrame>
  );
}
