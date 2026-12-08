import { SlideFrame } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import { FadeWords, Pop, Reveal } from "../common/motion";
import { useWrapped } from "../common/context";
import { startsWithQuote } from "../../utils/format";
import type { SlideProps } from "./types";

/** The student's "yap mo": motto, quote, joke or pun about the semester. */
export function QuoteSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const quote = data.standing.quote;
  if (!quote) return null;

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} background={<SlideLottie kind={slide.kind} tone={slide.tone} ink={slide.ink} />}>
      <div className="message">
        <Pop as="div" delay={0.1} rotate={0} className="message__mark mega">
          “
        </Pop>
        <div className={`lede message__text${startsWithQuote(quote) ? " hang" : ""}`}>
          <FadeWords text={quote} delay={0.35} />
        </div>
        <Reveal delay={1.3} x={50} y={0} className="message__sign">
          — {data.achiever.nickname}
        </Reveal>
      </div>
    </SlideFrame>
  );
}
