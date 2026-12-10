/**
 * Renders the closing slide's trading card, front and back, as transparent
 * PNGs for every student in public/data/people.json.
 *
 *   npm run cards                   every student
 *   npm run cards -- migs jana      only these slugs
 *   npm run cards -- --scale 4      sharper images (default 3x the card's on-screen size)
 *   npm run cards -- --out exports  another output folder (default cards/)
 *
 * Writes <out>/<slug>-front.png (the sealed card, as it first appears) and
 * <out>/<slug>-back.png (the revealed, holographic summary side).
 *
 * The first run needs a browser: npx playwright install chromium
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createServer } from "vite";
import { chromium, type Page } from "playwright";

const root = resolve(process.cwd());

// ---- Arguments ----
const args = process.argv.slice(2);
const option = (name: string) => {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const value = args[i + 1];
  args.splice(i, 2);
  return value;
};
const scale = Number(option("--scale") ?? 3);
const outDir = resolve(root, option("--out") ?? "cards");
if (!Number.isFinite(scale) || scale <= 0) throw new Error("--scale must be a positive number");

const people = (JSON.parse(readFileSync(join(root, "public", "data", "people.json"), "utf8")).people ?? []) as { slug: string }[];
const slugs = args.length ? args : people.map((p) => p.slug);
if (!slugs.length) throw new Error("No students found in public/data/people.json");

/** Hides everything but the card (hidden elements paint nothing) and stops all motion. */
const ISOLATE = `
  *, *::before, *::after { animation: none !important; transition: none !important; }
  html, body { background: transparent !important; }
  body { visibility: hidden !important; }
  .tc-flip { visibility: visible !important; }
  .tc { transform: none !important; }
  /* The heading changes length after the reveal, which would resize the card: take it
     (and the buttons) out of the layout so both sides come out the same size. */
  .finale__head, .finale__foot { display: none !important; }
`;
/** Room around the card for its drop shadow, in CSS pixels. */
const PAD = 16;

async function settle(page: Page) {
  // A string, not a function: tsx would add helpers to a function that do not exist in the page.
  await page.evaluate(`(async () => {
    await document.fonts.ready;
    const pending = [...document.querySelectorAll(".tc img")].filter((img) => !img.complete);
    await Promise.all(pending.map((img) => new Promise((done) => {
      img.addEventListener("load", done);
      img.addEventListener("error", done);
    })));
  })()`);
  // The card's text is sized after fonts load (Fit in ClosingSlide.tsx); give it a frame or two.
  await page.waitForTimeout(400);
}

async function shoot(page: Page, file: string) {
  const box = await page.locator(".tc-flip").boundingBox();
  if (!box) throw new Error("card not on screen");
  await page.screenshot({
    path: file,
    omitBackground: true,
    clip: { x: box.x - PAD, y: box.y - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 },
  });
}

const server = await createServer({ root, logLevel: "error", server: { port: 0, open: false } });
await server.listen();
const base = server.resolvedUrls?.local[0];
if (!base) throw new Error("Could not start the Vite server");

const browser = await chromium.launch();
mkdirSync(outDir, { recursive: true });
let failed = 0;

try {
  for (const slug of slugs) {
    // Reduced motion: the card is placed without its launch, and a tap reveals it without the spin.
    const context = await browser.newContext({ viewport: { width: 430, height: 880 }, deviceScaleFactor: scale, reducedMotion: "reduce" });
    const page = await context.newPage();
    try {
      await page.goto(`${base}?person=${encodeURIComponent(slug)}`);
      await page.locator(".viewport").waitFor({ timeout: 20000 });
      await page.keyboard.press("End");
      await page.locator(".tc-flip").waitFor();
      await page.addStyleTag({ content: ISOLATE });

      await settle(page);
      await shoot(page, join(outDir, `${slug}-front.png`));

      await page.locator(".tc-flip").click();
      await page.locator(".tc.holo").waitFor();
      await settle(page);
      await shoot(page, join(outDir, `${slug}-back.png`));

      console.log(`  ✓ ${slug}`);
    } catch (e) {
      failed++;
      console.error(`  ✗ ${slug}: ${(e as Error).message.split("\n")[0]}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}

console.log(`\nCards for ${slugs.length - failed} of ${slugs.length} students in ${outDir}`);
if (failed) process.exit(1);
