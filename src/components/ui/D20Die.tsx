/**
 * The twenty-sided die, seen face on. `spinning` tumbles it, `glow` lights it
 * for a natural 20 or a critical hit, `dim` cools it after a miss.
 */
export function D20Die({
  natural,
  spinning,
  glow = false,
  dim = false,
}: {
  natural: number;
  spinning: boolean;
  glow?: boolean;
  dim?: boolean;
}) {
  const [hi, mid, lo, deep, ink] = glow
    ? ['#fff0b0', '#f4a742', '#c86a22', '#7e3514', '#3a1408']
    : dim
      ? ['#8d8a94', '#64616e', '#474452', '#312e3a', '#1a1720']
      : ['#e2574a', '#b0302c', '#82211f', '#561515', '#240808'];
  return (
    <div className={`relative w-[84px] h-[84px] flex items-center justify-center ${spinning ? 'animate-d20-tumble' : ''} ${glow ? 'd20-glow' : ''}`}>
      <svg viewBox="0 0 42 42" className="w-full h-full" shapeRendering="crispEdges" aria-hidden="true">
        <polygon points="21,0 40,10 40,32 21,42 2,32 2,10" fill={ink} />
        <polygon points="21,2 38,11 30,13 21,4" fill={mid} />
        <polygon points="21,2 4,11 12,13 21,4" fill={hi} />
        <polygon points="21,5 31,14 11,14" fill={mid} />
        <polygon points="4,12 11,14 4,29" fill={mid} />
        <polygon points="38,12 31,14 38,29" fill={lo} />
        <polygon points="10,15 32,15 21,33" fill={lo} />
        <polygon points="11,15 31,15 29,17 13,17" fill={mid} />
        <polygon points="4,31 9,16 20,34" fill={lo} />
        <polygon points="38,31 33,16 22,34" fill={deep} />
        <polygon points="5,32 20,35 21,40" fill={deep} />
        <polygon points="37,32 22,35 21,40" fill={ink} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-display text-[27px] pb-1 text-white" style={{ textShadow: `0 2px 0 ${ink}, 2px 0 0 ${ink}, -2px 0 0 ${ink}, 0 -2px 0 ${ink}` }}>
        {natural}
      </div>
    </div>
  );
}
