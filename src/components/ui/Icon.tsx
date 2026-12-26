import atlas from '../../assets/icons/icons.json';
import atlasUrl from '../../assets/icons/icons.png';

const INDEX = new Map(atlas.names.map((n, i) => [n, i]));

export function hasIcon(name: string): boolean {
  return INDEX.has(name);
}

interface IconProps {
  name: string;
  /** Pixels on screen; multiples of 24 keep the pixels square. */
  size?: number;
  label?: string;
  className?: string;
}

export function Icon({ name, size = 24, label, className = '' }: IconProps) {
  const i = INDEX.get(name) ?? INDEX.get('event')!;
  return (
    <span
      className={`icon ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${atlasUrl})`,
        backgroundSize: `${atlas.cols * size}px ${atlas.rows * size}px`,
        backgroundPosition: `${-(i % atlas.cols) * size}px ${-Math.floor(i / atlas.cols) * size}px`,
      }}
    />
  );
}
