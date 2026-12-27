import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { toBlob } from "html-to-image";
import { ImageMapContext, StaticContext, WrappedContext } from "../common/context";
import { SlideRenderer } from "../slides/SlideRenderer";
import { resolveAsset } from "../../utils/assets";
import { thumbnail } from "../../utils/thumbnail";
import { BRAND_LOGO } from "../../brand";
import { SEMESTER_ITEMS } from "../../utils/semesterItems";
import { INK, acidPalette, themeStyle } from "../../utils/theme";
import type { SlideProps } from "../slides/types";
import type { SlideDef } from "../../utils/buildSlides";
import type { WrappedData } from "../../types/wrapped";

/** 9:16 portrait (stories / reels), the same ratio as the live viewer. */
export const EXPORT_WIDTH = 1080;
export const EXPORT_HEIGHT = 1920;

const imageMapCache = new Map<string, Map<string, string | null>>();

function imageUrls(data: WrappedData): string[] {
  const item = SEMESTER_ITEMS.find((i) => i.id === data.semesterItem);
  const all = [data.standing.photo, data.song?.image, item?.image, BRAND_LOGO];
  return resolveAll(all);
}

const resolveAll = (paths: (string | undefined)[]) => [...new Set(paths.map((p) => resolveAsset(p)).filter((u): u is string => Boolean(u)))];

