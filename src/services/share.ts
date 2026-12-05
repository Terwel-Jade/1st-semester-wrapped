/** Thin wrappers around Web Share, clipboard and download, with graceful fallbacks. */

const isAbort = (e: unknown) => (e as Error)?.name === "AbortError";

export type ImageShareResult = "shared" | "cancelled" | "unsupported";

/** Opens the native share sheet with the PNG attached, when the browser supports file sharing. */
export async function shareImageFile(
  blob: Blob,
  filename: string,
  info: { title: string; text: string },
): Promise<ImageShareResult> {
  const file = new File([blob], filename, { type: "image/png" });
  if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function" || !navigator.canShare({ files: [file] })) {
    return "unsupported";
  }
  try {
    await navigator.share({ files: [file], title: info.title, text: info.text });
    return "shared";
  } catch (e) {
    if (isAbort(e)) return "cancelled";
    throw e;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const canCopyImage = (): boolean =>
  typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function";

export async function copyImage(blob: Blob): Promise<void> {
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / non-secure contexts
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export type LinkShareResult = "shared" | "copied" | "cancelled" | "failed";

/** Native share sheet when available, otherwise copy the link to the clipboard. */
export async function shareLink(url: string, title: string, text: string): Promise<LinkShareResult> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (e) {
      if (isAbort(e)) return "cancelled";
      // fall through to clipboard
    }
  }
  return (await copyText(url)) ? "copied" : "failed";
}
