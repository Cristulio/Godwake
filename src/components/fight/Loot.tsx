import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import chestUrl from '../../assets/loot/chest.webp';
import openUrl from '../../assets/loot/chest-open.webp';
import { NAMED_GEAR } from '../../content/items/named';
import { computeAC } from '../../engine/character/derived';
import { playSfx } from '../../engine/audio';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { press } from '../combat/ActionBar';
import { Button } from '../ui/Button';
import { lootPicture } from './lootPicture';
import { blowOf, wear } from './outlook';

/** When each thing leaves the chest and how long it takes to show itself, in ms. */
const FIRST = 420, EACH = 620, SHOW = 900;
const TAKEN = 850;

/** A chest nobody has looked into. What is inside comes out one by one, dark first, and only one can be kept. */
export function Loot({ character, gold, onTake, onLeave }: { character: Character; gold: number; onTake: (c: Character, id: string) => void; onLeave: () => void }) {
  const { t } = useT();
  const [open, setOpen] = useState(false), [out, setOut] = useState(false), [taken, setTaken] = useState<string | null>(null);
  const now = useMemo(() => ({ blow: blowOf(character), ac: computeAC(character) }), [character]);
  const things = useMemo(() => NAMED_GEAR.map((item) => {
    const worn = wear(character, item.id);
    return { item, worn, blow: blowOf(worn), ac: computeAC(worn) };
  }), [character]);

  useEffect(() => {
    if (!open) return;
    const timers = [setTimeout(() => setOut(true), FIRST + EACH * (things.length - 1) + SHOW), ...things.map((_, i) => setTimeout(() => playSfx('shrine_chime'), FIRST + EACH * i + SHOW * 0.5))];
    return () => timers.forEach(clearTimeout);
  }, [open, things]);
  useEffect(() => {
    const one = things.find(({ item }) => item.id === taken);
    if (!one) return;
    playSfx('loot');
    const timer = setTimeout(() => onTake(one.worn, one.item.id), TAKEN);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taken]);
  const lift = () => { playSfx('buff_surge'); setOpen(true); };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (document.querySelector('.modal') || e.repeat) return;
      if (!open) { if (e.key === 'Enter' || e.key === ' ' || e.key === '1') { e.preventDefault(); lift(); } return; }
      const one = out && !taken && things[Number(e.key) - 1];
      if (one) press(() => setTaken(one.item.id));
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  });
  const range = ([a, b]: [number, number]) => t('combat.aim.range', { a, b });

  return (
    <div className={`take loot ${open ? 'loot-open' : ''} ${out ? 'loot-out' : ''} ${taken ? 'loot-taken' : ''}`}>
      <h1>{t(open ? 'fight.gear.title' : 'fight.gear.chest')}</h1>
      <button type="button" className="loot-chest" disabled={open} onClick={lift} aria-label={t('fight.gear.open')}>
        <img src={open ? openUrl : chestUrl} alt="" draggable={false} />
      </button>
      {!open && <Button variant="primary" size="lg" onClick={lift}>{t('fight.gear.open')}</Button>}
      {open && (
        <div className="loot-things">
          {things.map(({ item, blow, ac }, i) => (
            <button key={item.id} type="button" className={`loot-thing ${taken === item.id ? 'loot-mine' : ''}`} style={{ '--after': `${FIRST + EACH * i}ms` } as CSSProperties} disabled={!out || !!taken} onClick={() => press(() => setTaken(item.id))}>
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
      {open && <Button size="lg" className="loot-leave" disabled={!out || !!taken} onClick={onLeave}>{t('fight.gear.leave', { n: gold })}</Button>}
    </div>
  );
}
