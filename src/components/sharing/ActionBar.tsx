import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Download, Link2, Loader2, MoreVertical, Share2, Volume2, VolumeX } from "lucide-react";

interface Props {
  busy: "share" | "save" | null;
  onShareSlide: () => void;
  onSaveSlide: () => void;
  onShareWrapped: () => void;
  /** Present while the semester song can play: adds a mute toggle. */
  music?: { muted: boolean; onToggle: () => void };
}

/**
 * Per-slide share/save plus "share the whole Wrapped", folded into a three-dot
 * menu. Lives outside the slide, so it is never captured.
 */
export function ActionBar({ busy, onShareSlide, onSaveSlide, onShareWrapped, music }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role^=menuitem]:not(:disabled)") ?? []);

  // Focus the first item on open; close on outside press.
  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const pick = (action: () => void) => {
    close(true);
    action();
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    let target: HTMLButtonElement | undefined;
    switch (e.key) {
      case "Escape":
        close(true);
        break;
      case "Tab":
        setOpen(false);
        return;
      case "ArrowDown":
        target = list[(i + 1) % list.length];
        break;
      case "ArrowUp":
        target = list[(i - 1 + list.length) % list.length];
        break;
      case "Home":
        target = list[0];
        break;
      case "End":
        target = list[list.length - 1];
        break;
      default:
        return;
    }
    // Keep these keys from also driving slide navigation.
    e.preventDefault();
    e.stopPropagation();
    target?.focus();
  };

  return (
    <div className="actions" data-ui ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="menu-btn"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label="Share options"
        title="Share options"
      >
        {busy ? <Loader2 size={24} className="spin" aria-hidden="true" /> : <MoreVertical size={24} strokeWidth={2.5} aria-hidden="true" />}
      </button>

      {open && (
        <div ref={menuRef} id={menuId} className="action-menu" role="menu" aria-label="Share options" onKeyDown={onMenuKey}>
          <button type="button" role="menuitem" className="action-menu__item" style={{ "--i": 0 } as CSSProperties} disabled={busy !== null} onClick={() => pick(onShareSlide)}>
            <span className="action-menu__icon">
              <Share2 size={15} aria-hidden="true" />
            </span>
            Share this slide
          </button>
          <button type="button" role="menuitem" className="action-menu__item" style={{ "--i": 1 } as CSSProperties} disabled={busy !== null} onClick={() => pick(onSaveSlide)}>
            <span className="action-menu__icon">
              <Download size={15} aria-hidden="true" />
            </span>
            Download slide
          </button>
          <div role="separator" className="action-menu__rule" />
          <button type="button" role="menuitem" className="action-menu__item" style={{ "--i": 2 } as CSSProperties} onClick={() => pick(onShareWrapped)}>
            <span className="action-menu__icon">
              <Link2 size={15} aria-hidden="true" />
            </span>
            Share Wrapped link
          </button>
          {music && (
            <>
              <div role="separator" className="action-menu__rule" />
              {/* Toggling keeps the menu open, so the change is visible. */}
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={!music.muted}
                className="action-menu__item"
                style={{ "--i": 3 } as CSSProperties}
                onClick={music.onToggle}
              >
                <span className="action-menu__icon">
                  {music.muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                </span>
                {music.muted ? "Play music" : "Mute music"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
