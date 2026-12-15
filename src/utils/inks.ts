import type { CSSProperties } from "react";

/**
 * One ink per slide, Wrapped-2026 style: every word on a slide is set in its
 * ink, and the slide's background art is recoloured with the band colourway
 * paired with that ink, so type and art always belong together.
 */
export type Ink = "lavender" | "lime" | "coral" | "mint";

export const INK_HEX: Record<Ink, string> = {
  lavender: "#9695F6",
  lime: "#C7E867",
  coral: "#F5877F",
  mint: "#A5F2F5",
};

/**
 * Band stops from the ground inward (ground itself left out). The art's
 * brightness climbs these in order, so darker parts take the outer bands and
 * the brightest parts the pale core.
 */
export const COLOURWAY: Record<Ink, string[]> = {
  // "Aurora": violet, green, mint, gold. Pairs with lavender.
  lavender: ["#34286A", "#4C3BCB", "#7196CA", "#629461", "#528529", "#BBE7E1", "#EAC775"],
  // "Thermal": green, red, violet, ice, teal. Pairs with lime.
  lime: ["#2A411D", "#4A802A", "#D24643", "#8476EF", "#9CBDF7", "#BDF3FB", "#38C9C3"],
  // "Prism": red, green, blue, cyan. Pairs with coral.
  coral: ["#482122", "#A54939", "#A26638", "#2FCA47", "#1DA993", "#4C9DF3", "#9FEDFC", "#9AB6FB"],
  // "Glacier": the cool end of Thermal and Prism. Pairs with mint.
  mint: ["#173A3F", "#1DA993", "#38C9C3", "#4C9DF3", "#9CBDF7", "#BDF3FB", "#E3FFFC"],
};

export const GROUND = "#1C1C1C";

/** The ink as CSS variables: --w-ink for key content, --w-soft for sub-lines (same ink at 88%). */
export function inkStyle(ink: Ink): CSSProperties {
  const hex = INK_HEX[ink];
  return {
    "--w-ink": hex,
    "--w-soft": `color-mix(in srgb, ${hex} 88%, ${GROUND})`,
  } as CSSProperties;
}
