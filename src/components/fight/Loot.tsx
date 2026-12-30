import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import chestUrl from '../../assets/loot/chest.webp';
import openUrl from '../../assets/loot/chest-open.webp';
import lockAt from '../../assets/loot/lock.json';
import type { NAMED_GEAR } from '../../content/items/named';
import { computeAC } from '../../engine/character/derived';
import { playSfx } from '../../engine/audio';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { press } from '../combat/ActionBar';
import { Button } from '../ui/Button';
import { lootPicture } from './lootPicture';
import { openerOf } from './openers';
import { blowOf, wear } from './outlook';

/** When each thing leaves the chest and how long it takes to show itself, in ms. Long enough to wonder, short enough for the hundredth chest. */
const FIRST = 40, EACH = 90, SHOW = 420;
const TAKEN = 420;
const SPARKS = 9;

/**
 * A chest nobody has looked into. Each hero has a way with locks. What is inside comes out dark first, and only one thing can be kept.
 * A click or any key ends whatever is moving.
 */
export function Loot({ character, items, gold, note, onTake, onLeave }: { character: Character; items: readonly (typeof NAMED_GEAR)[number][]; gold: number; note?: string; onTake: (c: Character, id: string) => void; onLeave: () => void }) {
  const { t } = useT();
  const [step, setStep] = useState<'shut' | 'opening' | 'rising' | 'out'>('shut'), [hurried, setHurried] = useState(false), [taken, setTaken] = useState<string | null>(null);
  const [calm] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const opener = openerOf(character.classId), open = step === 'rising' || step === 'out', out = step === 'out';
  const now = useMemo(() => ({ blow: blowOf(character), ac: computeAC(character) }), [character]);
  const things = useMemo(() => items.map((item) => {
    const worn = wear(character, item.id);
    return { item, worn, blow: blowOf(worn), ac: computeAC(worn) };
  }), [character, items]);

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
  const mine = things.find(({ item }) => item.id === taken);
  const given = useRef(false);
  const finish = () => {
    if (!mine || given.current) return;
    given.current = true;
    onTake(mine.worn, mine.item.id);
  };
  useEffect(() => {
    if (!taken) return;
    playSfx('loot');
    const timer = setTimeout(finish, TAKEN);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taken]);
  const start = () => step === 'shut' && setStep(calm ? 'rising' : 'opening');
  /** True when something was moving and now it isn't. */
  const hurry = () => {
    if (taken) finish();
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
      const one = things[Number(e.key) - 1];
      if (one) press(() => setTaken(one.item.id));
      else if (!things.length && go) { e.preventDefault(); onLeave(); }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  });
  const range = ([a, b]: [number, number]) => t('combat.aim.range', { a, b });

  return (
    <div className={`take loot loot-${step} ${open ? 'loot-open' : ''} ${hurried ? 'loot-now' : ''} ${taken ? 'loot-taken' : ''}`} style={{ '--hit': `${opener.hit}ms`, '--open': `${opener.open}ms` } as CSSProperties} onClick={hurry}>
      <h1>{t(!open ? 'fight.gear.chest' : things.length ? 'fight.gear.title' : 'fight.gear.goldFound', { n: gold })}</h1>
      <button type="button" className="loot-chest" aria-disabled={step !== 'shut'} onClick={start} aria-label={t('fight.gear.open')}>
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
      {step === 'shut' && <Button variant="primary" size="lg" onClick={start}>{t('fight.gear.open')}</Button>}
      {open && things.length > 0 && (
        <div className="loot-things">
          {things.map(({ item, blow, ac }, i) => (
            <button key={item.id} type="button" className={`loot-thing ${taken === item.id ? 'loot-mine' : ''}`} style={{ '--after': `${FIRST + EACH * i}ms` } as CSSProperties} aria-disabled={!out || !!taken} onClick={() => out && !taken && press(() => setTaken(item.id))}>
              <span className="loot-picture"><img src={lootPicture(item.id)} alt="" draggable={false} /></span>
              <span className="loot-words">
                <b><kbd>{i + 1}</kbd>{t(`fight.gear.${item.id}.name`)}</b>
                <span className="loot-stats">
                  {blow.join() !== now.blow.join() && <span>{t('fight.gear.damage')} <i>{range(now.blow)}</i> <em className={blow[1] < now.blow[1] ? 'take-worse' : ''}>{range(blow)}</em></span>}
                  {ac !== now.ac && <span>{t('fight.gear.armor')} <i>{now.ac}</i> <em className={ac < now.ac ? 'take-worse' : ''}>{ac}</em></span>}
                </span>
                <span>{t(`fight.gear.${item.id}.power`)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      {open && !things.length && (
        <div className="loot-thing loot-gold" style={{ '--after': `${FIRST}ms` } as CSSProperties}>
          <span className="loot-picture"><img src={lootPicture('gold')} alt="" draggable={false} /></span>
          {note && <span className="loot-words">{note}</span>}
          <Button variant="primary" size="lg" onClick={() => out && onLeave()}>{t('fight.gear.next')}</Button>
        </div>
      )}
      {open && things.length > 0 && <Button size="lg" className="loot-leave" disabled={!out || !!taken} onClick={onLeave}>{t('fight.gear.leave', { n: gold })}</Button>}
    </div>
  );
}
