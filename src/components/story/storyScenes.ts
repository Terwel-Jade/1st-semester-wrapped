// The "Academic Wrapped" promo video, as six canvas scenes to swipe through.
// Laid out in "pt" on a 440-wide story, rendered at 1080x1920.
// Each scene is drawn from `u`, seconds since it arrived; `x` shifts it sideways (canvas px).

export const PX_W = 1080;
export const PX_H = 1920;
const W = 440;
const S = PX_W / W;
const H = PX_H / S; // ≈ 782

const GROUND = "#1C1C1C";
const INK = { lavender: "#9695F6", lime: "#C7E867", coral: "#F5877F", mint: "#A5F2F5" };
const CW: Record<string, string[]> = {
  cw1: ["#1C1C1C", "#34286A", "#4C3BCB", "#7196CA", "#629461", "#528529", "#BBE7E1", "#EAC775"],
  cw2: ["#1C1C1C", "#2A411D", "#4A802A", "#D24643", "#8476EF", "#9CBDF7", "#BDF3FB", "#38C9C3"],
  cw3: ["#1C1C1C", "#482122", "#A54939", "#A26638", "#2FCA47", "#1DA993", "#4C9DF3", "#9FEDFC", "#9AB6FB"],
};

// ---------- maths ----------
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t, sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x, d = dx(t);
      if (Math.abs(e) < 1e-5 || !d) break;
      t -= e / d;
    }
    return sy(clamp(t));
  };
}
const easeOut = bezier(0.16, 1, 0.3, 1);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// text: rise + fade, no overshoot
function rise(u: number, start: number, dist = 56, dur = 0.6) {
  const p = clamp((u - start) / dur);
  return { a: clamp((u - start) / 0.4), dy: (1 - easeOut(p)) * dist };
}
// objects: a damped spring (overshoot allowed)
function spring(u: number, start: number, k = 9, damp = 5.5) {
  const t = u - start;
  if (t <= 0) return 0;
  return 1 - Math.exp(-damp * t) * Math.cos(k * t);
}
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ---------- band LUT: ordered stops held as plateaus ----------
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lutCache: Record<string, Uint8ClampedArray> = {};
function lut(cw: string) {
  if (lutCache[cw]) return lutCache[cw];
  const stops = CW[cw].map(hex), out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const p = (i / 255) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(p));
    const f = smooth(0.3, 0.7, p - k);
    for (let c = 0; c < 3; c++) out[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f;
  }
  return (lutCache[cw] = out);
}

