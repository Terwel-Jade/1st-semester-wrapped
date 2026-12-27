/** Shorter side of a thumbnail in px: enough for a full-size tile (220) in a 1080 px wide export. */
const SIZE = 320;

const cache = new Map<string, Promise<string>>();

/**
 * Small copy of a photo (same shape), as a data URL. The moments grid repeats each
 * photo many times, and full-size originals would be too heavy for phones and
 * for exported images. Gives back `url` itself if the photo can't be read.
 */
export function thumbnail(url: string): Promise<string> {
  let made = cache.get(url);
  if (!made) {
    made = make(url).catch(() => {
      cache.delete(url); // try again next time
      return url;
    });
    cache.set(url, made);
  }
  return made;
}

/** Thumbnails for several photos, made one at a time so only one original is decoded at once. */
export async function thumbnails(urls: string[]): Promise<string[]> {
  const made: string[] = [];
  for (const url of urls) made.push(await thumbnail(url));
  return made;
}

async function make(url: string): Promise<string> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.referrerPolicy = "no-referrer";
  img.src = url;
  await img.decode();
  const canvas = document.createElement("canvas");
  const scale = SIZE / Math.min(img.naturalWidth, img.naturalHeight);
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}
