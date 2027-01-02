import { useEffect, useRef, useState, type CSSProperties } from 'react';
import chestUrl from '../../assets/loot/chest.webp';
import openUrl from '../../assets/loot/chest-open.webp';
import lockAt from '../../assets/loot/lock.json';
import { playSfx } from '../../engine/audio';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { press } from '../combat/ActionBar';
import { itemIconName } from '../inventory/itemIconName';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { ItemWords } from './ItemWords';
import { lootPicture } from './lootPicture';
import { openerOf } from './openers';
import { useItemWords } from './useItemWords';
import './loot.css';

/** When each thing leaves the chest and how long it takes to show itself, in ms. Long enough to wonder, short enough for the hundredth chest. */
const FIRST = 40, EACH = 90, SHOW = 420;
const TAKEN = 420;
const SPARKS = 9;

/**
 * A chest nobody has looked into. Each hero has a way with locks. What is inside comes out dark first, and only one thing can be kept.
 * A click or any key ends whatever is moving.
 */
export function Chest({ character, items, gold, note, onTake, onLeave }: { character: Character; items: readonly ItemRef[]; gold: number; note?: string; onTake: (index: number) => void; onLeave: () => void }) {
  const { t } = useT();
  const { nameOf } = useItemWords();
  const [step, setStep] = useState<'shut' | 'opening' | 'rising' | 'out'>('shut'), [hurried, setHurried] = useState(false), [taken, setTaken] = useState<number | null>(null);
  const [calm] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const opener = openerOf(character.classId), open = step === 'rising' || step === 'out', out = step === 'out';

  useEffect(() => {
    if (step === 'opening') {
      const timers = [setTimeout(() => setStep('rising'), opener.open), ...opener.sounds.map(([at, sfx]) => setTimeout(() => playSfx(sfx), at))];
      return () => timers.forEach(clearTimeout);
    }
    if (step === 'rising') {
      playSfx(items.length ? 'shrine_chime' : 'coin');
      const timer = setTimeout(() => setStep('out'), FIRST + EACH * Math.max(0, items.length - 1) + SHOW);
      return () => clearTimeout(timer);
    }
  }, [step, opener, items]);
  const given = useRef(false);
  const finish = () => {
    if (taken === null || given.current) return;
    given.current = true;
    onTake(taken);
  };
  useEffect(() => {
    if (taken === null) return;
    playSfx('loot');
    const timer = setTimeout(finish, TAKEN);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taken]);
  const start = () => step === 'shut' && setStep(calm ? 'rising' : 'opening');
  /** True when something was moving and now it isn't. */
  const hurry = () => {
    if (taken !== null) finish();
    else if (step === 'opening' || step === 'rising') {
      if (step === 'opening') playSfx(items.length ? 'shrine_chime' : 'coin');
      setHurried(true);
      setStep('out');
    } else return false;
    return true;
  };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (document.querySelector('.modal') || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const go = e.key === 'Enter' || e.key === ' ' || e.key === '1';
      if (step === 'shut') { if (go) { e.preventDefault(); start(); } return; }
      if (hurry()) return e.preventDefault();
      const index = Number(e.key) - 1;
      if (items[index]) press(() => setTaken(index));
      else if (!items.length && go) { e.preventDefault(); onLeave(); }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  });

  return (
    <div className={`take loot loot-${step} ${open ? 'loot-open' : ''} ${hurried ? 'loot-now' : ''} ${taken !== null ? 'loot-taken' : ''}`} style={{ '--n': Math.max(3, items.length), '--hit': `${opener.hit}ms`, '--open': `${opener.open}ms` } as CSSProperties} onClick={hurry}>
      <h1>{t(!open ? 'gear.chest' : items.length > 1 ? 'gear.keepOne' : items.length ? 'gear.keepIt' : 'gear.goldFound', { n: gold })}</h1>
      <button type="button" className="loot-chest" aria-disabled={step !== 'shut'} onClick={start} aria-label={t('gear.open')}>
        <img src={open ? openUrl : chestUrl} alt="" draggable={false} />
        {!open && (
          <span className="loot-lock" style={{ left: `${lockAt.left}%`, top: `${lockAt.top}%`, width: `${lockAt.width}%` }}>
            <img src={lootPicture('lock')} alt="" draggable={false} />
            {step === 'opening' && (
              <span className={`loot-tool loot-tool-${opener.how}`}>
                {opener.how === 'spell' ? <i /> : <img src={lootPicture(`opener-${opener.how}`)} alt="" draggable={false} />}
                <b />
                {Array.from({ length: SPARKS }, (_, i) => <em key={i} style={{ '--way': `${i * (360 / SPARKS) + (i % 2) * 14}deg`, '--far': `${70 + ((i * 37) % 60)}px` } as CSSProperties} />)}
              </span>
            )}
          </span>
        )}
      </button>
      {step === 'shut' && <Button variant="primary" size="lg" onClick={start}>{t('gear.open')}</Button>}
      {open && items.length > 0 && (
        <div className="loot-things">
          {items.map((ref, i) => (
            <button key={ref.itemId} type="button" className={`loot-thing ${taken === i ? 'loot-mine' : ''}`} style={{ '--after': `${FIRST + EACH * i}ms` } as CSSProperties} aria-disabled={!out || taken !== null} onClick={() => out && taken === null && press(() => setTaken(i))}>
              <span className="loot-picture">{lootPicture(ref.itemId) ? <img src={lootPicture(ref.itemId)} alt="" draggable={false} /> : <Icon name={itemIconName(ref.itemId)} size={72} />}</span>
              <span className="loot-words">
                <b><kbd>{i + 1}</kbd>{nameOf(ref.itemId)}</b>
                <ItemWords itemRef={ref} character={character} />
              </span>
            </button>
          ))}
        </div>
      )}
      {open && !items.length && (
        <div className="loot-thing loot-gold" style={{ '--after': `${FIRST}ms` } as CSSProperties}>
          <span className="loot-picture"><img src={lootPicture('gold')} alt="" draggable={false} /></span>
          {note && <span className="loot-words">{note}</span>}
          <Button variant="primary" size="lg" onClick={() => out && onLeave()}>{t('ui.common.continue')}</Button>
        </div>
      )}
      {open && items.length > 0 && <Button size="lg" className="loot-leave" disabled={!out || taken !== null} onClick={onLeave}>{t('gear.leave', { n: gold })}</Button>}
    </div>
  );
}
