import { SlideFrame } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { Counter, FadeText, Reveal, Words } from "../common/motion";
import { useWrapped } from "../common/context";
import { formatNumber, longestWord, splitFact } from "../../utils/format";
import type { SlideProps } from "./types";

/** One student-written fun fact per slide, set as a stat: label, giant answer, unit, small aside. */
export function FunFactSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const fact = data.funFacts[slide.index ?? 0];
  if (!fact) return null;
  const { value, unit, note } = splitFact(fact.text);
  // Short answers go giant, full sentences stay readable; the longest word always fits the column.
  const size = value.length <= 12 ? 22 : value.length <= 40 ? 11 : 7.5;
  // Whole numbers count up ("14,678", "-7", "99+", "> 1"); ratios like "1:08" and words don't.
  const num = /^([<>~]?\s*)(-?\d[\d,]*)([+%]?)$/.exec(value);
  const charEm = num ? 0.85 : 1.1; // letters run wider than digits in this face

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} color={slide.color} background={<SlideBands kind={slide.kind} ink={slide.ink} form={(slide.index ?? 0) % 2 ? "diagonal" : "glows"} />}>
      <div className="fact">
        {fact.title && (
          <div className="fact__label">
            <FadeText text={fact.title} delay={0.1} />
          </div>
        )}
        <div className="fact__text" style={{ fontSize: `min(${size}cqw, calc(86cqw / ${longestWord(value) * charEm}))` }}>
          {num ? (
            <Reveal delay={0.2}>
              <Counter value={Number(num[2].replace(/,/g, ""))} format={(n) => `${num[1]}${formatNumber(Math.round(n) || 0)}${num[3]}`} />
            </Reveal>
          ) : (
            <Words text={value} delay={0.2} />
          )}
        </div>
        {unit && (
          <div className="fact__label">
            <FadeText text={unit} delay={0.3} />
          </div>
        )}
        {note && (
          <div className="fact__note">
            <FadeText text={note} delay={0.9} />
          </div>
        )}
      </div>
    </SlideFrame>
  );
}
