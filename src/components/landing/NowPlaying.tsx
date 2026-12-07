import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronDown, Pause, Play, Repeat, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";
import { Equalizer } from "../common/Equalizer";
import { resolveAsset } from "../../utils/assets";
import type { LandingMusic } from "../../hooks/useLandingMusic";

/** Exit animation length, in ms (matches the CSS). */
const CLOSE_MS = 280;
/** How far a downward drag must go to close, in pixels. */
const PULL_TO_CLOSE = 120;

export function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * The song's cover art, or branded art (the logo on the landing green) while
 * the file is missing or fails to load.
 */
export function Cover({ src, logo, className }: { src?: string; logo?: string; className: string }) {
  const url = resolveAsset(src);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (url && failedUrl !== url) {
    return <img className={className} src={url} alt="" draggable={false} onError={() => setFailedUrl(url)} />;
  }
  return (
    <span className={`${className} cover-fallback`} aria-hidden="true">
      {logo && <img src={logo} alt="" draggable={false} />}
    </span>
  );
}

interface Props {
  music: LandingMusic;
  title: string;
  subtitle: string;
  cover?: string;
  logo?: string;
  onClose: () => void;
}

/**
 * Full-screen "now playing" view for the landing song, opened by tapping the
 * song in the player. Phones: the cover fills the screen, with the title,
 * progress and controls over a dark fade at the bottom. Desktop: a large
 * square cover over a blurred copy of itself, with the same details under
 * it. Closes with the chevron, Escape, or (phones) a downward swipe.
 */
export function NowPlaying({ music, title, subtitle, cover, logo, onClose }: Props) {
  const { playing, time, duration, muted, volume, loop } = music;
  const [closing, setClosing] = useState(false);
  const [pull, setPull] = useState(0);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; y: number; x: number; vertical: boolean | null } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const close = () => {
    if (closing) return;
    setClosing(true);
    timer.current = window.setTimeout(onClose, CLOSE_MS);
  };

  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "Tab") {
        // Keep focus inside the view.
        const items = [...document.querySelectorAll<HTMLElement>(".np button, .np input")].filter((el) => !el.hasAttribute("disabled"));
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      window.clearTimeout(timer.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Swipe down to close (from anywhere but the controls).
  const onPointerDown = (e: ReactPointerEvent) => {
    if ((e.target as Element).closest("button, input")) return;
    drag.current = { id: e.pointerId, y: e.clientY, x: e.clientX, vertical: null };
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y;
    const dx = e.clientX - d.x;
    if (d.vertical === null) {
      if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
      d.vertical = dy > 0 && Math.abs(dy) > Math.abs(dx);
      if (d.vertical) {
        try {
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
        } catch {
          // The pointer is already gone; the drag still works without capture.
        }
      }
    }
    if (d.vertical) setPull(Math.max(0, dy));
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.vertical && pull > PULL_TO_CLOSE) close();
    else setPull(0);
  };

  const progress = duration ? Math.min(1, time / duration) : 0;
  const silent = muted || volume === 0;

  return (
    <div
      className={`np${closing ? " is-closing" : ""}${pull ? " is-pulling" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Now playing: ${title}`}
      style={{ "--p": progress, "--pull": `${pull}px` } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="np__bg" aria-hidden="true">
        <Cover src={cover} logo={logo} className="np__bg-art" />
      </div>
      <div className="np__shade" aria-hidden="true" />

      <header className="np__top">
        <button ref={closeBtn} type="button" data-music className="np__icon" onClick={close} aria-label="Close now playing">
          <ChevronDown size={26} aria-hidden="true" />
        </button>
        <span className="np__context">
          <span>Now playing from</span>
          <strong>CeeBee Wrapped</strong>
        </span>
        <span className="np__icon np__icon--spacer" aria-hidden="true" />
      </header>

      <div className="np__body">
        <div className="np__art">
          <Cover src={cover} logo={logo} className="np__art-img" />
        </div>

        <div className="np__meta">
          <div className="np__text">
            <h2 className="np__title">{title}</h2>
            <p className="np__sub">{subtitle}</p>
          </div>
          {playing && <Equalizer bars={4} />}
        </div>

        <div className="np__seek">
          <input
            type="range"
            data-music
            className="player__range np__range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(time, duration || 0)}
            onChange={(e) => music.seek(Number(e.target.value))}
            aria-label="Seek"
            aria-valuetext={`${clock(time)} of ${clock(duration)}`}
            disabled={!duration}
          />
          <div className="np__times">
            <span>{clock(time)}</span>
            <span>{clock(duration)}</span>
          </div>
        </div>

        <div className="np__controls">
          <button type="button" data-music className="np__icon" onClick={music.toggleMute} aria-label={silent ? "Unmute" : "Mute"}>
            {silent ? <VolumeX size={22} aria-hidden="true" /> : <Volume2 size={22} aria-hidden="true" />}
          </button>
          <button type="button" data-music className="np__icon" onClick={() => music.skip(-10)} aria-label="Back 10 seconds">
            <RotateCcw size={26} aria-hidden="true" />
          </button>
          <button type="button" data-music className="np__play" onClick={music.toggle} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause size={28} fill="currentColor" aria-hidden="true" /> : <Play size={28} fill="currentColor" aria-hidden="true" />}
          </button>
          <button type="button" data-music className="np__icon" onClick={() => music.skip(10)} aria-label="Forward 10 seconds">
            <RotateCw size={26} aria-hidden="true" />
          </button>
          <button
            type="button"
            data-music
            className={`np__icon${loop ? " is-on" : ""}`}
            onClick={music.toggleLoop}
            aria-pressed={loop}
            aria-label="Repeat"
          >
            <Repeat size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
