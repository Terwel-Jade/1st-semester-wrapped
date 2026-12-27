/**
 * Contour bands, ported from the wrapped-2026-design skill (assets/bands.js):
 * a smooth greyscale height field drawn on a small canvas and coloured through
 * the person's own colours (bandRamp), so equal heights share a colour and read as nested
 * contours. CSS blurs the upscaled canvas so no band has a hard edge.
 * Field coordinates are pt on a 440 × 956 story, centred on the middle.
 */
import { GROUND, bandRamp, softRamp } from "./inks";
import type { Palette } from "./theme";

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// 256 entries. Each stop holds a plateau and blends into the next over the middle
// third of its segment, which is what makes a band stack instead of a plain gradient.
// Soft forms instead blend each stop fully into the next: a smooth glow, no contours.
const lutCache = new Map<string, Uint8ClampedArray>();
function lut(palette: Palette, soft: boolean): Uint8ClampedArray {
  const key = `${palette}:${soft}`;
  const hit = lutCache.get(key);
  if (hit) return hit;
  const stops = [GROUND, ...(soft ? softRamp : bandRamp)(palette)].map(hex);
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const p = (i / 255) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(p));
    const f = soft ? smooth(0, 1, p - k) : smooth(0.3, 0.7, p - k);
    for (let c = 0; c < 3; c++) out[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f;
  }
  lutCache.set(key, out);
  return out;
}

type Field = (dx: number, dy: number, t: number) => number;

// Arc stacks: flattened rings around the centre, seen as mirrored crescents top and bottom.
const arcs: Field = (dx, dy, t) => {
  const grow = smooth(0.1, 1.3, t);
  const r = Math.hypot(dx * 1.25, dy);
  const ring = 0.5 - 0.5 * Math.cos(((r - t * 17) / 66) * Math.PI * 2);
  const lens = Math.exp(-Math.pow(dx / (62 + Math.max(0, r - 235) * 0.95), 2));
  const reach = smooth(190, 240, Math.abs(dy)) * (1 - smooth(260 + 420 * grow, 330 + 420 * grow, r));
  const amp = 0.76 + 0.24 * smooth(400, 480, r);
  return Math.pow(ring, 0.6) * lens * reach * amp * (0.25 + 0.75 * grow);
};

// Diagonal flow: fingers stretched along a 25 degree diagonal, one cluster top-left, one bottom.
const C25 = Math.cos(-0.44),
  S25 = Math.sin(-0.44);
const finger = (dx: number, dy: number, cx: number, cy: number, len: number, wid: number, ph: number, t: number) => {
  const x = dx - cx,
    y = dy - cy;
  const u = x * C25 - y * S25;
  const w = x * S25 + y * C25 + 26 * Math.sin(u / 95 + ph + t * 0.35);
  return Math.exp(-Math.pow(w / wid, 2) - Math.pow(u / len, 2));
};
const diagonal: Field = (dx, dy, t) => {
  const grow = smooth(0, 1.1, t);
  const L = (0.35 + 0.65 * grow) * (1 + 0.06 * Math.sin(t * 0.9));
  const v =
    finger(dx, dy, -230, -430, 300 * L, 70, 0.0, t) +
    0.8 * finger(dx, dy, -120, -330, 210 * L, 44, 1.7, t) +
    0.55 * finger(dx, dy, 60, -470, 170 * L, 40, 3.1, t) +
    finger(dx, dy, 170, 440, 320 * L, 76, 2.2, t) +
    0.75 * finger(dx, dy, 20, 350, 200 * L, 42, 4.0, t) +
    0.5 * finger(dx, dy, 250, 300, 150 * L, 36, 5.2, t);
  return Math.min(1, v) * smooth(150, 250, Math.abs(dy)) * (0.3 + 0.7 * grow);
};

// Iso-glows: free ellipses, each a full band stack, tilted about 15 degrees, bobbing slowly.
const C15 = Math.cos(0.26),
  S15 = Math.sin(0.26);
const glow = (dx: number, dy: number, cx: number, cy: number, a: number, b: number, ph: number, t: number) => {
  const bob = Math.sin((t / 3.5) * Math.PI * 2 + ph);
  const k = 1 + 0.1 * bob;
  const x = dx - cx,
    y = dy - cy + 35 * bob;
  const u = x * C15 + y * S15,
    w = -x * S15 + y * C15;
  return Math.exp(-(Math.pow(u / (a * k), 2) + Math.pow(w / (b * k), 2)));
};
const glows: Field = (dx, dy, t) => {
  const v =
    glow(dx, dy, -150, -330, 150, 110, 0, t) +
    glow(dx, dy, 160, -400, 95, 70, 2.1, t) * 0.8 +
    glow(dx, dy, 150, 330, 165, 120, 3.4, t) +
    glow(dx, dy, -170, 420, 100, 72, 5.0, t) * 0.8;
  return Math.min(1, v * 1.05) * smooth(0, 1.0, t) * smooth(120, 230, Math.abs(dy));
};

