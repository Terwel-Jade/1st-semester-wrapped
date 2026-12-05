import type { CSSProperties } from "react";

/** Which acid colour a layer uses: dominant (hl), support (alt) or accent (alt2). */
type AcidColor = "hl" | "alt" | "alt2";

interface Pool {
  /** Centre as % of the container. Pools sit near edges so the text area stays calm. */
  x: number;
  y: number;
  /** Size in cqmin (container-relative, so it scales with the slide or export). */
  s: number;
  /** Width / height. */
  ar?: number;
  rot?: number;
  /** Start angle of the conic sweep, which shapes the light inside the pool. */
  from?: number;
  /** Colour order inside the pool; the first is the biggest blob. */
  order?: [AcidColor, AcidColor, AcidColor];
  /** Warm heat-haze variant on a deep base, for honors and achievement stories. */
  heat?: boolean;
  /** Seconds for one slow drift cycle (10–20s). */
  drift?: number;
}

interface Ring {
  x: number;
  y: number;
  s: number;
  c: AcidColor;
  rot: number;
  /** Full slow rotation (seconds); otherwise the ring sways gently. */
  spin?: number;
}

interface Composition {
  pools: Pool[];
  rings: Ring[];
}

/** Hand-placed compositions. Each slide picks one so slides feel distinct but related. */
const COMPOSITIONS: Record<string, Composition> = {
  // 0: opening: big pool off the top-right corner, two offset rings, small counter-pool
  0: {
    pools: [
      { x: 96, y: 4, s: 125, rot: -8, from: 210, drift: 16 },
      { x: -6, y: 104, s: 70, from: 40, order: ["alt2", "hl", "alt"], drift: 20 },
    ],
    rings: [
      { x: 84, y: 22, s: 74, c: "alt", rot: -14 },
      { x: 92, y: 15, s: 48, c: "alt2", rot: 12, spin: 30 },
    ],
  },
  // 1: standing: heat haze glowing behind the photo
  1: {
    pools: [{ x: 74, y: 14, s: 130, heat: true, drift: 18 }],
    rings: [{ x: 8, y: 94, s: 58, c: "hl", rot: -18, spin: 26 }],
  },
  // 2: profile
  2: {
    pools: [{ x: 104, y: 98, s: 130, from: 120, drift: 18 }],
    rings: [
      { x: 88, y: 9, s: 54, c: "alt", rot: -10, spin: 28 },
      { x: 95, y: 15, s: 34, c: "alt2", rot: 20 },
    ],
  },
  // 3: song
  3: {
    pools: [{ x: 100, y: 28, s: 110, from: 300, drift: 16 }],
    rings: [
      { x: 6, y: 90, s: 62, c: "alt", rot: -16, spin: 24 },
      { x: 13, y: 84, s: 40, c: "hl", rot: 8 },
    ],
  },
  // 4: achievements: glow stays at the corners, the list keeps the middle
  4: {
    pools: [
      { x: 104, y: -4, s: 100, from: 180, drift: 18 },
      { x: -8, y: 104, s: 60, order: ["alt", "alt2", "hl"], drift: 14 },
    ],
    rings: [{ x: 90, y: 8, s: 44, c: "alt2", rot: -12, spin: 30 }],
  },
  // 5: spare
  5: {
    pools: [{ x: -4, y: 0, s: 110, from: 60, drift: 18 }],
    rings: [{ x: 90, y: 92, s: 52, c: "alt", rot: 16, spin: 26 }],
  },
  // 6: fun fact: pool rising from the bottom edge
  6: {
    pools: [{ x: 50, y: 110, s: 140, from: 0, drift: 20 }],
    rings: [
      { x: 88, y: 12, s: 50, c: "alt", rot: 14, spin: 28 },
      { x: 80, y: 18, s: 30, c: "alt2", rot: -8 },
    ],
  },
  // 7: quote: the quote mark keeps the top-left; glow sits bottom-right
  7: {
    pools: [{ x: 104, y: 100, s: 120, from: 90, drift: 18 }],
    rings: [{ x: 92, y: 10, s: 46, c: "alt2", rot: -14, spin: 30 }],
  },
  // 8: closing: corner glows only; the halo lives inside the hero ("halo")
  8: {
    pools: [
      { x: 104, y: -2, s: 80, from: 240, drift: 20 },
      { x: -4, y: 104, s: 64, order: ["alt2", "alt", "hl"], drift: 16 },
    ],
    rings: [],
  },
  // Halo around a hero image, sized to its own container so it never reaches the text
  halo: {
    pools: [{ x: 50, y: 50, s: 100, from: 240, drift: 20 }],
    rings: [
      { x: 50, y: 50, s: 118, c: "alt", rot: -12, spin: 30 },
      { x: 54, y: 46, s: 90, c: "alt2", rot: 10 },
    ],
  },
  // Landing hero artwork
  landing: {
    pools: [{ x: 52, y: 50, s: 92, from: 210, drift: 18 }],
    rings: [
      { x: 50, y: 52, s: 96, c: "alt", rot: -14, spin: 30 },
      { x: 56, y: 46, s: 74, c: "alt2", rot: 8 },
      { x: 44, y: 58, s: 56, c: "hl", rot: -28, spin: 22 },
    ],
  },
  // Error page
  notfound: {
    pools: [{ x: 55, y: 55, s: 90, from: 120, drift: 18 }],
    rings: [{ x: 50, y: 50, s: 92, c: "alt", rot: -14, spin: 30 }],
  },
};

