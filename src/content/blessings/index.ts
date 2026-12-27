import { BlessingSchema, type Blessing, type BlessingModifiers } from '../../schemas/blessing';

// Pool tags, not class lists. `pool: 'weapon'` = attack-roll-keyed (dead in a
// casting hand: spells here save-for-half or auto-hit); `pool: 'caster'` =
// spell levers (inert for martials); untagged = universal. Offers filter by
// the soul's combat LEAN (engine/character/combatLean — class + subclass,
// resolved at offer time), so the monk and the un-sworn paladin draw the
// weapon pool, a Radiant paladin or Lore bard the caster one.

const POOL: Blessing[] = [
  BlessingSchema.parse({
    id: 'tymoras-coin',
    name: "Tyche's Coin",
    god: 'tymora',
    flavor: "There's a copper in your hand. You didn't put it there.",
    effect: 'Once per fight, reroll a weapon attack that missed.',
    modifiers: { rerollMissesPerEncounter: 1 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'helms-aegis',
    name: "Argus's Aegis",
    god: 'helm',
    flavor: "Something heavy settles on your shoulders. It keeps watch so you don't have to.",
    effect: '+1 AC.',
    modifiers: { acBonus: 1 },
  }),
  BlessingSchema.parse({
    id: 'tempus-fury',
    name: "Ares's Fury",
    god: 'tempus',
    flavor: 'Ares loves whoever swings first.',
    effect: '+2 damage on your first attack of every fight.',
    modifiers: { firstAttackDamage: 2 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'mystras-whisper',
    name: "Hecate's Whisper",
    god: 'mystra',
    flavor: 'The Weft hums along your weapon, very quietly.',
    effect: '+1 damage on every weapon hit.',
    modifiers: { damageBonus: 1 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'lathanders-dawn',
    name: "Eos's Dawn",
    god: 'lathander',
    flavor: 'Every door you open smells a little like morning.',
    effect: '3 temporary HP at the start of every fight.',
    modifiers: { extraTempHpPerRoom: 3 },
  }),
  BlessingSchema.parse({
    id: 'selunes-veil',
    name: "Selene's Veil",
    god: 'selune',
    flavor: 'You stand right in front of them and they look past you.',
    effect: 'Your first attack of every fight has advantage.',
    modifiers: { firstAttackAdvantage: true },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'ilmaters-patience',
    name: "Atlas's Patience",
    god: 'ilmater',
    flavor: 'Atlas holds up the sky. One more person is no trouble.',
    effect: 'One more time this run, a killing blow leaves you at 1 HP.',
    modifiers: { extraStabiliseCharges: 1 },
  }),
  BlessingSchema.parse({
    id: 'silvanus-root',
    name: "Silvanus's Root",
    god: 'silvanus',
    flavor: 'Bark grows back thickest where the axe went in.',
    effect: "+1 AC while you're at half HP or less.",
    modifiers: { acBonusWhileBloodied: 1 },
  }),
  BlessingSchema.parse({
    id: 'tempus-edge',
    name: "Ares's Edge",
    god: 'tempus',
    flavor: 'Ares likes a fight that ends quickly.',
    effect: 'Your crits start one number earlier: 19-20 instead of only 20.',
    modifiers: { critRangeBonus: 1 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'tymoras-wink',
    name: "Tyche's Wink",
    god: 'tymora',
    flavor: "She winks at you across a card table that isn't there.",
    effect: 'Once per fight, reroll a weapon attack that missed.',
    modifiers: { rerollMissesPerEncounter: 1 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'selunes-clarity',
    name: "Selene's Clarity",
    god: 'selune',
    flavor: 'By her light you can see the gap in any coat of mail.',
    effect: 'While your HP is full, your crits start one number earlier: 19-20 instead of only 20.',
    modifiers: { critRangeBonusWhileFull: 1 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'tempus-bloodfury',
    name: "Ares's Bloodfury",
    god: 'tempus',
    flavor: 'Ares leans in when you start to bleed.',
    effect:
      "While you're at half HP or less, your crits start one number earlier: 19-20 instead of only 20.",
    modifiers: { critRangeBonusWhileBloodied: 1 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'tymoras-gambit',
    name: "Tyche's Gambit",
    god: 'tymora',
    flavor: "You asked her for luck. She asked what you'd bet.",
    effect: 'Your crits start one number earlier: 19-20 instead of only 20. -1 AC.',
    modifiers: { critRangeBonus: 1, acBonus: -1 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'helms-bulwark',
    name: "Argus's Bulwark",
    god: 'helm',
    flavor: "Your steel rings twice with every blow. One of them isn't you.",
    effect: '+1 radiant damage on every weapon hit.',
    modifiers: { holyDamageBonus: 1 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'mystras-ward',
    name: "Hecate's Ward",
    god: 'mystra',
    flavor: 'The spell around you is perfect until somebody pokes a hole in it.',
    effect: '+1 AC while your HP is full.',
    modifiers: { acBonusWhileFull: 1 },
  }),
  BlessingSchema.parse({
    id: 'mystras-veil',
    name: "Hecate's Veil",
    god: 'mystra',
    flavor: 'A thread pulls your first blow to where it should go.',
    effect: '+2 to hit on your first attack of every fight.',
    modifiers: { firstAttackBonus: 2 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'lathanders-ember',
    name: "Eos's Ember",
    god: 'lathander',
    flavor: 'A small warm coal, just behind the ribs. It never goes out.',
    effect: 'Heal 1 HP at the start of every fight.',
    modifiers: { regenPerCombat: 1 },
  }),
  BlessingSchema.parse({
    id: 'ilmaters-crown',
    name: "Atlas's Crown",
    god: 'ilmater',
    flavor: 'A thumb presses on your forehead. You stand up straighter.',
    effect: '2 temporary HP at the start of every fight.',
    modifiers: { extraTempHpPerRoom: 2 },
  }),
  BlessingSchema.parse({
    id: 'silvanus-thorn',
    name: "Silvanus's Thorn",
    god: 'silvanus',
    flavor: 'Brambles always find the hole in your trousers. Now so do you.',
    effect: '+1 to hit on your first attack of every fight.',
    modifiers: { firstAttackBonus: 1 },
    pool: 'weapon',
  }),
  // --- v2 pool: relic-style conditional / scaling / synergy blessings ---
  BlessingSchema.parse({
    id: 'silvanus-renewal',
    name: "Silvanus's Renewal",
    god: 'silvanus',
    flavor: "A cut branch heals over by spring. You're a bit faster.",
    effect: 'Heal 2 HP at the start of every fight.',
    modifiers: { regenPerCombat: 2 },
  }),
  BlessingSchema.parse({
    id: 'ilmaters-mercy',
    name: "Atlas's Mercy",
    god: 'ilmater',
    flavor: "He takes some of the hurt for himself and doesn't mention it.",
    effect: 'Heal 10% of your max HP at the start of every fight.',
    modifiers: { regenPctPerCombat: 10 },
  }),
  BlessingSchema.parse({
    id: 'helms-vigil',
    name: "Argus's Vigil",
    god: 'helm',
    flavor: "Argus has a hundred eyes, and for now they're all on you.",
    effect: '+2 AC while your HP is full.',
    modifiers: { acBonusWhileFull: 2 },
  }),
  BlessingSchema.parse({
    id: 'ilmaters-forbearance',
    name: "Atlas's Forbearance",
    god: 'ilmater',
    flavor: 'Your knees shake. They hold.',
    effect: "+2 AC while you're at half HP or less.",
    modifiers: { acBonusWhileBloodied: 2 },
  }),
  BlessingSchema.parse({
    id: 'silvanus-burden',
    name: "Silvanus's Burden",
    god: 'silvanus',
    flavor: "Every curse on you has put down roots. They're good at stopping axes.",
    effect: '+1 AC for each bane you carry.',
    modifiers: { acBonusPerBaneQuirk: 1 },
  }),
  BlessingSchema.parse({
    id: 'mystras-reserve',
    name: "Hecate's Reserve",
    god: 'mystra',
    flavor: 'Magic gathers around cursed people like flies around jam.',
    effect: '2 temporary HP for each bane you carry, at the start of every fight.',
    modifiers: { tempHpPerBaneQuirk: 2 },
  }),
  BlessingSchema.parse({
    id: 'helms-bastion',
    name: "Argus's Bastion",
    god: 'helm',
    flavor: 'When one of the big ones comes, somebody sets a shield against your back.',
    effect: '6 temporary HP at the start of a chapter boss fight.',
    modifiers: { bossTempHp: 6 },
  }),
  // --- caster pool: spell-keyed blessings (lean-caster souls only) ---
  BlessingSchema.parse({
    id: 'mystras-acuity',
    name: "Hecate's Acuity",
    god: 'mystra',
    flavor: 'Your words come out sharper than you meant them.',
    effect: '+1 to your spell save DC: your spells are harder to resist.',
    modifiers: { spellDcBonus: 1 },
    pool: 'caster',
  }),
  BlessingSchema.parse({
    id: 'mystras-surge',
    name: "Hecate's Surge",
    god: 'mystra',
    flavor: 'You pour the usual amount. More comes out.',
    effect: '+2 damage on every damaging spell.',
    modifiers: { spellDamageBonus: 2 },
    pool: 'caster',
  }),
  BlessingSchema.parse({
    id: 'mystras-precision',
    name: "Hecate's Precision",
    god: 'mystra',
    flavor: 'The bolt bends a little in the air to reach what you were looking at.',
    effect: '+1 to hit with spells.',
    modifiers: { spellAttackBonus: 1 },
    pool: 'caster',
  }),
  BlessingSchema.parse({
    id: 'mystras-apex',
    name: "Hecate's Apex",
    god: 'mystra',
    flavor: 'For one breath Hecate casts with you. Her hands are very cold.',
    effect: '+1 to your spell save DC and +1 damage on every damaging spell.',
    modifiers: { spellDcBonus: 1, spellDamageBonus: 1 },
    pool: 'caster',
  }),
  BlessingSchema.parse({
    id: 'selunes-beacon',
    name: "Selene's Beacon",
    god: 'selune',
    flavor: 'Moonlight falls on your target before the spell does. The room has no windows.',
    effect: '+1 to hit with spells and +1 damage on every damaging spell.',
    modifiers: { spellAttackBonus: 1, spellDamageBonus: 1 },
    pool: 'caster',
  }),
  BlessingSchema.parse({
    id: 'silvanus-wrath',
    name: "Silvanus's Wrath",
    god: 'silvanus',
    flavor: 'Somewhere behind your spell, something growls.',
    effect: '+1 damage on every damaging spell.',
    modifiers: { spellDamageBonus: 1 },
    pool: 'caster',
  }),
  BlessingSchema.parse({
    id: 'silvanus-insight',
    name: "Silvanus's Insight",
    god: 'silvanus',
    flavor: "You see which way they'll jump before they've decided.",
    effect: '+1 to your spell save DC and +1 to hit with spells.',
    modifiers: { spellDcBonus: 1, spellAttackBonus: 1 },
    pool: 'caster',
  }),
  BlessingSchema.parse({
    id: 'lathanders-mantle',
    name: "Eos's Mantle",
    god: 'lathander',
    flavor: 'A cloak made of early sun. It keeps you warm and throws sparks.',
    effect: '+1 damage on every damaging spell, and 3 temporary HP at the start of every fight.',
    modifiers: { spellDamageBonus: 1, extraTempHpPerRoom: 3 },
    pool: 'caster',
  }),
  // --- universal pool: class-agnostic depth so every soul cycles fewer repeats ---
  BlessingSchema.parse({
    id: 'tymoras-fortune',
    name: "Tyche's Fortune",
    god: 'tymora',
    flavor: "She palms the dice and hands them back. Twice, if you're polite.",
    effect: 'Twice per fight, reroll a weapon attack that missed.',
    modifiers: { rerollMissesPerEncounter: 2 },
    pool: 'weapon',
  }),
  BlessingSchema.parse({
    id: 'lathanders-renewal',
    name: "Eos's Renewal",
    god: 'lathander',
    flavor: 'You cross a doorway and a cut closes. Another door, another cut.',
    effect: 'Heal 3 HP at the start of every fight.',
    modifiers: { regenPerCombat: 3 },
  }),
  BlessingSchema.parse({
    id: 'helms-rampart',
    name: "Argus's Rampart",
    god: 'helm',
    flavor: 'You hear a wall going up behind you, brick by brick.',
    effect: '+1 AC, and 6 temporary HP at the start of a chapter boss fight.',
    modifiers: { acBonus: 1, bossTempHp: 6 },
  }),
  BlessingSchema.parse({
    id: 'helms-resolve',
    name: "Argus's Resolve",
    god: 'helm',
    flavor: 'A broken wall gets the most guards.',
    effect: "+3 AC while you're at half HP or less.",
    modifiers: { acBonusWhileBloodied: 3 },
  }),
  BlessingSchema.parse({
    id: 'ilmaters-solace',
    name: "Atlas's Solace",
    god: 'ilmater',
    flavor: 'Between one fight and the next, someone carries you a little way.',
    effect: 'Heal 15% of your max HP at the start of every fight.',
    modifiers: { regenPctPerCombat: 15 },
  }),
  BlessingSchema.parse({
    id: 'silvanus-communion',
    name: "Silvanus's Communion",
    god: 'silvanus',
    flavor: 'The stronger you get, the more of you turns to bark.',
    effect: 'Temporary HP equal to your level at the start of every fight.',
    modifiers: { tempHpPerDelveLevel: 1 },
  }),
];

/**
 * Broad effect-type buckets. Each blessing now uses a distinct lever, so
 * offers are varied by design. This bucketing is a secondary safeguard: it
 * prevents the same broad category (e.g. defense) from filling all three
 * offer slots in a single shrine. Category is derived from the blessing's
 * modifier lever, so a new blessing is bucketed automatically.
 */
export type BlessingCategory =
  | 'defense'
  | 'vitality'
  | 'salvation'
  | 'offense'
  | 'precision'
  | 'crit'
  | 'fortune'
  | 'spellcraft';

/** Modifier lever → effect bucket. Order is the multi-lever tie-break; the
 * current pool is single-lever, so each blessing maps by its one modifier. */
const CATEGORY_BY_MODIFIER: Partial<Record<keyof BlessingModifiers, BlessingCategory>> = {
  acBonus: 'defense',
  acBonusWhileFull: 'defense',
  acBonusWhileBloodied: 'defense',
  acBonusPerBaneQuirk: 'defense',
  damageBonus: 'offense',
  holyDamageBonus: 'offense',
  firstAttackDamage: 'offense',
  // Spell levers, grouped before the weapon-crit keys so multi-lever caster
  // blessings tie-break sensibly: a DC combo reads 'spellcraft', a spell-attack
  // combo reads 'precision', a pure spell-damage card reads 'offense'.
  spellDcBonus: 'spellcraft',
  spellAttackBonus: 'precision',
  spellDamageBonus: 'offense',
  critRangeBonus: 'crit',
  critRangeBonusWhileFull: 'crit',
  critRangeBonusWhileBloodied: 'crit',
  firstAttackBonus: 'precision',
  firstAttackAdvantage: 'precision',
  extraTempHpPerRoom: 'vitality',
  tempHpPerDelveLevel: 'vitality',
  tempHpPerBaneQuirk: 'vitality',
  bossTempHp: 'vitality',
  regenPerCombat: 'vitality',
  regenPctPerCombat: 'vitality',
  extraStabiliseCharges: 'salvation',
  rerollMissesPerEncounter: 'fortune',
};

const CATEGORY_PRIORITY = Object.keys(CATEGORY_BY_MODIFIER) as (keyof BlessingModifiers)[];

export function getBlessingCategory(blessing: Blessing): BlessingCategory {
  const m = blessing.modifiers ?? {};
  for (const key of CATEGORY_PRIORITY) {
    if (m[key] !== undefined) return CATEGORY_BY_MODIFIER[key]!;
  }
  return 'vitality';
}

const BY_ID: Map<string, Blessing> = new Map(POOL.map((b) => [b.id, b]));

export function getBlessing(id: string): Blessing {
  const b = BY_ID.get(id);
  if (!b) throw new Error(`Blessing not found: ${id}`);
  return b;
}

export function listBlessings(): Blessing[] {
  return POOL;
}