// ---------- band fields: (dx, dy, t) -> 0..1, dx in ±220, dy in ±391 ----------
type Field = (dx: number, dy: number, t: number) => number;
function blob(dx: number, dy: number, cx: number, cy: number, a: number, b: number, ang: number) {
  const c = Math.cos(ang), s = Math.sin(ang), x = dx - cx, y = dy - cy;
  const u = x * c + y * s, w = -x * s + y * c;
  return Math.exp(-(u * u) / (a * a) - (w * w) / (b * b));
}
// 1. full-bleed thermal streaks for the title
const F_TITLE: Field = (dx, dy, t) => {
  const ang = 1.08, ca = Math.cos(ang), sa = Math.sin(ang);
  const along = dx * ca + dy * sa, across = -dx * sa + dy * ca;
  const drift = (k: number) => 26 * Math.sin(t * 0.8 + k);
  const warp = 18 * Math.sin(along / 120 + t * 0.9);
  const ddx = dx + warp * sa, ddy = dy - warp * ca;
  let v = 0.24 + 0.1 * Math.sin(across / 70 + along / 260 - t * 0.7);
  v += 0.78 * blob(ddx, ddy, -40 + drift(0) * ca, -20 + drift(0) * sa, 250, 48, ang);
  v += 0.74 * blob(ddx, ddy, 175 + drift(1) * ca, -300 + drift(1) * sa, 230, 55, ang);
  v += 0.8 * blob(ddx, ddy, 150 + drift(2) * ca, 330 + drift(2) * sa, 240, 50, ang);
  v += 0.7 * blob(ddx, ddy, -205 + drift(3) * ca, 330 + drift(3) * sa, 170, 46, ang);
  v += 0.6 * blob(ddx, ddy, -200 + drift(4) * ca, -320 + drift(4) * sa, 150, 40, ang);
  v -= 0.22 * blob(dx, dy, 10, 360, 220, 120, 0.3) + 0.18 * blob(dx, dy, 60, -390, 200, 110, 0.2);
  return v;
};
// 2. fingers reaching in from the lower right
const C25 = Math.cos(-0.44), S25 = Math.sin(-0.44);
function finger(dx: number, dy: number, cx: number, cy: number, len: number, wid: number, ph: number, t: number) {
  const x = dx - cx, y = dy - cy, u = x * C25 - y * S25;
  const w = x * S25 + y * C25 + 22 * Math.sin(u / 95 + ph + t * 0.5);
  return Math.exp(-Math.pow(w / wid, 2) - Math.pow(u / len, 2));
}
const F_FINGERS: Field = (dx, dy, t) => {
  const g = smooth(0, 1.1, t), L = 0.4 + 0.6 * g, sx = (1 - g) * 140;
  const X = dx - sx;
  const v =
    finger(X, dy, 170, 110, 210 * L, 36, 0, t) + 0.9 * finger(X, dy, 90, 190, 250 * L, 34, 1.3, t) +
    finger(X, dy, -40, 290, 300 * L, 44, 2.2, t) + finger(X, dy, 160, 330, 260 * L, 46, 3.1, t) +
    0.7 * finger(X, dy, -150, 170, 90 * L, 22, 4.0, t) + 0.75 * finger(X, dy, -60, 230, 110 * L, 22, 5.1, t) +
    0.85 * finger(X, dy, -130, 390, 220 * L, 40, 0.7, t);
  return Math.min(1.0, v * 0.9) * smooth(10, 120, dy) * (0.35 + 0.65 * g);
};
// 3. arc stacks top and bottom
const F_ARCS: Field = (dx, dy, t) => {
  const grow = smooth(0.0, 1.2, t);
  const r = Math.hypot(dx * 1.25, dy);
  const ring = 0.5 - 0.5 * Math.cos(((r - t * 22) / 58) * Math.PI * 2);
  const lens = Math.exp(-Math.pow(dx / (70 + Math.max(0, r - 220) * 1.1), 2));
  const reach = smooth(225, 275, Math.abs(dy)) * (1 - smooth(250 + 380 * grow, 320 + 380 * grow, r));
  return Math.pow(ring, 0.6) * lens * reach * (0.85 + 0.15 * smooth(330, 390, r)) * (0.3 + 0.7 * grow) * 1.05;
};
// 4. tilted rings, one high one low
function disc(dx: number, dy: number, cx: number, cy: number, t: number, dir: number) {
  const r = Math.hypot(dx - cx, (dy - cy) * 3.0);
  const line = Math.pow(0.5 + 0.5 * Math.cos(r / 14 - t * 2.2 * dir), 3);
  return (0.2 + 0.8 * line) * smooth(30, 110, r) * (1 - smooth(360, 540, r)) + 0.35 * Math.exp(-r / 60);
}
const F_RINGS: Field = (dx, dy, t) => {
  const g = smooth(0, 0.9, t);
  const v = disc(dx, dy, 40, 345, t, 1) + 0.9 * disc(dx, dy, -50, -350, t, -1);
  return Math.min(1, v) * g * smooth(205, 265, Math.abs(dy));
};
// 5. portal: a stadium with a crisp inner edge, bands radiating out
const F_PORTAL: Field = (dx, dy, t) => {
  const g = smooth(0, 0.8, t);
  const hw = 150 + (1 - g) * 120, hs = 150 + (1 - g) * 160;
  const d = Math.hypot(dx, Math.max(Math.abs(dy) - hs, 0)) - hw;
  if (d < 0) return 0;
  const crestY = -520 + ((t * 420) % 1200);
  const crest = Math.exp(-Math.pow((dy - crestY) / 120, 2));
  return Math.min(1, Math.exp(-d / (60 + 55 * crest)) * (0.75 + 0.3 * crest)) * g;
};
// 6. iso-glows top and bottom for the call to action
function glow(dx: number, dy: number, cx: number, cy: number, a: number, b: number, ph: number, t: number) {
  const bob = Math.sin((t / 2.6) * Math.PI * 2 + ph), k = 1 + 0.1 * bob;
  return blob(dx, dy + 28 * bob, cx, cy, a * k, b * k, 0.26);
}
const F_GLOWS: Field = (dx, dy, t) => {
  const g = smooth(0, 1.0, t);
  const v =
    glow(dx, dy, -150, -320, 160, 110, 0, t) + 0.8 * glow(dx, dy, 170, -370, 110, 80, 2.1, t) +
    glow(dx, dy, 150, 320, 170, 120, 3.4, t) + 0.8 * glow(dx, dy, -170, 380, 110, 76, 5.0, t);
  return Math.min(1, v * 1.05) * g * smooth(185, 255, Math.abs(dy));
};

