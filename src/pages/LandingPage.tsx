import { useMemo, useState, type CSSProperties } from "react";
import { ArrowUpRight, Play, Search, X } from "lucide-react";
import { loadPeople } from "../services/dataService";
import { useAsync } from "../hooks/useAsync";
import { useLandingMusic } from "../hooks/useLandingMusic";
import { SafeImage } from "../components/common/SafeImage";
import { AcidField } from "../components/common/AcidField";
import { PlayerBar } from "../components/landing/PlayerBar";
import { Gallery } from "../components/landing/Gallery";
import { BRAND_LOGO, LANDING_GALLERY, LANDING_MUSIC, LANDING_TRACK } from "../brand";
import { personHref } from "../utils/url";
import { resolveAsset } from "../utils/assets";
import { hash, pad2 } from "../utils/format";
import { DEFAULT_THEME } from "../utils/validate";
import { ACID, themeStyle } from "../utils/theme";
import type { PersonEntry } from "../types/wrapped";

const SEMESTER = "1st Semester, AY 2026–2027";

/** Acid art for the "This semester" card: violet dominant, electric blue support, acid lime accent. */
const LANDING_ACID = { "--hl": ACID.violet, "--alt": ACID.blue, "--alt2": ACID.lime } as CSSProperties;

/** The design guide's acid pairings: dominant, support, accent. */
const ORB_COMBOS: [string, string, string][] = [
  [ACID.violet, ACID.blue, ACID.lime],
  [ACID.coral, ACID.yellow, ACID.violet],
  [ACID.lime, ACID.violet, ACID.blue],
  [ACID.blue, ACID.coral, ACID.violet],
];

function orbStyle(seed: string): CSSProperties {
  const h = hash(seed);
  const [o1, o2, o3] = ORB_COMBOS[h % ORB_COMBOS.length];
  return { "--o1": o1, "--o2": o2, "--o3": o3, "--from": `${(h >> 2) % 360}deg` } as CSSProperties;
}

/** A person's photo, or an acid orb unique to them when they have none. */
function Avatar({ person, className }: { person: PersonEntry; className: string }) {
  return person.image ? (
    <SafeImage src={person.image} alt="" seed={person.nickname} className={className} />
  ) : (
    <span className={`orb ${className}`} style={orbStyle(person.nickname)} aria-hidden="true" />
  );
}

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

const matches = (p: PersonEntry, q: string) => !q || `${p.nickname} ${p.tagline ?? ""}`.toLowerCase().includes(q);

/**
 * Landing page, laid out like a music app: search, a "Wrapped for you"
 * shelf with the feature card and a photo gallery, the full lineup as a
 * track list, and a now-playing bar for the landing music.
 */
export function LandingPage() {
  const state = useAsync("people", loadPeople);
  const music = useLandingMusic(LANDING_MUSIC);
  const [query, setQuery] = useState("");
  const year = new Date().getFullYear();
  const logo = resolveAsset(BRAND_LOGO);

  const people = state.status === "ready" ? state.value : [];
  const q = query.trim().toLowerCase();
  const shown = useMemo(() => people.filter((p) => matches(p, q)), [people, q]);
  const first = people[0];

  return (
    <main className="landing sp" style={themeStyle(DEFAULT_THEME)}>
      <div className="sp-main">
        <header className="sp-top">
          <p className="sp-greet">{greeting()}</p>
          <label className="sp-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search the lineup…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search the lineup by name"
            />
            {query && (
              <button type="button" className="sp-search__clear" onClick={() => setQuery("")} aria-label="Clear search">
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </label>
          <span className="sp-top__pill">
            <span className="sp-top__label">CBI-UPLB</span>
            <span className="sp-top__avatar">{logo ? <img src={logo} alt="" /> : null}</span>
          </span>
        </header>

        {/* Wrapped for you: the feature card, then the photo gallery (src/brand.ts). */}
        <section className="sp-section" aria-labelledby="for-you">
          <h2 id="for-you" className="sp-h">
            Wrapped for you
          </h2>
          <div className="sp-shelf">
            <article className="sp-feature">
              <div className="sp-feature__copy">
                <h1 className="sp-feature__title">CeeBee Wrapped</h1>
                <span className="sp-feature__meta">{SEMESTER}</span>
              </div>
              {logo && <img className="sp-feature__logo" src={logo} alt="" aria-hidden="true" />}
              {first && (
                <a className="sp-feature__play" href={personHref(first.slug)} aria-label={`Start with ${first.nickname}'s Wrapped`}>
                  <Play size={22} fill="currentColor" aria-hidden="true" />
                </a>
              )}
            </article>

            <Gallery photos={LANDING_GALLERY} />
          </div>
        </section>

        {/* Mobile: the lineup as a row of round avatars. */}
        {shown.length > 0 && (
          <section className="sp-section sp-section--mobile" aria-labelledby="ceebees">
            <h2 id="ceebees" className="sp-h">
              This semester's CeeBees
            </h2>
            <div className="sp-circles">
              {shown.map((p) => (
                <a key={p.slug} className="sp-circle" href={personHref(p.slug)}>
                  <Avatar person={p} className="sp-circle__img" />
                  <span>{p.nickname}</span>
                </a>
              ))}
            </div>
          </section>
        )}

        <div className="sp-columns">
          <section className="sp-section" aria-labelledby="semester">
            <h2 id="semester" className="sp-h">
              This semester
            </h2>
            <div className="sp-album">
              <div className="sp-album__art" style={LANDING_ACID} aria-hidden="true">
                <AcidField variant="landing" />
              </div>
              <h3 className="sp-album__title">Padayon, CeeBee</h3>
              <p className="sp-album__lede">Congrats to our fellow CeeBees who made it this far! Find your story in the lineup and press play.</p>
            </div>
          </section>

          <section id="lineup" className="sp-section sp-lineup" aria-labelledby="lineup-title">
            <div className="sp-h-row">
              <h2 id="lineup-title" className="sp-h">
                The lineup
              </h2>
              {state.status === "ready" && <span className="sp-count">{q ? `${shown.length} of ${people.length}` : `${people.length} stories`}</span>}
            </div>

            {state.status === "loading" && <p className="sp-note">Loading profiles…</p>}
            {state.status === "error" && <p className="sp-note">We couldn't load the profile list. Refresh to try again.</p>}
            {state.status === "ready" && people.length === 0 && (
              <p className="sp-note">
                No Wrapped profiles are published yet. Add one in <code>public/data/people.json</code>.
              </p>
            )}
            {state.status === "ready" && people.length > 0 && shown.length === 0 && <p className="sp-note">No one matches “{query.trim()}”.</p>}
            {shown.length > 0 && (
              <ol className="sp-tracks">
                {shown.map((p) => (
                  <li key={p.slug}>
                    <a className="sp-track" href={personHref(p.slug)}>
                      <span className="sp-track__num">{pad2(people.indexOf(p) + 1)}</span>
                      <Avatar person={p} className="sp-track__img" />
                      <span className="sp-track__text">
                        <span className="sp-track__name">{p.nickname}</span>
                        {p.tagline && <span className="sp-track__tag">{p.tagline}</span>}
                      </span>
                      <span className="sp-track__go" aria-hidden="true">
                        <ArrowUpRight size={18} />
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <footer className="sp-foot">
          <span>Secretariat Committee</span>
          <span>© {year}</span>
        </footer>
      </div>

      <div className="sp-dock">
        <PlayerBar music={music} title={LANDING_TRACK.title} subtitle={LANDING_TRACK.subtitle} cover={LANDING_TRACK.cover} logo={logo} />
      </div>
    </main>
  );
}
