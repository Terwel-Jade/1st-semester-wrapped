import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { loadWrapped, DataError } from "../services/dataService";
import { useAsync } from "../hooks/useAsync";
import { useSlideNavigation } from "../hooks/useSlideNavigation";
import { useSlideDrag } from "../hooks/useSlideDrag";
import { useSlideMusic, type Track } from "../hooks/useSlideMusic";
import { SLIDE_MUSIC } from "../brand";
import { preloadSlideLottie } from "../components/common/lottieAssets";
import { resolveAsset } from "../utils/assets";
import { IntroScrubContext, WrappedContext } from "../components/common/context";
import { SlideRenderer } from "../components/slides/SlideRenderer";
import { BrandLayer } from "../components/common/SlideFrame";
import { INTRO_DRAG_SECONDS, INTRO_END_SECONDS } from "../components/common/motion";
import { ProgressBar } from "../components/navigation/ProgressBar";
import { ActionBar } from "../components/sharing/ActionBar";
import { ShareSheet } from "../components/sharing/ShareSheet";
import { Toast, type ToastMessage } from "../components/common/Toast";
import { canCopyImage, copyImage, copyText, downloadBlob, shareImageFile, shareLink } from "../services/share";
import { buildSlides } from "../utils/buildSlides";
import { INK, buildTones, themeStyle } from "../utils/theme";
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
  // Entrance timeline of a slide dragged in: during the drag it follows the finger
  // (a full drag plays the first INTRO_DRAG_SECONDS); after landing it carries on.
  const landed = useMotionValue(INTRO_DRAG_SECONDS);
  const commitDrag = useCallback(
    (to: number) => {
      landed.set(INTRO_DRAG_SECONDS);
      nav.jump(to);
    },
    [landed, nav.jump],
  );
  const drag = useSlideDrag({ index: nav.index, count: slides.length, enabled: !sheet, onCommit: commitDrag });
  const peekTime = useTransform(drag.progress, (f) => f * INTRO_DRAG_SECONDS);
  const reduced = useReducedMotion();
  const slide = slides[nav.index];

  // Background music: a shared track per kind of slide (src/brand.ts), and the
  // student's own song on the song and closing slides.
  const tracks = useMemo(() => {
    const songUrl = slides.some((s) => s.kind === "song") ? resolveAsset(data.song?.audio) : undefined;
    return slides.map((s): Track | undefined => {
      if (s.kind === "song" || s.kind === "closing") return songUrl ? { src: songUrl, start: data.song?.start } : undefined;
      const src = resolveAsset(SLIDE_MUSIC[s.kind]);
      return src ? { src } : undefined;
    });
  }, [slides, data.song]);
  const music = useSlideMusic(tracks[nav.index], tracks[nav.index + 1]);

  // Background animations load on demand: fetch the current slide's and both
  // neighbours' (a swipe either way shows them), so each is ready before it appears.
  useEffect(() => {
    for (const i of [nav.index, nav.index + 1, nav.index - 1]) void preloadSlideLottie(slides[i]?.kind);
  }, [nav.index, slides]);
  const musicControl = music.available ? { muted: music.muted, onToggle: music.toggleMute } : undefined;
  const peekSlide = drag.peek ? slides[nav.index + drag.peek] : undefined;
  const dragged = nav.arrival === "dragged";
  const peekIntro = useMemo(() => ({ time: peekTime, live: false }), [peekTime]);
  const landedIntro = useMemo(() => ({ time: landed, live: true }), [landed]);
  // Once a dragged slide lands, the rest of its entrance plays at normal speed.
  useEffect(() => {
    if (!dragged) return;
    const run = animate(landed, INTRO_END_SECONDS, { duration: INTRO_END_SECONDS - landed.get(), ease: "linear" });
    return () => run.stop();
  }, [dragged, nav.index, landed]);

  // Tap zones and dragging both listen to the viewport's pointer events.
  const viewportHandlers = {
    ...nav.tap,
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      nav.tap.onPointerDown(e);
      drag.handlers.onPointerDown(e);
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      nav.tap.onPointerMove(e);
      drag.handlers.onPointerMove(e);
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      nav.tap.onPointerUp(e);
      drag.handlers.onPointerUp(e);
    },
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
      nav.tap.onPointerCancel(e);
      drag.handlers.onPointerCancel(e);
    },
  };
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
    if (meta) meta.content = INK;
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
      // The PNG exporter (and html-to-image) loads on first use, not with the page.
      const { renderSlidePng } = await import("../components/sharing/exportSlide");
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

  // Slide transition: a wipe that follows the direction of travel; a plain fade when motion
  // is reduced. A slide that was dragged into view is already in place, so the frame just
  // swaps in; its entrance carries on from where the drag left it.
  type Travel = { d: number; dragged: boolean };
  const still = { opacity: 1, clipPath: "inset(0 0 0 0)", x: "0%", zIndex: 2, transition: { duration: 0 } };
  const variants = {
    enter: ({ d, dragged }: Travel) =>
      dragged
        ? still
        : reduced
          ? { opacity: 0 }
          : { clipPath: d > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", x: d > 0 ? "6%" : "-6%", zIndex: 2 },
    center: ({ dragged }: Travel) =>
      dragged
        ? still
        : reduced
          ? { opacity: 1, zIndex: 2, transition: { duration: 0.2 } }
          : { clipPath: "inset(0 0 0 0)", x: "0%", zIndex: 2, transition: { duration: 0.7, ease: [0.76, 0, 0.24, 1] as const } },
    exit: ({ d, dragged }: Travel) =>
      dragged
        ? { opacity: 0, zIndex: 1, transition: { duration: 0 } }
        : reduced
          ? { opacity: 0, zIndex: 1, transition: { duration: 0.2 } }
          : { x: d > 0 ? "-18%" : "18%", opacity: 0.5, zIndex: 1, transition: { duration: 0.7, ease: [0.76, 0, 0.24, 1] as const } },
  };
  const travel: Travel = { d: nav.direction, dragged };

  // Shading that joins the two slides during a switch: the incoming slide's
  // leading edge carries a dark band that travels with the wipe, and the
  // outgoing slide dims as it is covered. Its direction comes from CSS
  // (viewport[data-dir]); here only position and opacity are animated.
  const wipe = { duration: 0.7, ease: [0.76, 0, 0.24, 1] as const };
  const off = { opacity: 0, transition: { duration: 0 } };
  const edgeVariants = {
    enter: ({ d, dragged }: Travel) => (dragged || reduced ? off : { x: d > 0 ? "100%" : "-100%", opacity: 1 }),
    center: ({ dragged }: Travel) =>
      dragged || reduced
        ? off
        : { x: "0%", opacity: [1, 1, 0], transition: { x: wipe, opacity: { duration: wipe.duration, times: [0, 0.6, 1], ease: "linear" as const } } },
    exit: off,
  };
  const dimVariants = {
    enter: off,
    center: off,
    exit: ({ dragged }: Travel) => (dragged || reduced ? off : { opacity: 1, transition: wipe }),
  };
  // While dragging, the current slide dims as the neighbour comes in, and the
  // neighbour's inner edge is shaded until it arrives, so the seam reads as one.
  const dragDim = useTransform(drag.progress, (p) => (reduced ? 0 : p * 0.55));
  const peekEdge = useTransform(drag.progress, (p) => (reduced ? 0 : 1 - p));
  const dragSeam = useTransform(drag.progress, (p) => (reduced ? 0 : Math.min(1, p * 3)));
  const dir = (drag.peek || nav.direction) > 0 ? "next" : "prev";

  // The outgoing side of the seam: a band in viewport space whose edge tracks
  // the incoming slide's wipe edge (clip inset + the 6% slide-in), so both
  // slides are shaded where they meet. Not on first load, drags or reduced motion.
  const lastIndex = useRef(nav.index);
  const switches = useRef(0);
  if (lastIndex.current !== nav.index) {
    lastIndex.current = nav.index;
    switches.current += 1;
  }
  const showSeam = switches.current > 0 && !dragged && !reduced;
  const seamFrom = nav.direction > 0 ? "6%" : "-6%";
  const seamTo = nav.direction > 0 ? "-100%" : "100%";

  return (
    <WrappedContext.Provider value={{ data, tones }}>
      <div className="app" style={themeStyle(data.theme)}>
        <div className="viewport" data-dir={dir} aria-live="polite" {...viewportHandlers}>
          {/* The track follows a drag; the neighbouring slide peeks in beside the current one. */}
          <motion.div className="viewport__track" style={{ x: drag.x }}>
            <AnimatePresence initial={false} custom={travel}>
              <motion.div
                key={slide.id}
                className="viewport__slide"
                custom={travel}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <IntroScrubContext.Provider value={dragged ? landedIntro : null}>
                  <SlideRenderer slide={slide} onNext={nav.next} onReplay={nav.replay} onShareWrapped={() => void shareWrapped()} />
                </IntroScrubContext.Provider>
                <motion.div className="slide-shade slide-shade--edge" custom={travel} variants={edgeVariants} aria-hidden="true" />
                <motion.div className="slide-shade slide-shade--dim" custom={travel} variants={dimVariants} aria-hidden="true" />
                <motion.div className="slide-shade slide-shade--dim" style={{ opacity: dragDim }} aria-hidden="true" />
                <motion.div className="slide-shade slide-shade--seam" style={{ opacity: dragSeam }} aria-hidden="true" />
              </motion.div>
            </AnimatePresence>
            {showSeam && (
              <motion.div
                key={`seam-${slide.id}`}
                className="slide-seam"
                initial={{ x: seamFrom, opacity: 1 }}
                animate={{ x: seamTo, opacity: [1, 1, 0] }}
                transition={{ x: wipe, opacity: { duration: wipe.duration, times: [0, 0.85, 1], ease: "linear" } }}
                aria-hidden="true"
              />
            )}
            {peekSlide && (
              <div
                key={`peek-${peekSlide.id}`}
                className="viewport__peek"
                style={{ left: `${drag.peek * 100}%` }}
                aria-hidden="true"
                {...{ inert: "" }}
              >
                {/* Same props as when it is current, so the layout matches exactly. Its entrance
                    animation follows the drag; the rest plays once it lands. */}
                <IntroScrubContext.Provider value={peekIntro}>
                  <SlideRenderer slide={peekSlide} onNext={nav.next} onReplay={nav.replay} onShareWrapped={() => void shareWrapped()} />
                </IntroScrubContext.Provider>
                <motion.div className="slide-shade slide-shade--edge" style={{ opacity: peekEdge }} />
              </div>
            )}
          </motion.div>
        </div>

        <BrandLayer tone={slide.tone} href={homeUrl()} />
        <ProgressBar count={slides.length} index={nav.index} labels={slides.map((s) => s.label)} onSelect={nav.go} />
        <ActionBar busy={busy} onShareSlide={() => void shareSlide()} onSaveSlide={() => void saveSlide()} onShareWrapped={() => void shareWrapped()} music={musicControl} />
        {/* Nudge after 6s on a slide (CSS delay; keyed so it re-arms on every slide). Not on the
            opening slide, which has its own start button, or on the last slide. */}
        {slide.kind !== "opening" && nav.index < slides.length - 1 && (
          <button key={nav.index} type="button" className="next-hint" data-ui onClick={nav.next} aria-label="Next slide">
            Next <span aria-hidden="true">→</span>
          </button>
        )}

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
