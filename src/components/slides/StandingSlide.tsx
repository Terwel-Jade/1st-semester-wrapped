import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { Counter, Reveal, Words } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { useWrapped } from "../common/context";
import { longestWord } from "../../utils/format";
import type { SlideProps } from "./types";

export function StandingSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const s = data.standing;
  const nick = data.achiever.nickname;

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} color={slide.color} background={<SlideBands kind={slide.kind} ink={slide.ink} />}>
      <div className="standing">
        <h2 className="mega standing__label" style={fitStyle(longestWord(s.label), 1)}>
          <Words text={s.label} delay={0.1} />
        </h2>
        <Reveal delay={0.3} className="standing__imgwrap">
          <SafeImage src={s.photo} alt={`Photo of ${nick}`} seed={nick} className="standing__img" />
        </Reveal>
        <Reveal delay={0.9} className="standing__text">
          {s.gwa !== undefined && (
            <p>
              You closed the semester with a general weighted average of{" "}
              <Counter className="standing__key" value={s.gwa} format={(n) => n.toFixed(s.gwaDecimals)} delay={1.0} />.
            </p>
          )}
          {s.award && (
            <p>
              Your title award: <span className="standing__key">“{s.award}”</span>
            </p>
          )}
          {s.gwa === undefined && !s.award && <p>Your academic standing this semester.</p>}
        </Reveal>
      </div>
    </SlideFrame>
  );
}
