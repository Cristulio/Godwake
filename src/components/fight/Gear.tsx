import { useEffect } from 'react';
import { getItem } from '../../content/items';
import { NAMED_GEAR } from '../../content/items/named';
import { computeAC } from '../../engine/character/derived';
import { EQUIP_SLOTS, equippedInventoryIndices, equipDenialReason, equipItem, slotForItem, type EquipSlot } from '../../engine/character/equip';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { press } from '../combat/ActionBar';
import { itemIconName } from '../inventory/itemIconName';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { FigureView } from './FigureView';
import { blowOf } from './outlook';
import { heroOutfit } from './wardrobe';

const EMPTY_ICON: Record<EquipSlot, string> = { mainHand: 'attack', offHand: 'shield', armor: 'medium', helm: 'helm', amulet: 'amulet', ring1: 'ring', ring2: 'ring', belt: 'belt', boots: 'boots' };

/** What the hero has on, what is in the bag, and one click between them. */
export function Gear({ character, onChange, onNext }: { character: Character; onChange: (c: Character) => void; onNext: () => void }) {
  const { t, tc } = useT();
  const nameOf = (id: string) => tc('items', id, 'name', getItem(id).name);
  const powerOf = (id: string) => (NAMED_GEAR.some((g) => g.id === id) ? t(`fight.gear.${id}.power`) : null);
  const worn = equippedInventoryIndices(character);
  const bag = character.inventory.map(({ itemId }, index) => ({ itemId, index })).filter(({ itemId, index }) => !worn.has(index) && slotForItem(itemId) && !equipDenialReason(character, itemId));
  const [low, high] = blowOf(character);
  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Enter' && !(e.target as Element).matches?.('button') && !document.querySelector('.modal') && press(onNext);
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [onNext]);

  return (
    <div className="take gear">
      <div className="gear-page">
        <section className="gear-body">
          <FigureView outfit={heroOutfit(character)!} width={104} height={118} />
          <p><span>{t('fight.gear.damage')}</span><b>{t('combat.aim.range', { a: low, b: high })}</b></p>
          <p><span>{t('fight.gear.armor')}</span><b>{computeAC(character)}</b></p>
        </section>
        <section>
          <h1>{t('fight.gear.wearing')}</h1>
          <ul className="gear-slots">
            {EQUIP_SLOTS.map((slot) => {
              const id = character.equipped[slot]?.itemId;
              return (
                <li key={slot} className={id ? '' : 'gear-empty'}>
                  <span className="fight-box"><Icon name={id ? itemIconName(getItem(id)) : EMPTY_ICON[slot]} size={48} /></span>
                  <span><small>{t(`fight.gear.slot.${slot}`)}</small><b>{id ? nameOf(id) : t('fight.gear.emptySlot')}</b></span>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h1>{t('fight.gear.bag')}</h1>
          <p className="gear-note">{t('fight.gear.bagNote')}</p>
          <div className="gear-bag">
            {bag.map(({ itemId, index }) => (
              <button key={index} type="button" onClick={() => press(() => onChange(equipItem(character, index)))}>
                <span className="fight-box"><Icon name={itemIconName(getItem(itemId))} size={48} /></span>
                <span><small>{t(`fight.gear.slot.${slotForItem(itemId)}`)}</small><b>{nameOf(itemId)}</b>{powerOf(itemId) && <span>{powerOf(itemId)}</span>}</span>
              </button>
            ))}
            {!bag.length && <p className="gear-note">{t('fight.gear.bagEmpty')}</p>}
          </div>
        </section>
      </div>
      <Button variant="primary" size="lg" onClick={onNext}>{t('fight.gear.next')}</Button>
    </div>
  );
}
