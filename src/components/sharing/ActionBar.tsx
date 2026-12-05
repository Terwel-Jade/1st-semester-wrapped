import { Download, Link2, Loader2, Share2 } from "lucide-react";

interface Props {
  busy: "share" | "save" | null;
  onShareSlide: () => void;
  onSaveSlide: () => void;
  onShareWrapped: () => void;
}

/** Per-slide share/save plus "share the whole Wrapped". Lives outside the slide, so it is never captured. */
export function ActionBar({ busy, onShareSlide, onSaveSlide, onShareWrapped }: Props) {
  return (
    <div className="actions" data-ui>
      <button type="button" className="icon-btn" onClick={onShareSlide} disabled={busy !== null} aria-label="Share this slide as an image" title="Share this slide">
        {busy === "share" ? <Loader2 size={20} className="spin" aria-hidden="true" /> : <Share2 size={20} aria-hidden="true" />}
      </button>
      <button type="button" className="icon-btn" onClick={onSaveSlide} disabled={busy !== null} aria-label="Download this slide as a PNG" title="Download this slide">
        {busy === "save" ? <Loader2 size={20} className="spin" aria-hidden="true" /> : <Download size={20} aria-hidden="true" />}
      </button>
      <button type="button" className="icon-btn icon-btn--wide" onClick={onShareWrapped} aria-label="Share your whole Wrapped link" title="Share your Wrapped">
        <Link2 size={20} aria-hidden="true" />
        <span className="icon-btn__label">Share Wrapped</span>
      </button>
    </div>
  );
}
