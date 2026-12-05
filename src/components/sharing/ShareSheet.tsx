import { useEffect, useRef } from "react";
import { Copy, Download, Link2, X } from "lucide-react";

interface Props {
  previewUrl: string;
  filename: string;
  shareUrl: string;
  canCopyImage: boolean;
  onDownload: () => void;
  onCopyImage: () => void;
  onCopyLink: () => void;
  onClose: () => void;
}

/** Fallback share dialog for browsers without native file sharing. */
export function ShareSheet({ previewUrl, filename, shareUrl, canCopyImage, onDownload, onCopyImage, onCopyLink, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div className="sheet-backdrop" data-ui onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Share this slide" onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type="button" className="sheet__close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <img className="sheet__preview" src={previewUrl} alt="Preview of the slide image" />
        <div className="sheet__actions">
          <button type="button" className="btn btn--primary" onClick={onDownload}>
            Download PNG
            <span className="btn__well">
              <Download size={17} aria-hidden="true" />
            </span>
          </button>
          {canCopyImage && (
            <button type="button" className="btn btn--ghost" onClick={onCopyImage}>
              <Copy size={18} aria-hidden="true" /> Copy image
            </button>
          )}
          <button type="button" className="btn btn--ghost" onClick={onCopyLink}>
            <Link2 size={18} aria-hidden="true" /> Copy link
          </button>
        </div>
        <label className="sheet__link">
          <span>Your Wrapped link</span>
          <input readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} />
        </label>
        <p className="sheet__file">{filename}</p>
      </div>
    </div>
  );
}
