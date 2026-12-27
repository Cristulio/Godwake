import { SpellSchema, type Spell } from '../../schemas/spell';

export const FIRE_BOLT: Spell = SpellSchema.parse({
  id: 'fire-bolt',
  book: 'wizard',
  name: 'Fire Bolt',
  level: 0,
  school: 'evocation',
  range: '120 ft',
  target: 'single',
  damageType: 'fire',
  description:
    '1d10 fire damage + Intelligence to one enemy, half if it passes a Dexterity save. Free to cast, and it grows with every level.',
  effectKey: 'fire-bolt',
});

export const MAGIC_MISSILE: Spell = SpellSchema.parse({
  id: 'magic-missile',
  book: 'wizard',
  name: 'Magic Missile',
  level: 1,
  school: 'evocation',
  range: '120 ft',
  target: 'single',
  damageType: 'force',
  description:
    '3 darts of 1d4+1 force damage each. They never miss, and you get one more at levels 5, 8, 11, 14 and 17.',
  effectKey: 'magic-missile',
});

export const BURNING_HANDS: Spell = SpellSchema.parse({
  id: 'burning-hands',
  book: 'wizard',
  name: 'Burning Hands',
  level: 1,
  school: 'evocation',
  range: 'Self (15-ft cone)',
  target: 'area',
  damageType: 'fire',
  description: '3d6 fire damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'burning-hands',
});

export const SHIELD: Spell = SpellSchema.parse({
  id: 'shield',
  book: 'wizard',
  name: 'Shield',
  level: 1,
  school: 'abjuration',
  range: 'Self',
  target: 'self',
  description:
    "+5 AC until your next turn. It casts itself when you're at half HP or less and it would make a hit miss.",
  effectKey: 'shield',
});

export const MAGE_ARMOR: Spell = SpellSchema.parse({
  id: 'mage-armor',
  book: 'wizard',
  name: 'Mage Armor',
  level: 1,
  school: 'abjuration',
  range: 'Self',
  target: 'self',
  description: '+3 AC while you wear no armor. Always on, no slot needed.',
  effectKey: 'mage-armor',
});

export const HOLD_PERSON: Spell = SpellSchema.parse({
  id: 'hold-person',
  book: 'wizard',
  name: 'Hold Person',
  level: 2,
  school: 'enchantment',
  range: '60 ft',
  target: 'single',
  description:
    'One enemy must pass a Wisdom save or be paralyzed for 2 rounds. It loses its turns, and your attacks against it have advantage.',
  effectKey: 'hold-person',
});

export const MISTY_STEP: Spell = SpellSchema.parse({
  id: 'misty-step',
  book: 'wizard',
  name: 'Misty Step',
  level: 2,
  school: 'conjuration',
  range: 'Self',
  target: 'self',
  description: 'Bonus action: +2 AC until your next turn, and advantage on your next save.',
  effectKey: 'misty-step',
  castTime: 'bonus',
});

export const SCORCHING_RAY: Spell = SpellSchema.parse({
  id: 'scorching-ray',
  book: 'wizard',
  name: 'Scorching Ray',
  level: 2,
  school: 'evocation',
  range: '120 ft',
  target: 'single',
  damageType: 'fire',
  description:
    '3 rays at one enemy, 2d6 fire damage each. Every ray rolls to hit on its own, and you get one more at levels 6, 9, 12, 15 and 18.',
  effectKey: 'scorching-ray',
});

export const BLUR: Spell = SpellSchema.parse({
  id: 'blur',
  book: 'wizard',
  name: 'Blur',
  level: 2,
  school: 'illusion',
  range: 'Self',
  target: 'self',
  description: 'For 5 rounds, attacks against you have disadvantage.',
  effectKey: 'blur',
});

export const MIRROR_IMAGE: Spell = SpellSchema.parse({
  id: 'mirror-image',
  book: 'wizard',
  name: 'Mirror Image',
  level: 2,
  school: 'illusion',
  range: 'Self',
  target: 'self',
  description:
    '3 copies of you appear. Each one has a 60% chance to take a hit in your place, and then it vanishes.',
  effectKey: 'mirror-image',
});

