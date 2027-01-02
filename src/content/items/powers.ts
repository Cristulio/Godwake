import { AccessorySchema, ArmorSchema, WeaponSchema, type Armor, type Item, type Weapon } from '../../schemas/item';
import type { ClassId } from '../../schemas/ids';

/** The five places a hero wears something in. */
export type Place = 'weapon' | 'off' | 'head' | 'body' | 'boots';

const EVERYONE: readonly ClassId[] = ['fighter', 'barbarian', 'rogue', 'paladin', 'ranger', 'monk', 'wizard', 'druid', 'bard'];
const FIGHTERS: readonly ClassId[] = ['fighter', 'barbarian', 'paladin'];

type Blade = Omit<Weapon, 'id' | 'kind' | 'name'>;
const weapon = (id: string, name: string, blade: Blade): Item => WeaponSchema.parse({ id, kind: 'weapon', name, ...blade });
const offHand = (id: string, name: string, kind: Pick<Armor, 'category' | 'baseAC' | 'handsFree'>): Item => ArmorSchema.parse({ id, kind: 'armor', name, ...kind });
const coat = (id: string, name: string): Item => ArmorSchema.parse({ id, kind: 'armor', name, category: 'light', baseAC: 12, fitted: true });
const worn = (id: string, name: string, accessorySlot: 'helm' | 'boots'): Item => AccessorySchema.parse({ id, kind: 'accessory', name, accessorySlot });

const GREATSWORD: Blade = { category: 'martial', damage: '1d12', damageType: 'slashing', properties: ['heavy', 'two-handed'], damageMod: 4, countsAs: 'greatsword' };
const GREATAXE: Blade = { category: 'martial', damage: '1d12', damageType: 'slashing', properties: ['heavy', 'two-handed'], damageMod: 4, countsAs: 'greataxe' };
const SWORD: Blade = { category: 'martial', damage: '1d8', versatileDamage: '1d10', damageType: 'slashing', properties: ['finesse', 'versatile'], damageMod: 2, countsAs: 'longsword' };
const SHORT_SWORD: Blade = { category: 'martial', damage: '1d6', damageType: 'piercing', properties: ['finesse', 'light'], damageMod: 3, countsAs: 'shortsword' };
const DAGGER: Blade = { category: 'simple', damage: '1d4', damageType: 'piercing', properties: ['finesse', 'light'], attackMod: 1, damageMod: 2, countsAs: 'dagger' };
const LONGBOW: Blade = { category: 'martial', damage: '1d8', damageType: 'piercing', properties: ['ammunition', 'two-handed', 'heavy'], range: [150, 600], damageMod: 3, countsAs: 'longbow' };
const STAFF: Blade = { category: 'simple', damage: '1d6', versatileDamage: '1d8', damageType: 'bludgeoning', properties: ['versatile'], damageMod: 2, countsAs: 'quarterstaff' };
const WRAPS: Blade = { category: 'simple', damage: '1d6', damageType: 'bludgeoning', properties: ['finesse', 'light'], damageMod: 2, countsAs: 'monk-fists', overHands: 'fists' };
const CLAWS: Blade = { category: 'simple', damage: '1d6', damageType: 'slashing', properties: ['finesse', 'light'], casterWeapon: true, damageMod: 2, countsAs: 'beast-claws', overHands: 'claws' };
const LUTE: Blade = { category: 'simple', damage: '1d8', damageType: 'thunder', properties: [], casterWeapon: true, damageMod: 2, countsAs: 'war-lute' };
const SHIELD = { category: 'shield', baseAC: 3 } as const;
/** An orb or a book takes the hand. A charm, a quiver or a bell doesn't. */
const HELD = { category: 'trinket', baseAC: 0 } as const;
const HUNG = { ...HELD, handsFree: true } as const;