const DISPLAY = "Anybody", TEXT = "Figtree";
const CX = W / 2, CY = H / 2;
type FontOpts = { family?: string; weight?: number; stretch?: CanvasFontStretch };
type Scene = { bands: [Field, string]; draw: (u: number) => void };

/** Binds the six scenes to one canvas. */
export function createStory(cv: HTMLCanvasElement) {
  const ctx = cv.getContext("2d")!;

  // ---------- band renderer: small field, upscaled and blurred ----------
  const FW = 176, FH = Math.round(H / 2.5), K = W / FW;
  const field = document.createElement("canvas");
  field.width = FW;
  field.height = FH;
  const fctx = field.getContext("2d")!;
  const fimg = fctx.createImageData(FW, FH);
  const big = document.createElement("canvas");
  big.width = PX_W;
  big.height = PX_H;
  const bctx = big.getContext("2d")!;
  function drawBands(fn: Field, cw: string, t: number, xOff: number) {
    const table = lut(cw), d = fimg.data, breathe = 1 + 0.04 * Math.sin(t * 1.9);
    for (let y = 0, i = 0; y < FH; y++) {
      const dy = (y - FH / 2) * K;
      for (let x = 0; x < FW; x++, i += 4) {
        const v = fn((x - FW / 2) * K, dy, t) * breathe;
        const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
        d[i] = table[k];
        d[i + 1] = table[k + 1];
        d[i + 2] = table[k + 2];
        d[i + 3] = 255;
      }
    }
    fctx.putImageData(fimg, 0, 0);
    bctx.save();
    bctx.fillStyle = GROUND;
    bctx.fillRect(0, 0, PX_W, PX_H);
    bctx.filter = "blur(13px)";
    bctx.imageSmoothingQuality = "high";
    bctx.drawImage(field, -40, -40, PX_W + 80, PX_H + 80);
    bctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(big, xOff, 0);
  }

  // ---------- crisp square covers for the list ----------
  function coverArt(seed: number, cw: string) {
    const SZ = 160, c = document.createElement("canvas");
    c.width = c.height = SZ;
    const x2 = c.getContext("2d")!, img = x2.createImageData(SZ, SZ), table = lut(cw);
    const bl = [0, 1, 2].map((i) => ({
      x: hash(seed + i * 7) * SZ,
      y: hash(seed + i * 13 + 3) * SZ,
      a: ((30 + hash(seed + i * 17 + 5) * 50) * SZ) / 120,
      b: ((22 + hash(seed + i * 19 + 9) * 36) * SZ) / 120,
      th: hash(seed + i * 23) * Math.PI,
    }));
    for (let y = 0, i = 0; y < SZ; y++)
      for (let x = 0; x < SZ; x++, i += 4) {
        let v = 0;
        for (const b of bl) {
          const X = x - b.x, Y = y - b.y, cc = Math.cos(b.th), ss = Math.sin(b.th);
          const u = X * cc + Y * ss, w = -X * ss + Y * cc;
          v += Math.exp(-(u * u) / (b.a * b.a) - (w * w) / (b.b * b.b));
        }
        const g = (hash(x * 12.9898 + y * 78.233 + seed) - 0.5) * 0.07;
        const k = (clamp(Math.min(1, v * 0.95) + g) * 255) | 0;
        img.data[i] = table[k * 3];
        img.data[i + 1] = table[k * 3 + 1];
        img.data[i + 2] = table[k * 3 + 2];
        img.data[i + 3] = 255;
      }
    x2.putImageData(img, 0, 0);
    return c;
  }
  const COVERS = [11, 47, 83, 129].map((s, i) => coverArt(s, ["cw2", "cw1", "cw3", "cw2"][i]));

  // ---------- grain: monochrome, stepped 12x a second, never tweened ----------
  const GR = 384;
  const grains = [0, 1, 2].map((n) => {
    const c = document.createElement("canvas");
    c.width = c.height = GR;
    const g = c.getContext("2d")!, im = g.createImageData(GR, GR);
    let s = 1234 + n * 999;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < im.data.length; i += 4) {
      const v = (70 + rnd() * 120) | 0;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return ctx.createPattern(c, "repeat")!;
  });
  function drawGrain(t: number) {
    const step = Math.floor(t * 12), p = grains[step % 3];
    p.setTransform(new DOMMatrix().translate((hash(step) * GR) | 0, (hash(step + 50) * GR) | 0));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = p;
    ctx.fillRect(0, 0, PX_W, PX_H);
    ctx.restore();
  }

  // ---------- type ----------
  function setFont(size: number, { family = DISPLAY, weight = 800, stretch = "extra-expanded" }: FontOpts = {}) {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fontStretch = family === DISPLAY ? stretch : "normal";
    ctx.letterSpacing = family === DISPLAY ? `${-0.01 * size}px` : "0px";
  }
  // biggest size (≤ max) at which every line fits maxW
  function fit(lines: string[], maxW: number, max: number, opts?: FontOpts) {
    setFont(100, opts);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
    return Math.min(max, (100 * maxW) / w);
  }
  function text(str: string, x: number, y: number, size: number, color: string, { align = "center", alpha = 1, ...opts }: FontOpts & { align?: CanvasTextAlign; alpha?: number } = {}) {
    if (alpha <= 0) return;
    setFont(size, opts);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(str, x, y);
    ctx.globalAlpha = 1;
  }

  function lockup(u: number, color: string, y: number, { stroke = null as string | null, skew = 0 } = {}) {
    const l1 = "CBI ACADEMIC", l2 = "WRAPPED 2026";
    const s2 = fit([l2], 384, 60, { weight: 900 });
    const s1 = fit([l1], 384, 60, { weight: 900 }) * 0.74;
    const rows: [string, number, number, number][] = [[l1, s1, y, 0.15], [l2, s2, y + s1 * 0.95 + s2 * 0.88, 0.27]];
    for (const [str, sz, yy, st] of rows) {
      const r = rise(u, st);
      ctx.save();
      ctx.translate(CX, yy + r.dy);
      ctx.transform(1, 0, skew, 1, 0, 0);
      if (stroke) text(str, 3, 3, sz, stroke, { weight: 900, alpha: r.a });
      text(str, 0, 0, sz, color, { weight: 900, alpha: r.a });
      ctx.restore();
    }
    return rows[1][2];
  }

  // ---------- scenes ----------
  function sceneTitle(u: number) {
    const bottom = lockup(u, "#161616", CY - 30, { stroke: "#EAC775", skew: -0.18 });
    const r = rise(u, 0.85, 30);
    text("1ST SEMESTER EDITION", CX, bottom + 40 + r.dy, 13, "#161616", { family: TEXT, weight: 800, alpha: r.a });
  }

  function sceneWrap(u: number) {
    const ink = INK.lavender, lines = ["1st Semester", "is a wrap."];
    const sz = fit(lines, 392, 54, { weight: 900 });
    lines.forEach((l, i) => {
      const r = rise(u, 0.1 + i * 0.1);
      text(l, 24, 150 + i * sz * 1.02 + r.dy, sz, ink, { align: "left", weight: 900, alpha: r.a });
    });
    const y0 = 150 + sz * 1.02 + 46;
    const a1 = rise(u, 0.85, 30), a2 = rise(u, 1.25, 30);
    text("And you know what that means.", 24, y0 + a1.dy, 17, ink, { align: "left", family: TEXT, weight: 600, alpha: a1.a });
    text("Time to unwrap your first semester", 24, y0 + 26 + a2.dy, 17, ink, { align: "left", family: TEXT, weight: 600, alpha: a2.a });
    text("for 2026-2027.", 24, y0 + 52 + a2.dy, 17, ink, { align: "left", family: TEXT, weight: 600, alpha: a2.a });
  }

  function sceneList(u: number) {
    const ink = INK.lime;
    const rows = [
      ["Late-night study sessions", "Most played after midnight"],
      ["Deadline marathons", "On repeat, every single week"],
      ["Academic comebacks", "The plot twist nobody saw coming"],
      ["Well-deserved wins", "The encore you earned"],
    ];
    const h = rise(u, 0.1);
    const hs = fit(["Your top semester"], 392, 26, { weight: 900 });
    text("Your top semester", CX, CY - 188 + h.dy, hs, ink, { weight: 900, alpha: h.a });
    text("moments", CX, CY - 188 + hs * 1.1 + h.dy, hs, ink, { weight: 900, alpha: h.a });
    const ts = fit(rows.map((r) => r[0]), 392 - 24 - 30 - 64, 17, { weight: 800 });
    rows.forEach(([title, sub], i) => {
      const st = 0.45 + i * 0.13, y = CY - 95 + i * 72, r = rise(u, st);
      const sp = spring(u, st, 11, 6), cs = 56 * (0.55 + 0.45 * sp);
      if (u > st) {
        ctx.save();
        ctx.globalAlpha = clamp((u - st) / 0.2);
        ctx.translate(24 + 30 + 28, y + 28);
        ctx.rotate((1 - sp) * -0.25);
        ctx.drawImage(COVERS[i], -cs / 2, -cs / 2, cs, cs);
        ctx.restore();
      }
      text(String(i + 1), 24, y + 37 + r.dy, 24, ink, { align: "left", weight: 900, alpha: r.a });
      text(title, 24 + 30 + 56 + 14, y + 25 + r.dy, ts, ink, { align: "left", weight: 800, alpha: r.a });
      text(sub, 24 + 30 + 56 + 14, y + 46 + r.dy, 13, ink, { align: "left", family: TEXT, weight: 600, alpha: r.a });
    });
  }

  function sceneEffort(u: number) {
    const ink = INK.coral;
    const l1 = ["Every effort", "counts."], l2 = ["Every achievement", "makes the charts."];
    const s1 = fit(l1, 380, 46, { weight: 900 }), s2 = fit(l2, 392, 30, { weight: 800 });
    let y = CY - 120;
    l1.forEach((l, i) => {
      const r = rise(u, 0.1 + i * 0.1);
      text(l, CX, y + r.dy, s1, ink, { weight: 900, alpha: r.a });
      y += s1 * 1.05;
    });
    y += 18;
    l2.forEach((l, i) => {
      const r = rise(u, 0.55 + i * 0.1);
      text(l, CX, y + r.dy, s2, ink, { weight: 800, alpha: r.a });
      y += s2 * 1.12;
    });
    const a = rise(u, 1.25, 30);
    text("Even your academic survival", CX, y + 26 + a.dy, 16, ink, { family: TEXT, weight: 600, alpha: a.a });
    text("gets a standing ovation.", CX, y + 48 + a.dy, 16, ink, { family: TEXT, weight: 600, alpha: a.a });
  }

  function sceneYou(u: number) {
    const ink = INK.mint;
    const r1 = rise(u, 0.08);
    text("This one is", CX, CY - 92 + r1.dy, 22, ink, { weight: 800, alpha: r1.a });
    text("all about", CX, CY - 64 + r1.dy, 22, ink, { weight: 800, alpha: r1.a });
    const sz = fit(["YOU"], 270, 120, { weight: 900 });
    const r2 = rise(u, 0.25, 70);
    text("YOU", CX, CY + sz * 0.38 + 10 + r2.dy, sz, ink, { weight: 900, alpha: r2.a });
    const a = rise(u, 0.9, 30);
    text("Yes, you. The one with 14 tabs open.", CX, CY + sz * 0.38 + 56 + a.dy, 15, ink, { family: TEXT, weight: 600, alpha: a.a });
  }

  function sceneCTA(u: number) {
    const ink = INK.lavender;
    const h = rise(u, 0.05, 30);
    text("Be part of", CX, CY - 120 + h.dy, 17, ink, { family: TEXT, weight: 700, alpha: h.a });
    const bottom = lockup(u, ink, CY - 72);
    const a = rise(u, 0.55, 30);
    text("Fill out the Acad Achievers Pub", CX, bottom + 42 + a.dy, 17, ink, { family: TEXT, weight: 700, alpha: a.a });
    text("forms below.", CX, bottom + 64 + a.dy, 17, ink, { family: TEXT, weight: 700, alpha: a.a });
    // the deadline pill is an object: it springs in
    const st = 0.85, sp = spring(u, st, 10, 5);
    if (u > st) {
      const label = "UNTIL DECEMBER 23";
      setFont(15, { weight: 900 });
      const tw = ctx.measureText(label).width;
      const pw = tw + 44, ph = 48, py = bottom + 118;
      ctx.save();
      ctx.translate(CX, py);
      ctx.scale(sp, sp);
      ctx.rotate((1 - sp) * 0.2);
      ctx.globalAlpha = clamp((u - st) / 0.15);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2);
      ctx.fill();
      text(label, 0, 5.5, 15, "#1C1C1C", { weight: 900, alpha: clamp((u - st) / 0.15) });
      ctx.restore();
    }
  }

  const scenes: Scene[] = [
    { bands: [F_TITLE, "cw1"], draw: sceneTitle },
    { bands: [F_FINGERS, "cw1"], draw: sceneWrap },
    { bands: [F_ARCS, "cw2"], draw: sceneList },
    { bands: [F_RINGS, "cw3"], draw: sceneEffort },
    { bands: [F_PORTAL, "cw2"], draw: sceneYou },
    { bands: [F_GLOWS, "cw1"], draw: sceneCTA },
  ];

  /** Draws the given scenes side by side (x in canvas px), then the grain over everything. */
  function render(frames: { i: number; u: number; x: number }[], clock: number) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = GROUND;
    ctx.fillRect(0, 0, PX_W, PX_H);
    for (const { i, u, x } of frames) {
      const s = scenes[i];
      drawBands(s.bands[0], s.bands[1], u + (i === 0 ? 0.6 : 0), x); // title opens already moving
      ctx.setTransform(S, 0, 0, S, x, 0);
      s.draw(u);
    }
    drawGrain(clock);
  }

  return { render };
}

/** Resolves once the display and text faces are ready, so the first frame measures text right. */
export async function loadStoryFonts() {
  await document.fonts.ready;
  await Promise.all(
    [600, 700, 800, 900].flatMap((w) => [document.fonts.load(`${w} 20px ${DISPLAY}`), document.fonts.load(`${w} 20px ${TEXT}`)]),
  );
  await document.fonts.load(`extra-expanded 900 20px ${DISPLAY}`);
}
