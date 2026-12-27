/** Strength of the beat at `time` (seconds): 1 as a beat lands, fading to about 0 before the next. `beats` is in ascending order. */
export function beatPulse(beats: readonly number[], time: number): number {
  let lo = 0,
    hi = beats.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (beats[mid] <= time) lo = mid + 1;
    else hi = mid;
  }
  return lo ? Math.exp(-5 * (time - beats[lo - 1])) : 0;
}
