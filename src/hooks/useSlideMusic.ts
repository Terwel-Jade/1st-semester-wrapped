import { useCallback, useEffect, useRef, useState } from "react";

const VOLUME = 0.6;
const FADE_IN_MS = 1000;
const FADE_OUT_MS = 700;

export interface Track {
  src: string;
  /** Where playback starts the first time, in seconds. */
  start?: number;
}

/**
 * Background music for a Wrapped: whatever track belongs to the current
 * slide plays, looping, and changing to a slide with a different track
 * crossfades (the old one fades out while the new one fades in). Slides that
 * share a track keep it going without a break. Returning to a track resumes
 * it where it left off. Music pauses in background tabs, and the visitor can
 * mute it; it stays muted until they turn it back on.
 *
 * Only the current track loads up front; `next` (the following slide's track)
 * is fetched in the background so the next change starts promptly.
 *
 * Browsers only allow sound after an interaction. Changing slides is one, so
 * later tracks play straight away; if the first one is blocked, the next press
 * or key starts it.
 *
 * `available` is false when the current slide has no track or its file fails
 * to load, so the caller can hide the mute control.
 */
export function useSlideMusic(current: Track | undefined, next: Track | undefined) {
  const players = useRef(new Map<string, HTMLAudioElement>());
  const fades = useRef(new Map<HTMLAudioElement, number>());
  const started = useRef(new Set<string>());
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [muted, setMuted] = useState(false);

  const player = useCallback((src: string, preload: "auto" | "metadata") => {
    let el = players.current.get(src);
    if (!el) {
      el = new Audio();
      el.loop = true;
      el.volume = 0;
      el.preload = preload;
      el.addEventListener("error", () => setFailed((f) => new Set(f).add(src)));
      el.src = src;
      players.current.set(src, el);
    } else if (preload === "auto" && el.preload !== "auto") {
      el.preload = "auto";
    }
    return el;
  }, []);

  const ramp = useCallback((el: HTMLAudioElement, to: number, ms: number, done?: () => void) => {
    const running = fades.current.get(el);
    if (running !== undefined) cancelAnimationFrame(running);
    const from = el.volume;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      el.volume = from + (to - from) * k;
      if (k < 1) fades.current.set(el, requestAnimationFrame(step));
      else {
        fades.current.delete(el);
        done?.();
      }
    };
    fades.current.set(el, requestAnimationFrame(step));
  }, []);

  // Fetch the next slide's track ahead of time.
  useEffect(() => {
    if (next && !failed.has(next.src)) player(next.src, "auto");
  }, [next?.src, failed, player]); // eslint-disable-line react-hooks/exhaustive-deps

  const target = !muted && current && !failed.has(current.src) ? current : undefined;

  useEffect(() => {
    // Fade out everything that is not the target.
    players.current.forEach((el, src) => {
      if (src !== target?.src && !el.paused) ramp(el, 0, FADE_OUT_MS, () => el.pause());
    });
    if (!target) return;

    const el = player(target.src, "auto");
    let retry: (() => void) | null = null;
    const events = ["pointerdown", "keydown"] as const;
    const clearRetry = () => {
      if (retry) events.forEach((t) => window.removeEventListener(t, retry!));
      retry = null;
    };
    const play = () => {
      if (!started.current.has(target.src)) {
        started.current.add(target.src);
        if (target.start) el.currentTime = target.start;
      }
      el.play()
        .then(() => ramp(el, VOLUME, FADE_IN_MS))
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
  }, [target?.src, target?.start, player, ramp]); // eslint-disable-line react-hooks/exhaustive-deps

  // Silence and release everything when the Wrapped closes.
  useEffect(() => {
    const all = players.current;
    const running = fades.current;
    return () => {
      running.forEach((id) => cancelAnimationFrame(id));
      all.forEach((el) => {
        el.pause();
        el.removeAttribute("src");
        el.load();
      });
      all.clear();
    };
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  return { available: Boolean(current && !failed.has(current.src)), muted, toggleMute };
}
