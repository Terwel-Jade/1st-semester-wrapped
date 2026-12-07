import { SlideFrame } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import funFactsAnimation from "../../assets/lottie/fun-facts.json";
import { FadeWords, Pop, Reveal } from "../common/motion";
import { useWrapped } from "../common/context";
import { pad2, startsWithQuote } from "../../utils/format";
import type { SlideProps } from "./types";

/** One student-written fun fact per slide. */
export function FunFactSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const fact = data.funFacts[slide.index ?? 0];
  if (!fact) return null;

  return (
    <SlideFrame tone={slide.tone} background={<SlideLottie data={funFactsAnimation} tone={slide.tone} />}>
      <div className="fact">
        <Reveal className="kicker">
          Fun fact {pad2((slide.index ?? 0) + 1)}
          {slide.total && slide.total > 1 ? ` / ${pad2(slide.total)}` : ""}
        </Reveal>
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
