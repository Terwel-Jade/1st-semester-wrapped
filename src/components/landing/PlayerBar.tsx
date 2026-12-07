import { useRef, useState, type CSSProperties } from "react";
import { Pause, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import { Equalizer } from "../common/Equalizer";
import { Cover, NowPlaying, clock } from "./NowPlaying";
import type { LandingMusic } from "../../hooks/useLandingMusic";

interface Props {
  music: LandingMusic;
  title: string;
  subtitle: string;
  /** The song's cover art, a path under public/ (see LANDING_TRACK in brand.ts). */
  cover?: string;
  /** Resolved brand logo URL, for the fallback art when there is no cover. */
  logo?: string;
}

/**
 * Now-playing bar for the landing music. Desktop: full-width bar with
 * track info, play/pause and seek in the middle, volume on the right.
 * Mobile: a compact card docked at the bottom (track info, play/pause and a
 * thin progress line). Tapping the song (cover and title) opens the
 * full-screen now-playing view. Every control carries data-music so the
 * first-tap autoplay retry leaves it alone.
 */
export function PlayerBar({ music, title, subtitle, cover, logo }: Props) {
  const [expanded, setExpanded] = useState(false);
  const trackBtn = useRef<HTMLButtonElement>(null);
  if (music.status === "unavailable") return null;
  const { playing, time, duration, volume, muted } = music;
  const progress = duration ? Math.min(1, time / duration) : 0;
  const shownVolume = muted ? 0 : volume;
  const VolumeIcon = shownVolume === 0 ? VolumeX : shownVolume < 0.5 ? Volume1 : Volume2;

  return (
    <>
      <div className="player" role="region" aria-label="Music player" style={{ "--p": progress, "--v": shownVolume } as CSSProperties}>
        <button
          ref={trackBtn}
          type="button"
          data-music
          className="player__track"
          onClick={() => setExpanded(true)}
          aria-label={`Now playing: ${title}. Open full screen`}
          aria-haspopup="dialog"
        >
          <span className="player__cover" aria-hidden="true">
            <Cover src={cover} logo={logo} className="player__cover-art" />
            {playing && <Equalizer bars={3} />}
          </span>
          <span className="player__text">
            <span className="player__title" title={title}>
              {title}
            </span>
            <span className="player__sub">{subtitle}</span>
          </span>
        </button>

        <div className="player__center">
          <button
            type="button"
            data-music
            className="player__play"
            onClick={music.toggle}
            aria-label={playing ? "Pause music" : "Play music"}
          >
            {playing ? <Pause size={18} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
          </button>
          <div className="player__seek">
            <span className="player__time">{clock(time)}</span>
            <input
              type="range"
              data-music
              className="player__range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(time, duration || 0)}
              onChange={(e) => music.seek(Number(e.target.value))}
              aria-label="Seek"
              aria-valuetext={`${clock(time)} of ${clock(duration)}`}
              disabled={!duration}
            />
            <span className="player__time">{clock(duration)}</span>
          </div>
        </div>

        <div className="player__volume">
          <button type="button" data-music className="player__icon" onClick={music.toggleMute} aria-label={shownVolume === 0 ? "Unmute" : "Mute"}>
            <VolumeIcon size={18} aria-hidden="true" />
          </button>
          <input
            type="range"
            data-music
            className="player__range player__range--volume"
            min={0}
            max={1}
            step={0.01}
            value={shownVolume}
            onChange={(e) => music.setVolume(Number(e.target.value))}
            aria-label="Volume"
          />
        </div>

        <span className="player__line" aria-hidden="true" />
        <audio {...music.audioProps} />
      </div>

      {/* Outside .player: its backdrop blur would trap a fixed-position child inside the bar. */}
      {expanded && (
        <NowPlaying
          music={music}
          title={title}
          subtitle={subtitle}
          cover={cover}
          logo={logo}
          onClose={() => {
            setExpanded(false);
            trackBtn.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </>
  );
}
