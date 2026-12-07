import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import standingAnimation from "../../assets/lottie/standing.json";
import { Burst, Counter, Pop, Reveal, Words } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { useWrapped } from "../common/context";
import { longestWord } from "../../utils/format";
import type { SlideProps } from "./types";

export function StandingSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const s = data.standing;
  const nick = data.achiever.nickname;

  return (
    <SlideFrame tone={slide.tone} background={<SlideLottie data={standingAnimation} tone={slide.tone} />}>
      <div className="standing">
        <div className="standing__visual">
          <Reveal y={60} className="standing__imgwrap">
            <div className="bob standing__bob">
              <div className="standing__offset" aria-hidden="true" />
              <SafeImage src={s.photo} alt={`Photo of ${nick}`} seed={nick} className="standing__img" />
            </div>
            <span className="standing__badge-anchor">
              <Burst delay={0.75} />
              <Pop delay={0.7} rotate={-8} className="sticker standing__badge">
                {s.honorific ? "★ Honors" : "Survived!"}
              </Pop>
            </span>
          </Reveal>
        </div>
        <div className="standing__text">
          <Reveal className="kicker" delay={0.1}>
            Your academic standing
          </Reveal>
          <h2 className="mega standing__label" style={fitStyle(longestWord(s.label), 0.7)}>
            <Words text={s.label} delay={0.25} />
          </h2>
          {s.gwa !== undefined && (
            <Reveal delay={0.7} className="standing__stat">
              <small>General weighted average</small>
              <Counter
                className="standing__gwa"
                value={s.gwa}
                format={(n) => n.toFixed(s.gwaDecimals)}
                delay={0.8}
              />
            </Reveal>
          )}
          {s.award && (
            <Reveal delay={0.9} className="standing__stat">
              <small>Title award</small>
              <span className="lede hang standing__award">“{s.award}”</span>
            </Reveal>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}
