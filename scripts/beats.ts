/**
 * Finds the beats of every background track and saves them to src/beats.json,
 * which the slides' background art pulses to. Runs with `npm run build`, or
 * on its own: npm run beats
 *
 * Covers the shared slide music and every student's slideSongs. The student's
 * own song (song and closing slides) is left out: those slides have their own
 * animation. Tracks already in beats.json are only redone when the file changed,
 * so ffmpeg is needed only on the machine where a track was added.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SLIDE_MUSIC } from "../src/brand";

export const RATE = 11025;
const WIN = 1024,
  HOP = 128;
const FPS = RATE / HOP;
/** From the start of a frame to the sound it reports, in samples. Measured on clicks at known times (check-beats.ts). */
const DELAY = WIN / 2 + 0.03 * RATE;
/** Slowest and fastest tempo considered. At most 3 pulses a second, the safe limit for flashing. */
const MIN_BPM = 60,
  MAX_BPM = 180;

/** In-place radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    for (let k = 0; k < len / 2; k++) {
      const c = Math.cos((-2 * Math.PI * k) / len),
        s = Math.sin((-2 * Math.PI * k) / len);
      for (let i = k; i < n; i += len) {
        const j = i + len / 2;
        const x = re[j] * c - im[j] * s,
          y = re[j] * s + im[j] * c;
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
  }
}

/** How much new sound starts in each frame (spectral flux), with its local average removed. */
function onsets(pcm: Float32Array): Float64Array {
  const frames = Math.max(0, Math.floor((pcm.length - WIN) / HOP) + 1);
  const flux = new Float64Array(frames);
  let prev = new Float64Array(WIN / 2);
  for (let f = 0; f < frames; f++) {
    const re = new Float64Array(WIN),
      im = new Float64Array(WIN);
    for (let i = 0; i < WIN; i++) re[i] = pcm[f * HOP + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WIN));
    fft(re, im);
    const mag = new Float64Array(WIN / 2);
    for (let i = 1; i < WIN / 2; i++) {
      mag[i] = Math.log1p(10 * Math.hypot(re[i], im[i]));
      if (f) flux[f] += Math.max(0, mag[i] - prev[i]);
    }
    prev = mag;
  }
  const half = Math.round(FPS / 2);
  const sums = new Float64Array(frames + 1);
  flux.forEach((v, i) => (sums[i + 1] = sums[i] + v));
  const out = flux.map((v, i) => {
    const a = Math.max(0, i - half),
      b = Math.min(frames, i + half);
    return Math.max(0, v - (sums[b] - sums[a]) / (b - a));
  });
  const rms = Math.sqrt(out.reduce((s, v) => s + v * v, 0) / (frames || 1)) || 1;
  return out.map((v) => v / rms);
}

/**
 * Tempo (autocorrelation, leaning towards 120 BPM so it doesn't settle on half or
 * double time), then the run of beats that best lands on onsets while keeping that
 * tempo (Ellis 2007). Beat times rather than one BPM, so live recordings stay in sync.
 */
export function detectBeats(pcm: Float32Array): { bpm: number; beats: number[] } {
  const env = onsets(pcm);
  let period = 0,
    best = 0;
  for (let lag = Math.ceil((FPS * 60) / MAX_BPM); lag <= (FPS * 60) / MIN_BPM; lag++) {
    let sum = 0;
    // Neighbouring frames count too: a beat rarely falls exactly on a frame.
    for (let i = lag + 1; i < env.length; i++) sum += env[i] * (env[i - lag] + 0.5 * (env[i - lag - 1] + env[i - lag + 1]));
    const score = (sum / env.length) * Math.exp(-0.5 * Math.log2((FPS * 60) / lag / 120) ** 2);
    if (score > best) [best, period] = [score, lag];
  }
  if (!period) return { bpm: 0, beats: [] }; // silence, or too short

  const score = new Float64Array(env.length);
  const from = new Int32Array(env.length).fill(-1);
  for (let i = 0; i < env.length; i++) {
    let top = 0;
    for (let j = Math.max(0, i - 2 * period); j <= i - Math.round(period / 2); j++) {
      const s = score[j] - 100 * Math.log((i - j) / period) ** 2;
      if (s > top) [top, from[i]] = [s, j];
    }
    score[i] = env[i] + top;
  }
  let at = Math.max(0, env.length - period);
  for (let i = at; i < env.length; i++) if (score[i] > score[at]) at = i;
  const beats: number[] = [];
  for (; at >= 0; at = from[at]) beats.unshift(Math.round(((at * HOP + DELAY) / RATE) * 100) / 100);
  const bpm = beats.length > 1 ? (60 * (beats.length - 1)) / (beats[beats.length - 1] - beats[0]) : 0;
  return { bpm: Math.round(bpm * 10) / 10, beats };
}

/** Mono samples of an audio file, or null when ffmpeg is not installed. */
function decode(path: string): Float32Array | null {
  for (const cmd of ["ffmpeg", "ffmpeg.exe"]) {
    // ffmpeg.exe: the Windows install, reachable from WSL. It needs the file's Windows path (piping the file in crawls).
    const input = cmd === "ffmpeg.exe" ? spawnSync("wslpath", ["-w", path], { encoding: "utf8" }).stdout?.trim() || path : path;
    const args = ["-nostdin", "-v", "error", "-i", input, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "pipe:1"];
    const run = spawnSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 2 ** 30, timeout: 60_000 });
    if ((run.error as NodeJS.ErrnoException | undefined)?.code === "ENOENT") continue;
    if (run.status !== 0) throw new Error(`ffmpeg could not read ${path}: ${run.error ?? run.stderr}`);
    return new Float32Array(new Uint8Array(run.stdout).buffer);
  }
  return null;
}

function main() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const out = join(root, "src/beats.json");
  type Entry = { hash: string; bpm: number; beats: number[] };
  const known: Record<string, Entry> = JSON.parse(readFileSync(out, "utf8"));

  const tracks = new Set<string>(Object.values(SLIDE_MUSIC));
  const dir = join(root, "public/data");
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
    const songs = JSON.parse(readFileSync(join(dir, name), "utf8")).slideSongs;
    if (Array.isArray(songs)) songs.forEach((s) => typeof s?.audio === "string" && tracks.add(s.audio));
  }

  const result: Record<string, Entry> = {};
  for (const track of [...tracks].sort()) {
    const path = join(root, "public", track);
    if (!existsSync(path)) continue; // `npm run validate` reports missing files
    const file = readFileSync(path);
    const hash = createHash("sha1").update(file).digest("hex").slice(0, 12);
    if (known[track]?.hash === hash) {
      result[track] = known[track];
      continue;
    }
    const pcm = decode(path);
    if (!pcm) {
      console.warn(`! ${track}: ffmpeg is not installed, so its slides won't pulse to the beat. Install it and run: npm run beats`);
      continue;
    }
    result[track] = { hash, ...detectBeats(pcm) };
    console.log(`${track}: ${result[track].bpm} BPM, ${result[track].beats.length} beats`);
  }
  const lines = Object.entries(result).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  writeFileSync(out, `{\n${lines.join(",\n")}\n}\n`);
  console.log(`beats ok (${lines.length} tracks)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
