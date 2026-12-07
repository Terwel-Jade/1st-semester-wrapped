import { BRAND_LOGO } from "../../brand";
import { resolveAsset } from "../../utils/assets";

/**
 * Full-screen splash while something loads: a black screen with the brand
 * logo in a green circle, centred and gently pulsing in scale, styled like
 * a music app's launch screen (same green and black as the landing page).
 * The message is read out to screen readers but not shown. Used while the
 * viewer's code downloads (App.tsx) and while a Wrapped's data loads
 * (WrappedPage.tsx).
 */
export function LoadingScreen({ message = "Spinning up your year…" }: { message?: string }) {
  const logo = resolveAsset(BRAND_LOGO);
  return (
    <div className="splash" role="status" aria-live="polite">
      <span className="splash__mark" aria-hidden="true">
        {logo ? <img src={logo} alt="" draggable={false} /> : null}
      </span>
      <span className="splash__label">{message}</span>
    </div>
  );
}
