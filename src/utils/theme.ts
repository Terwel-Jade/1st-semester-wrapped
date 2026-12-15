import type { Theme } from "../types/wrapped";
import { INK_HEX, type Ink } from "./inks";

export type Tone = "ink" | "primary" | "secondary" | "accent";

export interface ToneColors {
  /** Always ink: acid colours need darkness to look luminous. */
  bg: string;
  fg: string;
  /** Dominant acid colour: stickers, outlines, emphasis, the biggest glow. */
  hl: string;
  /** Supporting acid colour. */
  alt: string;
  /** Sharp accent acid colour. */
  alt2: string;
}

/* Foundation and acid spectrum (see the design guide). Keep in sync with :root in index.css. */
export const INK = "#0E0E0E";
export const PAPER = "#F5F1E8";
export const ACID = {
  violet: "#9C95FF",
  lime: "#B8F45C",
  coral: "#FF807B",
  blue: "#5DD8FF",
  yellow: "#FFE55B",
} as const;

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

/** Hue in degrees and saturation 0–1. */
function hueSat(hex: string): { h: number; s: number } {
  const [r, g, b] = parseHex(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0 };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return { h: h < 0 ? h + 360 : h, s };
}

const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const ACID_LIST = Object.values(ACID).map((c) => ({ c, h: hueSat(c).h }));

/**
 * A profile colour glows on ink only if it is light enough. Below this
 * contrast against ink it is swapped for the nearest acid colour by hue, so
 * a maroon becomes coral and a teal becomes electric blue.
 */
const MIN_GLOW_CONTRAST = 7;

/**
 * The profile's primary, secondary and accent as three distinct acid colours,
 * in that order: dominant, support, accent.
 */
export function acidPalette(theme: Theme): [string, string, string] {
  const used = new Set<string>();
  const out = [theme.primary, theme.secondary, theme.accent].map((c) => {
    const key = c.toLowerCase();
    if (contrast(c, INK) >= MIN_GLOW_CONTRAST && !used.has(key)) {
      used.add(key);
      return c;
    }
    const { h, s } = hueSat(c);
    const ranked = [...ACID_LIST].sort((a, b) => hueDistance(a.h, h) - hueDistance(b.h, h));
    // A grey has no hue to match: start from violet, the primary iridescent colour.
    const order = s < 0.15 ? [ACID_LIST[0], ...ranked] : ranked;
    const pick = order.find((a) => !used.has(a.c.toLowerCase())) ?? ACID_LIST[0];
    used.add(pick.c.toLowerCase());
    return pick.c;
  });
  return out as [string, string, string];
}

/** The band colourway nearest in hue to each palette colour, distinct where possible. */
export function paletteInks(palette: string[]): Ink[] {
  const used = new Set<Ink>();
  return palette.map((c) => {
    const h = hueSat(c).h;
    const dist = (k: Ink) => hueDistance(hueSat(INK_HEX[k]).h, h);
    const ranked = (Object.keys(INK_HEX) as Ink[]).sort((a, b) => dist(a) - dist(b));
    const pick = ranked.find((k) => !used.has(k)) ?? ranked[0];
    used.add(pick);
    return pick;
  });
}

/**
 * Four tones derived from a profile's theme. Every slide sits on ink with
 * paper text; a tone decides which acid colour dominates, which supports
 * and which is the sharp accent, so neighbouring slides still feel distinct.
 */
export function buildTones(theme: Theme): Record<Tone, ToneColors> {
  const [p, s, a] = acidPalette(theme);
  const make = (hl: string, alt: string, alt2: string): ToneColors => ({ bg: INK, fg: PAPER, hl, alt, alt2 });
  return {
    ink: make(p, s, a),
    primary: make(p, a, s),
    secondary: make(s, p, a),
    accent: make(a, p, s),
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

/** Page-level colours (chrome, fallback art, landing page) for a theme. */
export function themeStyle(theme: Theme): Record<string, string> {
  const [p, s, a] = acidPalette(theme);
  return {
    "--c-primary": p,
    "--c-secondary": s,
    "--c-accent": a,
    "--c-bg": INK,
    "--c-text": PAPER,
    "--hl": p,
    "--alt": s,
    "--alt2": a,
  };
}
