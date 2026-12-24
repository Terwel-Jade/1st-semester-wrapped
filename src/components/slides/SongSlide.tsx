import { SlideFrame, fitStyle } from "../common/SlideFrame";
import { SlideBands } from "../common/SlideBands";
import { FadeLines, useMotionOk } from "../common/motion";
import { SafeImage } from "../common/SafeImage";
import { useWrapped } from "../common/context";
import { longestWord } from "../../utils/format";
import { resolveAsset } from "../../utils/assets";
import type { SlideProps } from "./types";

/** The cover (or video) fills the slide; the words sit on a dark gradient at the bottom. */
export function SongSlide({ slide }: SlideProps) {
  const { data } = useWrapped();
  const ok = useMotionOk();
  const song = data.song;
  if (!song) return null;
  const byline = [song.album, song.artist].filter(Boolean).join(" by ");

  const background = (
    <>
      <SafeImage
        src={song.image}
        alt={`${song.title} cover`}
        seed={song.title}
        className="song__bg"
        fallback={<SlideBands kind={slide.kind} ink={slide.ink} />}
      />
      {/* Over the cover, which shows until the video plays, if it fails, and in exports. Muted: the song has its own player. */}
      {ok && song.video && <video className="song__bg" src={resolveAsset(song.video)} autoPlay muted loop playsInline aria-hidden="true" />}
      <span className="song__shade" aria-hidden="true" />
    </>
  );

  return (
    <SlideFrame tone={slide.tone} ink={slide.ink} color={slide.color} className="stage--photo" background={background}>
      <div className="song">
        <div className="kicker">
          <FadeLines text="Your song of the semester" />
        </div>
        <h2 className="mega song__title" style={fitStyle(longestWord(song.title), 1)}>
          <FadeLines text={song.title} />
        </h2>
        {byline && (
          <div className="song__artist">
            <FadeLines text={byline} />
          </div>
        )}
        {song.note && (
          <div className="song__note">
            <FadeLines text={song.note} />
          </div>
        )}
      </div>
    </SlideFrame>
  );
}
