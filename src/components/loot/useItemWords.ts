import { POWER_GEAR, POWER_SETS, type Place } from '../../content/items/powers';
import { getItem } from '../../content/items';
import { isRelic } from '../../content/relics';
import { slotForItem, type EquipSlot } from '../../engine/character/equip';
import { setPiecesWorn } from '../../engine/items/worn';
import { useT } from '../../i18n/useT';
import type { Character } from '../../types/character';

const PLACE_OF: Record<EquipSlot, Place> = { mainHand: 'weapon', offHand: 'off', helm: 'head', armor: 'body', boots: 'boots' };

/** What to call a thing and what to say of it. */
export function useItemWords() {
  const { t, tc } = useT();
  const placeName = (slot: EquipSlot) => t(`gear.place.${PLACE_OF[slot]}`);
  return {
    placeName,
    nameOf: (id: string): string => (isRelic(id) ? t(`powers.${id}.name`) : tc('items', id, 'name', getItem(id).name)),
    /** Where it goes, and that it takes both hands when it does. */
    placeOf: (id: string): string => {
      const item = getItem(id);
      const slot = slotForItem(id);
      if (item.kind === 'weapon' && item.properties.includes('two-handed')) return t('gear.bothHands');
      return slot ? placeName(slot) : '';
    },
    /** What it does, one rule per line. A set piece says what two and three of them do. */
    rulesOf: (id: string, character?: Character): { text: string; label?: string; on?: boolean }[] => {
      const gear = POWER_GEAR.get(id);
      if (gear?.power || isRelic(id)) return [{ text: t(`powers.${id}.power`) }];
      if (!gear?.set) return [];
      const worn = character ? setPiecesWorn(character, gear.set) : 0;
      return [
        { label: t('gear.pieces', { n: 2 }), text: t(`powers.${gear.set}.two`), on: worn >= 2 },
        { label: t('gear.pieces', { n: POWER_SETS[gear.set].pieces.length }), text: t(`powers.${gear.set}.three`), on: worn >= 3 },
      ];
    },
    flavorOf: (id: string): string | null => (POWER_GEAR.get(id)?.power || isRelic(id) ? t(`powers.${id}.flavor`) : null),
    setOf: (id: string) => POWER_GEAR.get(id)?.set,
  };
}
