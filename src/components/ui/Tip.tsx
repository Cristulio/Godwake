import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const HOLD_MS = 350;
const MARGIN = 8;

interface TipProps {
  content: ReactNode;
  children: ReactNode;
  /** Classes for the thing you point at. */
  className?: string;
  /** Accessible name when the children are only a picture. */
  label?: string;
  /**
   * `chip`: the children are plain text or a picture, and a tap opens the note.
   * `wrap`: the children are already a control, so on touch you hold to read it
   * and a plain tap still does what the control does. Using the control closes the note.
   */
  mode?: 'chip' | 'wrap';
}

/** A note that opens on hover, keyboard focus, tap or hold, and never leaves the screen. */
export function Tip({ content, children, className = '', label, mode = 'chip' }: TipProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touching = useRef(false);
  const held = useRef(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => () => clearTimeout(hold.current), []);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!anchor.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', close, true);
    };
  }, [open, close]);

  useLayoutEffect(() => {
    if (!open || !box.current || !anchor.current) return;
    const a = anchor.current.getBoundingClientRect();
    const b = box.current.getBoundingClientRect();
    const left = Math.max(MARGIN, Math.min(window.innerWidth - b.width - MARGIN, a.left + a.width / 2 - b.width / 2));
    const above = a.top - b.height - MARGIN;
    const top = above >= MARGIN ? above : Math.min(window.innerHeight - b.height - MARGIN, a.bottom + MARGIN);
    box.current.style.left = `${Math.round(left)}px`;
    box.current.style.top = `${Math.round(top)}px`;
  });

  return (
    <span
      ref={anchor}
      className={`tip-anchor ${mode === 'wrap' ? 'tip-wrap' : ''} ${className}`}
      {...(mode === 'chip' ? { tabIndex: 0, role: 'note', 'aria-label': label } : {})}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') close();
      }}
      onPointerDown={(e) => {
        touching.current = e.pointerType === 'touch';
        held.current = false;
        if (!touching.current) return;
        if (mode === 'chip') setOpen((o) => !o);
        else
          hold.current = setTimeout(() => {
            held.current = true;
            setOpen(true);
          }, HOLD_MS);
      }}
      onPointerUp={() => clearTimeout(hold.current)}
      onPointerCancel={() => clearTimeout(hold.current)}
      onContextMenu={(e) => {
        if (touching.current) e.preventDefault();
      }}
      onClickCapture={(e) => {
        if (!held.current) {
          if (mode === 'wrap') close();
          return;
        }
        held.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      onFocus={() => {
        if (!touching.current) setOpen(true);
      }}
      onBlur={close}
    >
      {children}
      {open &&
        createPortal(
          <div ref={box} role="tooltip" className="tip">
            {content}
          </div>,
          document.body,
        )}
    </span>
  );
}
