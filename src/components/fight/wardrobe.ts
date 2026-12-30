import type { Character } from '../../types/character';
import { attackWeaponId } from '../../engine/combat/attack/playerAttack';
import { getItem } from '../../content/items';

export interface Outfit {
  name: string;
  pieces: string[];
}

/** How bright each body is under the same torch. Dark cloth and dark fur need more to be read. */
const GAIN: Record<string, number> = { fighter: 0.82, ranger: 1.35, wizard: 1.6, goblin: 1.1, skeleton: 0.75, karzok: 0.95, cur: 2 };
export const lightOf = ({ name, pieces }: Outfit) => ({ gain: GAIN[name] ?? 1.5, black: pieces.includes('body-widow') });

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
  const item = weapon ? getItem(weapon) : null;
  const both = item?.kind === 'weapon' && item.properties.includes('two-handed');
  return {
    name: 'fighter',
    pieces: [
      body,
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
  'duergar-ilyich': { name: 'karzok', pieces: ['figure'] },
  'duergar-taskmaster': { name: 'karzok', pieces: ['figure'] },
  kobold: { name: 'kobold', pieces: ['figure'] },
  'goblin-warden': { name: 'goblin-warden', pieces: ['figure'] },
  hobgoblin: { name: 'hobgoblin', pieces: ['figure', 'off-shield'] },
  'hobgoblin-drillmaster': { name: 'drillmaster', pieces: ['figure'] },
  'animated-armor': { name: 'animated-armor', pieces: ['figure'] },
  'cell-wight': { name: 'cell-wight', pieces: ['figure'] },
  'gallows-wight': { name: 'gallows-wight', pieces: ['figure'] },
  bugbear: { name: 'bugbear', pieces: ['figure'] },
  'bugbear-headsman': { name: 'bugbear-headsman', pieces: ['figure'] },
  ghoul: { name: 'ghoul', pieces: ['figure'] },
  'famished-ghast': { name: 'ghast', pieces: ['figure'] },
  imp: { name: 'imp', pieces: ['figure', 'wings'] },
  'imp-needler': { name: 'imp-needler', pieces: ['figure', 'wings'] },
  'dust-mephit': { name: 'dust-mephit', pieces: ['figure', 'wings'] },
  'dust-mephit-elder': { name: 'dust-mephit-elder', pieces: ['figure', 'wings'] },
};

export const foeOutfit = (defId: string): Outfit | null => FOES[defId] ?? null;
