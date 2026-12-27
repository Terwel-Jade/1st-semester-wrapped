import type { WrappedData } from "../types/wrapped";

export type SlideKind = "opening" | "profile" | "standing" | "quote" | "achievements" | "funFact" | "moments" | "gift" | "song" | "closing";

export interface SlideDef {
  id: string;
  kind: SlideKind;
  /** Human label, also used in exported file names. */
  label: string;
  /** For funFact slides: which entry to show. */
  index?: number;
  /** Total entries of that kind (for "2 / 4" kickers). */
  total?: number;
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
 */
export function buildSlides(d: WrappedData): SlideDef[] {
  const hidden = new Set(d.hiddenSlides);
  const a = d.achiever;
  const slides: SlideDef[] = [{ id: "opening", kind: "opening", label: "Opening" }];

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

  return slides;
}
