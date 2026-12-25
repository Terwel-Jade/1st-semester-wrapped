import type { WrappedData } from "../types/wrapped";
import type { Ink } from "./inks";
import { acidPalette, paletteInks, type Tone } from "./theme";

export type SlideKind = "opening" | "profile" | "standing" | "quote" | "achievements" | "funFact" | "moments" | "gift" | "song" | "closing";

export interface SlideDef {
  id: string;
  kind: SlideKind;
  tone: Tone;
  /** Human label, also used in exported file names. */
  label: string;
  /** For funFact slides: which entry to show. */
  index?: number;
  /** Total entries of that kind (for "2 / 4" kickers). */
  total?: number;
  /** The slide's one text colour; its background art takes the paired colourway. */
  ink: Ink;
  /** The profile colour the slide's text is set in. */
  color: string;
}

/**
 * Spreads `songs` in order over `count` slides, as evenly as possible: each song
 * covers one unbroken run of slides. With more songs than slides, the last ones are left out.
 */
export function spreadSongs<T>(songs: readonly T[], count: number): T[] {
  const used = Math.min(songs.length, count);
  return used ? Array.from({ length: count }, (_, i) => songs[Math.floor((i * used) / count)]) : [];
}

/**
 * Builds the slide sequence from whatever data exists.
 * Slides without data are skipped; the opening, standing and closing always appear.
 * Tones are chosen so neighbouring slides never look alike.
 */
export function buildSlides(d: WrappedData): SlideDef[] {
  const hidden = new Set(d.hiddenSlides);
  const a = d.achiever;
  const slides: Omit<SlideDef, "tone" | "ink" | "color">[] = [{ id: "opening", kind: "opening", label: "Opening" }];

  if (!hidden.has("profile") && (a.surname || a.batch || a.college || a.degreeProgram)) {
    slides.push({ id: "achiever", kind: "profile", label: "Achiever" });
  }
  if (!hidden.has("standing")) {
    slides.push({ id: "standing", kind: "standing", label: "Standing" });
  }
  if (!hidden.has("quote") && d.standing.quote) {
    slides.push({ id: "quote", kind: "quote", label: "Yap of the semester" });
  }
  if (!hidden.has("achievements") && d.achievements.length > 0) {
    slides.push({ id: "achievements", kind: "achievements", label: "Achievements" });
  }
  if (!hidden.has("funFacts")) {
    d.funFacts.forEach((_, i) =>
      slides.push({ id: `fun-fact-${i + 1}`, kind: "funFact", label: `Fun fact ${i + 1}`, index: i, total: d.funFacts.length }),
    );
  }
  if (!hidden.has("moments") && d.moments.length > 0) {
    slides.push({ id: "moments", kind: "moments", label: "Best moments" });
  }
  if (!hidden.has("semesterItem") && d.semesterItem) {
    slides.push({ id: "semester-item", kind: "gift", label: "Semester item" });
  }
  if (!hidden.has("song") && d.song) {
    slides.push({ id: "song", kind: "song", label: "Song" });
  }
  slides.push({ id: "closing", kind: "closing", label: "Closing" });

  const baseTone: Partial<Record<SlideKind, Tone>> = {
    opening: "ink",
    profile: "accent",
    standing: "primary",
    quote: "secondary",
    achievements: "ink",
    moments: "secondary",
    gift: "accent",
    song: "primary",
    closing: "ink",
  };
  const factTones: Tone[] = ["accent", "secondary", "primary", "ink"];

  // Inks follow the profile's own palette: slides cycle primary, secondary, accent
  // (three distinct colours), so neighbours never share one.
  const colors = acidPalette(d.theme);
  const inks = paletteInks(colors);

  const out: SlideDef[] = [];
  slides.forEach((s, i) => {
    const prev = out[i - 1]?.tone;
    const next = slides[i + 1] ? baseTone[slides[i + 1].kind] : undefined; // fixed tone of what follows, if any
    let tone: Tone = baseTone[s.kind] ?? "ink";
    if (s.kind === "funFact") {
      const start = s.index ?? 0;
      tone =
        Array.from({ length: factTones.length }, (_, k) => factTones[(start + k) % factTones.length]).find(
          (t) => t !== prev && t !== next,
        ) ?? factTones[start % factTones.length];
    } else if (tone === prev) {
      tone = (["primary", "secondary", "accent", "ink"] as Tone[]).find((t) => t !== prev && t !== next) ?? tone;
    }
    out.push({ ...s, tone, ink: inks[i % 3], color: colors[i % 3] });
  });
  return out;
}
