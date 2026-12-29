import { useEffect, useMemo } from 'react';
import { getItem } from '../../content/items';
import { NAMED_GEAR } from '../../content/items/named';
import { computeAC } from '../../engine/character/derived';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { press } from '../combat/ActionBar';
import { Button } from '../ui/Button';
import { pageSize } from '../ui/pixels';
import { FigureView } from './FigureView';
import { blowOf, wear } from './outlook';
import { heroOutfit } from './wardrobe';

/** Three things on the floor and two hands. The hero is shown wearing each one. */
export function TakeOne({ character, gold, onTake, onLeave }: { character: Character; gold: number; onTake: (c: Character) => void; onLeave: () => void }) {
  const { t, tc } = useT();
  const now = useMemo(() => ({ blow: blowOf(character), ac: computeAC(character) }), [character]);
  const cards = useMemo(() => NAMED_GEAR.map((item) => {
    const worn = wear(character, item.id);
    return { item, worn, blow: blowOf(worn), ac: computeAC(worn) };
  }), [character]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const card = cards[Number(e.key) - 1];
      if (card && !document.querySelector('.modal')) press(() => onTake(card.worn));
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [cards, onTake]);
  const nameOf = (slot: 'mainHand' | 'offHand' | 'armor') => {
    const id = character.equipped[slot]?.itemId;
    return id ? tc('items', id, 'name', getItem(id).name) : '';
  };
  /** Which slot it goes in, and what happens to the thing that is there now. */
  const place = (item: (typeof NAMED_GEAR)[number]) => {
    if (item.kind === 'weapon') return t('fight.gear.twoHanded', { old: nameOf('offHand') ? t('fight.gear.and', { a: nameOf('mainHand'), b: nameOf('offHand') }) : nameOf('mainHand') });
    const slot = item.category === 'shield' ? 'offHand' : 'armor';
    return t(nameOf(slot) ? 'fight.gear.replaces' : 'fight.gear.fills', { slot: t(`fight.gear.slot.${slot}`), old: nameOf(slot) });
  };
  const range = ([a, b]: [number, number]) => t('combat.aim.range', { a, b });

  return (
    <div className="take">
      <header>
        <h1>{t('fight.gear.title')}</h1>
      </header>
      <div className="take-cards">
        {cards.map(({ item, worn, blow, ac }, i) => (
            <button key={item.id} type="button" className="take-card" onClick={() => press(() => onTake(worn))}>
              <kbd>{i + 1}</kbd>
              <FigureView outfit={heroOutfit(worn)!} width={124} height={pageSize().height < 780 ? 78 : 104} />
              <span className="take-words">
                <b>{t(`fight.gear.${item.id}.name`)}</b>
                <small>{place(item)}</small>
                <span>{t(`fight.gear.${item.id}.power`)}</span>
                <span className="take-stats">
                  {blow.join() !== now.blow.join() && <span>{t('fight.gear.damage')}<i>{range(now.blow)}</i><em className={blow[1] < now.blow[1] ? 'take-worse' : ''}>{range(blow)}</em></span>}
                  {ac !== now.ac && <span>{t('fight.gear.armor')}<i>{now.ac}</i><em className={ac < now.ac ? 'take-worse' : ''}>{ac}</em></span>}
                </span>
              </span>
            </button>
        ))}
      </div>
      <Button size="lg" onClick={onLeave}>{t('fight.gear.leave', { n: gold })}</Button>
    </div>
  );
}
