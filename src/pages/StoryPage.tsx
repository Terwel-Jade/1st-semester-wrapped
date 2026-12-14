import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { Volume2, VolumeX, X } from "lucide-react";
import { useSlideNavigation } from "../hooks/useSlideNavigation";
import { useSlideDrag } from "../hooks/useSlideDrag";
import { useSlideMusic, type Track } from "../hooks/useSlideMusic";
import { STORY_MUSIC } from "../brand";
import { resolveAsset } from "../utils/assets";
import { ProgressBar } from "../components/navigation/ProgressBar";
import { LoadingScreen } from "../components/common/LoadingScreen";
import { PX_H, PX_W, createStory, easeInOut, loadStoryFonts } from "../components/story/storyScenes";
import { DEFAULT_THEME } from "../utils/validate";
import { themeStyle } from "../utils/theme";
import { homeUrl } from "../utils/url";

const COUNT = 6;
/** Seconds of a scene's entrance a full drag plays; it carries on from there once it lands. */
const DRAG_SECONDS = 0.6;
/** Tap/keyboard transition: a horizontal push, as in the video (vertical there). */
const PUSH = 0.35;

/** The "Academic Wrapped" promo, as slides you tap or swipe through (?story). */
export function StoryPage() {
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const nav = useSlideNavigation(COUNT);
  const drag = useSlideDrag({ index: nav.index, count: COUNT, enabled: true, onCommit: nav.jump });
  const reduced = useReducedMotion();
  const tracks = useMemo(
    () => STORY_MUSIC.map((t): Track | undefined => {
      const src = resolveAsset(t?.src);
      return src ? { src, start: t?.start } : undefined;
    }),
    [],
  );
  const music = useSlideMusic(tracks[nav.index], tracks[nav.index + 1], tracks[nav.index - 1]);
  const labels = useMemo(() => ["CBI Academic Wrapped", "1st Semester is a wrap", "Your top semester moments", "Every effort counts", "All about you", "Be part of it"], []);

  useEffect(() => {
    let live = true;
    void loadStoryFonts().then(() => live && setReady(true));
    const previous = document.title;
    document.title = "CBI Academic Wrapped 2026";
    return () => {
      live = false;
      document.title = previous;
    };
  }, []);

  // When each slide arrived, and the one it pushed out (for the tap/keyboard transition).
  const shown = useRef({ index: 0, at: performance.now(), from: -1, fromAt: 0, dir: 1 });
  useEffect(() => {
    const s = shown.current;
    if (s.index === nav.index) return;
    const now = performance.now();
    const pushed = nav.arrival === "animated" && !reduced;
    shown.current = {
      index: nav.index,
      at: nav.arrival === "dragged" ? now - DRAG_SECONDS * 1000 : now,
      from: pushed ? s.index : -1,
      fromAt: s.at,
      dir: nav.direction,
    };
  }, [nav.index, nav.arrival, nav.direction, reduced]);

  useEffect(() => {
    if (!ready || !canvas.current) return;
    const story = createStory(canvas.current);
    const t0 = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const s = shown.current;
      // Reduced motion: every slide shows its finished, still layout.
      const age = (at: number) => (reduced ? 99 : (now - at) / 1000);
      const u = age(s.at);
      const scale = PX_W / (viewport.current?.clientWidth || PX_W);
      const x = drag.x.get() * scale;
      const frames = [];
      if (s.from >= 0 && u < PUSH) {
        const p = easeInOut(u / PUSH);
        frames.push({ i: s.from, u: age(s.fromAt), x: -s.dir * p * PX_W }, { i: s.index, u, x: s.dir * (1 - p) * PX_W });
      } else {
        frames.push({ i: s.index, u, x });
        if (drag.peek) frames.push({ i: s.index + drag.peek, u: reduced ? 99 : drag.progress.get() * DRAG_SECONDS, x: x + drag.peek * PX_W });
      }
      // rAF's timestamp can be a little before t0 on the first frame.
      story.render(frames, reduced ? 0 : Math.max(0, now - t0) / 1000);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [ready, reduced, drag.x, drag.peek, drag.progress]);

  // Tap zones and dragging both listen to the viewport's pointer events (as on the Wrapped page).
  const handlers = {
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

  if (!ready) return <LoadingScreen />;
  return (
    <div className="app" style={themeStyle(DEFAULT_THEME)}>
      <div ref={viewport} className="viewport" {...handlers}>
        <canvas ref={canvas} className="story__canvas" width={PX_W} height={PX_H} role="img" aria-label={labels[nav.index]} />
      </div>
      <ProgressBar count={COUNT} index={nav.index} labels={labels} onSelect={nav.go} />
      {music.available && (
        <button type="button" className="story__close story__mute" data-ui onClick={music.toggleMute} aria-label={music.muted ? "Turn sound on" : "Mute"} aria-pressed={music.muted}>
          {music.muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
        </button>
      )}
      <a className="story__close" href={homeUrl()} data-ui aria-label="Close">
        <X size={20} aria-hidden="true" />
      </a>
    </div>
  );
}