export const FIREBALL: Spell = SpellSchema.parse({
  id: 'fireball',
  book: 'wizard',
  name: 'Fireball',
  level: 3,
  school: 'evocation',
  range: '150 ft',
  target: 'area',
  damageType: 'fire',
  description:
    '8d6 fire damage to every enemy, half if they pass a Dexterity save. Those who fail burn for 1d6 more on your next turn.',
  effectKey: 'fireball',
});

export const LIGHTNING_BOLT: Spell = SpellSchema.parse({
  id: 'lightning-bolt',
  book: 'wizard',
  name: 'Lightning Bolt',
  level: 3,
  school: 'evocation',
  range: '100 ft line',
  target: 'single',
  damageType: 'lightning',
  description:
    '10d6 lightning damage to one enemy and half of that to a second. Each one takes half if it passes a Dexterity save.',
  effectKey: 'lightning-bolt',
});

export const VAMPIRIC_TOUCH: Spell = SpellSchema.parse({
  id: 'vampiric-touch',
  book: 'wizard',
  name: 'Vampiric Touch',
  level: 3,
  school: 'necromancy',
  range: 'Self (touch)',
  target: 'single',
  damageType: 'necrotic',
  description:
    '5d6 necrotic damage + Intelligence to one enemy. It never misses, and you heal half of the damage.',
  effectKey: 'vampiric-touch',
});

// --- Higher tiers (level 4-9) — the L8→20 progression's deeper book. -------

export const RIME_BLAST: Spell = SpellSchema.parse({
  id: 'rime-blast',
  book: 'wizard',
  name: 'Rime Blast',
  level: 4,
  school: 'evocation',
  range: '60 ft',
  target: 'area',
  damageType: 'cold',
  description: '7d6 cold damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'rime-blast',
});

export const FORCE_LANCE: Spell = SpellSchema.parse({
  id: 'force-lance',
  book: 'wizard',
  name: 'Force Lance',
  level: 4,
  school: 'evocation',
  range: '120 ft',
  target: 'single',
  damageType: 'force',
  description: '6d8 force damage + Intelligence to one enemy. It never misses.',
  effectKey: 'force-lance',
});

export const GLACIAL_CONE: Spell = SpellSchema.parse({
  id: 'glacial-cone',
  book: 'wizard',
  name: 'Glacial Cone',
  level: 5,
  school: 'evocation',
  range: 'Self (60-ft cone)',
  target: 'area',
  damageType: 'cold',
  description: '9d8 cold damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'glacial-cone',
});

export const VOID_RAY: Spell = SpellSchema.parse({
  id: 'void-ray',
  book: 'wizard',
  name: 'Void Ray',
  level: 5,
  school: 'necromancy',
  range: '120 ft',
  target: 'single',
  damageType: 'necrotic',
  description:
    'Spell attack: 10d6 necrotic damage + Intelligence to one enemy. Even a miss does half.',
  effectKey: 'void-ray',
});

export const SUNFIRE_BURST: Spell = SpellSchema.parse({
  id: 'sunfire-burst',
  book: 'wizard',
  name: 'Sunfire Burst',
  level: 6,
  school: 'evocation',
  range: '150 ft',
  target: 'area',
  damageType: 'fire',
  description: '11d6 fire damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'sunfire-burst',
});

export const EXSANGUINATE: Spell = SpellSchema.parse({
  id: 'exsanguinate',
  book: 'wizard',
  name: 'Exsanguinate',
  level: 6,
  school: 'necromancy',
  range: '120 ft',
  target: 'single',
  damageType: 'necrotic',
  description:
    '10d6 necrotic damage + Intelligence to one enemy. It never misses, and you heal half of the damage.',
  effectKey: 'exsanguinate',
});

