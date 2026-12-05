import { ArrowUpRight } from "lucide-react";
import { loadPeople } from "../services/dataService";
import { useAsync } from "../hooks/useAsync";
import { SafeImage } from "../components/common/SafeImage";
import { personHref } from "../utils/url";
import { pad2 } from "../utils/format";
import { DEFAULT_THEME } from "../utils/validate";
import { themeStyle } from "../utils/theme";

export function LandingPage() {
  const state = useAsync("people", loadPeople);
  const year = new Date().getFullYear();

  return (
    <main className="landing" style={themeStyle(DEFAULT_THEME)}>
      <div className="landing__bg" aria-hidden="true">
        <span className="landing__vinyl" />
        <span className="landing__ring" />
        <span className="landing__dots" />
      </div>

      <header className="landing__hero">
        <p className="kicker">Semester Wrapped · {year}</p>
        <h1 className="mega landing__title">
          One semester.
          <br />
          <span className="landing__title-alt">Many stories.</span>
        </h1>
        <p className="serif landing__lede">Every achiever gets their own Semester Wrapped: grades, honors, hot takes, fun facts and the song that got them through. Find yours.</p>
      </header>

      <section className="landing__list" aria-label="Available Wrapped profiles">
        {state.status === "loading" && <p className="landing__note kicker">Loading profiles…</p>}
        {state.status === "error" && <p className="landing__note">We couldn't load the profile list. Refresh to try again.</p>}
        {state.status === "ready" && state.value.length === 0 && (
          <p className="landing__note">No Wrapped profiles are published yet. Add one in <code>public/data/people.json</code>.</p>
        )}
        {state.status === "ready" && state.value.length > 0 && (
          <ol>
            {state.value.map((p, i) => (
              <li key={p.slug}>
                <a className="person" href={personHref(p.slug)}>
                  <span className="person__num">{pad2(i + 1)}</span>
                  <SafeImage src={p.image} alt="" seed={p.nickname} className="person__img" />
                  <span className="person__text">
                    <span className="mega person__name">{p.nickname}</span>
                    {p.tagline && <span className="person__tag">{p.tagline}</span>}
                  </span>
                  <ArrowUpRight className="person__arrow" size={36} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
        )}
      </section>

      <footer className="landing__foot">
        <span>Made with love, caffeine and JSON.</span>
      </footer>
    </main>
  );
}
