import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideLottie } from "../common/SlideLottie";
import endingAnimation from "../../assets/lottie/ending.json";
import { Equalizer, Pop, Reveal, Words } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { useWrapped } from "../common/context";
import { longestWord } from "../../utils/format";
import type { SlideProps } from "./types";

export function SongSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const song = data.song;
  if (!song) return null;
  const byline = [song.artist, song.album].filter(Boolean).join(" · ");

  return (
    <SlideFrame tone={slide.tone} background={<SlideLottie data={endingAnimation} tone={slide.tone} />}>
      <div className="song">
        <Reveal className="kicker">Song for the semester</Reveal>
        <div className="song__stage">
          <Reveal x={-90} y={0} delay={0.55} className="song__disc-wrap">
            <span className="song__disc" aria-hidden="true" />
          </Reveal>
          <Reveal rotate={-5} y={50} className="song__cover-wrap">
            <div className="bob song__bob">
              <SafeImage src={song.image} alt={`${song.title} cover`} seed={song.album ?? song.title} className="song__cover" />
              <Pop delay={0.9} className="sticker song__badge">
                On repeat
              </Pop>
            </div>
          </Reveal>
        </div>
        <div className="song__text">
          <h2 className="mega song__title" style={fitStyle(longestWord(song.title))}>
            <Words text={song.title} delay={0.25} />
          </h2>
          {byline && (
            <Reveal delay={0.6} className="song__artist">
              <Equalizer />
              <span>{byline}</span>
            </Reveal>
          )}
          {song.note && (
            <Reveal delay={0.8} className="lede hang song__note">
              “{song.note}”
            </Reveal>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}
