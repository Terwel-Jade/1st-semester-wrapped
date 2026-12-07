/**
 * Recolours a Lottie animation by brightness, like After Effects' Colorama.
 *
 * Walks the JSON and rewrites every colour it finds (shape fills "fl", strokes
 * "st", gradient fills "gf" and gradient strokes "gs", static or keyframed).
 * Each colour's luminance picks a place on a ramp that starts at black and
 * climbs through three colours, so blacks stay black and brighter parts take
 * the colours in turn. Gradients are resampled into several stops first, so a
 * plain white → black gradient becomes a multi-colour one.
 */

type RGB = [number, number, number];
type Json = any;

/** Gradient stops generated per gradient. More stops, smoother colour changes. */
const GRADIENT_STOPS = 9;

function parseHex(hex: string): RGB {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((x) => x + x).join("");
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** black → c1 → c2 → c3, evenly spaced along brightness 0–1. */
function makeRamp(colors: [string, string, string]): (l: number) => RGB {
  const stops: RGB[] = [[0, 0, 0], ...colors.map(parseHex)];
  return (l) => {
    const x = Math.min(1, Math.max(0, l)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(x));
    const f = x - i;
    const a = stops[i];
    const b = stops[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
}

/** Lottie colour values are 0–1, but a few exporters write 0–255. */
const scaleOf = (rgb: number[]) => (Math.max(rgb[0], rgb[1], rgb[2]) > 1 ? 255 : 1);

export function recolorLottie<T extends object>(data: T, colors: [string, string, string]): T {
  const ramp = makeRamp(colors);
  const root = JSON.parse(JSON.stringify(data)) as Json;

  /** [r, g, b, (a)] → recoloured copy. */
  const mapColor = (c: number[]): number[] => {
    const k = scaleOf(c);
    const [r, g, b] = ramp(luma(c[0] / k, c[1] / k, c[2] / k)).map((v) => v * k);
    return c.length > 3 ? [r, g, b, c[3]] : [r, g, b];
  };

  /** Colour property: static ({a:0, k:[r,g,b,a]}) or keyframed ({a:1, k:[{s,e},…]}). */
  const mapColorProp = (prop: Json) => {
    if (!prop || !Array.isArray(prop.k)) return;
    if (prop.a === 1) {
      for (const kf of prop.k) {
        if (Array.isArray(kf.s)) kf.s = mapColor(kf.s);
        if (Array.isArray(kf.e)) kf.e = mapColor(kf.e);
      }
    } else if (typeof prop.k[0] === "number") {
      prop.k = mapColor(prop.k);
    }
  };

  /** [pos,r,g,b, pos,r,g,b, …, (pos,alpha, …)] → GRADIENT_STOPS recoloured stops + original alpha stops. */
  const mapStops = (arr: number[], count: number): number[] => {
    const src: { p: number; c: number[] }[] = [];
    for (let i = 0; i < count; i++) src.push({ p: arr[i * 4], c: [arr[i * 4 + 1], arr[i * 4 + 2], arr[i * 4 + 3]] });
    const alphaStops = arr.slice(count * 4);
    if (src.length < 2) return arr;
    const at = (t: number): number[] => {
      if (t <= src[0].p) return src[0].c;
      for (let i = 1; i < src.length; i++) {
        if (t <= src[i].p) {
          const a = src[i - 1];
          const b = src[i];
          const f = b.p === a.p ? 0 : (t - a.p) / (b.p - a.p);
          return a.c.map((v, j) => v + (b.c[j] - v) * f);
        }
      }
      return src[src.length - 1].c;
    };
    const out: number[] = [];
    for (let i = 0; i < GRADIENT_STOPS; i++) {
      const t = i / (GRADIENT_STOPS - 1);
      out.push(t, ...mapColor(at(t)));
    }
    return [...out, ...alphaStops];
  };

  const mapGradient = (item: Json) => {
    const g = item.g;
    if (!g?.k) return;
    const count: number = g.p;
    if (g.k.a === 1) {
      for (const kf of g.k.k) {
        if (Array.isArray(kf.s)) kf.s = mapStops(kf.s, count);
        if (Array.isArray(kf.e)) kf.e = mapStops(kf.e, count);
      }
    } else if (Array.isArray(g.k.k)) {
      g.k.k = mapStops(g.k.k, count);
    }
    g.p = GRADIENT_STOPS;
  };

  const walk = (node: Json) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    if (node.ty === "fl" || node.ty === "st") mapColorProp(node.c);
    else if (node.ty === "gf" || node.ty === "gs") mapGradient(node);
    for (const key in node) walk(node[key]);
  };

  walk(root.layers);
  // Precomposed assets hold layers too.
  if (Array.isArray(root.assets)) walk(root.assets);
  return root;
}
