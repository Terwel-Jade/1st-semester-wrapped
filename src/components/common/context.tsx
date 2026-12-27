import { createContext, useContext } from "react";
import type { MotionValue } from "framer-motion";
import type { WrappedData } from "../../types/wrapped";
import type { Palette } from "../../utils/theme";

/** Profile data + the colour scheme all their slides share. */
export interface WrappedContextValue {
  data: WrappedData;
  palette: Palette;
  /** The visitor muted the Wrapped: slides must not play sound effects. */
  muted?: boolean;
  /** Strength (0–1) of the music's beat right now, for the background art. */
  beat?: () => number;
}

export const WrappedContext = createContext<WrappedContextValue | null>(null);

export function useWrapped(): WrappedContextValue {
  const v = useContext(WrappedContext);
  if (!v) throw new Error("useWrapped must be used inside <WrappedContext.Provider>");
  return v;
}

/** True while rendering an export: no animation, final values, pre-fetched images. */
export const StaticContext = createContext(false);

/**
 * When set, a slide's entrance animations don't run on their own clock: `time`
 * (seconds into the slide's entrance timeline) drives them. While a slide is
 * dragged into view, the drag moves `time` (`live` false); once it has landed,
 * `time` carries on from there at normal speed (`live` true), so the rest of
 * its elements come in one by one. Null (the default): animations play over
 * time as usual.
 */
export interface IntroScrub {
  time: MotionValue<number>;
  live: boolean;
}
export const IntroScrubContext = createContext<IntroScrub | null>(null);

/** In export mode, maps resolved image URL -> data URL (or null when it could not be fetched). */
export const ImageMapContext = createContext<Map<string, string | null> | null>(null);
