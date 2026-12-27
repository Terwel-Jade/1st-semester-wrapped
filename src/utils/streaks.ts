/**
 * Comet streaks flying out of a vanishing point, ported from W26.Streaks in
 * github.com/Dhaiwat10/spotify-wrapped-design-language (project/components/bundle.js).
 * Each streak has a rounded head at its outer end and tapers toward the centre,
 * with nested bands of the person's colours from edge to core.
 */
import { GROUND, bandRamp } from "./inks";
import type { Palette } from "./theme";

const W = 440,
  H = 956; // the story's pt size, same as bands.ts
const COUNT = 44;
const TAU = Math.PI * 2;
/** Outward speeds, as a share of the source's full warp: the slide opens in a warp, then brakes to a cruise. */
const WARP = 0.8,
  CRUISE = 0.14,
  BRAKE_S = 1.4;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Draws the streaks on `cv` and keeps them flying, surging on the music's `beat` (0–1); `still` paints one frame and stops. Returns a function that stops it. */
export function mountStreaks(cv: HTMLCanvasElement, palette: Palette, still = false, beat = () => 0): () => void {
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  if (!ctx) return () => {};
  const ramp = bandRamp(palette);
  const cols = [ramp[0], ramp[1], ramp[2], ramp[4], ramp[6]];
  // The reference's edge glow: the outer colour gathers at the frame, the middle stays ground.
  const glow = ctx.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 560);
  glow.addColorStop(0, GROUND);
  glow.addColorStop(1, ramp[1]);
  // Fixed steps instead of random: evenly spread, and every export of a slide is the same picture.
  // Each property needs its own unrelated step, or the streaks line up in a spiral.
  // In flight, distances start even in log(r), the spread the motion settles into; a still packs them into the visible part.
  const [near, range] = still ? [180, 4.5] : [30, 38];
  const parts = Array.from({ length: COUNT }, (_, i) => ({
    a: i * 2.39996,
    r: near * Math.pow(range, (i * 0.7549) % 1),
    w: 0.7 + ((i * 0.5698) % 1) * 0.7,
    k: 0.75 + ((i * 0.4142) % 1) * 0.5,
  }));

  const drop = (a: number, tail: number, head: number, half: number, col: string) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    const hx = W / 2 + c * (head - half),
      hy = H / 2 + s * (head - half);
    ctx.beginPath();
    ctx.moveTo(W / 2 + c * tail, H / 2 + s * tail);
    ctx.lineTo(hx - s * half, hy + c * half);
    ctx.arc(hx, hy, half, a + Math.PI / 2, a - Math.PI / 2, true);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };

  const paint = (t: number, dt: number) => {
    const pulse = beat();
    const speed = CRUISE + (WARP - CRUISE) * Math.pow(1 - clamp01(t / BRAKE_S), 2) + 0.07 * pulse;
    ctx.globalAlpha = 1;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    for (const p of parts) {
      p.r *= Math.exp(4.1 * speed * p.k * dt);
      if (p.r > 1150) {
        p.r = 14 + Math.random() * 30;
        p.a = Math.random() * TAU;
      }
      const half = p.r * 0.0375 * p.w * (1 + 0.05 * pulse),
        len = p.r * 0.5;
      ctx.globalAlpha = clamp01((p.r - 170) / 170); // the middle stays ground, behind the words and photo
      if (ctx.globalAlpha === 0) continue;
      cols.forEach((col, j) => {
        const f = 1 - j * 0.19;
        drop(p.a, p.r - len * f, p.r - (1 - f) * half * 1.4, half * f, col);
      });
    }
  };

  paint(0, 0);
  if (still) return () => {};
  const t0 = performance.now();
  let raf = 0,
    last = t0;
  const loop = (now: number) => {
    paint((now - t0) / 1000, Math.min(0.1, Math.max(0, now - last) / 1000));
    last = now;
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