export const DISSOLUTION: Spell = SpellSchema.parse({
  id: 'dissolution',
  book: 'wizard',
  name: 'Dissolution',
  level: 6,
  school: 'transmutation',
  range: '120 ft',
  target: 'single',
  damageType: 'force',
  description: '12d6 + 24 force damage to one enemy, half if it passes a Constitution save.',
  effectKey: 'dissolution',
});

export const STORMCRASH: Spell = SpellSchema.parse({
  id: 'stormcrash',
  book: 'wizard',
  name: 'Stormcrash',
  level: 7,
  school: 'evocation',
  range: '120 ft',
  target: 'area',
  damageType: 'lightning',
  description: '13d6 lightning damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'stormcrash',
});

export const SOUL_SNARE: Spell = SpellSchema.parse({
  id: 'soul-snare',
  book: 'wizard',
  name: 'Soul Snare',
  level: 7,
  school: 'enchantment',
  range: '60 ft',
  target: 'single',
  description:
    'One enemy must pass a Wisdom save or be paralyzed for 3 rounds. It loses its turns, and your attacks against it have advantage.',
  effectKey: 'soul-snare',
});

export const CATACLYSM: Spell = SpellSchema.parse({
  id: 'cataclysm',
  book: 'wizard',
  name: 'Cataclysm',
  level: 8,
  school: 'evocation',
  range: '150 ft',
  target: 'area',
  damageType: 'fire',
  description: '15d6 fire damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'cataclysm',
});

export const WITHER: Spell = SpellSchema.parse({
  id: 'wither',
  book: 'wizard',
  name: 'Wither',
  level: 8,
  school: 'necromancy',
  range: '90 ft',
  target: 'single',
  damageType: 'necrotic',
  description:
    '16d6 necrotic damage + Intelligence to one enemy. It never misses, and the enemy does 4 less damage per hit for the rest of the fight.',
  effectKey: 'wither',
});

export const APOTHEOSIS: Spell = SpellSchema.parse({
  id: 'apotheosis',
  book: 'wizard',
  name: 'Apotheosis',
  level: 9,
  school: 'transmutation',
  range: 'Self',
  target: 'self',
  description: 'For 4 rounds: 30 temporary HP, +2 AC and +6 damage on every hit and spell.',
  effectKey: 'apotheosis',
});

export const UNMAKE: Spell = SpellSchema.parse({
  id: 'unmake',
  book: 'wizard',
  name: 'Unmake',
  level: 9,
  school: 'transmutation',
  range: '90 ft',
  target: 'single',
  damageType: 'necrotic',
  description:
    '18d8 necrotic damage + Intelligence to one enemy. If it fails a Constitution save, it is also paralyzed for 2 rounds.',
  effectKey: 'unmake',
});

export const TIME_STOP: Spell = SpellSchema.parse({
  id: 'time-stop',
  book: 'wizard',
  name: 'Time Stop',
  level: 9,
  school: 'transmutation',
  range: 'Self',
  target: 'self',
  description: 'Take 3 extra turns before any enemy can move.',
  effectKey: 'time-stop',
});

export const SHAPE_CHANGE: Spell = SpellSchema.parse({
  id: 'shape-change',
  book: 'wizard',
  name: 'Shape Change',
  level: 9,
  school: 'transmutation',
  range: 'Self',
  target: 'self',
  description:
    'Turn into a dragon for 5 rounds: 100 temporary HP and 3 claw strikes each time you Attack, 3d8 damage each with +3 to hit and damage.',
  effectKey: 'shape-change',
});

// Provisional dice in the description below — the end-of-campaign sim batch
// owns the final numbers (see POWER_WORD_KILL_* constants in the handler).
export const POWER_WORD_KILL: Spell = SpellSchema.parse({
  id: 'power-word-kill',
  book: 'wizard',
  name: 'Power Word: Kill',
  level: 9,
  school: 'enchantment',
  range: '60 ft',
  target: 'single',
  damageType: 'necrotic',
  description:
    'One enemy dies if it fails a Constitution save, and takes 10d12 necrotic damage if it passes. Bosses take 14d12 or 7d12 instead.',
  effectKey: 'power-word-kill',
});

