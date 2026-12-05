import { createContext, useContext } from "react";
import type { WrappedData } from "../../types/wrapped";
import type { Tone, ToneColors } from "../../utils/theme";

/** Profile data + derived tone colours for the slides. */
export interface WrappedContextValue {
  data: WrappedData;
  tones: Record<Tone, ToneColors>;
}

export const WrappedContext = createContext<WrappedContextValue | null>(null);

export function useWrapped(): WrappedContextValue {
  const v = useContext(WrappedContext);
  if (!v) throw new Error("useWrapped must be used inside <WrappedContext.Provider>");
  return v;
}

/** True while rendering an export: no animation, final values, pre-fetched images. */
export const StaticContext = createContext(false);

/** In export mode, maps resolved image URL -> data URL (or null when it could not be fetched). */
export const ImageMapContext = createContext<Map<string, string | null> | null>(null);