function blobToDataUrl(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

/**
 * Fetches an image as a data URL so it can be baked into the export.
 * Returns null when the host blocks cross-origin requests; the slide then
 * shows its generated fallback art instead of a broken or tainted image.
 */
async function toDataUrl(url: string, accept = "image/"): Promise<string | null> {
  if (url.startsWith("data:")) return url;
  try {
    const res = await fetch(url, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith(accept)) return null;
    return await blobToDataUrl(blob);
  } catch {
    return null;
  }
}

async function getImageMap(data: WrappedData): Promise<Map<string, string | null>> {
  const cached = imageMapCache.get(data.slug);
  if (cached) return cached;
  const urls = imageUrls(data);
  // The moments wall repeats its photos dozens of times, so it gets small copies.
  const small = await Promise.all(
    resolveAll(data.moments.map((m) => m.image)).map(async (u) => {
      const t = await thumbnail(u);
      return [u, t.startsWith("data:") ? t : null] as const;
    }),
  );
  const entries = await Promise.all(urls.map(async (u) => [u, await toDataUrl(u)] as const));
  const map = new Map([...small, ...entries]); // full size wins if a photo is used elsewhere too
  imageMapCache.set(data.slug, map);
  return map;
}

/** Reports a render error in the off-screen tree instead of leaving the export waiting forever. */
class ExportBoundary extends Component<{ onError: (error: unknown) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Font subsets to embed. Latin Extended covers accented names (e.g. ñ, ā). */
const FONT_SUBSETS = new Set(["latin", "latin-ext"]);
let fontCssPromise: Promise<string | undefined> | null = null;

/**
 * @font-face CSS with the font files inlined, for html-to-image's fontEmbedCSS.
 *
 * html-to-image cannot read the cross-origin Google Fonts stylesheet, so on its
 * own it renders the export in fallback fonts, which are wider: giant type
 * overflows its masks and words get clipped. Google Fonts serves both the CSS
 * and the files with CORS, so fetch them here, keep only the subsets we need,
 * and inline each file as a data URL. A success is cached for the session; a
 * failure is retried once, then on the next export. Undefined means the
 * library falls back to its default behaviour.
 */
function getFontEmbedCSS(): Promise<string | undefined> {
  fontCssPromise ??= loadFontEmbedCSS()
    .then((css) => css ?? loadFontEmbedCSS()) // one retry for a flaky network
    .then((css) => {
      if (!css) fontCssPromise = null; // don't cache a failure; try again next export
      return css;
    });
  return fontCssPromise;
}

async function loadFontEmbedCSS(): Promise<string | undefined> {
  const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
  if (!link) return undefined;
  try {
    const css = await (await fetch(link.href, { mode: "cors", credentials: "omit" })).text();
    // Google labels each block with its subset: "/* latin */ @font-face { ... }".
    const labelled = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)];
    const faces = labelled.length
      ? labelled.filter((m) => FONT_SUBSETS.has(m[1])).map((m) => m[2])
      : css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
    let out = faces.join("\n");
    const urls = [...new Set(out.match(/https:\/\/[^)'"\s]+/g) ?? [])];
    const inlined = await Promise.all(urls.map(async (u) => [u, await toDataUrl(u, "font/")] as const));
    for (const [u, data] of inlined) {
      if (!data) return undefined;
      out = out.split(u).join(data);
    }
    return out || undefined;
  } catch {
    return undefined;
  }
}

/** Upper bound on waiting for fonts, images and the first paint of the export tree. */
const READY_TIMEOUT_MS = 15000;

interface TreeProps {
  data: WrappedData;
  slide: SlideDef;
  images: Map<string, string | null>;
  cardSide?: SlideProps["cardSide"];
  onReady: () => void;
}

function ExportTree({ data, slide, images, cardSide, onReady }: TreeProps) {
  const palette = useMemo(() => acidPalette(data.theme), [data.theme]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await document.fonts?.ready;
      } catch {
        /* fonts API unavailable */
      }
      const imgs = Array.from(ref.current?.querySelectorAll("img") ?? []);
      await Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (alive) onReady();
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={ref}
      className="export-root"
      style={{ ...themeStyle(data.theme), width: EXPORT_WIDTH, height: EXPORT_HEIGHT }}
    >
      <WrappedContext.Provider value={{ data, palette }}>
        <StaticContext.Provider value={true}>
          <ImageMapContext.Provider value={images}>
            <SlideRenderer slide={slide} cardSide={cardSide} />
          </ImageMapContext.Provider>
        </StaticContext.Provider>
      </WrappedContext.Provider>
    </div>
  );
}

const isSafari = () => /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

/**
 * Renders a slide off-screen at 1080×1920 in "static" mode (no animation, final numbers)
 * and returns it as a PNG. The on-screen controls are never part of the capture because
 * the slide is rendered in its own detached tree.
 */
export async function renderSlidePng(data: WrappedData, slide: SlideDef, cardSide?: SlideProps["cardSide"]): Promise<Blob> {
  const [images, fontEmbedCSS] = await Promise.all([getImageMap(data), getFontEmbedCSS()]);

  const host = document.createElement("div");
  host.className = "export-host";
  host.setAttribute("aria-hidden", "true");
  document.body.appendChild(host);
  const root = createRoot(host);

  try {
    let timer: number | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        timer = window.setTimeout(() => reject(new Error("Timed out preparing the slide image.")), READY_TIMEOUT_MS);
        root.render(
          <ExportBoundary onError={reject}>
            <ExportTree data={data} slide={slide} images={images} cardSide={cardSide} onReady={resolve} />
          </ExportBoundary>,
        );
      });
    } finally {
      window.clearTimeout(timer);
    }
    // Capture the child, not the host: the host is positioned off-screen.
    const node = host.firstElementChild as HTMLElement;
    const options = {
      width: EXPORT_WIDTH,
      height: EXPORT_HEIGHT,
      pixelRatio: 1,
      backgroundColor: INK,
      ...(fontEmbedCSS ? { fontEmbedCSS } : {}),
    };

    // Safari often renders images/fonts blank on the first pass; a throwaway pass warms it up.
    if (isSafari()) await toBlob(node, options).catch(() => null);

    let blob: Blob | null = null;
    try {
      blob = await toBlob(node, options);
    } catch {
      // Web-font embedding can fail on strict networks; retry with system fonts.
      blob = await toBlob(node, { ...options, skipFonts: true });
    }
    if (!blob) throw new Error("The image could not be created.");
    return blob;
  } finally {
    root.unmount();
    host.remove();
  }
}
