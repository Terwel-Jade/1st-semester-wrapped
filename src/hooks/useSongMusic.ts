import { useCallback, useEffect, useRef, useState } from "react";

const VOLUME = 0.6;
const FADE_IN_MS = 1200;
const FADE_OUT_MS = 600;

/**
 * The semester song as background music for the end of a Wrapped.
 *
 * While `active` (the song slide or any slide after it is showing) the song
 * plays, fading in, from `start` seconds the first time and looping. Going
 * back before the song slide fades it out and pauses it; coming back resumes
 * where it left off. It also pauses in background tabs. The visitor can mute
 * it, and it stays muted until they turn it back on.
 *
 * Browsers only allow sound after an interaction; changing slides is one, so
 * play() normally succeeds. If it is blocked, the next press or key retries.
 *
 * `available` is false when there is no file or it fails to load, so the
 * caller can hide its mute control.
 */
export function useSongMusic(src: string | undefined, start: number | undefined, active: boolean) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const fade = useRef<number | null>(null);
  const started = useRef(false);
  const [available, setAvailable] = useState(Boolean(src));
  const [muted, setMuted] = useState(false);

  // One audio element per song file.
  useEffect(() => {
    started.current = false;
    if (!src) {
      setAvailable(false);
      return;
    }
    const el = new Audio(src);
    el.loop = true;
    el.preload = "auto";
    el.volume = 0;
    const onError = () => setAvailable(false);
    el.addEventListener("error", onError);
    audio.current = el;
    setAvailable(true);
    return () => {
      el.removeEventListener("error", onError);
      el.pause();
      el.removeAttribute("src");
      el.load();
      audio.current = null;
    };
  }, [src]);

  const ramp = useCallback((to: number, ms: number, done?: () => void) => {
    const el = audio.current;
    if (!el) return;
    if (fade.current !== null) cancelAnimationFrame(fade.current);
    const from = el.volume;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      el.volume = from + (to - from) * k;
      if (k < 1) fade.current = requestAnimationFrame(step);
      else {
        fade.current = null;
        done?.();
      }
    };
    fade.current = requestAnimationFrame(step);
  }, []);

  const shouldPlay = active && !muted && available;

  useEffect(() => {
    const el = audio.current;
    if (!el) return;

    if (!shouldPlay) {
      if (!el.paused) ramp(0, FADE_OUT_MS, () => el.pause());
      return;
    }

    let retry: (() => void) | null = null;
    const events = ["pointerdown", "keydown"] as const;
    const clearRetry = () => {
      if (retry) events.forEach((t) => window.removeEventListener(t, retry!));
      retry = null;
    };
    const play = () => {
      if (!started.current) {
        started.current = true;
        if (start) el.currentTime = start;
      }
      el.play()
        .then(() => ramp(VOLUME, FADE_IN_MS))
        .catch(() => {
          // Blocked until the visitor interacts: try again on the next press or key.
          if (retry) return;
          retry = () => {
            clearRetry();
            play();
          };
          events.forEach((t) => window.addEventListener(t, retry!, { passive: true }));
        });
    };
    play();

    // Pause in background tabs, pick up again on return.
    const onVisibility = () => {
      if (document.hidden) {
        el.pause();
      } else {
        el.volume = 0;
        play();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearRetry();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [shouldPlay, start, ramp]);

  // Stop any running fade when the page goes away.
  useEffect(
    () => () => {
      if (fade.current !== null) cancelAnimationFrame(fade.current);
    },
    [],
  );

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  return { available, muted, toggleMute };
}