// --- Druid: the nature book (Silvanus's craft). A curated set spanning every
// slot tier so no slot the climb opens is left dead. Each maps onto an EXISTING
// spell-effect handler (no new engine kinds) — the flavor is the Druid's, the
// machinery is shared with the arcane book. Cantrip + tiers 1–9.

export const PRODUCE_FLAME: Spell = SpellSchema.parse({
  id: 'produce-flame',
  book: 'druid',
  name: 'Produce Flame',
  level: 0,
  school: 'conjuration',
  range: '60 ft',
  target: 'single',
  damageType: 'fire',
  description:
    '1d10 fire damage + Wisdom to one enemy, half if it passes a Dexterity save. Free to cast, and it grows with every level.',
  effectKey: 'fire-bolt',
});

export const THORNLASH: Spell = SpellSchema.parse({
  id: 'thornlash',
  book: 'druid',
  name: 'Thornlash',
  level: 1,
  school: 'conjuration',
  range: '90 ft',
  target: 'single',
  damageType: 'force',
  description:
    '3 lashes of 1d6+1 force damage each. They never miss, and you get one more at levels 5, 8, 11, 14 and 17.',
  effectKey: 'magic-missile',
});

// Signature: AoE soft-control, distinct from the Wizard's single-target
// Hold Person — every foe saves or loses a turn (effectKey 'entangle').
export const ENTANGLING_ROOTS: Spell = SpellSchema.parse({
  id: 'entangling-roots',
  book: 'druid',
  name: 'Entangling Roots',
  level: 2,
  school: 'transmutation',
  range: '60 ft',
  target: 'area',
  description: 'Bonus action: every enemy must pass a Strength save or lose its next turn.',
  effectKey: 'entangle',
  castTime: 'bonus',
});

// Signature: heal-over-time — the Druid's ONLY sustain (effectKey 'regrowth').
export const REGROWTH: Spell = SpellSchema.parse({
  id: 'regrowth',
  book: 'druid',
  name: 'Regrowth',
  level: 2,
  school: 'transmutation',
  range: 'Self',
  target: 'self',
  description: 'Heal 1d6 + Wisdom now, and again at the start of your next 2 turns.',
  effectKey: 'regrowth',
});

export const CALL_LIGHTNING: Spell = SpellSchema.parse({
  id: 'call-lightning',
  book: 'druid',
  name: 'Call Lightning',
  level: 3,
  school: 'conjuration',
  range: '100 ft',
  target: 'single',
  damageType: 'lightning',
  description:
    '10d6 lightning damage to one enemy and half of that to a second. Each one takes half if it passes a Dexterity save.',
  effectKey: 'lightning-bolt',
});

export const WILDFIRE: Spell = SpellSchema.parse({
  id: 'wildfire',
  book: 'druid',
  name: 'Wildfire',
  level: 3,
  school: 'evocation',
  range: '150 ft',
  target: 'area',
  damageType: 'fire',
  description:
    '8d6 fire damage to every enemy, half if they pass a Dexterity save. Those who fail burn for 1d6 more on your next turn.',
  effectKey: 'fireball',
});

export const ICE_STORM: Spell = SpellSchema.parse({
  id: 'ice-storm',
  book: 'druid',
  name: 'Ice Storm',
  level: 4,
  school: 'evocation',
  range: '60 ft',
  target: 'area',
  damageType: 'cold',
  description: '7d6 cold damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'rime-blast',
});

export const AVALANCHE: Spell = SpellSchema.parse({
  id: 'avalanche',
  book: 'druid',
  name: 'Avalanche',
  level: 5,
  school: 'transmutation',
  range: 'Self (60-ft cone)',
  target: 'area',
  damageType: 'cold',
  description: '9d8 cold damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'glacial-cone',
});

