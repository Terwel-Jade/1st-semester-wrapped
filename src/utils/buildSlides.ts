import type { WrappedData } from "../types/wrapped";
import type { Ink } from "./inks";
import type { Tone } from "./theme";

export type SlideKind = "opening" | "profile" | "standing" | "quote" | "achievements" | "funFact" | "moments" | "song" | "closing";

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
}

/**
 * Builds the slide sequence from whatever data exists.
 * Slides without data are skipped; the opening, standing and closing always appear.
 * Tones are chosen so neighbouring slides never look alike.
 */
export function buildSlides(d: WrappedData): SlideDef[] {
  const hidden = new Set(d.hiddenSlides);
  const a = d.achiever;
  const slides: Omit<SlideDef, "tone" | "ink">[] = [{ id: "opening", kind: "opening", label: "Opening" }];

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
    song: "primary",
    closing: "ink",
  };
  const factTones: Tone[] = ["accent", "secondary", "primary", "ink"];

  // Inks: each kind has its own; fun facts rotate; neighbours never share one.
  const baseInk: Partial<Record<SlideKind, Ink>> = {
    opening: "lime",
    profile: "lavender",
    standing: "mint",
    quote: "lime",
    achievements: "coral",
    moments: "coral",
    song: "lavender",
    closing: "lime",
  };
  const factInks: Ink[] = ["lavender", "mint", "lime", "coral"];
  const inkOf = (s: Omit<SlideDef, "tone" | "ink">): Ink =>
    s.kind === "funFact" ? factInks[(s.index ?? 0) % factInks.length] : (baseInk[s.kind] ?? "lavender");

  const out: SlideDef[] = [];
  slides.forEach((s, i) => {
    const prevInk = out[i - 1]?.ink;
    const nextInk = slides[i + 1] ? inkOf(slides[i + 1]) : undefined;
    let ink = inkOf(s);
    if (ink === prevInk || (s.kind === "funFact" && ink === nextInk)) {
      ink = (["lavender", "lime", "coral", "mint"] as Ink[]).find((k) => k !== prevInk && k !== nextInk) ?? ink;
    }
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
    out.push({ ...s, tone, ink });
  });
  return out;
}