// Rings: thin concentric rings at a steep tilt, one disc low and one high.
const disc = (dx: number, dy: number, cx: number, cy: number, t: number, dir: number) => {
  const r = Math.hypot(dx - cx, (dy - cy) * 3.1);
  const line = Math.pow(0.5 + 0.5 * Math.cos(r / 15 - t * 1.4 * dir), 3);
  return (0.18 + 0.82 * line) * smooth(40, 120, r) * (1 - smooth(380, 560, r));
};
const rings: Field = (dx, dy, t) => {
  const v = disc(dx, dy, 40, 370, t, 1) + disc(dx, dy, -60, -410, t, -1) * 0.85;
  return Math.min(1, v) * smooth(0, 1.0, t) * smooth(160, 250, Math.abs(dy));
};

// Corner glows: quiet light in two corners; the middle stays ground.
const corners: Field = (dx, dy, t) => {
  const b = 1 + 0.08 * Math.sin(t * 0.8);
  const a = Math.exp(-Math.hypot(dx + 250, dy + 500) / (190 * b));
  const c = Math.exp(-Math.hypot(dx - 250, dy - 500) / (205 * b));
  return Math.min(0.27, Math.max(0, (a + c) * 0.62 - 0.13)) * smooth(0, 0.9, t);
};

// Haze: dim light in the top-right corner and along the bottom, with a faint halo behind the hero object.
// Stays in the dark half of the ramp, so the object is always the brightest thing on the slide.
const haze: Field = (dx, dy, t) => {
  const b = 1 + 0.08 * Math.sin(t * 0.8);
  const light = (x: number, y: number, r: number) => Math.exp(-(x * x + y * y) / (r * r * b));
  const v = 0.52 * light((dx - 150) * 0.8, dy + 480, 190) + 0.52 * light((dx + 80) * 0.6, dy - 500, 170) + 0.24 * light(dx * 0.9, dy - 20, 190);
  return v * smooth(0, 0.9, t);
};

// Spot: a soft glow, bright at its heart and fading gently.
const spot: Field = (dx, dy, t) => {
  const grow = smooth(0, 0.8, t);
  const r = Math.hypot(dx * 0.95, (dy + 56) * 0.85);
  return Math.exp(-Math.pow(r / (250 * grow * (1 + 0.04 * Math.sin(t * 1.3)) + 1), 2)) * grow * 0.92;
};

// Sweep: dim slanted light over the top-left and bottom-right corners, its edge rolling slowly; the middle stays ground.
const sweep: Field = (dx, dy, t) => {
  const q = dx * 0.42 + dy * 0.91; // across the slant: negative is top-left, positive is bottom-right
  const u = dx * 0.91 - dy * 0.42; // along it
  const top = -q + 34 * Math.sin(u / 130 + t * 0.55) + 24 * Math.sin(t * 0.8);
  const bottom = q + 34 * Math.sin(u / 130 - t * 0.5 + 2) + 24 * Math.sin(t * 0.7 + 1.5);
  return 0.56 * (smooth(130, 500, top) + smooth(170, 510, bottom)) * smooth(0, 0.9, t);
};

export const FORMS = { arcs, diagonal, glows, rings, corners, haze, spot, sweep };
export type BandForm = keyof typeof FORMS;
/** Forms drawn as one smooth, heavily blurred glow instead of contour bands (see softRamp). */
export const SOFT_FORMS: ReadonlySet<BandForm> = new Set<BandForm>(["haze", "spot", "sweep"]);

// 0.4 scale: the CSS blur hides the difference, and the field costs far less per frame.
const W = 176,
  H = 382,
  K = 440 / W;
/** Seconds into the timeline used as the still frame (reduced motion, PNG export): every form has fully grown by then. */
const STILL_T = 2.5;

/**
 * Draws a band field on `cv` and keeps it moving (about 24 fps). With
 * `still`, paints one settled frame synchronously and stops, so exports have
 * it on the first pass. `y` moves the art down (pt, negative is up), e.g. to
 * sit a spot behind a photo. `beat` gives the music's beat (0–1): the art
 * swells and brightens a little with it, and the arcs ripple outward on it. Returns a function that stops it.
 */
export function mountBands(cv: HTMLCanvasElement, form: BandForm, palette: Palette, still = false, y = 0, beat = () => 0): () => void {
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) return () => {};
  const field = FORMS[form];
  // Arcs flow with the beat instead of swelling; corner light grows inward, as outward would push it off the slide.
  const swell = form === "arcs" ? 0 : form === "corners" ? -0.025 : 0.015;
  let flow = 0; // extra seconds the beats have pushed the ripple along
  let painted = 0;
  const table = lut(palette, SOFT_FORMS.has(form));
  const img = ctx.createImageData(W, H);
  const paint = (t: number) => {
    const pulse = beat();
    if (form === "arcs") flow += pulse * Math.min(0.1, t - painted);
    painted = t;
    const breathe = 1 + 0.04 * Math.sin(t * 1.9) + 0.075 * pulse;
    const scale = K / (1 + swell * pulse);
    const d = img.data;
    for (let row = 0, i = 0; row < H; row++) {
      const dy = (row - H / 2) * scale - y;
      for (let x = 0; x < W; x++, i += 4) {
        const v = field((x - W / 2) * scale, dy, t + flow) * breathe;
        const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
        d[i] = table[k];
        d[i + 1] = table[k + 1];
        d[i + 2] = table[k + 2];
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  };
  if (still) {
    paint(STILL_T);
    return () => {};
  }
  paint(0);
  const t0 = performance.now();
  let raf = 0,
    last = t0;
  const loop = (now: number) => {
    if (now - last > 42) {
      last = now;
      paint((now - t0) / 1000);
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