export const FIRE_STORM: Spell = SpellSchema.parse({
  id: 'fire-storm',
  book: 'druid',
  name: 'Fire Storm',
  level: 6,
  school: 'evocation',
  range: '150 ft',
  target: 'area',
  damageType: 'fire',
  description: '11d6 fire damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'sunfire-burst',
});

// Signature: a persistent companion — a spirit beast that mauls a foe each turn
// for several rounds (effectKey 'summon-beast'). No ally-combatant entity; it is
// modelled as an auto-damage effect that ticks at the start of your turns.
export const SPIRIT_BEAST: Spell = SpellSchema.parse({
  id: 'spirit-beast',
  book: 'druid',
  name: 'Spirit Beast',
  level: 7,
  school: 'conjuration',
  range: '60 ft',
  target: 'single',
  damageType: 'force',
  description:
    'A spirit bites the weakest enemy for 2d8 force damage now, and again at the start of your next 2 turns.',
  effectKey: 'summon-beast',
});

export const WRATH_OF_SILVANUS: Spell = SpellSchema.parse({
  id: 'wrath-of-silvanus',
  book: 'druid',
  name: 'Wrath of Silvanus',
  level: 8,
  school: 'evocation',
  range: '150 ft',
  target: 'area',
  damageType: 'fire',
  description: '15d6 fire damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'cataclysm',
});

export const AVATAR_OF_THE_WILDS: Spell = SpellSchema.parse({
  id: 'avatar-of-the-wilds',
  book: 'druid',
  name: 'Great Bear',
  level: 9,
  school: 'transmutation',
  range: 'Self',
  target: 'self',
  description:
    'Turn into a giant bear for 5 rounds: 90 temporary HP, +3 AC and 2 claw strikes each time you Attack, 2d12 damage each with +3 to hit and damage.',
  effectKey: 'great-bear',
});

// --- Bard: the College repertoire (Charisma, the lyric craft). A focused book
// of control, debuff, mind-rending sound, and a little self-heal — the bard is a
// support that stands alone, not a fire-and-ice blaster. Each working maps onto
// an EXISTING spell-effect handler (no new engine kinds beyond the signature
// cantrip) and keeps that handler's native element, so the combat log never
// lies. Cantrip + a working at every slot tier 1–9 (no dead slot on the climb).

export const VICIOUS_MOCKERY: Spell = SpellSchema.parse({
  id: 'vicious-mockery',
  book: 'bard',
  name: 'Vicious Mockery',
  level: 0,
  school: 'enchantment',
  range: '60 ft',
  target: 'single',
  damageType: 'psychic',
  description:
    '1d4 psychic damage + Charisma + your song die to one enemy, half if it passes a Wisdom save. If it fails, its next attack has disadvantage; free to cast, with one more d4 at levels 5, 11 and 17.',
  effectKey: 'vicious-mockery',
});

export const DISSONANT_WHISPERS: Spell = SpellSchema.parse({
  id: 'dissonant-whispers',
  book: 'bard',
  name: 'Dissonant Whispers',
  level: 1,
  school: 'enchantment',
  range: '60 ft',
  target: 'single',
  damageType: 'psychic',
  description:
    '3 whispers of 1d4+1 psychic damage each. They never miss, and you get one more at levels 5, 8, 11, 14 and 17.',
  effectKey: 'magic-missile',
});

export const HEALING_WORD: Spell = SpellSchema.parse({
  id: 'healing-word',
  book: 'bard',
  name: 'Healing Word',
  level: 2,
  school: 'evocation',
  range: 'Self',
  target: 'self',
  description:
    'Bonus action: heal 1d6 + Charisma now, and again at the start of your next 2 turns.',
  effectKey: 'regrowth',
  castTime: 'bonus',
});

export const THUNDERWAVE: Spell = SpellSchema.parse({
  id: 'thunderwave',
  book: 'bard',
  name: 'Thunderwave',
  level: 2,
  school: 'evocation',
  range: 'Self (15-ft cone)',
  target: 'area',
  damageType: 'thunder',
  description: '5d6 thunder damage to every enemy, half if they pass a Dexterity save.',
  effectKey: 'thunder-wave',
});

