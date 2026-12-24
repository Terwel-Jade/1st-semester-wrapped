import { useContext, useState, type CSSProperties, type ReactNode } from "react";
import { ImageMapContext } from "./context";
import { resolveAsset } from "../../utils/assets";
import { hash, initials } from "../../utils/format";

interface Props {
  src?: string;
  alt: string;
  /** Text used to generate stable fallback art (title or name). */
  seed: string;
  className?: string;
  /** Defer the download until the image is near view (e.g. later photos in a carousel). */
  lazy?: boolean;
  /** Shown instead of the generated art when the image is missing or fails to load. */
  fallback?: ReactNode;
}

const COMBOS: [string, string, string][] = [
  ["--c-primary", "--c-secondary", "--c-accent"],
  ["--c-secondary", "--c-accent", "--c-primary"],
  ["--c-accent", "--c-primary", "--c-secondary"],
  ["--c-secondary", "--c-primary", "--c-accent"],
];

/** Generated cover art used when an image is missing or fails to load. */
function Fallback({ seed }: { seed: string }) {
  const h = hash(seed);
  const [a, b, c] = COMBOS[h % COMBOS.length];
  const pattern = (h >> 3) % 4;
  return (
    <div
      className={`fallback fallback--${pattern}`}
      style={{ "--fa": `var(${a})`, "--fb": `var(${b})`, "--fc": `var(${c})` } as CSSProperties}
      aria-hidden="true"
    >
      <span className="fallback__mark">{initials(seed) || "♪"}</span>
    </div>
  );
}

/** Image with graceful fallback. In export mode it reads from the pre-fetched data-URL map. */
export function SafeImage({ src, alt, seed, className = "", lazy = false, fallback }: Props) {
  const map = useContext(ImageMapContext);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const resolved = resolveAsset(src);
  const url = map && resolved ? map.get(resolved) ?? undefined : resolved;
  const usable = Boolean(url) && failedUrl !== url;

  return (
    <div className={`art ${className}`} role="img" aria-label={alt}>
      {usable ? (
        <img
          src={url}
          alt=""
          draggable={false}
          decoding="async"
          // Exports read data URLs from the map and must not wait on a deferred load.
          loading={lazy && !map ? "lazy" : undefined}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(url ?? null)}
        />
      ) : (
        (fallback ?? <Fallback seed={seed} />)
      )}
    </div>
  );
}
