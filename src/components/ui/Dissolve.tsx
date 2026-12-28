import { useEffect, useState, type ReactNode } from 'react';

interface Layer {
  id: string;
  key: number;
  node: ReactNode;
}

/** As long as the animations in index.css. */
const MELT_MS = 900;

interface DissolveProps {
  /** When this changes, what is shown now melts into the new children. */
  id: string;
  children: ReactNode;
  className?: string;
}

/** Melts one picture into the next. The old one stays underneath until the new one covers it, so the screen never goes dark. */
export function Dissolve({ id, children, className = '' }: DissolveProps) {
  const [layers, setLayers] = useState<Layer[]>([{ id, key: 0, node: children }]);
  const top = layers[layers.length - 1];
  if (top.id !== id) setLayers([...layers, { id, key: top.key + 1, node: children }]);
  else if (top.node !== children) setLayers([...layers.slice(0, -1), { ...top, node: children }]);
  useEffect(() => {
    if (top.key === 0) return;
    const timer = setTimeout(() => setLayers((all) => all.slice(-1)), MELT_MS);
    return () => clearTimeout(timer);
  }, [top.key]);
  return (
    <div className={`dissolve ${className}`}>
      {layers.map((layer, i) => (
        <div
          key={layer.key}
          className={`dissolve-layer ${i < layers.length - 1 ? 'dissolve-out' : layer.key > 0 ? 'dissolve-in' : ''}`}
          aria-hidden={i < layers.length - 1 || undefined}
        >
          {layer.node}
        </div>
      ))}
    </div>
  );
}