export const BARD_HOLD_PERSON: Spell = SpellSchema.parse({
  id: 'bard-hold-person',
  book: 'bard',
  name: 'Hold Person',
  level: 2,
  school: 'enchantment',
  range: '60 ft',
  target: 'single',
  description:
    'One enemy must pass a Wisdom save or be paralyzed for 2 rounds. It loses its turns, and your attacks against it have advantage.',
  effectKey: 'hold-person',
});

export const SHATTER: Spell = SpellSchema.parse({
  id: 'shatter',
  book: 'bard',
  name: 'Shatter',
  level: 3,
  school: 'evocation',
  range: '60 ft',
  target: 'single',
  damageType: 'lightning',
  description:
    '10d6 lightning damage to one enemy and half of that to a second. Each one takes half if it passes a Dexterity save.',
  effectKey: 'lightning-bolt',
});

export const SPHERE_OF_DISCORD: Spell = SpellSchema.parse({
  id: 'sphere-of-discord',
  book: 'bard',
  name: 'Sphere of Discord',
  level: 4,
  school: 'evocation',
  range: '120 ft',
  target: 'single',
  damageType: 'force',
  description: '6d8 force damage + Charisma to one enemy. It never misses.',
  effectKey: 'force-lance',
});

export const DIRGE_OF_DESPAIR: Spell = SpellSchema.parse({
  id: 'dirge-of-despair',
  book: 'bard',
  name: 'Dirge of Despair',
  level: 5,
  school: 'necromancy',
  range: '120 ft',
  target: 'single',
  damageType: 'necrotic',
  description: 'Spell attack: 10d6 necrotic damage + Charisma to one enemy. Even a miss does half.',
  effectKey: 'void-ray',
});

export const RESOUNDING_FORCE: Spell = SpellSchema.parse({
  id: 'resounding-force',
  book: 'bard',
  name: 'Resounding Force',
  level: 6,
  school: 'evocation',
  range: '120 ft',
  target: 'single',
  damageType: 'force',
  description: '12d6 + 24 force damage to one enemy, half if it passes a Constitution save.',
  effectKey: 'dissolution',
});

export const POWER_WORD_BIND: Spell = SpellSchema.parse({
  id: 'power-word-bind',
  book: 'bard',
  name: 'Power Word: Bind',
  level: 7,
  school: 'enchantment',
  range: '60 ft',
  target: 'single',
  description:
    'One enemy must pass a Wisdom save or be paralyzed for 3 rounds. It loses its turns, and your attacks against it have advantage.',
  effectKey: 'soul-snare',
});

export const FEEBLEMIND: Spell = SpellSchema.parse({
  id: 'feeblemind',
  book: 'bard',
  name: 'Feeblemind',
  level: 8,
  school: 'enchantment',
  range: '90 ft',
  target: 'single',
  damageType: 'necrotic',
  description:
    '16d6 necrotic damage + Charisma to one enemy. It never misses, and the enemy does 4 less damage per hit for the rest of the fight.',
  effectKey: 'wither',
});

export const FINAL_CRESCENDO: Spell = SpellSchema.parse({
  id: 'final-crescendo',
  book: 'bard',
  name: 'Final Crescendo',
  level: 9,
  school: 'transmutation',
  range: 'Self',
  target: 'self',
  description: 'For 4 rounds: 30 temporary HP, +2 AC and +6 damage on every hit and spell.',
  effectKey: 'apotheosis',
});

// --- Paladin: the oath book (Charisma, the divine half-caster). A small, weapon-
// first support kit — the slots mostly fuel Divine Smite, so the book is a focused
// set of self-buffs, a self-heal, a binding word of control, and one radiant lance
// for the Radiant oath. Each working maps onto an EXISTING spell-effect handler at
// that handler's NATIVE slot tier (so the slot the spell costs and the slot the
// handler spends agree), and keeps a holy reflavour. No new engine kinds.

