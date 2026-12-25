/**
 * Validates every profile in public/data before you push.
 *   npm run validate
 * Exits with code 1 if any profile cannot be rendered, so a typo in a JSON
 * file fails the GitHub Actions build instead of shipping a broken page.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { isValidSlug, validatePeople, validateWrapped } from "../src/utils/validate";
import { LANDING_GALLERY, SLIDE_MUSIC } from "../src/brand";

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

/**
 * Checks a file against schema/*.schema.json, the standard shape every data
 * file follows (required fields, known field names, object form for list
 * items). Supports the subset of JSON Schema those files use. maxItems is left
 * to validateWrapped, which warns and trims instead of failing.
 */
type Schema = {
  $ref?: string;
  type?: string;
  enum?: unknown[];
  oneOf?: Schema[];
  required?: string[];
  properties?: Record<string, Schema>;
  additionalProperties?: boolean;
  items?: Schema;
  uniqueItems?: boolean;
  pattern?: string;
  minLength?: number;
  minimum?: number;
  maximum?: number;
  definitions?: Record<string, Schema>;
};

function loadSchema(name: string): Schema {
  return JSON.parse(readFileSync(join(root, "schema", name), "utf8")) as Schema;
}

function typeOf(v: unknown): string {
  if (Array.isArray(v)) return "array";
  if (v === null) return "null";
  if (typeof v === "number") return Number.isInteger(v) ? "integer" : "number";
  return typeof v;
}

function schemaErrors(value: unknown, schema: Schema, top: Schema, path = ""): string[] {
  if (schema.$ref) return schemaErrors(value, top.definitions![schema.$ref.replace("#/definitions/", "")], top, path);
  const at = path || "(file)";
  if (schema.oneOf) {
    return schema.oneOf.some((s) => schemaErrors(value, s, top, path).length === 0) ? [] : [`${at}: unexpected value ${JSON.stringify(value)}`];
  }
  if (schema.enum && !schema.enum.includes(value)) return [`${at}: must be one of ${schema.enum.map((e) => JSON.stringify(e)).join(", ")}`];
  const actual = typeOf(value);
  if (schema.type && actual !== schema.type && !(schema.type === "number" && actual === "integer")) {
    return [`${at}: expected ${schema.type === "object" ? "an object" : `a ${schema.type}`}, got ${actual === "string" ? "text" : actual}`];
  }
  const errors: string[] = [];
  if (typeof value === "string") {
    if (schema.minLength && value.trim().length < schema.minLength) errors.push(`${at}: empty (leave the field out instead)`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${at}: "${value}" is not in the expected format`);
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${at}: must be at least ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${at}: must be at most ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) errors.push(`${at}: has duplicates`);
    if (schema.items) value.forEach((item, i) => errors.push(...schemaErrors(item, schema.items!, top, `${path}[${i}]`)));
  }
  if (actual === "object") {
    const obj = value as Record<string, unknown>;
    const props = schema.properties ?? {};
    const prefix = path ? `${path}.` : "";
    for (const key of schema.required ?? []) if (!(key in obj)) errors.push(`${prefix}${key}: required`);
    for (const [key, v] of Object.entries(obj)) {
      if (props[key]) errors.push(...schemaErrors(v, props[key], top, `${prefix}${key}`));
      else if (schema.additionalProperties === false) errors.push(`${prefix}${key}: unknown field (check the spelling)`);
    }
  }
  return errors;
}

const wrappedSchema = loadSchema("wrapped.schema.json");
const peopleSchema = loadSchema("people.schema.json");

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

  schemaErrors(raw, wrappedSchema, wrappedSchema).forEach((e) => fail(e));
  if (typeof raw === "object" && raw !== null && "slug" in raw && (raw as { slug: unknown }).slug !== slug) {
    fail(`slug: must be "${slug}" to match the file name`);
  }

  const { data, errors, warnings } = validateWrapped(raw, slug);
  errors.forEach((e) => fail(e));
  warnings.forEach((w) => console.warn(`  ! ${w}`));
  if (!data) continue;
  slugs.add(slug);

  const images = [data.standing.photo, data.song?.image, ...data.moments.map((m) => m.image)].filter((v): v is string => Boolean(v));
  images.filter((p) => !localImageExists(p)).forEach((p) => console.warn(`  ! image not found in public/: ${p} (fallback art will be used)`));
  const songAudio = data.song?.audio;
  if (songAudio && !localImageExists(songAudio)) console.warn(`  ! song audio not found in public/: ${songAudio} (no music will play)`);
  data.slideSongs
    .filter((s) => !localImageExists(s.audio))
    .forEach((s) => console.warn(`  ! slide song not found in public/: ${s.audio} (its slides will be silent)`));
  const songVideo = data.song?.video;
  if (songVideo && !localImageExists(songVideo)) console.warn(`  ! song video not found in public/: ${songVideo} (the cover will be shown)`);
}

console.log("• slide music (src/brand.ts)");
Object.entries(SLIDE_MUSIC)
  .filter((entry): entry is [string, string] => Boolean(entry[1]) && !localImageExists(entry[1]!))
  .forEach(([kind, path]) => console.warn(`  ! ${kind} music not found in public/: ${path} (that slide will be silent)`));

console.log("• landing gallery (src/brand.ts)");
LANDING_GALLERY.filter((p) => !localImageExists(p.image)).forEach((p) =>
  console.warn(`  ! gallery photo not found in public/: ${p.image} (colour art is shown instead)`),
);

const peopleFile = join(dataDir, "people.json");
if (existsSync(peopleFile)) {
  console.log("• people.json");
  const raw = readJson(peopleFile);
  if (raw !== undefined) {
    schemaErrors(raw, peopleSchema, peopleSchema).forEach((e) => fail(`people.json ${e}`));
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
