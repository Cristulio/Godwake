import { useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { pageBox, pageSize } from './pixels';
import { placeNote } from './placeNote';
import { TipDock } from './tipDock';

const HOLD_MS = 350;
/** A floating note waits this long, so crossing the screen doesn't open a trail of them. */
const PAUSE_MS = 450;

/** What a note must never cover: anything you could choose or point at. */
const CHOICES = 'button:not(.place), a[href], input, select, .card, .tip-anchor, .place-sign, .fight-plate, .fight-plan';

interface TipProps {
  /** Nothing opens while this is empty. */
  content: ReactNode;
  children: ReactNode;
  /** Classes for the thing you point at. `contents` leaves no trace in the layout. */
  className?: string;
  /** Accessible name when the children are only a picture. */
  label?: string;
  /**
   * `chip`: the children are plain text or a picture, and a tap opens the note.
   * `wrap`: the children are already a control, so on touch you hold to read it
   * and a plain tap still does what the control does. Using the control closes the note.
   */
  mode?: 'chip' | 'wrap';
  /** The content brings its own frame. */
  bare?: boolean;
}

function boxOf(anchor: Element): DOMRect {
  const own = pageBox(anchor);
  return own.width === 0 && anchor.firstElementChild ? pageBox(anchor.firstElementChild) : own;
}

function choicesAround(anchor: Element): DOMRect[] {
  const layer = anchor.closest('.modal') ?? document;
  return [...layer.querySelectorAll(CHOICES)]
    .filter((e) => !e.contains(anchor) && !anchor.contains(e))
    .map(pageBox)
    .filter((r) => r.width > 0 && r.bottom > 0 && r.top < pageSize().height);
}

/** A note that opens on hover, keyboard focus, tap or hold. In a fight it goes to the panel; elsewhere, to the nearest free spot. */
export function Tip({ content, children, className = '', label, mode = 'chip', bare }: TipProps) {
  const dock = useContext(TipDock);
  const anchor = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const [floating, setFloating] = useState(false);
  const open = dock ? dock.shown === id : floating;
  const point = dock?.point;
  const leave = dock?.leave;
  const show = useCallback(
    (now: boolean) => {
      if (point) point(id, now);
      else setFloating(true);
    },
    [point, id],
  );
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touching = useRef(false);
  const held = useRef(false);
  const close = useCallback(() => {
    clearTimeout(timer.current);
    setFloating(false);
    leave?.(id);
  }, [leave, id]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      leave?.(id);
    },
    [leave, id],
  );

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!anchor.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', outside);
    if (!dock) window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', close, true);
    };
  }, [open, close, dock]);

  useLayoutEffect(() => {
    if (!open || dock || !box.current || !anchor.current) return;
    const { width, height } = pageBox(box.current);
    const spot = placeNote(boxOf(anchor.current), width, height, choicesAround(anchor.current), pageSize());
    box.current.style.left = `${spot.left}px`;
    box.current.style.top = `${spot.top}px`;
  });

  return (
    <span
      ref={anchor}
      className={`tip-anchor ${mode === 'wrap' ? 'tip-wrap' : ''} ${className}`}
      aria-describedby={open && content ? id : undefined}
      {...(mode === 'chip' ? { tabIndex: 0, role: 'note', 'aria-label': label } : {})}
      onPointerEnter={(e) => {
        if (e.pointerType === 'touch' || !content) return;
        if (dock) show(false);
        else timer.current = setTimeout(() => show(true), PAUSE_MS);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') close();
      }}
      onPointerDown={(e) => {
        touching.current = e.pointerType === 'touch';
        held.current = false;
        if (!touching.current || !content) return;
        if (mode === 'chip') (open ? close : () => show(true))();
        else
          timer.current = setTimeout(() => {
            held.current = true;
            show(true);
          }, HOLD_MS);
      }}
      onPointerUp={() => clearTimeout(timer.current)}
      onPointerCancel={() => clearTimeout(timer.current)}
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
      onFocus={(e) => {
        if (!touching.current && content && e.target.matches(':focus-visible')) show(true);
      }}
      onBlur={close}
    >
      {children}
      {open &&
        content &&
        createPortal(
          <div ref={box} id={id} role="tooltip" className={dock ? 'tip-docked' : bare ? 'tip tip-bare' : 'tip'}>
            {dock ? <div className="tip-words">{content}</div> : content}
          </div>,
          dock?.panel ?? document.body,
        )}
    </span>
  );
}
