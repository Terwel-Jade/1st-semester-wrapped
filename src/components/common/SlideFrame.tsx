import { useContext, useState, type CSSProperties, type ReactNode } from "react";
import { ImageMapContext, StaticContext, useWrapped } from "./context";
import { AcidField } from "./AcidField";
import { toneStyle, type Tone } from "../../utils/theme";
import { inkStyle, type Ink } from "../../utils/inks";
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

/**
 * Logo and "Wrapped ’26". Every slide draws it (exported images need it), but
 * the live viewer hides those copies and shows one fixed copy in BrandLayer,
 * so it stays put while slides are dragged or change.
 */
export function BrandHeader({ href }: { href?: string } = {}) {
  const { data } = useWrapped();
  const content = (
    <>
      <BrandMark />
      <span>Wrapped ’{String(data.year).slice(-2)}</span>
    </>
  );
  // Live viewer only: the header doubles as the way back to the landing page.
  if (href) {
    return (
      <a className="stage__brand stage__brand--link" data-ui href={href} aria-label="Back to all Wrapped profiles" title="All profiles">
        {content}
      </a>
    );
  }
  return <header className="stage__brand">{content}</header>;
}

/** The fixed brand header for the live viewer, in the current slide's colours. */
export function BrandLayer({ tone, href }: { tone: Tone; href?: string }) {
  const { tones } = useWrapped();
  return (
    <div className="brand-layer" style={toneStyle(tones[tone])}>
      <BrandHeader href={href} />
    </div>
  );
}

interface Props {
  tone: Tone;
  /** Which acid composition to use (see AcidField.tsx). Ignored when `background` is given. */
  acid?: number;
  /** The slide's one text colour (--w-ink, --w-soft). */
  ink?: Ink;
  /** The profile colour to set the text in, instead of the ink's stock hex. */
  color?: string;
  /** Replaces the acid art, e.g. a <SlideBands>. */
  background?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * The shared canvas every slide is built on: tone colours, acid background art,
 * and the small brand header. Sized by its container, so it fills the viewport
 * live and exactly 1080×1920 when exported.
 */
export function SlideFrame({ tone, ink, color, acid = 0, background, children, className = "" }: Props) {
  const { tones } = useWrapped();
  const isStatic = useContext(StaticContext);
  return (
    <section
      className={`stage ${isStatic ? "stage--static" : ""} ${className}`}
      style={{ ...toneStyle(tones[tone]), ...(ink ? inkStyle(ink, color) : null) }}
      data-tone={tone}
      data-ink={ink}
    >
      {background ?? <AcidField variant={acid} />}
      {/* Readability tint over the art. A real element (not a pseudo-element) so PNG exports always include it. */}
      <span className="stage__tint" aria-hidden="true" />
      <BrandHeader />
      <div className="stage__content">{children}</div>
    </section>
  );
}

/**
 * Headers use the one large size (--fs-lg). This only steps it down when the
 * longest word would otherwise overflow its column, so a word never breaks.
 * The column width comes from `--fitw` (set per element in CSS, with a wider
 * default for portrait and narrower values for landscape layouts).
 * `charEm` is the widest plausible average character width in em; it is
 * deliberately generous so a word never breaks mid-way.
 */
export function fitStyle(longestWordLength: number, charEm = 0.72) {
  return {
    "--n": longestWordLength,
    fontSize: `min(var(--fs-lg), calc(var(--fitw, 88cqw) / (${longestWordLength} * ${charEm})))`,
  } as CSSProperties;
}
