import { useContext, useState, type CSSProperties, type ReactNode } from "react";
import { ImageMapContext, StaticContext, useWrapped } from "./context";
import { AcidField } from "./AcidField";
import { toneStyle, type Tone } from "../../utils/theme";
import { resolveAsset } from "../../utils/assets";
import { BRAND_LOGO } from "../../brand";

/** The custom logo from src/brand.ts, or the default ring marker if there is none or it fails to load. */
function BrandMark() {
  const map = useContext(ImageMapContext);
  const [failed, setFailed] = useState(false);
  const resolved = resolveAsset(BRAND_LOGO);
  // In export mode, use the pre-fetched data URL so the logo is baked into the PNG.
  const url = map && resolved ? map.get(resolved) ?? undefined : resolved;
  if (!url || failed) return <span className="brand-mark" aria-hidden="true" />;
  return (
    <span className="brand-logo-ring">
      <img className="brand-logo" src={url} alt="" draggable={false} decoding="async" onError={() => setFailed(true)} />
    </span>
  );
}

interface Props {
  tone: Tone;
  /** Which acid composition to use (see AcidField.tsx). */
  acid: number;
  children: ReactNode;
  className?: string;
}

/**
 * The shared canvas every slide is built on: tone colours, acid background art,
 * and the small brand header. Sized by its container, so it fills the viewport
 * live and exactly 1080×1350 when exported.
 */
export function SlideFrame({ tone, acid, children, className = "" }: Props) {
  const { data, tones } = useWrapped();
  const isStatic = useContext(StaticContext);
  const yy = String(data.year).slice(-2);
  return (
    <section
      className={`stage ${isStatic ? "stage--static" : ""} ${className}`}
      style={toneStyle(tones[tone])}
      data-tone={tone}
    >
      <AcidField variant={acid} />
      <header className="stage__brand">
        <BrandMark />
        <span>Wrapped ’{yy}</span>
        <span className="stage__brand-name">{data.achiever.nickname}</span>
      </header>
      <div className="stage__content">{children}</div>
    </section>
  );
}

/**
 * Style that sizes giant type so the longest word always fits its column.
 * The column width comes from `--fitw` (set per element in CSS, with a wider
 * default for portrait and narrower values for landscape layouts).
 * `charEm` is the widest plausible average character width in em; it is
 * deliberately generous so a word never breaks mid-way.
 */
export function fitStyle(longestWordLength: number, maxCqmin: number, charEm = 0.72) {
  return {
    "--n": longestWordLength,
    fontSize: `min(${maxCqmin}cqmin, calc(var(--fitw, 88cqw) / (${longestWordLength} * ${charEm})))`,
  } as CSSProperties;
}