/** Each weapon, armor and trinket with a power: where it goes, who can wear it, and its plain numbers. */
const WEAPONS = {
  headsman: [FIGHTERS, weapon('headsman', 'Headsman', GREATSWORD)],
  'the-patient-man': [FIGHTERS, weapon('the-patient-man', 'The Patient Man', GREATAXE)],
  'old-grudge': [['fighter', 'barbarian', 'paladin', 'ranger', 'bard'], weapon('old-grudge', 'Old Grudge', SWORD)],
  'last-coin': [['fighter', 'barbarian', 'paladin', 'rogue', 'ranger', 'bard'], weapon('last-coin', 'Last Coin', SHORT_SWORD)],
  'first-impression': [['rogue', 'ranger', 'bard'], weapon('first-impression', 'First Impression', DAGGER)],
  'quiet-word': [['rogue'], weapon('quiet-word', 'Quiet Word', DAGGER)],
  'two-birds': [['ranger'], weapon('two-birds', 'Two Birds', LONGBOW)],
  'third-time': [['ranger'], weapon('third-time', 'Third Time', LONGBOW)],
  'long-goodbye': [['ranger'], weapon('long-goodbye', 'Long Goodbye', LONGBOW)],
  'spent-candle': [['wizard', 'druid'], weapon('spent-candle', 'Spent Candle', STAFF)],
  cinderwick: [['wizard', 'druid'], weapon('cinderwick', 'Cinderwick', STAFF)],
  'crowd-pleaser': [['wizard', 'druid'], weapon('crowd-pleaser', 'Crowd Pleaser', STAFF)],
  'loud-knuckles': [['monk'], weapon('loud-knuckles', 'Loud Knuckles', WRAPS)],
  'open-door': [['monk'], weapon('open-door', 'Open Door', WRAPS)],
  'borrowed-breath': [['monk'], weapon('borrowed-breath', 'Borrowed Breath', WRAPS)],
  'bears-share': [['druid'], weapon('bears-share', "Bear's Share", CLAWS)],
  encore: [['bard'], weapon('encore', 'Encore', LUTE)],
} satisfies Pieces;

const OFF_HAND = {
  tollgate: [FIGHTERS, offHand('tollgate', 'Tollgate', SHIELD)],
  'low-door': [FIGHTERS, offHand('low-door', 'Low Door', SHIELD)],
  'second-opinion': [['fighter', 'barbarian', 'rogue', 'ranger'], weapon('second-opinion', 'Second Opinion', { ...SHORT_SWORD, damageMod: 2 })],
  'crows-foot': [['rogue', 'ranger', 'monk', 'bard'], offHand('crows-foot', "Crow's Foot", HUNG)],
  'hollow-quiver': [['ranger'], offHand('hollow-quiver', 'Hollow Quiver', HUNG)],
  'small-bell': [EVERYONE, offHand('small-bell', 'Small Bell', HUNG)],
  'ember-jar': [['wizard', 'druid', 'bard', 'monk'], offHand('ember-jar', 'Ember Jar', HELD)],
  'index-of-small-mistakes': [['wizard', 'druid', 'bard'], offHand('index-of-small-mistakes', 'Index of Small Mistakes', HELD)],
} satisfies Pieces;

const HEAD = {
  'the-tally': [EVERYONE, worn('the-tally', 'The Tally', 'helm')],
  'crown-of-bad-ideas': [EVERYONE, worn('crown-of-bad-ideas', 'Crown of Bad Ideas', 'helm')],
  blindfold: [EVERYONE, worn('blindfold', 'Blindfold', 'helm')],
  'plague-mask': [EVERYONE, worn('plague-mask', 'Plague Mask', 'helm')],
  'jacks-cap': [EVERYONE, worn('jacks-cap', "Jack's Cap", 'helm')],
  'duelists-mask': [EVERYONE, worn('duelists-mask', "Duelist's Mask", 'helm')],
  'drunkards-hat': [EVERYONE, worn('drunkards-hat', "Drunkard's Hat", 'helm')],
} satisfies Pieces;

const BODY = {
  'widows-plate': [EVERYONE, coat('widows-plate', "Widow's Plate")],
  'briar-coat': [EVERYONE, coat('briar-coat', 'Briar Coat')],
  'slow-debt': [EVERYONE, coat('slow-debt', 'Slow Debt')],
  'fencers-coat': [EVERYONE, coat('fencers-coat', "Fencer's Coat")],
  'red-ledger': [EVERYONE, coat('red-ledger', 'Red Ledger')],
  'scar-coat': [EVERYONE, coat('scar-coat', 'Scar Coat')],
  'fools-motley': [EVERYONE, coat('fools-motley', "Fool's Motley")],
} satisfies Pieces;

const BOOTS = {
  'dead-mans-boots': [EVERYONE, worn('dead-mans-boots', "Dead Man's Boots", 'boots')],
  'early-bird': [EVERYONE, worn('early-bird', 'Early Bird', 'boots')],
  'waiting-shoes': [EVERYONE, worn('waiting-shoes', 'Waiting Shoes', 'boots')],
  'wandering-soles': [EVERYONE, worn('wandering-soles', 'Wandering Soles', 'boots')],
  'dancing-shoes': [EVERYONE, worn('dancing-shoes', 'Dancing Shoes', 'boots')],
  'road-worn': [EVERYONE, worn('road-worn', 'Road Worn', 'boots')],
} satisfies Pieces;

