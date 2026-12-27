import { ClassSchema, type Class } from '../../schemas/class';

export const MONK: Class = ClassSchema.parse({
  id: 'monk',
  name: 'Monk',
  hitDie: 8,
  primaryAbility: ['dex'],
  savingThrowProficiencies: ['str', 'dex'],
  // The empty hand and a few simple arms — the body is the weapon, and the
  // discipline forbids leaning on a heavier blade. Shortsword is the one martial
  // exception the old schools permit.
  weaponProficiency: { categories: ['simple'], ids: ['shortsword'] },
  // No armour at all. The guard is breath, stance, and read — Unarmored Defense
  // does the work that plate would, and steel would only slow the flurry.
  armorProficiency: { categories: [] },
  subclassLevel: 3,
  featuresByLevel: {
    '1': [
      {
        id: 'martial-arts',
        name: 'Martial Arts',
        description:
          'Your fists do 1d6 + 3 damage + Dexterity, and grow at levels 5, 11 and 17. A monk weapon uses its own damage instead.',
        mechanicKey: 'martial-arts',
      },
      {
        id: 'unarmored-defense-monk',
        name: 'Unarmored Defense',
        description: 'Without armor, your AC is 12 + Dexterity + Wisdom.',
        mechanicKey: 'unarmored-defense-wis',
      },
      {
        id: 'ki',
        name: 'Ki',
        description:
          '1 point of Ki per level, back at the start of every fight. You spend it on special moves, with bare hands or a monk weapon.',
        mechanicKey: 'ki',
      },
      {
        id: 'flurry-of-blows',
        name: 'Flurry of Blows',
        description: 'Bonus action, 1 Ki: 2 more strikes this turn.',
        mechanicKey: 'flurry-of-blows',
      },
    ],
    '2': [
      {
        id: 'patient-defense',
        name: 'Patient Defense',
        description:
          'Bonus action, 1 Ki: attacks against you have disadvantage until your next turn.',
        mechanicKey: 'patient-defense',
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
        id: 'extra-attack',
        name: 'Extra Attack',
        description: 'Strike twice each time you Attack. Your fists do 1d8 + 4 now.',
        mechanicKey: 'extra-attack',
      },
      {
        id: 'stunning-strike',
        name: 'Stunning Strike',
        description:
          '3 Ki: your next hit makes the target lose its next turn unless it passes a Constitution save.',
        mechanicKey: 'stunning-strike',
      },
    ],
    '6': [
      {
        id: 'ki-empowered-strikes',
        name: 'Ki Strikes',
        description: '+1 damage with your fists.',
        mechanicKey: 'ki-empowered',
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
        id: 'relentless-flurry',
        name: 'Relentless Flurry',
        description: 'Flurry of Blows gives 3 strikes instead of 2.',
        mechanicKey: 'flurry-three',
      },
    ],
    '11': [
      {
        id: 'martial-arts-die-d10',
        name: 'Honed Fists',
        description: 'Your fists do 1d10 + 5 now.',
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
        id: 'martial-arts-die-d12',
        name: 'Iron Fists',
        description: 'Your fists do 1d12 + 6 now.',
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
        id: 'perfect-self',
        name: 'Perfect Self',
        description: '+2 Ki, and Flurry of Blows gives 4 strikes.',
        mechanicKey: 'perfect-self',
      },
    ],
  },
  preset: {
    characterName: 'Shen Ironroot',
    // DEX-first with a WIS cushion that carries both Unarmored Defense AC and the
    // Ki save DC. With Wood Elf +2 DEX / +1 WIS the summary reads
    // DEX 17, WIS 15, CON 14, STR 12, INT 10, CHA 8.
    recommendedRaceId: 'wood-elf',
    abilityScores: { str: 12, dex: 15, con: 14, int: 10, wis: 14, cha: 8 },
    flavorBlurb:
      'You fight with bare hands, throw more punches than anyone, and now and then knock an enemy senseless.',
  },
  subclasses: [
    {
      id: 'way-of-the-open-hand',
      name: 'Open Hand',
      description: 'The simplest path: more punches, and each one harder.',
      bottomLine: {
        archetype: 'Striker',
        levers: [
          '+2 damage on every hit on turns when you use Flurry of Blows (level 10: +4).',
          'Level 6: start every fight with temporary HP equal to your level.',
          'Level 10: Stunning Strike costs 2 Ki instead of 3.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'open-hand-technique',
            name: 'Open Hand',
            description: '+2 damage on every hit on turns when you use Flurry of Blows.',
            mechanicKey: 'open-hand-technique',
          },
        ],
        '10': [
          {
            id: 'ki-focus',
            name: 'Ki Focus',
            description:
              'Stunning Strike costs 2 Ki instead of 3, and Flurry of Blows adds +4 damage per hit instead of +2.',
            mechanicKey: 'ki-focus',
          },
        ],
        '6': [
          {
            id: 'wholeness-of-body',
            name: 'Wholeness of Body',
            description: 'Start every fight with temporary HP equal to your level.',
            mechanicKey: 'wholeness-of-body',
          },
        ],
      },
    },
    {
      id: 'way-of-shadow',
      name: 'Shadow',
      description: 'The first punch is the one they never see.',
      bottomLine: {
        archetype: 'Ambusher',
        levers: [
          'Your first strike of each fight has advantage and does +3 damage.',
          'Level 10: +6 damage instead.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'shadow-strike',
            name: 'Shadow Strike',
            description: 'Your first strike of each fight has advantage and does +3 damage.',
            mechanicKey: 'shadow-strike',
          },
        ],
        '10': [
          {
            id: 'cloak-of-shadows',
            name: 'Cloak of Shadows',
            description: 'Your first strike of each fight does +6 damage instead of +3.',
            mechanicKey: 'cloak-of-shadows',
          },
        ],
      },
    },
    {
      id: 'way-of-the-four-elements',
      name: 'Four Elements',
      description: 'Fists for one enemy, fire for all of them.',
      bottomLine: {
        archetype: 'Elementalist',
        levers: [
          'Elemental Burst (bonus action, 1 Ki): 3d6 fire damage to every enemy, half if they pass a Dexterity save, and 3 more on each of the next 2 turns.',
          'It uses the same bonus action as Flurry of Blows, so you pick one each turn.',
          'Level 10: 1 more die, and the fire burns for 1 more each turn.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'elemental-burst',
            name: 'Elemental Burst',
            description:
              'Bonus action, 1 Ki: 3d6 fire damage to every enemy, half if they pass a Dexterity save. They all burn for 3 more on each of the next 2 turns.',
            mechanicKey: 'elemental-burst',
          },
        ],
        '10': [
          {
            id: 'elemental-mastery',
            name: 'Elemental Mastery',
            description:
              'Elemental Burst does 1 more die of damage, and the fire burns for 1 more each turn.',
            mechanicKey: 'elemental-mastery',
          },
        ],
      },
    },
  ],
});
