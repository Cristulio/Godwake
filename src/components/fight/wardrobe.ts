import type { Character } from '../../types/character';
import { attackWeaponId } from '../../engine/combat/attack/playerAttack';
import { getItem } from '../../content/items';

export interface Outfit {
  name: string;
  pieces: string[];
}

/** How bright each body is under the same torch. Dark cloth and dark fur need more to be read. */
const GAIN: Record<string, number> = { fighter: 1.75, ranger: 1.45, wizard: 2.3, goblin: 1.9, skeleton: 1.25, karzok: 1.8, cur: 2.6 };
export const gainOf = ({ name }: Outfit) => GAIN[name] ?? 1.5;

const HEAVY = /plate|splint/;
const CHAIN = /chain|scale|ring|half/;

/** What the hero wears, as pieces. Classes without a wardrobe yet wear their one outfit. */
export function heroOutfit(c: Character): Outfit | null {
  if (c.classId === 'ranger') return { name: 'ranger', pieces: ['figure', 'cape'] };
  if (c.classId === 'wizard') return { name: 'wizard', pieces: ['figure'] };
  if (c.classId !== 'fighter') return null;
  const worn = (slot: keyof Character['equipped']) => c.equipped[slot]?.itemId ?? '';
  const armor = worn('armor'), off = worn('offHand'), weapon = attackWeaponId(c) ?? '';
  const body = armor === 'widows-plate' ? 'body-widow' : HEAVY.test(armor) ? 'body-plate' : CHAIN.test(armor) ? 'body-chain' : 'body-leather';
  const plated = body === 'body-plate' || body === 'body-widow';
  const item = weapon ? getItem(weapon) : null;
  const both = item?.kind === 'weapon' && item.properties.includes('two-handed');
  return {
    name: 'fighter',
    pieces: [
      body,
      plated ? 'boots-plate' : 'boots-leather',
      worn('helm') ? 'head-helm' : body === 'body-chain' ? 'head-coif' : 'head-bare',
      ...(off === 'tollgate' ? ['off-tollgate'] : off.includes('buckler') ? ['off-buckler'] : off.includes('shield') && !both ? ['off-shield'] : []),
      weapon === 'headsman' ? 'main-headsman' : both ? 'main-zweihander' : 'main-longsword',
      'cape-red',
    ],
  };
}

const FOES: Record<string, Outfit> = {
  goblin: { name: 'goblin', pieces: ['figure'] },
  skeleton: { name: 'skeleton', pieces: ['figure'] },
  'plaguebound-cur': { name: 'cur', pieces: ['figure'] },
  'duergar-ilyich': { name: 'karzok', pieces: ['figure', 'cape'] },
};

export const foeOutfit = (defId: string): Outfit | null => FOES[defId] ?? null;
