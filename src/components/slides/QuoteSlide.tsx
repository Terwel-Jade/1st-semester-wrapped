import { SlideFrame } from "../common/SlideFrame";
import { FadeWords, Pop, Reveal } from "../common/motion";
import { useWrapped } from "../common/context";
import type { SlideProps } from "./types";

/** The student's "yap mo": motto, quote, joke or pun about the semester. */
export function QuoteSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const quote = data.standing.quote;
  if (!quote) return null;

  // Shorter quotes get bigger type.
  const len = quote.length;
  const size = len < 70 ? 10.5 : len < 140 ? 8 : len < 260 ? 6.2 : 5;

  return (
    <SlideFrame tone={slide.tone} shapes={7}>
      <div className="message">
        <Reveal className="kicker">Yap of the semester</Reveal>
        <Pop as="div" delay={0.1} rotate={0} className="message__mark mega">
          “
        </Pop>
        <div className="serif message__text" style={{ fontSize: `min(${size}cqmin, ${size * 1.9}cqw)` }}>
          <FadeWords text={quote} delay={0.35} />
        </div>
        <Reveal delay={1.3} x={50} y={0} className="message__sign">
          — {data.achiever.nickname}
        </Reveal>
      </div>
    </SlideFrame>
  );
}
