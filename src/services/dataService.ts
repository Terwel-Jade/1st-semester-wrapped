import type { PersonEntry, WrappedData } from "../types/wrapped";
import { isValidSlug, validatePeople, validateWrapped } from "../utils/validate";

export class DataError extends Error {
  constructor(
    public kind: "not-found" | "invalid-json" | "invalid-data" | "network",
    message: string,
    public details: string[] = [],
  ) {
    super(message);
  }
}

const cache = new Map<string, WrappedData>();
let peopleCache: PersonEntry[] | null = null;

const dataUrl = (file: string) => `${import.meta.env.BASE_URL}data/${file}.json`;

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new DataError("network", "Couldn't reach the server. Check your connection and try again.");
  }
  if (res.status === 404) throw new DataError("not-found", "We couldn't find that Wrapped.");
  if (!res.ok) throw new DataError("network", `The server answered with an error (${res.status}).`);
  try {
    return await res.json();
  } catch {
    // Dev servers answer unknown files with index.html (status 200); treat that as "not found".
    throw new DataError("not-found", "We couldn't find that Wrapped.");
  }
}

/** Loads and validates one profile. Results are cached so slides never trigger a reload. */
export async function loadWrapped(slug: string, signal?: AbortSignal): Promise<WrappedData> {
  if (!isValidSlug(slug)) throw new DataError("not-found", "That link doesn't look right.");
  const hit = cache.get(slug);
  if (hit) return hit;

  const raw = await fetchJson(dataUrl(slug), signal);
  const { data, errors, warnings } = validateWrapped(raw, slug);
  if (warnings.length) console.warn(`[wrapped:${slug}] data warnings:\n- ${warnings.join("\n- ")}`);
  if (!data) throw new DataError("invalid-data", "This Wrapped has a problem in its data file.", errors);
  cache.set(slug, data);
  return data;
}

/** Loads the public people manifest for the landing page. Missing manifest = empty list. */
export async function loadPeople(signal?: AbortSignal): Promise<PersonEntry[]> {
  if (peopleCache) return peopleCache;
  try {
    const raw = await fetchJson(dataUrl("people"), signal);
    const { people, warnings } = validatePeople(raw);
    if (warnings.length) console.warn(`[wrapped:people] warnings:\n- ${warnings.join("\n- ")}`);
    peopleCache = people;
    return people;
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    if (e instanceof DataError && e.kind === "not-found") return [];
    throw e;
  }
}