export const CASTIGATE: Spell = SpellSchema.parse({
  id: 'castigate',
  book: 'paladin',
  name: 'Castigate',
  level: 1,
  school: 'evocation',
  range: '120 ft',
  target: 'single',
  damageType: 'force',
  description:
    '3 holy lances of 1d4+1 force damage each. They never miss, and you get one more at levels 5, 8, 11, 14 and 17.',
  effectKey: 'magic-missile',
});

export const CURE_WOUNDS: Spell = SpellSchema.parse({
  id: 'cure-wounds',
  book: 'paladin',
  name: 'Cure Wounds',
  level: 2,
  school: 'evocation',
  range: 'Self',
  target: 'self',
  description:
    'Bonus action: heal 1d6 + Charisma now, and again at the start of your next 2 turns.',
  effectKey: 'regrowth',
  castTime: 'bonus',
});

export const COMPEL: Spell = SpellSchema.parse({
  id: 'compel',
  book: 'paladin',
  name: 'Compel',
  level: 2,
  school: 'enchantment',
  range: '60 ft',
  target: 'single',
  description:
    'One enemy must pass a Wisdom save or be paralyzed for 2 rounds. It loses its turns, and your attacks against it have advantage.',
  effectKey: 'hold-person',
});

export const SEARING_LIGHT: Spell = SpellSchema.parse({
  id: 'searing-light',
  book: 'paladin',
  name: 'Searing Light',
  level: 4,
  school: 'evocation',
  range: '120 ft',
  target: 'single',
  damageType: 'radiant',
  description: '6d8 radiant damage + Charisma to one enemy. It never misses.',
  effectKey: 'force-lance',
});

const ALL_SPELLS: Spell[] = [
  FIRE_BOLT,
  MAGIC_MISSILE,
  BURNING_HANDS,
  SHIELD,
  MAGE_ARMOR,
  HOLD_PERSON,
  MISTY_STEP,
  SCORCHING_RAY,
  BLUR,
  MIRROR_IMAGE,
  FIREBALL,
  LIGHTNING_BOLT,
  VAMPIRIC_TOUCH,
  RIME_BLAST,
  FORCE_LANCE,
  GLACIAL_CONE,
  VOID_RAY,
  SUNFIRE_BURST,
  EXSANGUINATE,
  DISSOLUTION,
  STORMCRASH,
  SOUL_SNARE,
  CATACLYSM,
  WITHER,
  APOTHEOSIS,
  UNMAKE,
  TIME_STOP,
  SHAPE_CHANGE,
  POWER_WORD_KILL,
  // Druid book.
  PRODUCE_FLAME,
  THORNLASH,
  ENTANGLING_ROOTS,
  REGROWTH,
  CALL_LIGHTNING,
  WILDFIRE,
  ICE_STORM,
  AVALANCHE,
  FIRE_STORM,
  SPIRIT_BEAST,
  WRATH_OF_SILVANUS,
  AVATAR_OF_THE_WILDS,
  // Bard book.
  VICIOUS_MOCKERY,
  DISSONANT_WHISPERS,
  HEALING_WORD,
  THUNDERWAVE,
  BARD_HOLD_PERSON,
  SHATTER,
  SPHERE_OF_DISCORD,
  DIRGE_OF_DESPAIR,
  RESOUNDING_FORCE,
  POWER_WORD_BIND,
  FEEBLEMIND,
  FINAL_CRESCENDO,
  // Paladin book.
  CASTIGATE,
  CURE_WOUNDS,
  COMPEL,
  SEARING_LIGHT,
];

const SPELL_BY_ID: Map<string, Spell> = new Map(ALL_SPELLS.map((s) => [s.id, s]));

export function getSpell(id: string): Spell {
  const spell = SPELL_BY_ID.get(id);
  if (!spell) {
    throw new Error(`Spell not found: ${id}`);
  }
  return spell;
}

export function listSpells(): Spell[] {
  return ALL_SPELLS;
}
