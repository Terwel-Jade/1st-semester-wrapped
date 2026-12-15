import { SlideFrame } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { FadeText, Pop } from "../common/motion";
import { useWrapped } from "../common/context";
import { startsWithQuote } from "../../utils/format";
import type { SlideProps } from "./types";

/** One student-written fun fact per slide. */
export function FunFactSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const fact = data.funFacts[slide.index ?? 0];
  if (!fact) return null;

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} color={slide.color} background={<SlideBands kind={slide.kind} ink={slide.ink} form={(slide.index ?? 0) % 2 ? "diagonal" : "glows"} />}>
      <div className="fact">
        {fact.title && (
          <Pop as="div" delay={0.1} rotate={-2} className="sticker fact__title">
            {fact.title}
          </Pop>
        )}
        <div className={`fact__text${startsWithQuote(fact.text) ? " hang" : ""}`}>
          <FadeText text={fact.text} delay={0.2} />
        </div>
      </div>
    </SlideFrame>
  );
}
