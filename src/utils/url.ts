import { isValidSlug } from "./validate";

export type PersonParam =
  | { status: "none" }
  | { status: "invalid"; raw: string }
  | { status: "ok"; slug: string };

/** Reads ?person=slug from the current URL. Slugs are lower-cased before checking. */
export function readPersonParam(search: string = window.location.search): PersonParam {
  const raw = new URLSearchParams(search).get("person");
  if (raw === null || raw.trim() === "") return { status: "none" };
  const slug = raw.trim().toLowerCase();
  return isValidSlug(slug) ? { status: "ok", slug } : { status: "invalid", raw: raw.slice(0, 60) };
}

/** Relative link for in-app navigation (keeps whatever origin/path the site is served from). */
export const personHref = (slug: string): string => `?person=${encodeURIComponent(slug)}`;

/** Absolute, shareable URL: https://user.github.io/repo/?person=alex */
export function personShareUrl(slug: string): string {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("person", slug);
  return url.toString();
}

/** URL of the landing page (no person). */
export function homeUrl(): string {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  return url.toString();
}
