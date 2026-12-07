import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import extraCreditAnimation from "../../assets/lottie/extra-credit.json";
import { Pop, Reveal, Words } from "../common/motion";
import { useWrapped } from "../common/context";
import { pad2 } from "../../utils/format";
import type { SlideProps } from "./types";

const MAX_SHOWN = 8;

export function AchievementsSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const items = data.achievements.slice(0, MAX_SHOWN);
  if (items.length === 0) return null;

  return (
    <SlideFrame tone={slide.tone} background={<SlideLottie data={extraCreditAnimation} tone={slide.tone} />}>
      <div className="achv">
        <div className="achv__head">
          <Reveal className="kicker">Additional achievements</Reveal>
          <h2 className="mega achv__title" style={fitStyle(6, 0.7)}>
            <Words text="Extra credit" delay={0.15} />
          </h2>
        </div>
        <ol className="achv__list">
          {items.map((a, i) => (
            <li key={`${i}-${a.title}`}>
              <Reveal delay={0.5 + i * 0.1} x={-50} y={0} className="achv__row">
                <Pop delay={0.65 + i * 0.1} rotate={0} className="achv__num outline">
                  <span aria-hidden="true">{pad2(i + 1)}</span>
                </Pop>
                <span className="achv__main">
                  <strong>{a.title}</strong>
                  {a.description && <small>{a.description}</small>}
                </span>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </SlideFrame>
  );
}
