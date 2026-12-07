import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import achieverAnimation from "../../assets/lottie/achiever.json";
import { Pop, Reveal, Words } from "../common/motion";
import { useWrapped } from "../common/context";
import { longestWord } from "../../utils/format";
import type { SlideProps } from "./types";

export function ProfileSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const a = data.achiever;
  const rows = [
    { label: "Batch", value: a.batch },
    { label: "College", value: a.college },
    { label: "Degree program", value: a.degreeProgram },
  ].filter((r): r is { label: string; value: string } => Boolean(r.value));

  return (
    <SlideFrame tone={slide.tone} background={<SlideLottie data={achieverAnimation} tone={slide.tone} />}>
      <div className="who">
        <div className="who__top">
          <Reveal className="kicker">Meet the achiever</Reveal>
          <Pop delay={0.55} rotate={6} className="sticker who__sticker">
            Main character
          </Pop>
        </div>
        <div className="who__name">
          <h2 className="mega who__nick" style={fitStyle(longestWord(a.nickname), 0.7)}>
            <Words text={a.nickname} delay={0.15} />
          </h2>
          {a.surname && (
            <div className="mega outline who__sur" style={fitStyle(longestWord(a.surname), 0.7)}>
              <Words text={a.surname} delay={0.35} />
            </div>
          )}
        </div>
        {rows.length > 0 && (
          <div className="facts-wrap">
            <dl className="facts">
              <div className="facts__rule" aria-hidden="true" />
              {rows.map((r, i) => (
                <Reveal key={r.label} delay={0.75 + i * 0.12} x={40} y={0} className="facts__row">
                  <dt>{r.label}</dt>
                  <dd>{r.value}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
        )}
      </div>
    </SlideFrame>
  );
}
