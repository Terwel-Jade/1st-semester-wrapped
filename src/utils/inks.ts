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

/**
 * Smooth ramps for the soft glow forms (haze, spot, sweep), from the ground inward:
 * one hue family per ink with a warm or cool turn near the core, like the
 * reference's violet field with its pink and teal heart. Blended, never banded.
 */
export const SOFT_RAMP: Record<Ink, string[]> = {
  lavender: ["#221C55", "#3A2FA6", "#5E4FD8", "#8C6CE8", "#C08AD8", "#9FD3D8"],
  lime: ["#1C2E1E", "#2C5E36", "#3C9468", "#6FBF7E", "#A8DB78", "#DDF2A0"],
  coral: ["#341820", "#6E2440", "#B23A62", "#E0607A", "#F59A8A", "#FFD0B0"],
  mint: ["#12303A", "#1B6470", "#2BA3A8", "#4CC8D8", "#8ADCF2", "#D2F6F8"],
};

export const GROUND = "#1C1C1C";

/** The ink as CSS variables: --w-ink for key content, --w-soft for sub-lines (same ink at 88%). */
export function inkStyle(ink: Ink, hex = INK_HEX[ink]): CSSProperties {
  return {
    "--w-ink": hex,
    "--w-soft": `color-mix(in srgb, ${hex} 88%, ${GROUND})`,
  } as CSSProperties;
}
