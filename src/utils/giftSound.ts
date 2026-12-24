/** Peak level of the whoosh, against slide music at 0.6. */
const LEVEL = 0.35;
/** Seconds: covers the lid lifting and the item settling on the box. */
const LENGTH = 1.4;

/** Schedules one airy whoosh: muffled noise that opens up a little, then drifts away. */
export function scheduleGiftSound(ctx: BaseAudioContext) {
  const t0 = ctx.currentTime;
  const peak = t0 + LENGTH * 0.4;
  const end = t0 + LENGTH;

  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * LENGTH), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  // Low-pass, not band-pass: soft air with no whistling pitch to it.
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 0;
  filter.frequency.setValueAtTime(250, t0);
  filter.frequency.exponentialRampToValueAtTime(1100, peak);
  filter.frequency.exponentialRampToValueAtTime(250, end);

  // Eases towards each level, so the swell and the longer fade have no corners.
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.setTargetAtTime(LEVEL, t0, LENGTH * 0.15);
  gain.gain.setTargetAtTime(0, peak, LENGTH * 0.12);

  noise.connect(filter).connect(gain).connect(ctx.destination);
  noise.start(t0);
  return noise;
}

/** Plays the whoosh. Call it from a tap or key press, or browsers block it. Returns a function that stops it. */
export function playGiftSound(): () => void {
  if (typeof AudioContext === "undefined") return () => {};
  const ctx = new AudioContext();
  const stop = () => {
    if (ctx.state !== "closed") void ctx.close();
  };
  scheduleGiftSound(ctx).onended = stop;
  return stop;
}
