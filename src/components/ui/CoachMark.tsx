import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { pageBox, pageSize } from './pixels';

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Padding baked around the target so the cutout never clips the control. */
const PAD = 10;

/** The viewport bounding box enclosing every element matching the selector. */
export function unionBox(els: Element[]): Box | null {
  let top = Infinity;
  let left = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const el of els) {
    const r = pageBox(el);
    if (r.width === 0 && r.height === 0) continue;
    top = Math.min(top, r.top);
    left = Math.min(left, r.left);
    right = Math.max(right, r.right);
    bottom = Math.max(bottom, r.bottom);
  }
  if (!Number.isFinite(top)) return null;
  return { top, left, width: right - left, height: bottom - top };
}

/** The padded cutout rectangle, in viewport pixels, clamped to the screen. */
export interface Spotlight {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  w: number;
  h: number;
}

/**
 * Resolve the cutout geometry from the target box, or null when masking would
 * be unsafe. The coach must NEVER trap the screen, so a null/zero-area/wholly-
 * offscreen target yields null — the caller then renders no blocking overlay
 * rather than a full-screen dim with the hole out of view. When the target is
 * present the cutout is its rect grown by PAD and clamped to the viewport, so
 * the hole always sits over the live control and the dim panels never cover it.
 */
export function spotlightGeometry(box: Box | null, vw: number, vh: number): Spotlight | null {
  if (!box) return null;
  if (box.width <= 0 || box.height <= 0) return null;
  const right = box.left + box.width;
  const bottom = box.top + box.height;
  if (box.left >= vw || box.top >= vh || right <= 0 || bottom <= 0) return null;
  const x0 = Math.max(0, box.left - PAD);
  const y0 = Math.max(0, box.top - PAD);
  const x1 = Math.min(vw, right + PAD);
  const y1 = Math.min(vh, bottom + PAD);
  if (x1 <= x0 || y1 <= y0) return null;
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

function boxChanged(a: Box | null, b: Box | null): boolean {
  if ((a == null) !== (b == null)) return true;
  if (!a || !b) return false;
  return (
    Math.abs(a.top - b.top) > 0.5 ||
    Math.abs(a.left - b.left) > 0.5 ||
    Math.abs(a.width - b.width) > 0.5 ||
    Math.abs(a.height - b.height) > 0.5
  );
}

interface CoachMarkProps {
  /** What the light falls on: every element matching this selector. */
  selector: string;
  text: string;
  label: string;
  /** Darkened areas swallow taps, so only the lit control answers. */
  blocking?: boolean;
  tone?: 'amber' | 'blood';
  /** What is below the lit control is also something to choose, so the words go over it. */
  above?: boolean;
  /** Buttons under the text. */
  children?: ReactNode;
}

/**
 * Darkens the screen except for one control and says one line about it.
 * It lives on <body>: the game screens carry transforms, and a transformed
 * ancestor would shift every fixed coordinate off the control.
 */
export function CoachMark({ selector, text, label, blocking = false, tone = 'amber', above = false, children }: CoachMarkProps) {
  const [box, setBox] = useState<Box | null>(null);
  const boxRef = useRef<Box | null>(null);

  // One cheap loop follows resizes, scrolling and sprite motion alike.
  useLayoutEffect(() => {
    let raf = 0;
    const tick = () => {
      const next = unionBox(Array.from(document.querySelectorAll(selector)));
      if (boxChanged(boxRef.current, next)) {
        boxRef.current = next;
        setBox(next);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [selector]);

  const { width: vw, height: vh } = pageSize();
  const spot = spotlightGeometry(box, vw, vh);
  if (!spot) return null;
  const { x0, y0, x1, y1, w, h } = spot;
  const shade = `coach-shade ${blocking ? 'coach-block' : ''}`;

  return createPortal(
    <div className={`coach coach-${tone}`} role="dialog" aria-label={label}>
      <div className={shade} style={{ top: 0, left: 0, right: 0, height: y0 }} />
      <div className={shade} style={{ top: y1, left: 0, right: 0, bottom: 0 }} />
      <div className={shade} style={{ top: y0, left: 0, width: x0, height: h }} />
      <div className={shade} style={{ top: y0, left: x1, right: 0, height: h }} />
      <div className="coach-ring" style={{ top: y0, left: x0, width: w, height: h }} />
      <div
        className="coach-note animate-fade-in"
        style={above || y0 > vh * 0.5 ? { bottom: Math.max(8, vh - y0 + 14) } : { top: y1 + 14 }}
        aria-live="polite"
      >
        <p>{text}</p>
        {children && <div className="coach-buttons">{children}</div>}
      </div>
    </div>,
    document.body,
  );
}
