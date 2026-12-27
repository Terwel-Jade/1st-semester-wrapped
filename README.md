# Semester Wrapped

One website. Many achievers. One story each.

A Spotify-Wrapped-inspired semester recap (academic standing, achievements, fun facts and a song) that runs entirely on GitHub Pages. There is **no backend, database, login or external API**. Every person is one JSON file, and adding a person is a data-entry task, not a coding task.

Built with React, TypeScript, Vite, Framer Motion, Lucide icons and html-to-image. Styling is custom CSS (no Tailwind).

---

## 1. Install

You need Node.js 18 or newer.

```bash
npm install
```

## 2. Run the dev server

```bash
npm run dev
```

Open the printed address, then try:

- `http://localhost:5173/` for the landing page
- `http://localhost:5173/?person=migs` (University Scholar) and `?person=kiko` (Semester Survivor)
- `http://localhost:5173/?person=sample` for the smallest possible profile

## 3. Build

```bash
npm run build      # validates data, type-checks, then builds into dist/
npm run preview    # serves the production build locally
```

`npm run validate` can be run on its own at any time. It checks every file in `public/data/` and exits with an error if one cannot be rendered, so a typo can never ship.

## 4. Deploy to GitHub Pages

1. Create a GitHub repository and push this project to the `main` branch.
2. In the repository go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push. The workflow in `.github/workflows/deploy.yml` validates, builds and publishes the site.
4. Your site is live at `https://<username>.github.io/<repo-name>/`.

The workflow passes `VITE_BASE=/<repo-name>/` to Vite so assets resolve correctly on a project site. Locally the base is relative (`./`), which also works for a user/organisation site served from the root. To pin the base yourself, set `VITE_BASE` before building, for example `VITE_BASE=/personal-wrapped/ npm run build`.

> Tip: run `npm install` once locally and commit the generated `package-lock.json`. Then change the workflow's install step to `npm ci` and add `cache: npm` for faster, reproducible builds.

Direct links and refreshes work because the app uses a **query parameter** (`?person=migs`) instead of path routes, so GitHub Pages never needs a server-side rewrite.

---

## 5. Add another achiever

No code changes needed.

1. **Create** `public/data/maria.json` (copy `migs.json` or `jana.json` and edit it). The file name is the slug: lowercase letters, numbers, `-` and `_` only.
2. **Add photos** (optional) under `public/images/achievers/` and song covers under `public/images/songs/`, best-moments photos under `public/images/moments/`, then point to them with paths like `"images/achievers/maria.jpg"`. Missing photos fall back to generated initials art.
3. **Register** the profile in `public/data/people.json` so it appears on the landing page:

```json
{ "slug": "maria", "nickname": "Maria", "tagline": "College Scholar, sleeps in lectures", "image": "images/achievers/maria.jpg" }
```

4. Run `npm run validate`, then push. Visit `?person=maria`.

The landing page shows the **nickname** only. A profile does not have to be listed in `people.json`; unlisted profiles still work by direct link.

---

## 6. JSON reference

Every profile follows the same standard shape, defined in [`schema/wrapped.schema.json`](schema/wrapped.schema.json) (and [`schema/people.schema.json`](schema/people.schema.json) for `people.json`).

- **Required in every file:** `slug` (same as the file name), `year`, `achiever.nickname` and `standing.type`.
- **Required inside an optional entry:** `title` for each achievement and for the song, `text` for each fun fact, and `image` for each moment.
- **Everything else is optional.** Leave a field out when there's nothing for it, rather than leaving it empty; its slide is then skipped.
- **List items are objects**, even when they have only one field: `{ "title": "..." }`, not `"..."`.
- **Keep the field order shown below**, so all the files read the same.

`npm run validate`, which also runs in every build, checks each file against the schema. A missing required field, a misspelled field name, an empty value or the wrong kind of value fails the build. VS Code checks the files as you type and suggests field names (set up in `.vscode/settings.json`).

```json
{
  "slug": "maria",
  "year": 2026,
  "semester": "1st Semester, AY 2026-2027",
  "intro": "Here is how your semester went.",
  "closingMessage": "See you next semester.",
  "theme": {
    "primary": "#B1121B",
    "secondary": "#0B7A3E",
    "accent": "#FFC93C",
    "background": "#111111",
    "text": "#FFFFFF"
  },
  "achiever": {
    "nickname": "Maria",
    "surname": "Reyes",
    "batch": "2027",
    "college": "College of Science",
    "degreeProgram": "BS Biology"
  },
  "standing": {
    "type": "college-scholar",
    "gwa": 1.4375,
    "quote": "Yap Mo / motto / quote / joke / pun about the semester.",
    "photo": "images/achievers/maria.jpg"
  },
  "achievements": [
    { "title": "Title only" },
    { "title": "Title and description", "description": "Optional detail" }
  ],
  "funFacts": [
    { "text": "Text only" },
    { "title": "Optional label", "text": "Fun fact #2" }
  ],
  "moments": [
    { "image": "images/moments/photo-1.jpg", "caption": "Optional caption" },
    { "image": "images/moments/photo-2.jpg" }
  ],
  "song": {
    "title": "Song name",
    "artist": "Artist",
    "album": "Album",
    "image": "images/songs/cover.jpg",
    "note": "Why this song?"
  },
  "slideSongs": [
    { "audio": "audio/songs/maria-2.mp3", "start": 45 },
    { "audio": "audio/songs/maria-3.mp3" }
  ],
  "hiddenSlides": []
}
```

