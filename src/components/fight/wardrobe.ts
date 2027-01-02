import type { Character } from '../../types/character';
import { attackWeaponId } from '../../engine/combat/attack/playerAttack';
import { getItem } from '../../content/items';
import { isWildShaped } from '../../engine/character/derived';
import type { ClassId } from '../../schemas/ids';

export interface Outfit {
  name: string;
  pieces: string[];
}

/** How bright each body is under the same torch. Dark cloth and dark fur need more to be read. */
const GAIN: Record<string, number> = { fighter: 0.82, ranger: 1.35, wizard: 1.6, goblin: 1.1, skeleton: 0.75, karzok: 0.95, cur: 2,
  rogue: 2.5, bard: 1.3, druid: 1.35, monk: 1.5, barbarian: 1.05, bear: 1.2, imp: 1.5, 'imp-needler': 1.6, 'dust-mephit': 1.35, 'dust-mephit-elder': 1.3, stirge: 1.6, bugbear: 2.6, 'bugbear-headsman': 1.5, drillmaster: 1.5, 'gallows-wight': 1 };
export const lightOf = ({ name, pieces }: Outfit) => ({ gain: GAIN[name] ?? 0.9, black: pieces.includes('body-widow') });

const HEAVY = /plate|splint|panoply/;
const CHAIN = /chain|scale|ring|half/;

/** The weapons each hero has been drawn with. The first is for whatever isn't in the list; null, for bare hands. */
const ARMS: Partial<Record<ClassId, (string | null)[]>> = {
  fighter: ['longsword', 'zweihander', 'headsman'],
  barbarian: ['greataxe', 'axe', 'zweihander', 'longsword', 'hammer', 'mace', 'headsman'],
  paladin: ['longsword', 'mace', 'hammer', 'axe', 'zweihander', 'headsman'],
  rogue: ['rapier', 'dagger', 'shortsword'],
  bard: ['lute', 'rapier', 'dagger', 'shortsword'],
  druid: ['sickle', 'staff', 'dagger'],
  monk: [null, 'staff', 'sickle', 'spear'],
};
/** Which drawing stands for a weapon, by its name. The first that fits. */
const LOOKS: [RegExp, string][] = [
  [/headsman/, 'headsman'], [/lute/, 'lute'], [/rapier/, 'rapier'], [/dagger/, 'dagger'], [/kama|sickle/, 'sickle'], [/glaive|spear|javelin/, 'spear'], [/staff/, 'staff'], [/greataxe/, 'greataxe'], [/axe/, 'axe'], [/hammer/, 'hammer'],
  [/mace|flail/, 'mace'], [/greatsword/, 'zweihander'], [/shortsword/, 'shortsword'], [/sword/, 'longsword'],
];

/** An item with a name of its own looks like the plain thing it is. */
const baseOf = (id: string) => { const item = id ? getItem(id) : null; return `${id} ${item?.kind === 'weapon' ? (item.countsAs ?? '') : item?.kind === 'armor' ? item.category : ''}`; };

/** What the hero wears, as pieces. */
export function heroOutfit(c: Character): Outfit {
  if (c.classId === 'ranger') return { name: 'ranger', pieces: ['figure', 'cape'] };
  if (c.classId === 'wizard') return { name: 'wizard', pieces: ['figure'] };
  if (isWildShaped(c)) return { name: 'bear', pieces: ['figure'] };
  const arms = ARMS[c.classId]!;
  const worn = (slot: keyof Character['equipped']) => c.equipped[slot]?.itemId ?? '';
  const armor = baseOf(worn('armor')), off = baseOf(worn('offHand')), weapon = attackWeaponId(c) ?? '', item = weapon ? getItem(weapon) : null;
  const both = item?.kind === 'weapon' && item.properties.includes('two-handed'), look = LOOKS.find(([name]) => name.test(baseOf(weapon)))?.[1];
  const main = weapon && look && arms.includes(look) ? look : both && arms.includes('zweihander') ? 'zweihander' : arms[0];
  const body = c.classId !== 'fighter' ? 'figure' : armor.includes('widows-plate') ? 'body-widow' : HEAVY.test(armor) ? 'body-plate' : CHAIN.test(armor) ? 'body-chain' : 'body-leather';
  const shield = c.classId !== 'fighter' && c.classId !== 'paladin' ? null : off.includes('tollgate') ? 'off-tollgate' : both ? null : off.includes('buckler') ? 'off-buckler' : off.includes('shield') ? 'off-shield' : null;
  const second = c.classId === 'rogue' && /dagger|sword|rapier/.test(off) ? 'off-dagger' : null;
  return { name: c.classId, pieces: [body, shield ?? second, main && `main-${main}`, c.classId === 'fighter' && 'cape-red'].filter((p): p is string => !!p) };
}

const FOES: Record<string, Outfit> = {
  goblin: { name: 'goblin', pieces: ['figure'] },
  skeleton: { name: 'skeleton', pieces: ['figure'] },
  'plaguebound-cur': { name: 'cur', pieces: ['figure'] },
  'duergar-ilyich': { name: 'karzok', pieces: ['figure'] },
  'duergar-taskmaster': { name: 'karzok', pieces: ['figure'] },
  kobold: { name: 'kobold', pieces: ['figure'] },
  'bone-stalker': { name: 'bone-stalker', pieces: ['figure'] },
  stirge: { name: 'stirge', pieces: ['figure', 'wings'] },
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
