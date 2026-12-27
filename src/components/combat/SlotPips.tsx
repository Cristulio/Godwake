/** One square per use: lit while it's still there. */
export function SlotPips({ left, max, label }: { left: number; max: number; label?: string }) {
  return (
    <span className="hud-pips" role="img" aria-label={label ?? `${left}/${max}`}>
      {Array.from({ length: Math.max(max, left) }, (_, i) => (
        <span key={i} className={`hud-pip ${i < left ? 'hud-pip-on' : ''}`} />
      ))}
    </span>
  );
}
