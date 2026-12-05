import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { loadWrapped, DataError } from "../services/dataService";
import { useAsync } from "../hooks/useAsync";
import { useSlideNavigation } from "../hooks/useSlideNavigation";
import { WrappedContext } from "../components/common/context";
import { SlideRenderer } from "../components/slides/SlideRenderer";
import { ProgressBar } from "../components/navigation/ProgressBar";
import { NavControls } from "../components/navigation/NavControls";
import { ActionBar } from "../components/sharing/ActionBar";
import { ShareSheet } from "../components/sharing/ShareSheet";
import { renderSlidePng } from "../components/sharing/exportSlide";
import { Toast, type ToastMessage } from "../components/common/Toast";
import { canCopyImage, copyImage, copyText, downloadBlob, shareImageFile, shareLink } from "../services/share";
import { buildSlides } from "../utils/buildSlides";
import { buildTones, themeStyle } from "../utils/theme";
import { slugify } from "../utils/format";
import { homeUrl, personShareUrl } from "../utils/url";
import type { WrappedData } from "../types/wrapped";
import { NotFoundPage } from "./NotFoundPage";

export function WrappedPage({ slug }: { slug: string }) {
  const state = useAsync(slug, (signal) => loadWrapped(slug, signal));

  if (state.status === "loading") {
    return (
      <div className="screen screen--center" role="status" aria-live="polite">
        <div className="loader" aria-hidden="true" />
        <p className="kicker">Spinning up your year…</p>
      </div>
    );
  }
  if (state.status === "error") {
    const err = state.error;
    if (err instanceof DataError) {
      return (
        <NotFoundPage
          title={err.kind === "not-found" ? "We couldn't find that Wrapped" : err.kind === "network" ? "Connection problem" : "This Wrapped needs a fix"}
          message={err.message}
          details={err.details}
          retry={err.kind === "network"}
        />
      );
    }
    return <NotFoundPage title="Something went wrong" message="Please try again in a moment." retry />;
  }
  return <Experience data={state.value} />;
}

