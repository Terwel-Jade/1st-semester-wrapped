import { SlideFrame } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import { FadeWords, Pop } from "../common/motion";
import { useWrapped } from "../common/context";
import { startsWithQuote } from "../../utils/format";
import type { SlideProps } from "./types";

/** One student-written fun fact per slide. */
export function FunFactSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const fact = data.funFacts[slide.index ?? 0];
  if (!fact) return null;

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} background={<SlideLottie kind={slide.kind} tone={slide.tone} ink={slide.ink} />}>
      <div className="fact">
        {fact.title && (
          <Pop as="div" delay={0.2} rotate={-2} className="sticker fact__title">
            {fact.title}
          </Pop>
        )}
        <div className={`fact__text${startsWithQuote(fact.text) ? " hang" : ""}`}>
          <FadeWords text={fact.text} delay={0.4} />
        </div>
      </div>
    </SlideFrame>
  );
}
