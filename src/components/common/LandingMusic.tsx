import { useEffect, useRef, useState } from "react";
import { Equalizer } from "./Equalizer";
import { resolveAsset } from "../../utils/assets";

type Status = "waiting" | "playing" | "paused" | "unavailable";

/** How long the music fades out before a story opens. */
const FADE_OUT_MS = 700;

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

    // Opening a story is a full page load, which would cut the music off
    // mid-note. Hold the navigation briefly and fade it out first.
    let fading: number | null = null;
    const onLinkClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      if (link.getAttribute("href")?.startsWith("#")) return; // in-page jump, e.g. "Find your story"
      if (el.paused || fading !== null) return;
      e.preventDefault();
      const from = el.volume;
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / FADE_OUT_MS);
        el.volume = from * (1 - k);
        if (k < 1) fading = requestAnimationFrame(step);
        else {
          el.pause();
          window.location.assign(link.href);
        }
      };
      fading = requestAnimationFrame(step);
    };
    document.addEventListener("click", onLinkClick);

    // Coming back with the Back button can restore this page as it was left
    // (faded and paused): bring the volume back and resume.
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      if (fading !== null) cancelAnimationFrame(fading);
      fading = null;
      el.volume = volume;
      tryPlay();
    };
    window.addEventListener("pageshow", onPageShow);

    tryPlay();
    return () => {
      removeListeners();
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("click", onLinkClick);
      window.removeEventListener("pageshow", onPageShow);
      if (fading !== null) cancelAnimationFrame(fading);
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
