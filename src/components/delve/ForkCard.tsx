import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '../ui/Icon';

export type ForkState = 'open' | 'active' | 'taken' | 'closed';

interface ForkCardProps {
  icon: string;
  title: string;
  text: ReactNode;
  state: ForkState;
  onPick: () => void;
  /** What came of it, once taken. */
  result?: ReactNode;
  bad?: boolean;
  /** Why it can't be taken at all. */
  blocked?: string;
  children?: ReactNode;
}

/** One of several choices where taking one closes the rest. The whole card is the button. */
export function ForkCard({ icon, title, text, state, onPick, result, bad, blocked, children }: ForkCardProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === 'active') box.current?.scrollIntoView?.({ block: 'nearest' });
  }, [state]);
  const inner = (
    <>
      <Icon name={icon} size={48} />
      <span className="flex flex-col gap-1 min-w-0">
        <span className="card-title">{title}</span>
        <span className="card-text">{state === 'taken' ? <b className={bad ? 'text-[#ff8a74]' : 'text-[#b6e04a]'}>{result}</b> : text}</span>
        {blocked && state !== 'taken' && <span className="card-note">{blocked}</span>}
      </span>
    </>
  );
  if (state === 'taken') return <div className={`card card-done ${bad ? 'card-bad' : ''}`}>{inner}</div>;
  if (state === 'closed') return <div className="card card-off">{inner}</div>;
  return (
    <div ref={box} className={state === 'active' ? 'fork-open' : undefined}>
      <button type="button" className="card" onClick={onPick} disabled={!!blocked} aria-expanded={children ? state === 'active' : undefined}>
        {inner}
      </button>
      {state === 'active' && <div className="fork-more">{children}</div>}
    </div>
  );
}
