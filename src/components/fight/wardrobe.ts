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
  rogue: 2.5, bard: 1.3, druid: 1.35, monk: 1.5, barbarian: 1.05, bear: 1.3, imp: 1.5, 'imp-needler': 1.6, 'dust-mephit': 1.35, 'dust-mephit-elder': 1.3, stirge: 1.6, bugbear: 2.6, 'bugbear-headsman': 1.5, drillmaster: 1.5, 'gallows-wight': 1,
  'warden-lictor': 1.5, 'asylum-director': 1.8, 'drow-matron-mother': 2, 'drow-war-priestess': 1.15, 'bonebound-test-subject': 1.1, 'athkatla-magistrate': 1.1,
  'ashen-chorister': 1.2, 'cycle-shepherd': 1.25, 'brine-archivist': 1.9, 'drowned-acolyte': 2.2, 'ink-drowned-scholar': 1.4, 'ember-conscript': 1.35, 'gravesmoke-revenant': 1.25, 'pyre-chaplain': 1.8, 'ashchoke-herald': 1.6,
  'bodhi-spawn': 1.25, 'defiled-dryad': 1.25, 'suldanessellar-warpriest': 1.45, irenicus: 2.3, 'burning-dead': 1.6, 'fire-giant-shaman': 1.15, 'sendai-handmaiden': 1.15, sendai: 1.15, melissan: 2.1, 'slayer-echo': 1.3,
  'slayer-hound': 0.7, 'hollow-gaze': 0.45, 'page-wraith': 0.4, 'mind-leech': 0.55, 'sphere-aberration': 0.55, drider: 1.6, 'starflensed-mawn': 1.7, 'devourer-of-selfishness': 1.6, 'spider-broodmother': 2, 'cinderwake-hound': 2, 'shadow-hound': 1.3, 'void-warden': 1.5, 'tidebound-codex': 1.15 };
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
  // Chapter 2
  'bandit-captain': { name: 'bandit-captain', pieces: ['figure'] },
  'cowled-conjurer': { name: 'cowled-conjurer', pieces: ['figure'] },
  'cowled-enforcer': { name: 'cowled-enforcer', pieces: ['figure'] },
  'cowled-houndmaster': { name: 'cowled-houndmaster', pieces: ['figure'] },
  'cowled-magus': { name: 'cowled-magus', pieces: ['figure'] },
  'cowled-wardpriest': { name: 'cowled-wardpriest', pieces: ['figure'] },
  'cult-fanatic': { name: 'cult-fanatic', pieces: ['figure'] },
  'lash-captain': { name: 'lash-captain', pieces: ['figure'] },
  shadow: { name: 'shadow', pieces: ['figure'] },
  'slaver-cuirassier': { name: 'slaver-cuirassier', pieces: ['figure', 'off-shield'] },
  'slaver-overseer': { name: 'slaver-overseer', pieces: ['figure'] },
  'athkatla-magistrate': { name: 'athkatla-magistrate', pieces: ['figure'] },
  // Chapter 3
  'asylum-fleshwright': { name: 'asylum-fleshwright', pieces: ['figure'] },
  'bonebound-test-subject': { name: 'bonebound-test-subject', pieces: ['figure'] },
  'gibbering-husk': { name: 'gibbering-husk', pieces: ['figure'] },
  'hollow-sage': { name: 'hollow-sage', pieces: ['figure'] },
  'mad-mage-prisoner': { name: 'mad-mage-prisoner', pieces: ['figure'] },
  'warden-lictor': { name: 'warden-lictor', pieces: ['figure'] },
  'wardens-apprentice': { name: 'wardens-apprentice', pieces: ['figure'] },
  'asylum-director': { name: 'asylum-director', pieces: ['figure'] },
  // Chapter 4
  'drow-crossbowman': { name: 'drow-crossbowman', pieces: ['figure'] },
  'drow-war-priestess': { name: 'drow-war-priestess', pieces: ['figure'] },
  'drow-warrior': { name: 'drow-warrior', pieces: ['figure', 'off-shield'] },
  'mind-flayer-fragment': { name: 'mind-flayer-fragment', pieces: ['figure'] },
  'drow-matron-mother': { name: 'drow-matron-mother', pieces: ['figure'] },
  // Chapter 5
  'apostle-of-stillness': { name: 'apostle-of-stillness', pieces: ['figure'] },
  'ashen-chorister': { name: 'ashen-chorister', pieces: ['figure'] },
  'cycle-shepherd': { name: 'cycle-shepherd', pieces: ['figure'] },
  'deathless-penitent': { name: 'deathless-penitent', pieces: ['figure'] },
  'fallen-archon': { name: 'fallen-archon', pieces: ['figure'] },
  'hollow-seraph': { name: 'hollow-seraph', pieces: ['figure'] },
  'reborn-husk': { name: 'reborn-husk', pieces: ['figure'] },
  'hollow-dawn': { name: 'hollow-dawn', pieces: ['figure'] },
  // Chapter 6
  'axle-warden': { name: 'axle-warden', pieces: ['figure'] },
  'cycle-revenant': { name: 'cycle-revenant', pieces: ['figure'] },
  'fate-spinner': { name: 'fate-spinner', pieces: ['figure'] },
  'karmic-echo': { name: 'karmic-echo', pieces: ['figure'] },
  'loom-apostle': { name: 'loom-apostle', pieces: ['figure'] },
  'the-unmade': { name: 'the-unmade', pieces: ['figure'] },
  'the-unwound': { name: 'the-unwound', pieces: ['figure'] },
  'threadbare-penitent': { name: 'threadbare-penitent', pieces: ['figure'] },
  // Chapter 7
  'brine-archivist': { name: 'brine-archivist', pieces: ['figure'] },
  'drowned-acolyte': { name: 'drowned-acolyte', pieces: ['figure'] },
  'drowned-custodian': { name: 'drowned-custodian', pieces: ['figure'] },
  'drowned-mnemonic': { name: 'drowned-mnemonic', pieces: ['figure'] },
  'ink-drowned-scholar': { name: 'ink-drowned-scholar', pieces: ['figure'] },
  'the-unindexed': { name: 'the-unindexed', pieces: ['figure'] },
  // Chapter 8
  'ashchoke-herald': { name: 'ashchoke-herald', pieces: ['figure'] },
  'ashen-marshal': { name: 'ashen-marshal', pieces: ['figure'] },
  'ember-conscript': { name: 'ember-conscript', pieces: ['figure'] },
  'gravesmoke-revenant': { name: 'gravesmoke-revenant', pieces: ['figure'] },
  'pyre-chaplain': { name: 'pyre-chaplain', pieces: ['figure'] },
  'slag-colossus': { name: 'slag-colossus', pieces: ['figure'] },
  'slagbound-legionary': { name: 'slagbound-legionary', pieces: ['figure', 'off-shield'] },
  // Chapter 9
  'glasswright-duelist': { name: 'glasswright-duelist', pieces: ['figure'] },
  'mask-chamberlain': { name: 'mask-chamberlain', pieces: ['figure'] },
  'masque-wisp': { name: 'masque-wisp', pieces: ['figure'] },
  'masquerade-warden': { name: 'masquerade-warden', pieces: ['figure'] },
  'mirror-double': { name: 'mirror-double', pieces: ['figure'] },
  'pale-favourite': { name: 'pale-favourite', pieces: ['figure'] },
  'the-hollow-pretender': { name: 'the-hollow-pretender', pieces: ['figure'] },
  'veilsworn-courtier': { name: 'veilsworn-courtier', pieces: ['figure'] },
  // Chapter 10
  'bodhi-spawn': { name: 'bodhi-spawn', pieces: ['figure'] },
  'defiled-dryad': { name: 'defiled-dryad', pieces: ['figure'] },
  'defiled-treant': { name: 'defiled-treant', pieces: ['figure'] },
  'palace-golem': { name: 'palace-golem', pieces: ['figure'] },
  rakshasa: { name: 'rakshasa', pieces: ['figure'] },
  'suldanessellar-archer': { name: 'suldanessellar-archer', pieces: ['figure'] },
  'suldanessellar-bladesinger': { name: 'suldanessellar-bladesinger', pieces: ['figure'] },
  'suldanessellar-warpriest': { name: 'suldanessellar-warpriest', pieces: ['figure'] },
  // Chapter 11
  'avatar-of-wrath': { name: 'avatar-of-wrath', pieces: ['figure'] },
  'hoarding-fiend-of-greed': { name: 'hoarding-fiend-of-greed', pieces: ['figure'] },
  irenicus: { name: 'irenicus', pieces: ['figure'] },
  'mirror-of-pride': { name: 'mirror-of-pride', pieces: ['figure'] },
  'slayer-shade': { name: 'slayer-shade', pieces: ['figure'] },
  'spined-abishai': { name: 'spined-abishai', pieces: ['figure'] },
  'wraith-of-fear': { name: 'wraith-of-fear', pieces: ['figure'] },
  // Chapter 12
  'burning-dead': { name: 'burning-dead', pieces: ['figure'] },
  'fire-giant': { name: 'fire-giant', pieces: ['figure'] },
  'fire-giant-shaman': { name: 'fire-giant-shaman', pieces: ['figure'] },
  'fire-giant-warlord': { name: 'fire-giant-warlord', pieces: ['figure'] },
  'gromnir-defender': { name: 'gromnir-defender', pieces: ['figure'] },
  'half-giant-siegebreaker': { name: 'half-giant-siegebreaker', pieces: ['figure'] },
  'saradush-marauder': { name: 'saradush-marauder', pieces: ['figure'] },
  'yaga-shura': { name: 'yaga-shura', pieces: ['figure'] },
  // Chapter 13
  'half-dragon-reaver': { name: 'half-dragon-reaver', pieces: ['figure'] },
  'kuo-toa-deepguard': { name: 'kuo-toa-deepguard', pieces: ['figure'] },
  'petrified-ambusher': { name: 'petrified-ambusher', pieces: ['figure'] },
  sendai: { name: 'sendai', pieces: ['figure'] },
  'sendai-handmaiden': { name: 'sendai-handmaiden', pieces: ['figure'] },
  // Chapter 14
  'blood-fiend': { name: 'blood-fiend', pieces: ['figure'] },
  'essence-warden': { name: 'essence-warden', pieces: ['figure'] },
  'marilith-warden': { name: 'marilith-warden', pieces: ['figure'] },
  melissan: { name: 'melissan', pieces: ['figure'] },
  'murder-herald': { name: 'murder-herald', pieces: ['figure'] },
  'slayer-echo': { name: 'slayer-echo', pieces: ['figure'] },
  'throne-abishai': { name: 'throne-abishai', pieces: ['figure'] },
  'ascendant-slayer': { name: 'ascendant-slayer', pieces: ['figure'] },
  'deathless-ascendant': { name: 'deathless-ascendant', pieces: ['figure'] },
  // On four legs, on eight, or on none
  abazigal: { name: 'abazigal', pieces: ['figure', 'wings'] },
  'bhaal-essence-mote': { name: 'bhaal-essence-mote', pieces: ['figure'] },
  'blue-wyrmling': { name: 'blue-wyrmling', pieces: ['figure', 'wings'] },
  'cavern-hunting-spider': { name: 'cavern-hunting-spider', pieces: ['figure'] },
  'cinderwake-hound': { name: 'cinderwake-hound', pieces: ['figure'] },
  'devourer-of-selfishness': { name: 'devourer-of-selfishness', pieces: ['figure'] },
  drider: { name: 'drider', pieces: ['figure'] },
  driderling: { name: 'driderling', pieces: ['figure'] },
  'gloaming-eye': { name: 'gloaming-eye', pieces: ['figure'] },
  'godsblood-welter': { name: 'godsblood-welter', pieces: ['figure'] },
  'heart-ember': { name: 'heart-ember', pieces: ['figure'] },
  'hollow-gaze': { name: 'hollow-gaze', pieces: ['figure'] },
  'mind-leech': { name: 'mind-leech', pieces: ['figure'] },
  nizidramaniiyt: { name: 'nizidramaniiyt', pieces: ['figure', 'wings'] },
  'page-wraith': { name: 'page-wraith', pieces: ['figure'] },
  'shadow-hound': { name: 'shadow-hound', pieces: ['figure'] },
  'slayer-hound': { name: 'slayer-hound', pieces: ['figure'] },
  'sphere-aberration': { name: 'sphere-aberration', pieces: ['figure'] },
  'spider-broodmother': { name: 'spider-broodmother', pieces: ['figure'] },
  'starflensed-mawn': { name: 'starflensed-mawn', pieces: ['figure'] },
  'stormscale-drake': { name: 'stormscale-drake', pieces: ['figure', 'wings'] },
  'tidebound-codex': { name: 'tidebound-codex', pieces: ['figure'] },
  'witness-mote': { name: 'witness-mote', pieces: ['figure'] },
  'void-warden': { name: 'void-warden', pieces: ['figure'] },
};

export const foeOutfit = (defId: string): Outfit | null => FOES[defId] ?? null;
