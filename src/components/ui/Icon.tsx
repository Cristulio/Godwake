import atlas from '../../assets/icons/icons.json';
import atlasUrl from '../../assets/icons/icons.webp';

const INDEX = new Map(atlas.names.map((n, i) => [n, i]));

export function hasIcon(name: string): boolean {
  return INDEX.has(name);
}

interface IconProps {
  name: string;
  size?: 24 | 48 | 72;
  label?: string;
  className?: string;
}

export function Icon({ name, size = 24, label, className = '' }: IconProps) {
  const i = INDEX.get(name) ?? INDEX.get('event')!;
  const px = (n: number) => `calc(${n * atlas.size} * var(--px${size / atlas.size}))`;
  return (
    <span
      className={`icon ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        width: px(1),
        height: px(1),
        backgroundImage: `url(${atlasUrl})`,
        backgroundSize: `${px(atlas.cols)} ${px(atlas.rows)}`,
        backgroundPosition: `${px(-(i % atlas.cols))} ${px(-Math.floor(i / atlas.cols))}`,
      }}
    />
  );
}
