/**
 * Site-wide branding.
 *
 * BRAND_LOGO is shown in the small header on every slide, in place of the
 * default ring marker. Put the file in public/ and give its path relative to
 * public/ (no leading slash). PNG with a transparent background or SVG works
 * best. If the file is missing or fails to load, the ring marker is shown.
 * Set it to undefined to always use the ring marker.
 */
export const BRAND_LOGO: string | undefined = "images/brand/logo.png";

/**
 * Background music for the landing page. Put the file in public/audio/ and
 * give its path relative to public/ (no leading slash). MP3 plays in every
 * browser. It loops, and visitors can turn it off with the "Music" button.
 * If the file is missing, no music plays and the button is hidden.
 * Set it to undefined to turn landing-page music off.
 */
export const LANDING_MUSIC: string | undefined = "audio/landing.mp3";

/** Slide kinds that share one background track across every student's Wrapped. */
export type SlideMusicKind = "opening" | "profile" | "standing" | "quote" | "achievements" | "funFact" | "moments";

/**
 * Background music inside a Wrapped, one track per kind of slide, the same
 * for every student. Each plays (looping) while its slide shows and
 * crossfades into the next slide's track; consecutive slides of one kind
 * (the fun facts) keep one track going. The song and closing slides play
 * the student's own song (song.audio in their JSON) instead.
 *
 * Paths are relative to public/. A missing file or an entry left out means
 * that slide is silent. Visitors can mute it all from the ⋮ menu.
 */
export const SLIDE_MUSIC: Partial<Record<SlideMusicKind, string>> = {
  opening: "audio/slides/opening.mp3",
  profile: "audio/slides/achiever.mp3",
  standing: "audio/slides/standing.mp3",
  quote: "audio/slides/yap.mp3",
  achievements: "audio/slides/extra-credit.mp3",
  funFact: "audio/slides/fun-facts.mp3",
  moments: "audio/slides/moments.mp3",
};
