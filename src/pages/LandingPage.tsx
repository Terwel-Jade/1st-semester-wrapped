import type { CSSProperties } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { loadPeople } from "../services/dataService";
import { useAsync } from "../hooks/useAsync";
import { SafeImage } from "../components/common/SafeImage";
import { AcidField } from "../components/common/AcidField";
import { personHref } from "../utils/url";
import { hash, pad2 } from "../utils/format";
import { DEFAULT_THEME } from "../utils/validate";
import { ACID, themeStyle } from "../utils/theme";

/** Landing art: violet dominant, electric blue support, acid lime accent (guide pairing 1). */
const LANDING_ACID = { "--hl": ACID.violet, "--alt": ACID.blue, "--alt2": ACID.lime } as CSSProperties;

/** The design guide's recommended acid pairings: dominant, support, accent. */
const ORB_COMBOS: [string, string, string][] = [
  [ACID.violet, ACID.blue, ACID.lime],
  [ACID.coral, ACID.yellow, ACID.violet],
  [ACID.lime, ACID.violet, ACID.blue],
  [ACID.blue, ACID.coral, ACID.violet],
];

/** A small acid orb unique to each person, used when they have no photo. */
function Orb({ seed }: { seed: string }) {
  const h = hash(seed);
  const [o1, o2, o3] = ORB_COMBOS[h % ORB_COMBOS.length];
  const style = { "--o1": o1, "--o2": o2, "--o3": o3, "--from": `${(h >> 2) % 360}deg` } as CSSProperties;
  return <span className="orb person__img" style={style} aria-hidden="true" />;
}

export function LandingPage() {
  const state = useAsync("people", loadPeople);
  const year = new Date().getFullYear();
  const count = state.status === "ready" ? state.value.length : undefined;

  return (
    <main className="landing" style={themeStyle(DEFAULT_THEME)}>
      <div className="landing__inner">
        <header className="landing__bar">
          <span>
            <span className="landing__dot" aria-hidden="true" /> Semester Wrapped
          </span>
          <span>AY {year}</span>
        </header>

        <section className="landing__hero">
          <div className="landing__copy">
            <p className="kicker">Your year, unwrapped · {year}</p>
            <h1 className="display">
              Your
              <br />
              semester,
              <br />
              <span className="display-outline">in full</span>
              <br />
              <span className="display-acid">color.</span>
            </h1>
            <p className="landing__lede">
              Grades, honors, hot takes, fun facts and the song that got you through. One term. Every version of you.
            </p>
            <a className="btn btn--primary" href="#lineup">
              Find your story
              <span className="btn__well">
                <ArrowDown size={17} aria-hidden="true" />
              </span>
            </a>
          </div>

          <div className="landing__art" style={LANDING_ACID} aria-hidden="true">
            <AcidField variant="landing" className="acid--bleed" />
            <span className="sticker landing__sticker">Now playing: you</span>
            <span className="landing__caption">Fig. 01 · The semester, refracted</span>
          </div>
        </section>

        <section id="lineup" className="lineup" aria-labelledby="lineup-title">
          <div className="lineup__head">
            <h2 id="lineup-title" className="kicker">
              The lineup
            </h2>
            {count !== undefined && <span className="kicker lineup__count">{pad2(count)} stories</span>}
          </div>

          {state.status === "loading" && <p className="lineup__note">Loading profiles…</p>}
          {state.status === "error" && <p className="lineup__note">We couldn't load the profile list. Refresh to try again.</p>}
          {state.status === "ready" && state.value.length === 0 && (
            <p className="lineup__note">
              No Wrapped profiles are published yet. Add one in <code>public/data/people.json</code>.
            </p>
          )}
          {state.status === "ready" && state.value.length > 0 && (
            <ol>
              {state.value.map((p, i) => (
                <li key={p.slug}>
                  <a className="person" href={personHref(p.slug)}>
                    <span className="person__num">{pad2(i + 1)}</span>
                    {p.image ? <SafeImage src={p.image} alt="" seed={p.nickname} className="person__img" /> : <Orb seed={p.nickname} />}
                    <span className="person__text">
                      <span className="person__name">{p.nickname}</span>
                      {p.tagline && <span className="person__tag">{p.tagline}</span>}
                    </span>
                    <span className="person__go">
                      <ArrowUpRight className="person__arrow" size={22} aria-hidden="true" />
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </section>

        <footer className="landing__foot">
          <span>Made with love, caffeine and JSON.</span>
          <span>© {year}</span>
        </footer>
      </div>
    </main>
  );
}
