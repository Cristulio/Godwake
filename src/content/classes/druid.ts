import { ClassSchema, type Class } from '../../schemas/class';

export const DRUID: Class = ClassSchema.parse({
  id: 'druid',
  name: 'Druid',
  hitDie: 8,
  primaryAbility: ['wis'],
  savingThrowProficiencies: ['int', 'wis'],
  // The old faith carries no edged steel into a fight it can help — sickle,
  // club, quarterstaff, sling. Simple arms only; the real weapons are word
  // and claw.
  weaponProficiency: { categories: ['simple'] },
  // Hide and leather, and a shield of living wood — nothing worked from metal,
  // by the oath of the Circle. Light armour keeps the squishy caster squishy;
  // Wild Shape is the survival lever, not plate. An orb (off-hand caster focus)
  // suits the druid's spell side too.
  armorProficiency: { categories: ['light', 'shield', 'orb'] },
  subclassLevel: 2,
  featuresByLevel: {
    '1': [
      {
        id: 'spellcasting',
        name: 'Spellcasting',
        description:
          'Each spell costs a spell slot, and your slots come back when you rest. Produce Flame is free: 1d10 fire damage + Wisdom.',
        mechanicKey: 'spellcasting',
      },
      {
        id: 'druidic',
        name: 'Druidic',
        description: "You know the druids' secret language. It does nothing in a fight.",
      },
    ],
    '2': [
      {
        id: 'wild-shape',
        name: 'Wild Shape',
        description:
          'Bonus action: turn into a bear with 4 + 2 per level in temporary HP and claws that use Wisdom. It lasts 5 rounds or until those HP run out, once per fight.',
        mechanicKey: 'wild-shape',
      },
    ],
    '3': [
      {
        id: 'second-circle-workings',
        name: 'Level 2 Spells',
        description: '2 level 2 spell slots per rest, for Entangling Roots or Regrowth.',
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
        id: 'third-circle-workings',
        name: 'Level 3 Spells',
        description: '2 level 3 spell slots per rest, for Wildfire or Call Lightning.',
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
        id: 'fourth-circle-workings',
        name: 'Level 4 Spells',
        description: '1 level 4 spell slot per rest, for Ice Storm.',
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
        id: 'fifth-circle-workings',
        name: 'Level 5 Spells',
        description: '1 level 5 spell slot per rest, for Avalanche.',
      },
    ],
    '11': [
      {
        id: 'sixth-circle-workings',
        name: 'Level 6 Spells',
        description: '1 level 6 spell slot per rest, for Fire Storm.',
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
        id: 'seventh-circle-workings',
        name: 'Level 7 Spells',
        description: '1 level 7 spell slot per rest, for Spirit Beast.',
      },
    ],
    '15': [
      {
        id: 'eighth-circle-workings',
        name: 'Level 8 Spells',
        description: '1 level 8 spell slot per rest, for Wrath of Silvanus.',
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
        id: 'ninth-circle-workings',
        name: 'Level 9 Spells',
        description: '1 level 9 spell slot per rest, for Great Bear.',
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
    '20': [
      {
        id: 'archdruid',
        name: 'Archdruid',
        description: '+1 Wild Shape per fight.',
        mechanicKey: 'archdruid',
      },
    ],
  },
  preset: {
    characterName: 'Lureth Oakshadow',
    // WIS-first with a DEX cushion that carries AC and the finesse beast-claw.
    // With Wood Elf +2 DEX / +1 WIS the summary reads
    // WIS 16, DEX 15, CON 14, CHA 12, INT 10, STR 8.
    recommendedRaceId: 'wood-elf',
    abilityScores: { str: 8, dex: 13, con: 14, int: 10, wis: 15, cha: 12 },
    flavorBlurb:
      'You throw fire from a distance, and when something gets too close you turn into a bear and bite it.',
  },
  subclasses: [
    {
      id: 'circle-of-the-moon',
      name: 'Moon Circle',
      description: 'A bigger bear, twice per fight. Made for the front line.',
      bottomLine: {
        archetype: 'Shapeshifter',
        levers: [
          'Wild Shape twice per fight instead of once.',
          'Your bear has 8 + 3 per level in temporary HP, up from 4 + 2 per level.',
          'Bigger claws: 1d10, then 2d6 at level 9 and 2d8 at level 17.',
          'Level 6: +2 to hit and +2 damage with your claws.',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'circle-of-the-moon',
            name: 'Moon Shape',
            description:
              'Wild Shape twice per fight, as a bigger bear: 8 + 3 per level in temporary HP and claws that start at 1d10.',
            mechanicKey: 'circle-of-the-moon',
          },
        ],
        '6': [
          {
            id: 'primal-strike',
            name: 'Primal Strike',
            description: '+2 to hit and +2 damage with your claws.',
            mechanicKey: 'primal-strike',
          },
        ],
        '10': [
          {
            id: 'moonbound',
            name: 'Moonbound Vitality',
            description: 'Your bear has 38 temporary HP now, and gets 3 more with every level.',
          },
        ],
      },
    },
    {
      id: 'circle-of-the-tempest',
      name: 'Tempest Circle',
      description: 'Stays on two legs and lets the storm do the work.',
      bottomLine: {
        archetype: 'Stormcaller',
        levers: [
          '+1 to your spell save DC: your spells are harder to resist.',
          'Level 6: your damaging spells do extra damage equal to half your level.',
          'Level 10: +1 more to your spell save DC.',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'circle-of-the-tempest',
            name: 'Tempest Voice',
            description: '+1 to your spell save DC: your spells are harder to resist.',
            mechanicKey: 'circle-of-the-tempest',
          },
        ],
        '6': [
          {
            id: 'gathering-storm',
            name: 'Gathering Storm',
            description: 'Your damaging spells do extra damage equal to half your level.',
            mechanicKey: 'gathering-storm',
          },
        ],
        '10': [
          {
            id: 'eye-of-the-storm',
            name: 'Eye of Storms',
            description: '+1 more to your spell save DC (+2 in all).',
            mechanicKey: 'eye-of-the-storm',
          },
        ],
      },
    },
  ],
});
