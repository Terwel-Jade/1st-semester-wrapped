import { Suspense, lazy } from "react";
import { LandingPage } from "./pages/LandingPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { LoadingScreen } from "./components/common/LoadingScreen";
import { readPersonParam } from "./utils/url";

// The Wrapped viewer (animations, Lottie player, slide music) is its own
// download, so the landing page, where most visits start, loads only what it needs.
const WrappedPage = lazy(() => import("./pages/WrappedPage").then((m) => ({ default: m.WrappedPage })));
const StoryPage = lazy(() => import("./pages/StoryPage").then((m) => ({ default: m.StoryPage })));


/**
 * No router: the page is chosen from ?person=slug, so refreshes and shared links
 * work on any static host (including GitHub Pages) without server-side routing.
 */
export default function App() {
  if (new URLSearchParams(window.location.search).has("story")) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <StoryPage />
      </Suspense>
    );
  }
  const param = readPersonParam();
  switch (param.status) {
    case "none":
      return <LandingPage />;
    case "invalid":
      return <NotFoundPage message="That link doesn't look right. Links look like ?person=alex." />;
    case "ok":
      // The loading screen shows while the viewer's code downloads; the viewer shows it again while its data loads.
      return (
        <Suspense fallback={<LoadingScreen />}>
          <WrappedPage key={param.slug} slug={param.slug} />
        </Suspense>
      );
  }
}
