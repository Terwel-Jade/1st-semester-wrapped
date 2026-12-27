import {
  SLIDE_KEYS,
  STANDING_LABELS,
  STANDING_TYPES,
  type Achievement,
  type FunFact,
  type Moment,
  type PersonEntry,
  type SlideSong,
  type SemesterSong,
  type SlideKey,
  type StandingType,
  type Theme,
  type ValidationResult,
  type WrappedData,
} from "../types/wrapped";
import { SEMESTER_ITEMS } from "./semesterItems";

/** Fallback palettes, used when a profile has no `theme` (or only part of one). One per standing. */
export const DEFAULT_THEMES: Record<StandingType, Theme> = {
  // Acid-spectrum pairings from the design guide. Slides always sit on ink with paper text.
  "university-scholar": { primary: "#FF807B", secondary: "#FFE55B", accent: "#B8F45C", background: "#0E0E0E", text: "#F5F1E8" },
  "college-scholar": { primary: "#B8F45C", secondary: "#9C95FF", accent: "#FF807B", background: "#0E0E0E", text: "#F5F1E8" },
  "honor-roll": { primary: "#9C95FF", secondary: "#5DD8FF", accent: "#B8F45C", background: "#0E0E0E", text: "#F5F1E8" },
  "semester-survivor": { primary: "#5DD8FF", secondary: "#FF807B", accent: "#9C95FF", background: "#0E0E0E", text: "#F5F1E8" },
  "1-sem-done": { primary: "#FFE55B", secondary: "#5DD8FF", accent: "#FF807B", background: "#0E0E0E", text: "#F5F1E8" },
};

/** Neutral palette for pages outside a profile (landing page). */
export const DEFAULT_THEME: Theme = DEFAULT_THEMES["university-scholar"];

/** Most photos shown on the "Best Moments with CeeBee" slide. */
export const MAX_MOMENTS = 10;

/** Only these slugs may be requested. Blocks "../", slashes, dots, etc. */
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export function isValidSlug(value: unknown): value is string {
  return typeof value === "string" && SLUG_PATTERN.test(value);
}

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Accepts https://, http://, data:image/ URLs and relative paths without "..". */
export function isSafeImagePath(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  if (/^https?:\/\//i.test(v)) return true;
  if (/^data:image\/(png|jpe?g|webp|gif|avif|svg\+xml);/i.test(v)) return true;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return false; // javascript:, file:, etc.
  if (v.startsWith("//")) return false;
  return !v.split(/[\\/]/).includes("..");
}

/** Same rules as images, minus data: URLs (audio and video are always a file or https link). */
export function isSafeMediaPath(value: string): boolean {
  return !/^data:/i.test(value.trim()) && isSafeImagePath(value);
}

class Collector {
  errors: string[] = [];
  warnings: string[] = [];
  warn(path: string, msg: string) {
    this.warnings.push(`${path}: ${msg}`);
  }
  err(path: string, msg: string) {
    this.errors.push(`${path}: ${msg}`);
  }
}

function text(v: unknown, c: Collector, path: string): string | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  if (typeof v === "string") return v.trim() || undefined;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  c.warn(path, "expected text, ignored");
  return undefined;
}

function image(v: unknown, c: Collector, path: string): string | undefined {
  const s = text(v, c, path);
  if (!s) return undefined;
  if (!isSafeImagePath(s)) {
    c.warn(path, `unsupported image path "${s}", using fallback art`);
    return undefined;
  }
  return s;
}

function media(v: unknown, c: Collector, path: string, effect: string): string | undefined {
  const s = text(v, c, path);
  if (!s) return undefined;
  if (!isSafeMediaPath(s)) {
    c.warn(path, `unsupported path "${s}", ${effect}`);
    return undefined;
  }
  return s;
}

function seconds(v: unknown, c: Collector, path: string): number | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  const n = typeof v === "string" ? Number(v.trim()) : v;
  if (typeof n === "number" && Number.isFinite(n) && n >= 0) return n;
  c.warn(path, "expected a number of seconds (0 or more), starting from the beginning");
  return undefined;
}

