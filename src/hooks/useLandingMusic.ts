import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react";
import { resolveAsset } from "../utils/assets";

export type MusicStatus = "waiting" | "playing" | "paused" | "unavailable";

/** How long the music fades out before a story opens. */
const FADE_OUT_MS = 700;

/**
 * Background music for the landing page, driven by the player bar.
 *
 * Browsers block audio with sound until the visitor interacts with the page,
 * so playback is tried right away and again on the first click, tap or key
 * press. Once the visitor pauses it, it stays paused. Music pauses while the
 * tab is hidden, and fades out before a story opens (a full page load would
 * cut it off mid-note). If the file is missing, status is "unavailable".
 */
export function useLandingMusic(src: string | undefined, initialVolume = 0.5) {
  const url = resolveAsset(src);
  const audio = useRef<HTMLAudioElement>(null);
  const [status, setStatus] = useState<MusicStatus>(url ? "waiting" : "unavailable");
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(initialVolume);
  const [muted, setMuted] = useState(false);
  const turnedOff = useRef(false);
  const volumeRef = useRef(initialVolume);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    el.volume = volumeRef.current;
    const tryPlay = () => {
      if (!turnedOff.current) el.play().catch(() => undefined); // blocked until the visitor interacts
    };

    const events = ["pointerdown", "keydown", "touchstart"] as const;
    const onFirstInteraction = (e: Event) => {
      // A press on a player control is handled by the control itself.
      if ((e.target as Element | null)?.closest?.("[data-music]")) return;
      tryPlay();
      removeListeners();
    };
    const removeListeners = () => events.forEach((t) => window.removeEventListener(t, onFirstInteraction));
    events.forEach((t) => window.addEventListener(t, onFirstInteraction, { passive: true }));

    // Pause in background tabs; resume on return unless the visitor paused it.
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

    // Opening a story is a full page load: hold the navigation briefly and fade out first.
    let fading: number | null = null;
    const onLinkClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      if (link.getAttribute("href")?.startsWith("#")) return; // in-page jump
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
      el.volume = volumeRef.current;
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
  }, [url]);

  const toggle = useCallback(() => {
    const el = audio.current;
    if (!el) return;
    if (!el.paused) {
      turnedOff.current = true;
      el.pause();
    } else {
      turnedOff.current = false;
      el.play().catch(() => setStatus("unavailable"));
    }
  }, []);

  const seek = useCallback((seconds: number) => {
    const el = audio.current;
    if (!el || !Number.isFinite(seconds)) return;
    el.currentTime = seconds;
    setTime(seconds);
  }, []);

  const setVolume = useCallback((v: number) => {
    const el = audio.current;
    const next = Math.min(1, Math.max(0, v));
    volumeRef.current = next;
    setVolumeState(next);
    setMuted(next === 0);
    if (el) {
      el.volume = next;
      el.muted = next === 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    const el = audio.current;
    if (!el) return;
    if (volumeRef.current === 0) setVolume(0.5);
    else {
      el.muted = !el.muted;
      setMuted(el.muted);
    }
  }, [setVolume]);

  /** Jump forward or back by `delta` seconds, within the track. */
  const skip = useCallback((delta: number) => {
    const el = audio.current;
    if (!el) return;
    const end = Number.isFinite(el.duration) ? el.duration : Infinity;
    const to = Math.min(end, Math.max(0, el.currentTime + delta));
    el.currentTime = to;
    setTime(to);
  }, []);

  /** Repeat: on by default (the song loops); off, it stops at the end. */
  const [loop, setLoop] = useState(true);
  const toggleLoop = useCallback(() => setLoop((l) => !l), []);

  /** Spread onto the <audio> element. */
  const audioProps = {
    ref: audio,
    src: url,
    loop,
    preload: "auto" as const,
    onPlay: () => setStatus("playing"),
    onPause: () => setStatus((s) => (s === "unavailable" ? s : "paused")),
    onError: () => setStatus("unavailable"),
    onTimeUpdate: (e: SyntheticEvent<HTMLAudioElement>) => setTime(e.currentTarget.currentTime),
    onLoadedMetadata: (e: SyntheticEvent<HTMLAudioElement>) => setDuration(e.currentTarget.duration || 0),
    onDurationChange: (e: SyntheticEvent<HTMLAudioElement>) => setDuration(e.currentTarget.duration || 0),
  };

  return {
    url,
    status,
    playing: status === "playing",
    time,
    duration,
    volume,
    muted,
    loop,
    toggle,
    seek,
    skip,
    setVolume,
    toggleMute,
    toggleLoop,
    audioProps,
  };
}

export type LandingMusic = ReturnType<typeof useLandingMusic>;