const DEFAULT_ORDER: [AcidColor, AcidColor, AcidColor] = ["hl", "alt", "alt2"];

/**
 * Acid-gradient background art: blurred, masked pools of liquid light,
 * orbital rings and a grain layer, all decorative. Sized in cq units, so it
 * needs a size container (the slide stage, or a wrapper on other pages).
 */
export function AcidField({ variant, className = "" }: { variant: number | "landing" | "notfound" | "halo"; className?: string }) {
  const comp = COMPOSITIONS[String(variant)] ?? COMPOSITIONS[String(Number(variant) % 9)] ?? COMPOSITIONS[0];
  return (
    <div className={`acid acid--${variant} ${className}`} aria-hidden="true">
      {comp.pools.map((p, i) => {
        const [c1, c2, c3] = p.order ?? DEFAULT_ORDER;
        const style = {
          left: `${p.x}%`,
          top: `${p.y}%`,
          width: `${p.s}cqmin`,
          aspectRatio: String(p.ar ?? 1),
          "--rot": `${p.rot ?? 0}deg`,
          "--from": `${p.from ?? 210}deg`,
          "--c1": `var(--${c1})`,
          "--c2": `var(--${c2})`,
          "--c3": `var(--${c3})`,
          "--dur": p.drift ? `${p.drift}s` : undefined,
          "--delay": `${i * 0.15}s`,
        } as CSSProperties;
        const cls = ["acid__pool", p.heat ? "acid__pool--heat" : "", p.drift ? "is-drifting" : ""].join(" ");
        return <span key={`p${i}`} className={cls} style={style} />;
      })}
      {comp.rings.map((r, i) => {
        const style = {
          left: `${r.x}%`,
          top: `${r.y}%`,
          width: `${r.s}cqmin`,
          "--rot": `${r.rot}deg`,
          "--rc": `var(--${r.c})`,
          "--fade": `${105 + i * 75}deg`,
          "--dur": r.spin ? `${r.spin}s` : undefined,
          "--delay": `${0.2 + i * 0.12}s`,
        } as CSSProperties;
        return <span key={`r${i}`} className={`acid__ring ${r.spin ? "is-spinning" : "is-swaying"}`} style={style} />;
      })}
      <span className="acid__grain" />
    </div>
  );
}