function color(v: unknown, fallback: string, c: Collector, path: string): string {
  if (v === undefined || v === null) return fallback;
  if (typeof v === "string" && HEX.test(v.trim())) return v.trim();
  c.warn(path, `"${String(v)}" is not a hex colour like #FF6B35, using default`);
  return fallback;
}

function list(v: unknown, c: Collector, path: string): unknown[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) {
    c.warn(path, "expected a list, ignored");
    return [];
  }
  return v;
}

/** "University Scholar", "university_scholar", "Univ. Scholar" ... -> canonical standing type. */
export function parseStandingType(raw: unknown): StandingType | undefined {
  if (typeof raw !== "string") return undefined;
  const k = raw.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const aliases: Record<string, StandingType> = {
    "university-scholar": "university-scholar",
    "univ-scholar": "university-scholar",
    "up-scholar": "university-scholar",
    "college-scholar": "college-scholar",
    "honor-roll": "honor-roll",
    "honors-roll": "honor-roll",
    "semester-survivor": "semester-survivor",
    survivor: "semester-survivor",
    "1-sem-done": "1-sem-done",
  };
  return aliases[k];
}

/** Reads a GWA such as 1.2345, "1.25" or "1,25". Returns the value and how many decimals to display. */
function parseGwa(v: unknown, c: Collector, path: string): { value: number; decimals: number } | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim().replace(",", ".") : "";
  const n = Number(s);
  if (!s || !Number.isFinite(n) || n <= 0) {
    c.warn(path, `"${String(v)}" is not a valid GWA, ignored`);
    return undefined;
  }
  if (n < 1 || n > 5) c.warn(path, `${n} is outside the usual 1.00 to 5.00 range (check it is right)`);
  const decimals = Math.min(4, Math.max(2, (s.split(".")[1] ?? "").length));
  return { value: n, decimals };
}

