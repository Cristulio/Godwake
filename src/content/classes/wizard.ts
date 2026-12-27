import { ClassSchema, type Class } from '../../schemas/class';

export const WIZARD: Class = ClassSchema.parse({
  id: 'wizard',
  name: 'Wizard',
  hitDie: 6,
  primaryAbility: ['int'],
  savingThrowProficiencies: ['int', 'wis'],
  // The scholar's hands know only simple arms — dagger, quarterstaff, mace.
  weaponProficiency: { categories: ['simple'] },
  // No true armour — the wizard's shell is Mage Armour. Robes are the lone
  // body-slot exception, and orbs the off-hand one: both are caster gear that
  // grants no AC, so Mage Armour holds. (Orbs are the spell-side of a shield.)
  armorProficiency: { categories: ['robe', 'orb'] },
  subclassLevel: 2,
  featuresByLevel: {
    '1': [
      {
        id: 'spellcasting',
        name: 'Spellcasting',
        description:
          'Each spell costs a spell slot, and your slots come back when you rest. Mage Armor is always on: +3 AC while you wear no armor.',
        mechanicKey: 'spellcasting',
      },
      {
        id: 'arcane-cantrips',
        name: 'Fire Bolt',
        description:
          '1d10 fire damage + Intelligence, as often as you like. It grows with every level.',
        mechanicKey: 'arcane-cantrips',
      },
    ],
    '3': [
      {
        id: 'second-level-slots',
        name: 'Level 2 Spells',
        description: '2 level 2 spell slots per rest. Hold Person is already in your book.',
        mechanicKey: 'second-level-slots',
      },
      {
        id: 'learn-second-level-spell',
        name: 'New Spell',
        description: 'Learn one level 2 spell.',
      },
    ],
    '4': [
      {
        id: 'asi-4',
        name: 'Ability Score Improvement',
        description: 'You get 2 points to raise your abilities. From 18 up, each step costs both.',
        mechanicKey: 'asi',
      },
    ],
    '5': [
      {
        id: 'third-level-slots',
        name: 'Level 3 Spells',
        description: '2 level 3 spell slots per rest, and one new spell to cast with them.',
        mechanicKey: 'third-level-slots',
      },
      {
        id: 'learn-fireball',
        name: 'Fireball',
        description: '8d6 fire damage to every enemy, half if they pass a Dexterity save.',
      },
      {
        id: 'learn-lightning-bolt',
        name: 'Lightning Bolt',
        description:
          '10d6 lightning damage to one enemy and half of that to a second. A Dexterity save halves it.',
      },
    ],
    '6': [
      {
        id: 'asi-6',
        name: 'Ability Score Improvement',
        description: 'You get 2 points to raise your abilities. From 18 up, each step costs both.',
        mechanicKey: 'asi',
      },
    ],
    '7': [
      {
        id: 'fourth-level-slots',
        name: 'Level 4 Spells',
        description: '1 level 4 spell slot per rest, and one new spell to cast with it.',
        mechanicKey: 'fourth-level-slots',
      },
    ],
    '8': [
      {
        id: 'asi-8',
        name: 'Ability Score Improvement',
        description: 'You get 2 points to raise your abilities. From 18 up, each step costs both.',
        mechanicKey: 'asi',
      },
    ],
    '9': [
      {
        id: 'fifth-level-slots',
        name: 'Level 5 Spells',
        description: '1 level 5 spell slot per rest, and one new spell to cast with it.',
        mechanicKey: 'fifth-level-slots',
      },
    ],
    '11': [
      {
        id: 'sixth-level-slots',
        name: 'Level 6 Spells',
        description: '1 level 6 spell slot per rest, and one new spell to cast with it.',
        mechanicKey: 'sixth-level-slots',
      },
    ],
    '12': [
      {
        id: 'asi-12',
        name: 'Ability Score Improvement',
        description: 'You get 2 points to raise your abilities. From 18 up, each step costs both.',
        mechanicKey: 'asi',
      },
    ],
    '13': [
      {
        id: 'seventh-level-slots',
        name: 'Level 7 Spells',
        description: '1 level 7 spell slot per rest, and one new spell to cast with it.',
        mechanicKey: 'seventh-level-slots',
      },
    ],
    '15': [
      {
        id: 'eighth-level-slots',
        name: 'Level 8 Spells',
        description: '1 level 8 spell slot per rest, and one new spell to cast with it.',
        mechanicKey: 'eighth-level-slots',
      },
    ],
    '16': [
      {
        id: 'asi-16',
        name: 'Ability Score Improvement',
        description: 'You get 2 points to raise your abilities. From 18 up, each step costs both.',
        mechanicKey: 'asi',
      },
    ],
    '17': [
      {
        id: 'ninth-level-slots',
        name: 'Level 9 Spells',
        description: '1 level 9 spell slot per rest, and one new spell to cast with it.',
        mechanicKey: 'ninth-level-slots',
      },
    ],
    '19': [
      {
        id: 'asi-19',
        name: 'Ability Score Improvement',
        description: 'You get 2 points to raise your abilities. From 18 up, each step costs both.',
        mechanicKey: 'asi',
      },
    ],
  },
  preset: {
    characterName: 'Veyra Ash',
    recommendedRaceId: 'tiefling',
    // Tuned for INT-first study with a passable DEX/CON cushion. With
    // Tiefling's +1 INT / +2 CHA the summary reads INT 16, DEX 14, CON 13,
    // WIS 12, CHA 10, STR 8.
    abilityScores: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 8 },
    flavorBlurb:
      'You throw fire from the back and can empty a room in one turn, as long as nothing gets close enough to touch you.',
  },
  subclasses: [
    {
      id: 'evocation',
      name: 'School of Evocation',
      description: 'More fire, more dice, more damage.',
      bottomLine: {
        archetype: 'Blaster',
        levers: [
          '+1 damage die on Burning Hands, Fireball and Lightning Bolt.',
          'Level 10: your damaging spells do extra damage equal to half your level.',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'sculpt-spells',
            name: 'Bigger Blasts',
            description: '+1 damage die on Burning Hands, Fireball and Lightning Bolt.',
            mechanicKey: 'sculpt-spells',
          },
        ],
        '10': [
          {
            id: 'empowered-evocation',
            name: 'Empowered Evocation',
            description: 'Your damaging spells do extra damage equal to half your level.',
            mechanicKey: 'empowered-evocation',
          },
        ],
      },
    },
    {
      id: 'abjuration',
      name: 'School of Abjuration',
      description: 'A magic shield takes the first hits, so you live to cast another spell.',
      bottomLine: {
        archetype: 'Warden',
        levers: [
          'Start every fight with 2 + your level in temporary HP.',
          'Level 10: 5 + your level instead.',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'abjurer',
            name: 'Arcane Ward',
            description: 'Start every fight with 2 + your level in temporary HP.',
            mechanicKey: 'abjurer',
          },
        ],
        '10': [
          {
            id: 'arcane-ward',
            name: 'Greater Ward',
            description:
              'Start every fight with 5 + your level in temporary HP, up from 2 + your level.',
            mechanicKey: 'arcane-ward',
          },
        ],
      },
    },
    {
      id: 'illusion',
      name: 'School of Illusion',
      description: "They can't hurt you if they can't tell which one is you.",
      bottomLine: {
        archetype: 'Mirage',
        levers: [
          'Attacks against you have disadvantage all fight.',
          'Start with a mirror image that has a 60% chance to take a hit for you (level 10: 2 images).',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'illusionist',
            name: 'False Images',
            description:
              'Attacks against you have disadvantage all fight. You also start with a mirror image that has a 60% chance to take a hit for you.',
            mechanicKey: 'illusionist',
          },
        ],
        '10': [
          {
            id: 'layered-veils',
            name: 'Layered Veils',
            description: 'Start every fight with 2 mirror images instead of 1.',
            mechanicKey: 'layered-veils',
          },
        ],
      },
    },
    {
      id: 'necromancy',
      name: 'School of Necromancy',
      description: 'Your spells heal you while they kill.',
      bottomLine: {
        archetype: 'Reaper',
        levers: [
          'Your damaging spells heal you for 20% of the damage they do.',
          'Level 10: 35% instead.',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'grim-harvest',
            name: 'Grim Harvest',
            description: 'Your damaging spells heal you for 20% of the damage they do.',
            mechanicKey: 'grim-harvest',
          },
        ],
        '10': [
          {
            id: 'undying-husk',
            name: 'Undying Husk',
            description: 'Your damaging spells heal you for 35% of the damage they do.',
            mechanicKey: 'undying-husk',
          },
        ],
      },
    },
  ],
});
