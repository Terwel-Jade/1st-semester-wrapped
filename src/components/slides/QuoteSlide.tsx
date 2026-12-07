import { SlideFrame } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import yapAnimation from "../../assets/lottie/yap.json";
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
    <SlideFrame tone={slide.tone} background={<SlideLottie data={yapAnimation} tone={slide.tone} />}>
      <div className="message">
        <Reveal className="kicker">Yap of the semester</Reveal>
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
