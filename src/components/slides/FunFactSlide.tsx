import { SlideFrame } from "../common/SlideFrame";
import { FadeWords, Pop, Reveal } from "../common/motion";
import { useWrapped } from "../common/context";
import { pad2 } from "../../utils/format";
import type { SlideProps } from "./types";

/** One student-written fun fact per slide. Longer text gets smaller type so it always fits. */
export function FunFactSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const fact = data.funFacts[slide.index ?? 0];
  if (!fact) return null;

  const len = fact.text.length;
  const size = len <= 36 ? 11.5 : len <= 80 ? 8.6 : len <= 140 ? 6.6 : len <= 220 ? 5.4 : 4.6;

  return (
    <SlideFrame tone={slide.tone} shapes={6}>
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
        <div className="fact__text" style={{ fontSize: `min(${size}cqmin, ${size * 1.9}cqw)` }}>
          <FadeWords text={fact.text} delay={0.4} />
        </div>
      </div>
    </SlideFrame>
  );
}