function Experience({ data }: { data: WrappedData }) {
  const tones = useMemo(() => buildTones(data.theme), [data.theme]);
  const slides = useMemo(() => buildSlides(data), [data]);
  const [busy, setBusy] = useState<"share" | "save" | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [sheet, setSheet] = useState<{ blob: Blob; filename: string; previewUrl: string } | null>(null);

  // Keyboard/swipe navigation pauses while the share dialog is open, so arrow keys don't move slides behind it.
  const nav = useSlideNavigation(slides.length, !sheet);
  const reduced = useReducedMotion();
  const slide = slides[nav.index];
  const shareUrl = useMemo(() => personShareUrl(data.slug), [data.slug]);
  const toastId = useRef(0);

  const say = useCallback((text: string, action?: ToastMessage["action"]) => {
    toastId.current += 1;
    setToast({ id: toastId.current, text, action });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  // Page title + browser theme colour follow the profile.
  useEffect(() => {
    const previous = document.title;
    document.title = `${data.achiever.nickname}'s Semester Wrapped`;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const prevColor = meta?.content;
    if (meta) meta.content = data.theme.background;
    return () => {
      document.title = previous;
      if (meta && prevColor) meta.content = prevColor;
    };
  }, [data]);

  // Release the preview object URL when the sheet closes.
  useEffect(() => () => void (sheet && URL.revokeObjectURL(sheet.previewUrl)), [sheet]);

  const shareWrapped = useCallback(async () => {
    const result = await shareLink(shareUrl, `${data.achiever.nickname}'s Semester Wrapped`, `Have a look at ${data.achiever.nickname}'s semester wrapped.`);
    if (result === "copied") say("Link copied. Paste it anywhere to share.");
    else if (result === "failed") say(`Copy this link: ${shareUrl}`);
  }, [shareUrl, data, say]);

  const exportCurrent = useCallback(async () => {
    try {
      const blob = await renderSlidePng(data, slide);
      const filename = `${data.slug}-semester-wrapped-${String(nav.index + 1).padStart(2, "0")}-${slugify(slide.label)}.png`;
      return { blob, filename };
    } catch (e) {
      console.error("[wrapped] slide export failed", e);
      say("We couldn't create that image.", { label: "Share link instead", onClick: () => void shareWrapped() });
      return null;
    }
  }, [data, slide, nav.index, say, shareWrapped]);

  const shareSlide = useCallback(async () => {
    if (busy) return;
    setBusy("share");
    try {
      const out = await exportCurrent();
      if (!out) return;
      const result = await shareImageFile(out.blob, out.filename, {
        title: `${data.achiever.nickname}'s Semester Wrapped`,
        text: `${slide.label} from my Semester Wrapped. ${shareUrl}`,
      }).catch((e) => {
        console.error("[wrapped] share failed", e);
        return "unsupported" as const;
      });
      if (result === "unsupported") setSheet({ ...out, previewUrl: URL.createObjectURL(out.blob) });
    } finally {
      setBusy(null);
    }
  }, [busy, exportCurrent, data, slide, shareUrl]);

  const saveSlide = useCallback(async () => {
    if (busy) return;
    setBusy("save");
    try {
      const out = await exportCurrent();
      if (!out) return;
      downloadBlob(out.blob, out.filename);
      say("Image saved.");
    } finally {
      setBusy(null);
    }
  }, [busy, exportCurrent, say]);

  const closeSheet = useCallback(() => setSheet(null), []);

  // Slide transition: a wipe that follows swipe direction; a plain fade when motion is reduced.
  const variants = {
    enter: (d: number) =>
      reduced ? { opacity: 0 } : { clipPath: d > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", x: d > 0 ? "6%" : "-6%", zIndex: 2 },
    center: reduced
      ? { opacity: 1, zIndex: 2, transition: { duration: 0.2 } }
      : { clipPath: "inset(0 0 0 0)", x: "0%", zIndex: 2, transition: { duration: 0.7, ease: [0.76, 0, 0.24, 1] as const } },
    exit: (d: number) =>
      reduced
        ? { opacity: 0, zIndex: 1, transition: { duration: 0.2 } }
        : { x: d > 0 ? "-18%" : "18%", opacity: 0.5, zIndex: 1, transition: { duration: 0.7, ease: [0.76, 0, 0.24, 1] as const } },
  };

  return (
    <WrappedContext.Provider value={{ data, tones }}>
      <div className="app" style={themeStyle(data.theme)} {...nav.swipe}>
        <div className="viewport" aria-live="polite">
          <AnimatePresence initial={false} custom={nav.direction}>
            <motion.div
              key={slide.id}
              className="viewport__slide"
              custom={nav.direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <SlideRenderer slide={slide} onNext={nav.next} onReplay={nav.replay} onShareWrapped={() => void shareWrapped()} />
            </motion.div>
          </AnimatePresence>
        </div>

        <ProgressBar count={slides.length} index={nav.index} labels={slides.map((s) => s.label)} onSelect={nav.go} />
        <ActionBar busy={busy} onShareSlide={() => void shareSlide()} onSaveSlide={() => void saveSlide()} onShareWrapped={() => void shareWrapped()} />
        <NavControls index={nav.index} count={slides.length} onPrev={nav.prev} onNext={nav.next} />
        <a className="home-link" data-ui href={homeUrl()} aria-label="All Wrapped profiles">
          ← All profiles
        </a>

        <Toast toast={toast} onDismiss={dismissToast} />
        {sheet && (
          <ShareSheet
            previewUrl={sheet.previewUrl}
            filename={sheet.filename}
            shareUrl={shareUrl}
            canCopyImage={canCopyImage()}
            onDownload={() => {
              downloadBlob(sheet.blob, sheet.filename);
              say("Image saved.");
            }}
            onCopyImage={() =>
              copyImage(sheet.blob).then(
                () => say("Image copied."),
                () => say("Your browser blocked copying the image. Use Download instead."),
              )
            }
            onCopyLink={() => void copyText(shareUrl).then((ok) => say(ok ? "Link copied." : `Copy this link: ${shareUrl}`))}
            onClose={closeSheet}
          />
        )}
      </div>
    </WrappedContext.Provider>
  );
}
