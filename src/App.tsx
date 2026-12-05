import { LandingPage } from "./pages/LandingPage";
import { WrappedPage } from "./pages/WrappedPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { readPersonParam } from "./utils/url";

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
      return <WrappedPage key={param.slug} slug={param.slug} />;
  }
}
