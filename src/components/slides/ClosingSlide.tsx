import { Link2, RotateCcw } from "lucide-react";
import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import endingAnimation from "../../assets/lottie/ending.json";
import { Confetti, Reveal, Words } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { AcidField } from "../common/AcidField";
import { useWrapped } from "../common/context";
import { longestWord } from "../../utils/format";
import type { SlideProps } from "./types";

interface RecapRow {
  key: string;
  label: string;
  value: string;
  sub?: string;
}

export function ClosingSlide({ slide, onReplay, onShareWrapped }: SlideProps) {
  const { data } = useWrapped();
  const { achiever: a, standing: s, achievements } = data;
  const song = data.hiddenSlides.includes("song") ? undefined : data.song;
  const fullName = [a.nickname, a.surname].filter(Boolean).join(" ");
  const closing = data.closingMessage ?? "See you next semester.";
  const program = [a.degreeProgram, a.batch ? `Batch ${a.batch}` : undefined].filter(Boolean).join(" · ");
  const byline = song ? [song.artist, song.album].filter(Boolean).join(" · ") : "";

  // The hero is the song when there is one; otherwise the achiever's photo and standing.
  const heroTitle = song ? song.title : s.label;

  const rows: RecapRow[] = [
    { key: "achiever", label: "Achiever", value: fullName, sub: program || undefined },
    // Without a song, the standing is already the headline.
    ...(song ? [{ key: "standing", label: "Standing", value: s.label }] : []),
    ...(s.gwa !== undefined
      ? [{ key: "gwa", label: "GWA", value: s.gwa.toFixed(s.gwaDecimals) }]
      : s.award
        ? [{ key: "award", label: "Title award", value: s.award }]
        : []),
    ...(achievements.length > 0
      ? [{ key: "achv", label: "Achievements", value: `${achievements.length} unlocked` }]
      : []),
  ];

  return (
    <SlideFrame tone={slide.tone} background={<SlideLottie data={endingAnimation} tone={slide.tone} />}>
      <div className={`closing${song ? "" : " closing--nosong"}`}>
        <Confetti />

        {/* The achiever's photo, and with a song, a record sliding out from
            behind it (like a record half out of its sleeve) with the song's
            cover as its label. */}
        <div className="closing__hero">
          <AcidField variant="halo" className="acid--bleed" />
          <div className={song ? "closing__deck" : "closing__deck closing__deck--solo"}>
            {song && (
              <Reveal x={-90} y={0} delay={0.45} className="closing__record-wrap">
                <span className="closing__record">
                  <SafeImage
                    src={song.image}
                    alt={`${song.title} cover`}
                    seed={song.album ?? song.title}
                    className="closing__label"
                  />
                </span>
              </Reveal>
            )}
            <Reveal y={40} rotate={-3} delay={0.1} className="closing__stack">
              <span className="closing__card closing__card--a" aria-hidden="true" />
              <span className="closing__card closing__card--b" aria-hidden="true" />
              <SafeImage src={s.photo} alt={`Photo of ${a.nickname}`} seed={a.nickname} className="closing__cover" />
            </Reveal>
          </div>
        </div>

        <div className="closing__body">
          <div className="closing__head">
            <h2 className="mega closing__title" style={fitStyle(longestWord(heroTitle), 0.7)}>
              <Words text={heroTitle} delay={0.35} />
            </h2>
            {byline && (
              <Reveal delay={0.55} className="closing__byline">
                {byline}
              </Reveal>
            )}
          </div>

          <div className="closing__recap">
            {rows.length > 0 && (
              <ol className="closing__list">
                {rows.map((r, i) => (
                  <li key={r.key}>
                    <Reveal delay={0.7 + i * 0.12} y={20} className="closing__row">
                      <span className="closing__num" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="closing__rowtext">
                        <small>{r.label}</small>
                        <strong>{r.value}</strong>
                        {r.sub && <em>{r.sub}</em>}
                      </span>
                    </Reveal>
                  </li>
                ))}
              </ol>
            )}

            <Reveal delay={0.8 + rows.length * 0.12} className="lede closing__message">
              {closing}
            </Reveal>

            {(onReplay || onShareWrapped) && (
              <Reveal delay={1 + rows.length * 0.12} className="closing__actions">
                {onReplay && (
                  <button type="button" data-ui className="btn btn--ghost" onClick={onReplay}>
                    <RotateCcw size={18} aria-hidden="true" /> Replay
                  </button>
                )}
                {onShareWrapped && (
                  <button type="button" data-ui className="btn btn--primary" onClick={onShareWrapped}>
                    Share your Wrapped
                    <span className="btn__well">
                      <Link2 size={17} aria-hidden="true" />
                    </span>
                  </button>
                )}
              </Reveal>
            )}
          </div>
        </div>
      </div>
    </SlideFrame>
  );
}
