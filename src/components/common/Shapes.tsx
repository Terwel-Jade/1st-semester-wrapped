import type { CSSProperties } from "react";

type ShapeType = "ring" | "disc" | "half" | "stripes" | "dots" | "cross" | "vinyl" | "slab";
type ShapeColor = "alt" | "alt2" | "hl" | "fg";

interface ShapeSpec {
  t: ShapeType;
  /** Position of the shape's centre as % of the stage. */
  x: number;
  y: number;
  /** Size in cqmin (container-relative, so it scales with the slide). */
  s: number;
  c: ShapeColor;
  rot?: number;
  /** Seconds for one drift cycle. Omit for a static shape. */
  drift?: number;
  spin?: boolean;
}

/** Hand-placed compositions. Each slide picks one so slides feel distinct but related. */
const VARIANTS: ShapeSpec[][] = [
  // 0: opening: big vinyl bleeding off the corner, ring, cross
  [
    { t: "vinyl", x: 88, y: 24, s: 78, c: "alt", spin: true },
    { t: "ring", x: 8, y: 78, s: 40, c: "alt2", drift: 9 },
    { t: "cross", x: 18, y: 20, s: 12, c: "hl", rot: 15, drift: 7 },
    { t: "dots", x: 30, y: 92, s: 40, c: "hl", rot: -8 },
  ],
  // 1: minutes: half circles and stripes
  [
    { t: "half", x: 92, y: 90, s: 70, c: "alt", rot: 0 },
    { t: "stripes", x: 6, y: 14, s: 34, c: "alt2", rot: -12 },
    { t: "disc", x: 84, y: 14, s: 14, c: "hl", drift: 6 },
  ],
  // 2: artist: slab and ring
  [
    { t: "slab", x: 12, y: 60, s: 56, c: "alt", rot: -8 },
    { t: "ring", x: 92, y: 18, s: 36, c: "hl", drift: 10 },
    { t: "dots", x: 88, y: 86, s: 34, c: "alt2" },
  ],
  // 3: songs: vinyl, cross
  [
    { t: "vinyl", x: 6, y: 92, s: 62, c: "alt", spin: true },
    { t: "cross", x: 90, y: 12, s: 14, c: "alt2", rot: 20, drift: 8 },
    { t: "disc", x: 92, y: 90, s: 11, c: "hl", drift: 5 },
  ],
  // 4: genres: stripes block, half
  [
    { t: "stripes", x: 90, y: 10, s: 40, c: "alt", rot: 12 },
    { t: "half", x: 4, y: 96, s: 46, c: "alt2", rot: 180 },
  ],
  // 5: albums
  [
    { t: "ring", x: 6, y: 12, s: 46, c: "alt", drift: 11 },
    { t: "dots", x: 92, y: 92, s: 44, c: "hl" },
    { t: "cross", x: 94, y: 36, s: 10, c: "alt2", rot: 30 },
  ],
  // 6: facts: big disc and stripes
  [
    { t: "disc", x: 90, y: 88, s: 60, c: "alt", drift: 12 },
    { t: "stripes", x: 8, y: 10, s: 30, c: "alt2", rot: 8 },
    { t: "cross", x: 80, y: 12, s: 10, c: "hl", rot: 10, drift: 6 },
  ],
  // 7: messages
  [
    { t: "half", x: 10, y: 8, s: 52, c: "alt", rot: 180 },
    { t: "ring", x: 92, y: 90, s: 32, c: "alt2", drift: 9 },
    { t: "dots", x: 88, y: 20, s: 28, c: "hl" },
  ],
  // 8: closing
  [
    { t: "vinyl", x: 50, y: 100, s: 96, c: "alt", spin: true },
    { t: "ring", x: 94, y: 62, s: 26, c: "alt2", drift: 9 },
    { t: "cross", x: 90, y: 16, s: 12, c: "hl", rot: 12, drift: 7 },
  ],
];

export const SHAPE_VARIANT_COUNT = VARIANTS.length;

export function Shapes({ variant }: { variant: number }) {
  const specs = VARIANTS[variant % VARIANTS.length];
  return (
    <div className="shapes" aria-hidden="true">
      {specs.map((s, i) => {
        const style = {
          left: `${s.x}%`,
          top: `${s.y}%`,
          width: `${s.s}cqmin`,
          height: `${s.s}cqmin`,
          "--rot": `${s.rot ?? 0}deg`,
          "--sc": `var(--${s.c})`,
          "--drift": s.drift ? `${s.drift}s` : undefined,
          "--delay": `${i * 0.12}s`,
        } as CSSProperties;
        const cls = ["shape", `shape--${s.t}`, s.drift ? "is-drifting" : "", s.spin ? "is-spinning" : ""].join(" ");
        return <span key={i} className={cls} style={style} />;
      })}
    </div>
  );
}
