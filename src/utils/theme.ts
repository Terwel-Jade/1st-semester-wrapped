import type { Theme } from "../types/wrapped";

export type Tone = "ink" | "primary" | "secondary" | "accent";

export interface ToneColors {
  bg: string;
  fg: string;
  /** Highlight colour: stickers, outlines, emphasis. */
  hl: string;
  alt: string;
  alt2: string;
}

function parseHex(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((x) => x + x).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const INK = "#0B0B0C";
const PAPER = "#FFFFFF";

export function readableOn(bg: string): string {
  return contrast(bg, PAPER) >= contrast(bg, INK) ? PAPER : INK;
}

/** Best-contrasting colour from `options` against `bg` (at least 3:1 if any qualify). */
function bestOn(bg: string, options: string[], fallback: string): string {
  const scored = options
    .map((c) => ({ c, r: contrast(bg, c) }))
    .filter((o) => o.r >= 3)
    .sort((x, y) => y.r - x.r);
  return scored[0]?.c ?? fallback;
}

/**
 * Four tones derived from a profile's theme. Each slide picks one,
 * so every profile stays on-brand but each slide looks distinct.
 * Text colours are computed for contrast, so any palette stays readable.
 */
export function buildTones(theme: Theme): Record<Tone, ToneColors> {
  const { primary, secondary, accent, background, text } = theme;
  const make = (bg: string, alts: string[]): ToneColors => {
    const fg = bg === background ? text : readableOn(bg);
    const others = alts.filter((a) => a.toLowerCase() !== bg.toLowerCase());
    const hl = bestOn(bg, others, fg);
    // Decorative shapes sit behind text, so they must not fight the text colour.
    // A colour that clashes with `fg` is swapped for a soft tint of itself over the background.
    const decor = others.map((c) => (contrast(fg, c) >= 3 ? c : `color-mix(in srgb, ${c} 30%, ${bg})`));
    return { bg, fg, hl, alt: decor[0] ?? fg, alt2: decor[1] ?? decor[0] ?? fg };
  };
  return {
    ink: make(background, [accent, primary, secondary]),
    primary: make(primary, [accent, background, secondary, text]),
    secondary: make(secondary, [accent, background, primary, text]),
    accent: make(accent, [background, primary, secondary, text]),
  };
}

export function toneStyle(t: ToneColors): Record<string, string> {
  return {
    "--bg": t.bg,
    "--fg": t.fg,
    "--hl": t.hl,
    "--alt": t.alt,
    "--alt2": t.alt2,
  };
}

export function themeStyle(theme: Theme): Record<string, string> {
  return {
    "--c-primary": theme.primary,
    "--c-secondary": theme.secondary,
    "--c-accent": theme.accent,
    "--c-bg": theme.background,
    "--c-text": theme.text,
  };
}
