import { useEffect, useRef, useState, type ReactNode } from 'react';

/** The size of one art pixel on the board, before the stage is scaled. */
const PX = 2;
const TILE = PX * 4;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Redraws an effect the way the sprites are drawn: one flat colour per art
 * pixel, with soft edges turned into dither. `scale` is how much the stage
 * enlarges the board.
 */
export function PixelFilter({ scale }: { scale: number }) {
  // Everything is measured in screen pixels, so a cell covers its art pixel exactly.
  const cell = Math.max(2, Math.round(PX * scale * (window.devicePixelRatio || 1)));
  const dot = PX / cell;
  const reach = Math.floor((cell - 1) / 2);
  const even = cell % 2 === 0;
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <filter id="board-pixels" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
        {/* One dot per art pixel. Its strength says how solid the effect must be there to show. */}
        {BAYER.map((v, i) => (
          <feFlood
            key={i}
            x={(i % 4) * PX + reach * dot}
            y={Math.floor(i / 4) * PX + reach * dot}
            width={dot}
            height={dot}
            floodColor="#000"
            floodOpacity={0.65 + (v / 15) * 0.325}
            result={`d${i}`}
          />
        ))}
        <feMerge x="0" y="0" width={TILE} height={TILE}>
          {BAYER.map((_, i) => (
            <feMergeNode key={i} in={`d${i}`} />
          ))}
        </feMerge>
        <feTile result="dots" />
        <feComposite in="SourceGraphic" in2="dots" operator="arithmetic" k2="0.45" k3="0.9" k4="-0.4" />
        <feComponentTransfer result="on">
          <feFuncA type="discrete" tableValues="0 1" />
        </feComponentTransfer>
        <feComponentTransfer in="SourceGraphic">
          <feFuncA type="discrete" tableValues="0 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1" />
        </feComponentTransfer>
        <feComposite in2="on" operator="in" result="c0" />
        {reach > 0 && <feMorphology operator="dilate" radius={(reach + 0.01) * dot} result="c0" />}
        {even && (
          <>
            <feOffset in="c0" dx={dot} dy="0" result="right" />
            <feMerge result="wide">
              <feMergeNode in="c0" />
              <feMergeNode in="right" />
            </feMerge>
            <feOffset in="wide" dx="0" dy={dot} result="below" />
            <feMerge>
              <feMergeNode in="wide" />
              <feMergeNode in="below" />
            </feMerge>
          </>
        )}
      </filter>
    </svg>
  );
}

export interface FxBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Slower than this, a machine is drawing the effect worse than the filter improves it. */
const SLOW_FRAME_MS = 40;
let tooSlow = false;

/** The patch of the board an effect plays on. Keeping it small keeps the filter cheap. */
export function PixelPatch({ box, children }: { box: FxBox; children: ReactNode }) {
  const [plain, setPlain] = useState(tooSlow);
  const start = useRef(0);

  useEffect(() => {
    if (tooSlow) return;
    let frames = 0;
    let raf = requestAnimationFrame(function tick(now) {
      if (frames === 0) start.current = now;
      frames += 1;
      if (frames === 10 && (now - start.current) / 9 > SLOW_FRAME_MS) {
        tooSlow = true;
        setPlain(true);
        return;
      }
      if (frames < 10) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Whole dither tiles, so the pixels line up with the board's own.
  const left = Math.floor(box.x0 / TILE) * TILE;
  const top = Math.floor(box.y0 / TILE) * TILE;
  return (
    <div className={`fx-patch ${plain ? 'fx-plain' : ''}`} style={{ left, top, width: box.x1 - left, height: box.y1 - top }}>
      <div className="absolute" style={{ left: -left, top: -top }}>
        {children}
      </div>
    </div>
  );
}
