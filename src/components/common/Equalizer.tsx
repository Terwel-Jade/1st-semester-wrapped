import type { CSSProperties } from "react";

/**
 * Small bouncing-bars music icon, animated in CSS (.eq). Its own module, with
 * no framer-motion, so the landing page can use it without loading the
 * slide animation library.
 */
export function Equalizer({ bars = 4 }: { bars?: number }) {
  return (
    <span className="eq" aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} className="eq__bar" style={{ "--i": i } as CSSProperties} />
      ))}
    </span>
  );
}
