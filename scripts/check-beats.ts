/** Self-check for beat detection: npx tsx scripts/check-beats.ts */
import assert from "node:assert/strict";
import { RATE, detectBeats } from "./beats";
import { beatPulse } from "../src/utils/beat";

for (const bpm of [80, 100, 128, 150]) {
  // 20 s of decaying clicks, the first at 0.3 s.
  const step = 60 / bpm;
  const pcm = new Float32Array(RATE * 20).map((_, i) => {
    const t = i / RATE - 0.3;
    return t < 0 ? 0 : Math.sin(t * 2 * Math.PI * 440) * Math.exp(-(t % step) * 40);
  });
  const found = detectBeats(pcm);
  assert.ok(Math.abs(found.bpm - bpm) < 1, `${bpm} BPM read as ${found.bpm}`);
  for (const b of found.beats.slice(1, -1)) {
    const off = (b - 0.3) / step;
    assert.ok(Math.abs(off - Math.round(off)) * step < 0.025, `${bpm} BPM: beat at ${b}s is off the click`);
  }
}
assert.deepEqual(detectBeats(new Float32Array(RATE * 5)).beats, []);

assert.equal(beatPulse([], 1), 0);
assert.equal(beatPulse([1, 2], 0.5), 0);
assert.equal(beatPulse([1, 2], 2), 1);
assert.ok(beatPulse([1, 2], 1.9) < 0.05);
console.log("beats ok");
