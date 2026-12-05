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
      <div className="notfound__shape" aria-hidden="true" />
      <p className="kicker">Error</p>
      <h1 className="mega notfound__title">{title}</h1>
      <p className="serif notfound__msg">{message}</p>
      {details.length > 0 && (
        <ul className="notfound__details">
          {details.slice(0, 6).map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
      <div className="notfound__actions">
        <a className="btn btn--hl" href={homeUrl()}>
          See all Wrapped profiles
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
