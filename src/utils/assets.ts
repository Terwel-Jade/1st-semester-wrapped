/**
 * Resolve an image path from JSON to a URL that works on GitHub Pages.
 *
 *  - http(s) and data: URLs are used as-is.
 *  - "/images/x.jpg", "images/x.jpg" and "./images/x.jpg" all resolve to
 *    <BASE_URL>images/x.jpg, so JSON never needs to know the repo name.
 */
export function resolveAsset(path: string | undefined): string | undefined {
  if (!path) return undefined;
  const p = path.trim();
  if (/^(https?:)?\/\//i.test(p) || p.startsWith("data:")) return p;
  const clean = p.replace(/^\.?\//, "");
  return `${import.meta.env.BASE_URL}${clean}`;
}