The smallest valid file is [`public/data/sample.json`](public/data/sample.json):

```json
{
  "slug": "sample",
  "year": 2026,
  "achiever": { "nickname": "Sample" },
  "standing": { "type": "honor-roll", "gwa": 1.75 }
}
```

| Field | Notes |
| --- | --- |
| `standing.type` | `university-scholar`, `college-scholar`, `honor-roll`, `semester-survivor` or `1-sem-done` (shown as "1 Sem Done"), written exactly like that. |
| `standing.gwa` | For honorific standings, between 1 and 5. Shown with at least 2 decimals and as many as you type, up to 4 (`1.4375`). A number drops trailing zeros (`1.100` is read as `1.1`), so write the GWA as text (`"1.100"`) to show them. |
| `standing.award` | For **semester survivors** and **1 Sem Done**: the title award the student chose for themselves. |
| `standing.quote` | The yap, motto, quote, joke or pun about the semester. |
| `standing.photo` | Shown on the standing slide and as the main image on the closing slide. |
| `funFacts` | Up to 4 are shown. `title` is optional. |
| `moments` | Photos for the **Best Moments with CeeBee** slide: a wall of small tiles (photos repeat to fill it) where tapping one opens it full size with its caption. Each entry is `{ "image", "caption" }`, and `caption` is optional. Up to 10 are shown; the slide is skipped if there are none. Put the files in `public/images/moments/`. Exported images show the wall with the first photo in the middle. |
| `song` | Only `title` is needed; the slide is skipped if there's no song. `song.image` (the cover) fills the song slide, so use a large one (about 1080 px or more on its shorter side). `song.video` (optional) is an MP4 that plays there instead, muted and looping; put it in `public/videos/songs/` and keep `song.image` too, since exported images, reduced motion and the closing slide use the cover. The cover is also the label of the record beside the photo on the closing slide. `song.audio` (optional) is an MP3 that plays in the background from the song slide to the end; `song.start` is where it starts, in seconds (e.g. the chorus). See [Song music](#song-music). |
| `slideSongs` | Optional. The student's other songs, as many as you like, for the slides before the song slide. Each entry is `{ "audio", "start" }`, and `start` (seconds) is optional. See [Song music](#song-music). |
| `theme` | Optional. Slides always sit on near-black ink with paper text; `primary`, `secondary` and `accent` are the one colour scheme every slide shares: all text is set in `primary`, and the background art, gift box and closing card use shades of the three. A colour too dark to glow on black is swapped for the nearest acid colour by hue (e.g. maroon becomes coral). `background` and `text` are accepted but no longer change the slides. Each standing has its own default acid pairing (coral/yellow for University Scholar, lime/violet for College Scholar, violet/blue for Honor Roll, blue/coral for Semester Survivor, yellow/blue for 1 Sem Done). |
| `hiddenSlides` | Any of `profile`, `standing`, `quote`, `achievements`, `funFacts`, `moments`, `song`. |

Slide order: opening, meet the achiever, academic standing, yap of the semester, extra credit, fun facts (one slide each), best moments with CeeBee, song, closing summary.

### What counts as public

Everything in `public/` is served to anyone who has the link. Don't put anything in a JSON file or image folder you wouldn't publish, and only use photos and grades with the student's consent.

---

## 7. Images and music

Use JPG, PNG or WebP, ideally square and under about 500 KB. Paths are relative to `public/` (no leading slash). Remote `https://` URLs also work, but exporting a slide to PNG needs the host to allow cross-origin loading, so local files are more reliable. Anything that fails to load is replaced by initials art.

### Landing-page music

Put an MP3 in `public/audio/` named `landing.mp3`, or set `LANDING_MUSIC` in `src/brand.ts` to your file's path (for example `"audio/padayon.mp3"`). It loops on the landing page, and a **Music on / off** button sits in the top bar. Browsers only allow sound after the visitor's first click, tap or key press, so if autoplay is blocked the music starts then. Once a visitor turns it off, it stays off. With no file, nothing plays and the button is hidden. Only use music you have the rights to publish.

### Slide music

Every Wrapped has background music that changes with the slides. Each kind of slide has one shared track, the same for every student, set in `SLIDE_MUSIC` in `src/brand.ts`:

| Slide | Default file |
| --- | --- |
| Opening | `public/audio/slides/opening.mp3` |
| Meet the achiever | `public/audio/slides/achiever.mp3` |
| Academic standing | `public/audio/slides/standing.mp3` |
| Yap of the semester | `public/audio/slides/yap.mp3` |
| Extra credit | `public/audio/slides/extra-credit.mp3` |
| Fun facts (one track for all of them) | `public/audio/slides/fun-facts.mp3` |
| Best moments | `public/audio/slides/moments.mp3` |

