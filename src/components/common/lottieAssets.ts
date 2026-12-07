import { useEffect, useState } from "react";
import type { SlideKind } from "../../utils/buildSlides";

/**
 * Slide background animations, loaded on demand. Each JSON is its own small
 * download instead of part of the main script, so the first slide appears
 * sooner on phones. WrappedPage preloads the slides around the current one,
 * and exports wait for theirs, so a slide normally has its animation ready.
 */
const LOADERS = {
  opening: () => import("../../assets/lottie/opening.json"),
  achiever: () => import("../../assets/lottie/achiever.json"),
  standing: () => import("../../assets/lottie/standing.json"),
  yap: () => import("../../assets/lottie/yap.json"),
  "extra-credit": () => import("../../assets/lottie/extra-credit.json"),
  "fun-facts": () => import("../../assets/lottie/fun-facts.json"),
  moments: () => import("../../assets/lottie/moments.json"),
  ending: () => import("../../assets/lottie/ending.json"),
} satisfies Record<string, () => Promise<{ default: unknown }>>;

type LottieName = keyof typeof LOADERS;

/** Which animation each kind of slide uses. */
const SLIDE_LOTTIE: Partial<Record<SlideKind, LottieName>> = {
  opening: "opening",
  profile: "achiever",
  standing: "standing",
  quote: "yap",
  achievements: "extra-credit",
  funFact: "fun-facts",
  moments: "moments",
  song: "ending",
  closing: "ending",
};

const loaded = new Map<LottieName, object>();
const pending = new Map<LottieName, Promise<object | undefined>>();

function load(name: LottieName): Promise<object | undefined> {
  const done = loaded.get(name);
  if (done) return Promise.resolve(done);
  let p = pending.get(name);
  if (!p) {
    p = LOADERS[name]()
      .then((m) => {
        const data = m.default as object;
        loaded.set(name, data);
        return data;
      })
      .catch(() => {
        pending.delete(name); // a network blip: allow a retry next time
        return undefined;
      });
    pending.set(name, p);
  }
  return p;
}

/** Starts (or reuses) the download of a slide kind's animation. Never rejects. */
export function preloadSlideLottie(kind: SlideKind | undefined): Promise<object | undefined> {
  const name = kind && SLIDE_LOTTIE[kind];
  return name ? load(name) : Promise.resolve(undefined);
}

/** The animation for a kind of slide: available immediately if already loaded, otherwise once it arrives. */
export function useSlideLottie(kind: SlideKind): object | undefined {
  const name = SLIDE_LOTTIE[kind];
  const [data, setData] = useState(() => (name ? loaded.get(name) : undefined));
  useEffect(() => {
    if (!name) return;
    let alive = true;
    void load(name).then((d) => {
      if (alive && d) setData(d);
    });
    return () => {
      alive = false;
    };
  }, [name]);
  return data;
}
