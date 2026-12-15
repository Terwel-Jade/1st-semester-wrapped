import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { Reveal, Words } from "../common/motion";
import { useWrapped } from "../common/context";
import type { SlideProps } from "./types";

const MAX_SHOWN = 8;

/**
 * Achievements as a ranked list, like a "top languages" story: a wide
 * coral heading, then each entry with a small rank number and its title in
 * extra-wide heavy type. The first entry is set in paper to lead the list;
 * the rest are coral. Descriptions sit underneath in small muted text.
 */
export function AchievementsSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const items = data.achievements.slice(0, MAX_SHOWN);
  if (items.length === 0) return null;

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} color={slide.color} background={<SlideBands kind={slide.kind} ink={slide.ink} />}>
      <div className={`achv${items.length > 5 ? " achv--long" : ""}`}>
        <div className="achv__head">
          <h2 className="achv__title" style={fitStyle(12, 1.02)}>
            <Words text="Extra credit" delay={0.1} />
          </h2>
        </div>
        <ol className="achv__list">
          {items.map((a, i) => (
            <li key={`${i}-${a.title}`}>
              <Reveal delay={0.45 + i * 0.1} y={28} className={`achv__row${i === 0 ? " is-top" : ""}`}>
                <span className="achv__num" aria-hidden="true">
                  {i + 1}
                </span>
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
