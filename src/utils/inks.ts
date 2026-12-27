import type { CSSProperties } from "react";
import { mix, type Palette } from "./theme";

/**
 * One colour scheme per person: every word is set in their primary, and all
 * background art runs from the ground through shades of their own three colours.
 */
export const GROUND = "#1C1C1C";

/** `amount` of a colour over the ground: lower is darker. */
export const shade = (color: string, amount: number) => mix(GROUND, color, amount);

/**
 * Band stops from the ground inward (ground itself left out). The art's
 * brightness climbs these in order, so darker parts take the outer bands and
 * the brightest parts the pale core.
 */
export const bandRamp = ([p, s, a]: Palette): string[] => [
  shade(p, 0.18),
  shade(p, 0.42),
  shade(p, 0.68),
  shade(s, 0.55),
  shade(s, 0.8),
  shade(a, 0.8),
  mix(a, "#FFFFFF", 0.25),
];

/** Smooth ramp for the soft glow forms (haze, spot, sweep): mostly the primary, turning to the secondary at the core. */
export const softRamp = ([p, s]: Palette): string[] => [
  shade(p, 0.14),
  shade(p, 0.32),
  shade(p, 0.52),
  shade(p, 0.72),
  shade(mix(p, s, 0.5), 0.88),
  s,
];

/** The text colour as CSS variables: --w-ink for key content, --w-soft for sub-lines (same colour at 88%). */
export function inkStyle(color: string): CSSProperties {
  return {
    "--w-ink": color,
    "--w-soft": `color-mix(in srgb, ${color} 88%, ${GROUND})`,
  } as CSSProperties;
}