Each track loops while its slide shows and crossfades into the next slide's track; going back resumes a track where it left off. A student only hears the tracks for the slides they have. A missing file means that slide is silent (`npm run validate` lists any that are missing). Keep them short (30–60 s loops) so the site stays light.

### Song music

The song and closing slides play the student's own song instead. Put the song's MP3 in `public/audio/songs/` and set `song.audio` to its path (for example `"audio/songs/umbrella.mp3"`). It crossfades in on the song slide and keeps looping through the closing slide. Starting from a specific point, such as the chorus, is `song.start` in seconds. Without `song.audio`, or if the file is missing, those two slides are silent.

If the student gave more songs, list them in `slideSongs`. They replace the shared slide music for that student and are spread evenly, in order, over every slide except the song and closing ones. For example, 3 songs over 9 slides play for 3 slides each. If there are more songs than slides, the last ones are not used. Without `slideSongs`, the shared slide music plays.

### Moving to the beat

The background art of every slide except the song and closing ones pulses to the beat of its music. After adding or replacing a track in `slides/` or a student's `slideSongs`, run:

```bash
npm run beats
```

It finds the beats of new or changed tracks and saves them to `src/beats.json`; commit that file with the track. It needs [ffmpeg](https://ffmpeg.org/) (from WSL, a Windows install works too). `npm run build` runs it as well, and without ffmpeg it warns and builds anyway: that track's slides then drift without the pulse.

While any music can play, the ⋮ menu has a **Mute music / Play music** toggle, which covers all slides. Only use music you have the rights to publish.

---

## 8. Sharing and URLs

- **Share URL:** `https://<username>.github.io/<repo-name>/?person=<slug>`. It's built from the address you're actually on, so it is always correct.
- **Share slide:** each slide has a Share button (top right). It renders that slide off-screen as a **1080 × 1350 PNG** without any controls and opens the native share sheet with the image attached. Where file sharing isn't supported, a dialog offers Download, Copy image and Copy link. If rendering fails, a message offers to share the link instead.
- **Download slide:** the download button saves the same PNG directly. On the closing slide it saves two PNGs: the card's front and its back.
- **Share Wrapped:** shares the person's URL with the Web Share API, falling back to copying it to the clipboard.

## 9. Navigation

Next/previous buttons, clickable progress segments, **← / →** (also Page Up/Down, Home, End) and swipe left/right on touch screens. The closing slide has **Replay**.

`prefers-reduced-motion` is respected: wipes become fades, counters show their final value, and decorative loops stop.

---

## Project structure

```
public/
  data/            people.json + one <slug>.json per person   <- you edit these
  images/          achievers/ songs/ moments/
  audio/           landing.mp3 (landing-page music), slides/ (shared slide music), songs/ (song-slide music)
src/
  components/
    slides/        one component per slide + SlideRenderer
    navigation/    ProgressBar, NavControls
    sharing/       ActionBar, ShareSheet, exportSlide (PNG rendering)
    common/        SlideFrame, Shapes, SafeImage, motion helpers, context
  pages/           LandingPage, WrappedPage, NotFoundPage
  hooks/           useAsync, useSlideNavigation
  services/        dataService (fetch + cache), share (Web Share / clipboard / download)
  types/           TypeScript model of the JSON
  utils/           validation, slide building, theme/contrast, URL, formatting
  styles/          index.css (the design system)
scripts/validate-data.ts
```

Data (`public/data`), presentation (`components`, `styles`) and application logic (`services`, `hooks`, `utils`) are kept separate. No person-specific text or numbers appear in any component.

## Design system in brief

- **Type:** Anybody (extra-wide) for headlines and card labels, Inter for supporting text, DM Mono for page labels, and Archivo on the semester card: condensed for names and values, normal width for sentences (loaded from Google Fonts in `index.html`; to self-host, drop font files in `public/fonts/` and add `@font-face` rules).
- **Colour:** one scheme per person, the same on every slide: text in the profile's `primary`, art in shades of `primary`, `secondary` and `accent` (`utils/inks.ts`).
- **Layout:** slides size themselves from their container (`cqmin`, `cqw`, `cqh`), so the same markup serves phones, desktops and the 1080×1350 export. Landscape screens switch to side-by-side compositions via a container query.
- **Motion:** one easing curve, text rising out of masks, counters, wipe transitions, drifting shapes.

## Troubleshooting

- **"We couldn't find that Wrapped"**: the slug in the URL doesn't match a file in `public/data/`, or the slug contains characters other than letters, numbers, `-` and `_`.
- **"This Wrapped needs a fix"**: the JSON is missing `achiever.nickname` or a valid `standing.type`, or isn't an object. Run `npm run validate` for details.
- **Exported PNG has the wrong font:** web fonts couldn't be embedded (strict network or ad-blocker), so the export fell back to system fonts. Self-hosting the fonts (see above) fixes this.
- **Exported PNG is blank in Safari:** retry once; Safari sometimes needs a second render. The app already does a warm-up pass.
