import { ClassSchema, type Class } from '../../schemas/class';

export const FIGHTER: Class = ClassSchema.parse({
  id: 'fighter',
  name: 'Fighter',
  hitDie: 10,
  primaryAbility: ['str', 'dex'],
  savingThrowProficiencies: ['str', 'con'],
  // A trained soldier — every simple and martial arm.
  weaponProficiency: { categories: ['simple', 'martial'] },
  // The one heavy-armour class — a Fighter wears anything, chain mail included.
  armorProficiency: { categories: ['light', 'medium', 'heavy', 'shield'] },
  subclassLevel: 2,
  featuresByLevel: {
    '1': [
      {
        id: 'fighting-style-defense',
        name: 'Defense Style',
        description: '+1 AC while you wear armor.',
        mechanicKey: 'fighting-style-defense',
      },
      {
        id: 'second-wind',
        name: 'Second Wind',
        description: 'Bonus action: heal 1d10 + your level. Once per fight.',
        mechanicKey: 'second-wind',
      },
      {
        id: 'power-attack',
        name: 'Power Attack',
        description:
          '+2 to hit and +2 damage on every strike this turn. Costs 2 Resolve and your bonus action; you start each fight with 3 Resolve.',
        mechanicKey: 'martial-offense',
      },
    ],
    '2': [
      {
        id: 'action-surge',
        name: 'Action Surge',
        description: 'Take one more action this turn. Once per rest.',
        mechanicKey: 'action-surge',
      },
      {
        id: 'brace',
        name: 'Brace',
        description:
          'The next hit you take does 4 + half your level less damage. Costs 1 Resolve and your bonus action.',
        mechanicKey: 'martial-defense',
      },
    ],
    '3': [
      {
        id: 'shield-bash',
        name: 'Shield Bash',
        description:
          'Your next hit this turn makes its target lose a turn. Costs 2 Resolve, and a miss wastes it.',
        mechanicKey: 'martial-disrupt',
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
        description: 'Strike twice each time you Attack.',
        mechanicKey: 'extra-attack',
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
        id: 'weapon-mastery',
        name: 'Weapon Mastery',
        description: '+1 damage on every weapon hit.',
        mechanicKey: 'weapon-mastery',
      },
    ],
    '11': [
      {
        id: 'improved-action-surge',
        name: 'Improved Surge',
        description: 'Use Action Surge twice per rest instead of once.',
        mechanicKey: 'improved-action-surge',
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
    '14': [
      {
        id: 'asi-14',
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
        id: 'extra-attack-2',
        name: 'Relentless Assault',
        description: 'Strike three times each time you Attack.',
        mechanicKey: 'extra-attack-2',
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
        id: 'extra-attack-3',
        name: 'Unstoppable',
        description: 'Strike four times each time you Attack.',
        mechanicKey: 'extra-attack-3',
      },
    ],
  },
  preset: {
    characterName: 'Sir Brick',
    recommendedRaceId: 'human',
    // Standard array (15/14/13/12/10/8) tilted into STR/CON. With Human's
    // +1-across the table reads 16/15/14/13/11/9 in the summary.
    abilityScores: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
    flavorBlurb: "You stand in front, take the hits and hit back, and it's hard to get it wrong.",
  },
  subclasses: [
    {
      id: 'champion',
      name: 'Champion',
      description: 'No tricks, just more crits. Big weapons make each one count.',
      bottomLine: {
        archetype: 'Striker',
        levers: [
          'Crits land on 19-20 instead of 20.',
          'Level 10: crits land on 18-20.',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'improved-critical',
            name: 'Improved Critical',
            description: 'Your weapon attacks crit on 19-20.',
            mechanicKey: 'improved-critical',
          },
        ],
        '10': [
          {
            id: 'superior-critical',
            name: 'Superior Critical',
            description: 'Your weapon attacks crit on 18-20.',
            mechanicKey: 'superior-critical',
          },
        ],
      },
    },
    {
      id: 'battle-master',
      name: 'Battle Master',
      description: 'Opens each fight with a deep cut and keeps a blade in each hand.',
      bottomLine: {
        archetype: 'Two-Blades',
        levers: [
          'If your first attack of a fight hits, it deals its weapon dice twice and 3 bleed damage a turn for 3 turns.',
          'A light weapon in your off hand adds one strike each time you Attack.',
          'Level 10: 4 Resolve instead of 3, and it comes back sooner.',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'battle-master',
            name: 'Opening Maneuver',
            description:
              'If your first attack of a fight hits, it deals its weapon dice twice and 3 bleed damage a turn for 3 turns.',
            mechanicKey: 'battle-master',
          },
          {
            id: 'paired-steel',
            name: 'Paired Steel',
            description:
              'Hold a light weapon in your off hand and it adds one strike each time you Attack, with half its gear bonuses. You get a dagger to start.',
            mechanicKey: 'dual-wielder',
          },
        ],
        '10': [
          {
            id: 'tactical-reserve',
            name: 'Tactical Reserve',
            description: '+1 Resolve (4 in all), and you also get 1 back on round 2.',
            mechanicKey: 'tactical-reserve',
          },
        ],
      },
    },
    {
      id: 'defender',
      name: 'Defender',
      description: 'Takes the first blows of every fight without losing HP.',
      bottomLine: {
        archetype: 'Tank',
        levers: [
          'Start every fight with 3 + your level in temporary HP.',
          'Level 10: the first time you drop below half HP, gain temporary HP equal to your level.',
        ],
      },
      featuresByLevel: {
        '2': [
          {
            id: 'defender',
            name: 'Iron Guard',
            description: 'Start every fight with 3 + your level in temporary HP.',
            mechanicKey: 'defender',
          },
        ],
        '10': [
          {
            id: 'hold-the-wall',
            name: 'Hold the Wall',
            description:
              'The first time you drop below half HP in a fight, gain temporary HP equal to your level.',
            mechanicKey: 'hold-the-wall',
          },
        ],
      },
    },
  ],
});
