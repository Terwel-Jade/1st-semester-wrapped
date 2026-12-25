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
        <div className="standing__imgwrap">
          {/* The same photo again, small and filtered, scattered behind the main one. */}
          <div aria-hidden="true">
            {["mono", "sepia", "vivid", "cool"].map((look, i) => (
              <Reveal key={look} delay={0.5 + i * 0.1} className={`standing__echo standing__echo--${look}`}>
                <SafeImage src={s.photo} alt="" seed={nick} className="standing__img" />
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.3} className="standing__img">
            <SafeImage src={s.photo} alt={`Photo of ${nick}`} seed={nick} className="standing__img" />
          </Reveal>
        </div>
        <Reveal delay={0.9} className="standing__text">
          {s.gwa !== undefined && (
            <p>
              You closed the semester with a GWA of{" "}
              <Counter className="standing__key" value={s.gwa} format={(n) => n.toFixed(s.gwaDecimals)} delay={1.0} />.
            </p>
          )}
          {s.award && (
            <p>
              <span className="standing__key">“{s.award}”</span>
            </p>
          )}
          {s.gwa === undefined && !s.award && <p>Let's Goooooo!</p>}
        </Reveal>
      </div>
    </SlideFrame>
  );
}
