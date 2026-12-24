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

/**
 * What the landing page's player shows for LANDING_MUSIC. `cover` is the
 * song's artwork: a small thumbnail in the player bar, and full-screen when
 * the visitor taps the song. Put it in public/images/songs/ (a square or
 * portrait JPG/WebP of at least 1000px works best). Until the file exists,
 * branded art is shown instead.
 */
export const LANDING_TRACK = {
  title: "Ilagak Ang Pag-asa Sa Biyayang Darating",
  subtitle: "INC Original Music",
  cover: "images/songs/landing-cover.webp" as string | undefined,
};

export interface GalleryPhoto {
  /** Path relative to public/, e.g. "images/gallery/1.webp". */
  image: string;
  /** Bold line on the card and in the popup. */
  title: string;
  /** Smaller line under the title. */
  caption?: string;
}

/**
 * Photos in the landing page's "Wrapped for you" gallery. Tapping a card
 * opens the photo in a popup. Put the files in public/images/gallery/ (JPG,
 * PNG or WebP; portrait photos fit the cards best). Until a file exists,
 * its card shows generated colour art instead.
 */
export const LANDING_GALLERY: GalleryPhoto[] = [
  { image: "images/gallery/1.webp", title: "50th Anniversary", caption: "November 30" },
  { image: "images/gallery/2.webp", title: "CBI Launch", caption: "September 26" },
  { image: "images/gallery/3.webp", title: "Campus Tour", caption: "August 2" },
];

/** Slide kinds that share one background track across every student's Wrapped. */
export type SlideMusicKind = "opening" | "profile" | "standing" | "quote" | "achievements" | "funFact" | "moments" | "gift";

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
  gift: "audio/slides/moments.mp3", // shortcut: carries the moments track on; give it its own file if you have one
};

/**
 * Sound for each slide of the Academic Wrapped promo (the landing page's play
 * button), in slide order. Each loops while its slide shows and crossfades into
 * the next. Paths are relative to public/; a missing file or an undefined
 * entry means that slide is silent. `start` is where the track begins, in seconds
 * (first visit only; coming back to a slide resumes where it left off).
 * Visitors can mute it with the speaker button.
 */
export const STORY_MUSIC: ({ src: string; start?: number } | undefined)[] = [
  { src: "audio/story/1-title.mp3", start: 60 }, // 1:00
  { src: "audio/story/2-wrap.mp3", start: 69 }, // 1:09
  { src: "audio/story/3-moments.mp3", start: 50 }, // 0:50
  { src: "audio/story/4-effort.mp3", start: 50 }, // 0:50
  { src: "audio/story/5-you.mp3", start: 51 }, // 0:51
  { src: "audio/story/6-cta.mp3", start: 56 }, // 0:56
];