type Pieces = Record<string, readonly [heroes: readonly ClassId[], item: Item]>;

export type ItemPower = keyof typeof WEAPONS | keyof typeof OFF_HAND | keyof typeof HEAD | keyof typeof BODY | keyof typeof BOOTS;

/** One set per hero, three pieces each. The head, the body and the boots carry them, so the hands stay free. */
export const POWER_SETS = {
  'warlords-panoply': { hero: 'fighter', pieces: ["Warlord's Helm", "Warlord's Armor", "Warlord's Boots"] },
  'bloodrage-wrath': { hero: 'barbarian', pieces: ['Bloodrage Helm', 'Bloodrage Hide', 'Bloodrage Boots'] },
  'nightveil-garb': { hero: 'rogue', pieces: ['Nightveil Hood', 'Nightveil Leathers', 'Nightveil Boots'] },
  'oathbound-regalia': { hero: 'paladin', pieces: ['Oathbound Helm', 'Oathbound Armor', 'Oathbound Boots'] },
  'wolfpack-kit': { hero: 'ranger', pieces: ['Wolfpack Hood', 'Wolfpack Coat', 'Wolfpack Boots'] },
  'cloudstep-regalia': { hero: 'monk', pieces: ['Cloudstep Headband', 'Cloudstep Robe', 'Cloudstep Sandals'] },
  'arcanists-study': { hero: 'wizard', pieces: ["Arcanist's Hood", "Arcanist's Robe", "Arcanist's Slippers"] },
  'greenmantle-vestments': { hero: 'druid', pieces: ['Greenmantle Hood', 'Greenmantle Hide', 'Greenmantle Boots'] },
  'troubadours-motley': { hero: 'bard', pieces: ["Troubadour's Hat", "Troubadour's Coat", "Troubadour's Shoes"] },
} as const satisfies Record<string, { hero: ClassId; pieces: readonly [head: string, body: string, boots: string] }>;

export type PowerSetId = keyof typeof POWER_SETS;

export interface PowerGear {
  item: Item;
  place: Place;
  heroes: readonly ClassId[];
  /** What it does in a fight. A piece of a set does nothing by itself. */
  power?: ItemPower;
  set?: PowerSetId;
}

const inPlace = (place: Place, pieces: Pieces): PowerGear[] =>
  Object.entries(pieces).map(([power, [heroes, item]]) => ({ item, place, heroes, power: power as ItemPower }));

const setPieces = (set: PowerSetId): PowerGear[] => {
  const { hero, pieces: [head, body, boots] } = POWER_SETS[set];
  const piece = (place: Place, item: Item): PowerGear => ({ item, place, heroes: [hero], set });
  return [
    piece('head', worn(`${set}-head`, head, 'helm')),
    piece('body', coat(`${set}-body`, body)),
    piece('boots', worn(`${set}-boots`, boots, 'boots')),
  ];
};

/** Everything with a power, by item id: what elites, bosses and merchants have. */
export const POWER_GEAR: ReadonlyMap<string, PowerGear> = new Map(
  [
    ...inPlace('weapon', WEAPONS),
    ...inPlace('off', OFF_HAND),
    ...inPlace('head', HEAD),
    ...inPlace('body', BODY),
    ...inPlace('boots', BOOTS),
    ...(Object.keys(POWER_SETS) as PowerSetId[]).flatMap(setPieces),
  ].map((gear) => [gear.item.id, gear]),
);

/** The armor each class is used to. What counts as cloth leaves the bare-skin guard of three of them alone. */
const FIT: Partial<Record<ClassId, Pick<Armor, 'category' | 'baseAC'>>> = {
  fighter: { category: 'heavy', baseAC: 16 },
  paladin: { category: 'heavy', baseAC: 16 },
  rogue: { category: 'light', baseAC: 12 },
  ranger: { category: 'light', baseAC: 12 },
  druid: { category: 'light', baseAC: 12 },
  bard: { category: 'light', baseAC: 12 },
  barbarian: { category: 'robe', baseAC: 0 },
  monk: { category: 'robe', baseAC: 0 },
  wizard: { category: 'robe', baseAC: 0 },
};

/** What a piece of armor is on this class. */
export function fitTo(armor: Armor, classId: ClassId): Pick<Armor, 'category' | 'baseAC'> {
  return (armor.fitted && FIT[classId]) || armor;
}
