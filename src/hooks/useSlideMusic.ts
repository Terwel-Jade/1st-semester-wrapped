import { useCallback, useEffect, useRef, useState } from "react";
import { beatPulse } from "../utils/beat";

const VOLUME = 0.6;
const FADE_IN_MS = 1000;
const FADE_OUT_MS = 700;

export interface Track {
  src: string;
  /** Where playback starts the first time, in seconds. */
  start?: number;
  /** When its beats land, in seconds (src/beats.json). */
  beats?: readonly number[];
}

/** Gestures browsers count as permission to start audio. */
const GESTURES = ["pointerup", "touchend", "click", "keydown"] as const;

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
 * Browsers only allow sound after an interaction, and Safari (every browser
 * on iPhone) goes further: each audio element must first be started during a
 * tap or key press. A swipe changes the slide after its animation ends, which
 * no longer counts, so a track the visitor had not heard yet stayed silent
 * until the following tap (which by then had moved on to the next slide).
 * To avoid that, every tap or key press also "unlocks" the neighbouring
 * slides' tracks (a muted play and pause), so they can start whenever their
 * slide arrives. If the very first track is blocked, the next press starts it.
 *
 * `available` is false when the current slide has no track or its file fails
 * to load, so the caller can hide the mute control.
 */
export function useSlideMusic(current: Track | undefined, next: Track | undefined, prev?: Track | undefined) {
  const players = useRef(new Map<string, HTMLAudioElement>());
  const fades = useRef(new Map<HTMLAudioElement, number>());
  const started = useRef(new Set<string>());
  const unlocked = useRef(new WeakSet<HTMLAudioElement>());
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [muted, setMuted] = useState(false);

  const player = useCallback((src: string, preload: "auto" | "metadata") => {
    let el = players.current.get(src);
    if (!el) {
      el = new Audio();
      el.loop = true;
      el.volume = 0;
      el.preload = preload;
      el.setAttribute("playsinline", "");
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
      // rAF's timestamp can be a little before t0 on the first frame; a negative k would push volume below 0.
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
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
  const targetSrc = useRef<string | undefined>(undefined);
  targetSrc.current = target?.src;

  // Unlock the neighbouring tracks on every tap or key press (see above).
  const neighbours = useRef<(Track | undefined)[]>([]);
  neighbours.current = [current, next, prev];
  useEffect(() => {
    const unlock = () => {
      for (const t of neighbours.current) {
        if (!t || failed.has(t.src)) continue;
        const el = player(t.src, t === current ? "auto" : "metadata");
        if (unlocked.current.has(el) || !el.paused || t.src === targetSrc.current) continue;
        unlocked.current.add(el);
        el.muted = true;
        el.play()
          .then(() => {
            // Its slide may have arrived in the meantime: then it keeps playing.
            if (targetSrc.current !== t.src) el.pause();
          })
          .catch(() => unlocked.current.delete(el))
          .finally(() => {
            el.muted = false;
          });
      }
    };
    GESTURES.forEach((g) => window.addEventListener(g, unlock, { capture: true, passive: true }));
    return () => GESTURES.forEach((g) => window.removeEventListener(g, unlock, { capture: true }));
  }, [failed, player, current]);

  useEffect(() => {
    // Fade out everything that is not the target.
    players.current.forEach((el, src) => {
      if (src !== target?.src && !el.paused) ramp(el, 0, FADE_OUT_MS, () => el.pause());
    });
    if (!target) return;

    const el = player(target.src, "auto");
    let cancelled = false;
    let retry: (() => void) | null = null;
    const clearRetry = () => {
      if (retry) GESTURES.forEach((t) => window.removeEventListener(t, retry!));
      retry = null;
    };
    const seekToStart = () => {
      if (started.current.has(target.src)) return;
      started.current.add(target.src);
      if (!target.start) return;
      // Safari ignores a seek before the file's length is known.
      if (el.readyState >= 1) el.currentTime = target.start;
      else el.addEventListener("loadedmetadata", () => (el.currentTime = target.start!), { once: true });
    };
    const play = () => {
      seekToStart();
      el.muted = false;
      el.play()
        .then(() => {
          // The visitor may have moved on while the file was still loading:
          // don't bring this track up over the new slide's.
          if (cancelled) {
            if (targetSrc.current !== target.src) ramp(el, 0, FADE_OUT_MS, () => el.pause());
            return;
          }
          unlocked.current.add(el);
          ramp(el, VOLUME, FADE_IN_MS);
        })
        .catch(() => {
          // Blocked until the visitor interacts: try again on the next press or key.
          if (cancelled || retry) return;
          retry = () => {
            clearRetry();
            play();
          };
          GESTURES.forEach((t) => window.addEventListener(t, retry!, { passive: true }));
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
      cancelled = true;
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

  const beats = useRef<Track["beats"]>(undefined);
  beats.current = target?.beats;
  /** Strength (0–1) of the beat being heard right now; 0 when nothing plays or the track's beats aren't known. */
  const beat = useCallback(() => {
    const el = targetSrc.current && players.current.get(targetSrc.current);
    if (!el || el.paused || !beats.current) return 0;
    return beatPulse(beats.current, el.currentTime) * Math.min(1, el.volume / VOLUME); // fades in with the music
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  return { available: Boolean(current && !failed.has(current.src)), muted, toggleMute, beat };
}
