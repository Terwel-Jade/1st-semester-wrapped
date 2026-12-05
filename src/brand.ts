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