export function validateWrapped(raw: unknown, requestedSlug?: string): ValidationResult {
  const c = new Collector();

  if (!isObj(raw)) {
    return { errors: ["The file must contain a JSON object."], warnings: [] };
  }

  // Achiever
  const a = isObj(raw.achiever) ? raw.achiever : {};
  if (raw.achiever !== undefined && !isObj(raw.achiever)) c.warn("achiever", "expected an object");
  const nickname = text(a.nickname, c, "achiever.nickname");
  if (!nickname) c.err("achiever.nickname", 'a "nickname" is required');
  const achiever = {
    nickname: nickname ?? "",
    surname: text(a.surname, c, "achiever.surname"),
    batch: text(a.batch, c, "achiever.batch"),
    college: text(a.college, c, "achiever.college"),
    degreeProgram: text(a.degreeProgram, c, "achiever.degreeProgram"),
  };

  // Standing
  const s = isObj(raw.standing) ? raw.standing : {};
  if (raw.standing !== undefined && !isObj(raw.standing)) c.warn("standing", "expected an object");
  const type = parseStandingType(s.type);
  if (!type) {
    c.err("standing.type", `must be one of: ${STANDING_TYPES.join(", ")}${s.type !== undefined ? ` (got "${String(s.type)}")` : ""}`);
  }

  let slug = text(raw.slug, c, "slug");
  if (requestedSlug && slug && slug !== requestedSlug) {
    c.warn("slug", `file says "${slug}" but was loaded as "${requestedSlug}"; using "${requestedSlug}"`);
  }
  slug = requestedSlug ?? slug ?? "";

  if (c.errors.length || !type || !nickname) return { errors: c.errors, warnings: c.warnings };

  const honorific = type !== "semester-survivor" && type !== "1-sem-done";
  const gwa = parseGwa(s.gwa, c, "standing.gwa");
  const award = text(s.award, c, "standing.award");
  if (honorific && !gwa) c.warn("standing.gwa", "no GWA given; the standing slide will show the honor only");
  if (!honorific && !award) c.warn("standing.award", "no title award given; the standing slide will show the standing only");
  if (!honorific && gwa) c.warn("standing.gwa", "GWA is normally for honorific scholars; it will still be shown");

  const standing = {
    type,
    label: STANDING_LABELS[type],
    honorific,
    gwa: gwa?.value,
    gwaDecimals: gwa?.decimals ?? 2,
    award,
    quote: text(s.quote, c, "standing.quote"),
    photo: image(s.photo, c, "standing.photo"),
  };

  const yearRaw = typeof raw.year === "number" ? raw.year : Number(raw.year);
  const year = Number.isFinite(yearRaw) && yearRaw >= 1900 && yearRaw <= 3000 ? Math.round(yearRaw) : new Date().getFullYear();
  if (raw.year !== undefined && !(Number.isFinite(yearRaw) && yearRaw >= 1900 && yearRaw <= 3000)) c.warn("year", "invalid, using the current year");

  // Theme: per-colour fallback to the default palette of this standing.
  const base = DEFAULT_THEMES[type];
  const t = isObj(raw.theme) ? raw.theme : {};
  if (raw.theme !== undefined && !isObj(raw.theme)) c.warn("theme", "expected an object, using defaults");
  const theme: Theme = {
    primary: color(t.primary, base.primary, c, "theme.primary"),
    secondary: color(t.secondary, base.secondary, c, "theme.secondary"),
    accent: color(t.accent, base.accent, c, "theme.accent"),
    background: color(t.background, base.background, c, "theme.background"),
    text: color(t.text, base.text, c, "theme.text"),
  };

  // Additional achievements: plain strings or { title, description }
  const achievements: Achievement[] = [];
  list(raw.achievements, c, "achievements").forEach((item, i) => {
    const path = `achievements[${i}]`;
    if (typeof item === "string") {
      const title = item.trim();
      return title ? void achievements.push({ title }) : c.warn(path, "empty, skipped");
    }
    if (!isObj(item)) return c.warn(path, "not text or an object, skipped");
    const title = text(item.title, c, `${path}.title`);
    if (!title) return c.warn(path, 'missing "title", skipped');
    achievements.push({ title, description: text(item.description, c, `${path}.description`) });
  });

  // Fun facts (up to 4 are shown)
  const funFacts: FunFact[] = [];
  list(raw.funFacts, c, "funFacts").forEach((item, i) => {
    const path = `funFacts[${i}]`;
    if (typeof item === "string") {
      const t2 = item.trim();
      return t2 ? void funFacts.push({ text: t2 }) : c.warn(path, "empty, skipped");
    }
    if (!isObj(item)) return c.warn(path, "not text or an object, skipped");
    const body = text(item.text, c, `${path}.text`);
    if (!body) return c.warn(path, 'missing "text", skipped');
    funFacts.push({ title: text(item.title, c, `${path}.title`), text: body });
  });
  if (funFacts.length > 4) c.warn("funFacts", `${funFacts.length} given; only the first 4 are shown`);

  // Best moments: image paths, or { image, caption }
  const moments: Moment[] = [];
  list(raw.moments, c, "moments").forEach((item, i) => {
    const path = `moments[${i}]`;
    if (typeof item === "string") {
      const img = image(item, c, path);
      return img ? void moments.push({ image: img }) : c.warn(path, "no usable image, skipped");
    }
    if (!isObj(item)) return c.warn(path, "not text or an object, skipped");
    const img = image(item.image, c, `${path}.image`);
    if (!img) return c.warn(path, 'missing or unusable "image", skipped');
    moments.push({ image: img, caption: text(item.caption, c, `${path}.caption`) });
  });
  if (moments.length > MAX_MOMENTS) c.warn("moments", `${moments.length} given; only the first ${MAX_MOMENTS} are shown`);

  // Song for the semester
  let song: SemesterSong | undefined;
  if (raw.song !== undefined && raw.song !== null) {
    if (typeof raw.song === "string") {
      song = { title: raw.song.trim() };
    } else if (isObj(raw.song)) {
      const title = text(raw.song.title, c, "song.title");
      if (title) {
        song = {
          title,
          artist: text(raw.song.artist, c, "song.artist"),
          album: text(raw.song.album, c, "song.album"),
          image: image(raw.song.image, c, "song.image"),
          video: media(raw.song.video, c, "song.video", "the cover will be shown"),
          note: text(raw.song.note, c, "song.note"),
          audio: media(raw.song.audio, c, "song.audio", "no music will play"),
          start: seconds(raw.song.start, c, "song.start"),
        };
      } else c.warn("song", 'missing "title", the song slide is skipped');
    } else c.warn("song", "expected an object, ignored");
    if (song && !song.title) song = undefined;
  }

  // Extra songs for the other slides
  const slideSongs: SlideSong[] = [];
  list(raw.slideSongs, c, "slideSongs").forEach((item, i) => {
    const path = `slideSongs[${i}]`;
    if (!isObj(item)) return c.warn(path, "not an object, skipped");
    const audio = media(item.audio, c, `${path}.audio`, "skipped");
    if (!audio) return c.warn(path, 'missing or unusable "audio", skipped');
    slideSongs.push({ audio, start: seconds(item.start, c, `${path}.start`) });
  });

  // Semester item (gift box slide)
  let semesterItem = text(raw.semesterItem, c, "semesterItem");
  if (semesterItem && !SEMESTER_ITEMS.some((i) => i.id === semesterItem)) {
    c.warn("semesterItem", `unknown item "${semesterItem}". Options: ${SEMESTER_ITEMS.map((i) => i.id).join(", ")}`);
    semesterItem = undefined;
  }

  // Hidden slides
  const hiddenSlides: SlideKey[] = [];
  list(raw.hiddenSlides, c, "hiddenSlides").forEach((k, i) => {
    if (typeof k === "string" && (SLIDE_KEYS as readonly string[]).includes(k)) hiddenSlides.push(k as SlideKey);
    else c.warn(`hiddenSlides[${i}]`, `unknown slide "${String(k)}". Options: ${SLIDE_KEYS.join(", ")}`);
  });

  const data: WrappedData = {
    slug,
    year,
    semester: text(raw.semester, c, "semester"),
    theme,
    achiever,
    intro: text(raw.intro, c, "intro"),
    closingMessage: text(raw.closingMessage, c, "closingMessage"),
    standing,
    achievements,
    funFacts: funFacts.slice(0, 4),
    moments: moments.slice(0, MAX_MOMENTS),
    semesterItem,
    song,
    slideSongs,
    hiddenSlides,
  };
  return { data, errors: [], warnings: c.warnings };
}

/** Validates public/data/people.json. Bad entries are dropped. */
export function validatePeople(raw: unknown): { people: PersonEntry[]; warnings: string[] } {
  const c = new Collector();
  const source = isObj(raw) ? raw.people : raw;
  const people: PersonEntry[] = [];
  const seen = new Set<string>();
  list(source, c, "people").forEach((item, i) => {
    const path = `people[${i}]`;
    if (!isObj(item)) return c.warn(path, "not an object, skipped");
    const slug = text(item.slug, c, `${path}.slug`);
    const nick = text(item.nickname, c, `${path}.nickname`) ?? text(item.name, c, `${path}.name`);
    if (!isValidSlug(slug)) return c.warn(path, `invalid slug "${String(slug)}" (use lowercase letters, numbers, - and _), skipped`);
    if (!nick) return c.warn(path, "missing nickname, skipped");
    if (seen.has(slug)) return c.warn(path, `duplicate slug "${slug}", skipped`);
    seen.add(slug);
    people.push({
      slug,
      nickname: nick,
      image: image(item.image, c, `${path}.image`),
      tagline: text(item.tagline, c, `${path}.tagline`),
    });
  });
  return { people, warnings: c.warnings };
}
