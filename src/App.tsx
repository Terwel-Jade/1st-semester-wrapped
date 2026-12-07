import { Suspense, lazy } from "react";
import { LandingPage } from "./pages/LandingPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { readPersonParam } from "./utils/url";

// The Wrapped viewer (animations, Lottie player, slide music) is its own
// download, so the landing page, where most visits start, loads only what it needs.
const WrappedPage = lazy(() => import("./pages/WrappedPage").then((m) => ({ default: m.WrappedPage })));

/** Shown while the viewer's code downloads; the same screen the viewer shows while loading data. */
function Loading() {
  return (
    <div className="screen screen--center" role="status" aria-live="polite">
      <div className="loader" aria-hidden="true" />
      <p className="kicker">Spinning up your year…</p>
    </div>
  );
}

/**
 * No router: the page is chosen from ?person=slug, so refreshes and shared links
 * work on any static host (including GitHub Pages) without server-side routing.
 */
export default function App() {
  const param = readPersonParam();
  switch (param.status) {
    case "none":
      return <LandingPage />;
    case "invalid":
      return <NotFoundPage message="That link doesn't look right. Links look like ?person=alex." />;
    case "ok":
      return (
        <Suspense fallback={<Loading />}>
          <WrappedPage key={param.slug} slug={param.slug} />
        </Suspense>
      );
  }
}
