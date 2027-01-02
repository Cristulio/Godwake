import { POWER_GEAR, POWER_SETS, type PowerSetId } from '../../content/items/powers';
import { RELIC_KINDS } from '../../content/relics';
import { EQUIP_SLOTS } from '../../engine/character/equip';
import { nameOf } from '../../engine/combat/powers/memory';
import { setPiecesWorn, type Power } from '../../engine/items/worn';
import { t } from '../../i18n';
import type { Character } from '../../types/character';

export interface PowerWorn {
  /** The id the texts and the stage know it by. */
  id: string;
  /** Whose painting stands for it. */
  picture: string;
  name: string;
  rules: string[];
}

/** The name and the painting a power goes by. `id`: an item, a relic, a blessing, a gift, or a set, which shows its armor. */
export const powerSign = (id: string): Pick<PowerWorn, 'name' | 'picture'> => ({ name: nameOf(id as Power), picture: id in POWER_SETS ? `${id}-body` : id });

/** Everything that can do something in a fight: items, the set when two pieces are on, and the relics that aren't for the road. */
export function powersWorn(character: Readonly<Character>): PowerWorn[] {
  const power = (id: string): PowerWorn => ({ id, ...powerSign(id), rules: [t(`powers.${id}.power`)] });
  const items = EQUIP_SLOTS.flatMap((slot) => {
    const id = character.equipped[slot]?.itemId;
    return id && POWER_GEAR.get(id)?.power ? [power(id)] : [];
  });
  const sets = (Object.keys(POWER_SETS) as PowerSetId[]).flatMap((set): PowerWorn[] => {
    const worn = setPiecesWorn(character, set);
    return worn < 2 ? [] : [{ id: set, ...powerSign(set), rules: (worn < 3 ? ['two'] : ['two', 'three']).map((k) => t(`powers.${set}.${k}`)) }];
  });
  const road: readonly string[] = RELIC_KINDS.road;
  return [...items, ...sets, ...(character.powerRelics ?? []).filter((id) => !road.includes(id)).map(power)];
}
