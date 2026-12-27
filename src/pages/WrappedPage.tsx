import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { loadWrapped, DataError } from "../services/dataService";
import { useAsync } from "../hooks/useAsync";
import { useSlideNavigation } from "../hooks/useSlideNavigation";
import { useSlideDrag } from "../hooks/useSlideDrag";
import { useSlideMusic, type Track } from "../hooks/useSlideMusic";
import { SLIDE_MUSIC } from "../brand";
import BEATS from "../beats.json";
import { resolveAsset } from "../utils/assets";
import { thumbnails } from "../utils/thumbnail";
import { IntroScrubContext, WrappedContext } from "../components/common/context";
import { SlideRenderer } from "../components/slides/SlideRenderer";
import { BrandLayer } from "../components/common/SlideFrame";
import { LoadingScreen } from "../components/common/LoadingScreen";
import { INTRO_DRAG_SECONDS, INTRO_END_SECONDS } from "../components/common/motion";
import { ProgressBar } from "../components/navigation/ProgressBar";
import { ActionBar } from "../components/sharing/ActionBar";
import { ShareSheet } from "../components/sharing/ShareSheet";
import { Toast, type ToastMessage } from "../components/common/Toast";
import { canCopyImage, copyImage, copyText, downloadBlob, shareImageFile, shareLink } from "../services/share";
import { buildSlides, spreadSongs } from "../utils/buildSlides";
import { INK, acidPalette, themeStyle } from "../utils/theme";
import { slugify } from "../utils/format";
import { homeUrl, personShareUrl } from "../utils/url";
import type { SlideProps } from "../components/slides/types";
import type { WrappedData } from "../types/wrapped";
import { NotFoundPage } from "./NotFoundPage";

export function WrappedPage({ slug }: { slug: string }) {
  const state = useAsync(slug, (signal) => loadWrapped(slug, signal));

  if (state.status === "loading") {
    return <LoadingScreen />;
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
  const palette = useMemo(() => acidPalette(data.theme), [data.theme]);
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

  // Background music: the student's own song on the song and closing slides. The
  // others share out their slideSongs, or without any, use the track for their kind (src/brand.ts).
  const tracks = useMemo(() => {
    const songUrl = slides.some((s) => s.kind === "song") ? resolveAsset(data.song?.audio) : undefined;
    const others = slides.filter((s) => s.kind !== "song" && s.kind !== "closing");
    const spread = spreadSongs(data.slideSongs, others.length);
    return slides.map((s): Track | undefined => {
      if (s.kind === "song" || s.kind === "closing") return songUrl ? { src: songUrl, start: data.song?.start } : undefined;
      const own = spread[others.indexOf(s)];
      const path = own ? own.audio : SLIDE_MUSIC[s.kind];
      const src = resolveAsset(path);
      // Only these slides move to the beat; song and closing have their own animation.
      return src ? { src, start: own?.start, beats: (BEATS as Record<string, { beats: number[] }>)[path ?? ""]?.beats } : undefined;
    });
  }, [slides, data.song, data.slideSongs]);
  const music = useSlideMusic(tracks[nav.index], tracks[nav.index + 1], tracks[nav.index - 1]);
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
    onPointerCancel: drag.handlers.onPointerCancel,
  };
  const shareUrl = useMemo(() => personShareUrl(data.slug), [data.slug]);
  const toastId = useRef(0);

  const say = useCallback((text: string, action?: ToastMessage["action"]) => {
    toastId.current += 1;
    setToast({ id: toastId.current, text, action });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  // Get the moments photos ready a couple of slides early, so the wall is there on arrival.
  const nearMoments = slides.slice(nav.index, nav.index + 3).some((s) => s.kind === "moments");
  useEffect(() => {
    if (nearMoments) void thumbnails(data.moments.map((m) => resolveAsset(m.image) ?? ""));
  }, [nearMoments, data.moments]);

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

  const exportCurrent = useCallback(async (cardSide?: SlideProps["cardSide"]) => {
    try {
      // The PNG exporter (and html-to-image) loads on first use, not with the page.
      const { renderSlidePng } = await import("../components/sharing/exportSlide");
      const blob = await renderSlidePng(data, slide, cardSide);
      const filename = `${data.slug}-semester-wrapped-${String(nav.index + 1).padStart(2, "0")}-${slugify(slide.label)}${cardSide ? `-${cardSide}` : ""}.png`;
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
      // The closing slide saves both sides of the card. Each downloads as soon as it is
      // rendered: browsers can drop one of two downloads started at the same moment.
      const sides = slide.kind === "closing" ? (["front", "back"] as const) : [undefined];
      for (const side of sides) {
        const out = await exportCurrent(side);
        if (!out) return;
        downloadBlob(out.blob, out.filename);
      }
      say(sides.length > 1 ? "Front and back saved." : "Image saved.");
    } finally {
      setBusy(null);
    }
  }, [busy, exportCurrent, slide, say]);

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
          : { clipPath: "inset(0 0 0 0)", x: "0%", zIndex: 2, transition: { duration: 0.45, ease: [0.76, 0, 0.24, 1] as const } },
    exit: ({ d, dragged }: Travel) =>
      dragged
        ? { opacity: 0, zIndex: 1, transition: { duration: 0 } }
        : reduced
          ? { opacity: 0, zIndex: 1, transition: { duration: 0.2 } }
          : { x: d > 0 ? "-18%" : "18%", opacity: 0.5, zIndex: 1, transition: { duration: 0.45, ease: [0.76, 0, 0.24, 1] as const } },
  };
  const travel: Travel = { d: nav.direction, dragged };

  return (
    <WrappedContext.Provider value={{ data, palette, muted: music.muted, beat: music.beat }}>
      <div className="app" style={themeStyle(data.theme)}>
        <div className="viewport" aria-live="polite" style={{ "--travel": nav.direction } as CSSProperties} {...viewportHandlers}>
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
              </motion.div>
            </AnimatePresence>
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
              </div>
            )}
          </motion.div>
        </div>

        <BrandLayer href={homeUrl()} />
        <ProgressBar count={slides.length} index={nav.index} labels={slides.map((s) => s.label)} onSelect={nav.go} />
        <ActionBar busy={busy} onShareSlide={() => void shareSlide()} onSaveSlide={() => void saveSlide()} music={musicControl} />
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
              if (slide.kind === "closing") return void saveSlide(); // both sides of the card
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
