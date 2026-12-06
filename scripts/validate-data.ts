/**
 * Validates every profile in public/data before you push.
 *   npm run validate
 * Exits with code 1 if any profile cannot be rendered, so a typo in a JSON
 * file fails the GitHub Actions build instead of shipping a broken page.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { isValidSlug, validatePeople, validateWrapped } from "../src/utils/validate";
import { SLIDE_MUSIC } from "../src/brand";

const root = resolve(process.cwd());
const dataDir = join(root, "public", "data");
const publicDir = join(root, "public");

let failed = false;
const fail = (msg: string) => {
  failed = true;
  console.error(`  ✗ ${msg}`);
};

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    fail(`${file}: invalid JSON (${(e as Error).message})`);
    return undefined;
  }
}

function localImageExists(path: string): boolean {
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:")) return true;
  return existsSync(join(publicDir, path.replace(/^\.?\//, "")));
}

const files = readdirSync(dataDir).filter((f) => f.endsWith(".json") && f !== "people.json");
const slugs = new Set<string>();

for (const file of files) {
  const slug = file.replace(/\.json$/, "");
  console.log(`• ${file}`);
  if (!isValidSlug(slug)) {
    fail(`file name "${file}" is not a valid slug (lowercase letters, numbers, - and _ only)`);
    continue;
  }
  const raw = readJson(join(dataDir, file));
  if (raw === undefined) continue;

  const { data, errors, warnings } = validateWrapped(raw, slug);
  errors.forEach((e) => fail(e));
  warnings.forEach((w) => console.warn(`  ! ${w}`));
  if (!data) continue;
  slugs.add(slug);

  const images = [data.standing.photo, data.song?.image, ...data.moments.map((m) => m.image)].filter((v): v is string => Boolean(v));
  images.filter((p) => !localImageExists(p)).forEach((p) => console.warn(`  ! image not found in public/: ${p} (fallback art will be used)`));
  const songAudio = data.song?.audio;
  if (songAudio && !localImageExists(songAudio)) console.warn(`  ! song audio not found in public/: ${songAudio} (no music will play)`);
}

console.log("• slide music (src/brand.ts)");
Object.entries(SLIDE_MUSIC)
  .filter((entry): entry is [string, string] => Boolean(entry[1]) && !localImageExists(entry[1]!))
  .forEach(([kind, path]) => console.warn(`  ! ${kind} music not found in public/: ${path} (that slide will be silent)`));

const peopleFile = join(dataDir, "people.json");
if (existsSync(peopleFile)) {
  console.log("• people.json");
  const raw = readJson(peopleFile);
  if (raw !== undefined) {
    const { people, warnings } = validatePeople(raw);
    warnings.forEach((w) => console.warn(`  ! ${w}`));
    people.filter((p) => !slugs.has(p.slug)).forEach((p) => fail(`people.json lists "${p.slug}" but public/data/${p.slug}.json is missing or invalid`));
    people.filter((p) => p.image && !localImageExists(p.image)).forEach((p) => console.warn(`  ! profile image not found: ${p.image}`));
  }
} else {
  console.warn("! public/data/people.json not found; the landing page will show no profiles");
}

console.log(failed ? "\nValidation failed." : "\nAll profiles are valid.");
process.exit(failed ? 1 : 0);
