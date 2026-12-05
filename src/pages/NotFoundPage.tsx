import { ArrowRight } from "lucide-react";
import { AcidField } from "../components/common/AcidField";
import { homeUrl } from "../utils/url";

interface Props {
  title?: string;
  message?: string;
  /** Technical details (e.g. data validation errors) shown for whoever maintains the JSON. */
  details?: string[];
  retry?: boolean;
}

export function NotFoundPage({
  title = "We couldn't find that Wrapped",
  message = "The link may be mistyped, or this Wrapped hasn't been published yet.",
  details = [],
  retry = false,
}: Props) {
  return (
    <main className="screen screen--center notfound">
      <div className="notfound__art" aria-hidden="true">
        <AcidField variant="notfound" className="acid--bleed" />
      </div>
      <p className="kicker">Error</p>
      <h1 className="mega notfound__title">{title}</h1>
      <p className="lede notfound__msg">{message}</p>
      {details.length > 0 && (
        <ul className="notfound__details">
          {details.slice(0, 6).map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
      <div className="notfound__actions">
        <a className="btn btn--primary" href={homeUrl()}>
          See all Wrapped profiles
          <span className="btn__well">
            <ArrowRight size={17} aria-hidden="true" />
          </span>
        </a>
        {retry && (
          <button type="button" className="btn btn--ghost" onClick={() => window.location.reload()}>
            Try again
          </button>
        )}
      </div>
    </main>
  );
}
