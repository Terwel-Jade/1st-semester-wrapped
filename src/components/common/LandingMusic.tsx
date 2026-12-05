import { useEffect, useRef, useState } from "react";
import { Equalizer } from "./motion";
import { resolveAsset } from "../../utils/assets";

type Status = "waiting" | "playing" | "paused" | "unavailable";

/**
 * Background music for the landing page, with an on/off button.
 *
 * Browsers block audio with sound until the visitor interacts with the page,
 * so playback is tried right away and again on the first click, tap or key
 * press. Once the visitor turns the music off it stays off. Music pauses
 * while the tab is hidden. If the file is missing, the button is not shown.
 */
export function LandingMusic({ src, volume = 0.5 }: { src?: string; volume?: number }) {
  const url = resolveAsset(src);
  const audio = useRef<HTMLAudioElement>(null);
  const [status, setStatus] = useState<Status>("waiting");
  const turnedOff = useRef(false);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    el.volume = volume;
    const tryPlay = () => {
      if (!turnedOff.current) el.play().catch(() => undefined); // blocked until the visitor interacts
    };

    const events = ["pointerdown", "keydown", "touchstart"] as const;
    const onFirstInteraction = (e: Event) => {
      // A press on the music button is handled by the button itself.
      if ((e.target as Element | null)?.closest?.("[data-music]")) return;
      tryPlay();
      removeListeners();
    };
    const removeListeners = () => events.forEach((t) => window.removeEventListener(t, onFirstInteraction));
    events.forEach((t) => window.addEventListener(t, onFirstInteraction, { passive: true }));

    // Pause in background tabs; resume on return unless the visitor turned it off.
    let resumeOnShow = false;
    const onVisibility = () => {
      if (document.hidden) {
        resumeOnShow = !el.paused;
        el.pause();
      } else if (resumeOnShow) {
        tryPlay();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    tryPlay();
    return () => {
      removeListeners();
      document.removeEventListener("visibilitychange", onVisibility);
      el.pause();
    };
  }, [url, volume]);

  if (!url) return null;

  const playing = status === "playing";
  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (playing) {
      turnedOff.current = true;
      el.pause();
    } else {
      turnedOff.current = false;
      el.play().catch(() => setStatus("unavailable"));
    }
  };

  return (
    <>
      <audio
        ref={audio}
        src={url}
        loop
        preload="auto"
        onPlay={() => setStatus("playing")}
        onPause={() => setStatus((s) => (s === "unavailable" ? s : "paused"))}
        onError={() => setStatus("unavailable")}
      />
      {status !== "unavailable" && (
        <button
          type="button"
          data-music
          className={`music${playing ? " is-playing" : ""}`}
          onClick={toggle}
          aria-pressed={playing}
          aria-label={playing ? "Turn music off" : "Turn music on"}
        >
          <Equalizer />
          <span>{playing ? "Music on" : "Music off"}</span>
        </button>
      )}
    </>
  );
}
