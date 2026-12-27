/**
 * Data model for one achiever's Semester Wrapped.
 *
 * public/data/<slug>.json is the single source of truth. Only
 * `achiever.nickname` and `standing.type` are required; every other field is
 * optional and the app builds just the slides that have data.
 * `validateWrapped` (src/utils/validate.ts) turns raw JSON into this shape.
 */

export interface Theme {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
}

export interface Achiever {
  /** Main name: shown on the landing page and as the big headline. */
  nickname: string;
  surname?: string;
  batch?: string;
  college?: string;
  degreeProgram?: string;
}

export type StandingType = "university-scholar" | "college-scholar" | "honor-roll" | "semester-survivor" | "1-sem-done";

export const STANDING_TYPES: readonly StandingType[] = [
  "university-scholar",
  "college-scholar",
  "honor-roll",
  "semester-survivor",
  "1-sem-done",
];

export const STANDING_LABELS: Record<StandingType, string> = {
  "university-scholar": "University Scholar",
  "college-scholar": "College Scholar",
  "honor-roll": "Honor Roll",
  "semester-survivor": "Semester Survivor",
  "1-sem-done": "One Sem Done",
};

export interface Standing {
  type: StandingType;
  /** Display label, derived from `type`. */
  label: string;
  /** True for university/college scholars and honor roll. */
  honorific: boolean;
  /** Honorific scholars: the GWA. */
  gwa?: number;
  /** How many decimals to show (follows what was typed in the JSON, minimum 2). */
  gwaDecimals: number;
  /** Semester survivors and 1 Sem Done: the title award the student chose for themselves. */
  award?: string;
  /** "Yap mo": motto, quote, joke or pun about the semester. */
  quote?: string;
  /** Photo of the achiever. */
  photo?: string;
}

export interface Achievement {
  title: string;
  description?: string;
}

export interface FunFact {
  /** Optional label or prompt, e.g. "Most-used excuse". */
  title?: string;
  /** The student's own answer. */
  text: string;
}

export interface SemesterSong {
  title: string;
  artist?: string;
  album?: string;
  /** Cover art; fills the song slide. */
  image?: string;
  /** MP4 that plays, muted, in place of the cover on the live song slide. */
  video?: string;
  /** Why this song? */
  note?: string;
  /** Audio file (e.g. "audio/songs/umbrella.mp3"), played from the song slide to the end. */
  audio?: string;
  /** Where playback starts, in seconds (e.g. the chorus). Default 0. */
  start?: number;
}

/** Extra background music for the slides before the song slide. */
export interface SlideSong {
  /** Audio file, e.g. "audio/songs/maria-2.mp3". */
  audio: string;
  /** Where playback starts, in seconds. Default 0. */
  start?: number;
}

/** A photo for the "Best Moments with CeeBee" slide. */
export interface Moment {
  image: string;
  caption?: string;
}

/** Slide kinds that can be switched off with `hiddenSlides`. */
export type SlideKey = "profile" | "standing" | "quote" | "achievements" | "funFacts" | "moments" | "semesterItem" | "song";

export const SLIDE_KEYS: readonly SlideKey[] = ["profile", "standing", "quote", "achievements", "funFacts", "moments", "semesterItem", "song"];

export interface WrappedData {
  slug: string;
  year: number;
  /** e.g. "1st Semester, AY 2026–2027". */
  semester?: string;
  theme: Theme;
  achiever: Achiever;
  /** Line under the name on the opening slide. */
  intro?: string;
  closingMessage?: string;
  standing: Standing;
  achievements: Achievement[];
  funFacts: FunFact[];
  /** Photos for the "Best Moments with CeeBee" photo wall. */
  moments: Moment[];
  /** Id of the gift-box item (see src/utils/semesterItems.ts), e.g. "item-3". */
  semesterItem?: string;
  song?: SemesterSong;
  /** The student's other songs, any number, spread over every slide except song and closing. Empty: the shared SLIDE_MUSIC plays. */
  slideSongs: SlideSong[];
  hiddenSlides: SlideKey[];
}

/** One entry of public/data/people.json (the landing-page manifest). */
export interface PersonEntry {
  slug: string;
  nickname: string;
  image?: string;
  tagline?: string;
}

export interface ValidationResult {
  data?: WrappedData;
  /** Problems that prevent rendering. */
  errors: string[];
  /** Things that were fixed, clamped or dropped. */
  warnings: string[];
}
