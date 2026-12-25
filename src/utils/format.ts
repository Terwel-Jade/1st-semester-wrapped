const nf = new Intl.NumberFormat("en-US");

export const formatNumber = (n: number): string => nf.format(Math.round(n));

/** 45280 -> "45,280". Large values stay readable in the huge counter. */
export const formatPercent = (n: number): string => {
  const rounded = Math.round(n * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
};

/** Minutes -> days with one decimal ("31.4"). */
export const minutesToDays = (minutes: number): string => {
  const days = minutes / 1440;
  return days >= 10 ? String(Math.round(days)) : (Math.round(days * 10) / 10).toString();
};

export const pad2 = (n: number): string => String(n).padStart(2, "0");

/** Length of the longest word, used to fit giant type to the container width. */
export const longestWord = (s: string): number =>
  Math.max(1, ...s.split(/\s+/).map((w) => w.length));

export const initials = (s: string): string =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

/** Small deterministic hash so fallback art is stable per title. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const slugify = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "slide";

/**
 * Splits a fun fact's answer for the stat layout: the big part, an optional unit
 * after a leading number ("7 days"), and an optional closing "(aside)".
 */
export function splitFact(text: string): { value: string; unit?: string; note?: string } {
  const [, main, note] = /^(.+?)\s*\(([^()]+)\)$/s.exec(text.trim()) ?? [undefined, text.trim(), undefined];
  const [, value, unit] = /^([<>~]?\s*-?\d[\d.,:]*[+%]?)\s+(.+)$/s.exec(main) ?? [undefined, main, undefined];
  return { value: /^\d+$/.test(value) ? formatNumber(Number(value)) : value, unit, note };
}

/** True when text opens with a quotation mark, so it can hang in the margin (see .hang). */
export function startsWithQuote(text: string): boolean {
  return /^["'“‘«]/.test(text.trim());
}
