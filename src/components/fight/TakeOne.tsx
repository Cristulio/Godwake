import { useEffect, useMemo } from 'react';
import { getItem } from '../../content/items';
import { NAMED_GEAR } from '../../content/items/named';
import { withResetActionEconomy } from '../../engine/character/actions';
import { createCombat } from '../../engine/combat';
import { forecastAttack } from '../../engine/combat/forecast';
import { computeAC } from '../../engine/character/derived';
import { createDiceRoller } from '../../engine/dice';
import { getMonster } from '../../content/monsters';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { press } from '../combat/ActionBar';
import { Button } from '../ui/Button';
import { pageSize } from '../ui/pixels';
import { FigureView } from './FigureView';
import { heroOutfit } from './wardrobe';

type Gear = (typeof NAMED_GEAR)[number];

/** Puts it on, and takes off whatever can't be worn with it. */
export function wear(c: Character, item: Gear): Character {
  const ref = { itemId: item.id, quantity: 1 };
  if (item.kind === 'weapon') return { ...c, equipped: { ...c.equipped, mainHand: ref, offHand: null } };
  return { ...c, equipped: { ...c.equipped, [item.category === 'shield' ? 'offHand' : 'armor']: ref } };
}

/** What a blow of theirs does, asked to the rules themselves. */
function blowOf(c: Character): [number, number] {
  const { state, character } = createCombat({ roller: createDiceRoller('blow'), character: withResetActionEconomy(c), monsters: [{ def: getMonster('goblin') }] });
  const foe = state.combatants.find((q) => q.kind === 'monster')!;
  return forecastAttack(character, { ...state, currentTurnIndex: state.turnOrder.indexOf('player') }, foe.id)?.damage ?? [0, 0];
}

/** Three things on the floor and two hands. The hero is shown wearing each one. */
export function TakeOne({ character, gold, onTake, onLeave }: { character: Character; gold: number; onTake: (c: Character) => void; onLeave: () => void }) {
  const { t, tc } = useT();
  const now = useMemo(() => ({ blow: blowOf(character), ac: computeAC(character) }), [character]);
  const cards = useMemo(() => NAMED_GEAR.map((item) => {
    const worn = wear(character, item);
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
  const nameOf = (slot: 'offHand' | 'armor') => {
    const id = character.equipped[slot]?.itemId;
    return id ? tc('items', id, 'name', getItem(id).name) : '';
  };
  const range = ([a, b]: [number, number]) => t('combat.aim.range', { a, b });

  return (
    <div className="take">
      <header>
        <h1>{t('fight.gear.title')}</h1>
        <p>{t('fight.gear.line')}</p>
      </header>
      <div className="take-cards">
        {cards.map(({ item, worn, blow, ac }, i) => {
          const slot = item.kind === 'weapon' ? null : item.category === 'shield' ? ('offHand' as const) : ('armor' as const);
          return (
            <button key={item.id} type="button" className="take-card" onClick={() => press(() => onTake(worn))}>
              <kbd>{i + 1}</kbd>
              <FigureView outfit={heroOutfit(worn)!} width={124} height={pageSize().height < 780 ? 80 : 104} />
              <span className="take-words">
                <b>{t(`fight.gear.${item.id}.name`)}</b>
                <small>{slot ? t('fight.gear.replaces', { slot: t(slot === 'offHand' ? 'fight.gear.shield' : 'fight.gear.body'), old: nameOf(slot) }) : t('fight.gear.twoHanded')}</small>
                <span>{t(`fight.gear.${item.id}.power`)}</span>
                <span className="take-stats">
                  {blow.join() !== now.blow.join() && <span>{t('fight.gear.damage')}<i>{range(now.blow)}</i><em className={blow[1] < now.blow[1] ? 'take-worse' : ''}>{range(blow)}</em></span>}
                  {ac !== now.ac && <span>{t('fight.gear.armor')}<i>{now.ac}</i><em className={ac < now.ac ? 'take-worse' : ''}>{ac}</em></span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <Button size="lg" onClick={onLeave}>{t('fight.gear.leave', { n: gold })}</Button>
    </div>
  );
}
