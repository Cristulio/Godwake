import { ClassSchema, type Class } from '../../schemas/class';

export const BARBARIAN: Class = ClassSchema.parse({
  id: 'barbarian',
  name: 'Barbarian',
  hitDie: 12,
  primaryAbility: ['str'],
  savingThrowProficiencies: ['str', 'con'],
  subclassLevel: 3,
  featuresByLevel: {
    '1': [
      {
        id: 'rage',
        name: 'Rage',
        description:
          'Bonus action, 5 rounds: physical hits do half damage to you, and your melee hits do +2 (+4 with a heavy weapon). You heal half as much while it lasts, and you have 3 uses per rest.',
        mechanicKey: 'rage',
      },
      {
        id: 'unarmored-defense',
        name: 'Unarmored Defense',
        description:
          'Your AC is 10 + Dexterity + Constitution, plus what your gear adds.',
        mechanicKey: 'unarmored-defense',
      },
      {
        id: 'savage-cleave',
        name: 'Savage Cleave',
        description:
          '+6 + half your level in damage on every strike this turn, and the first hit also cuts a second enemy. Costs 2 Fury; you start each fight with 3.',
        mechanicKey: 'martial-offense',
      },
    ],
    '2': [
      {
        id: 'reckless-attack',
        name: 'Reckless Attack',
        description:
          'While you rage, your melee attacks have advantage. So do the attacks against you.',
        mechanicKey: 'reckless-attack',
      },
      {
        id: 'bloodied-guard',
        name: 'Bloodied Guard',
        description: 'The next hit you take does 4 + half your level less damage. Costs 1 Fury.',
        mechanicKey: 'martial-defense',
      },
    ],
    '3': [
      {
        id: 'knockdown',
        name: 'Knockdown',
        description:
          'Your next hit this turn makes its target lose a turn. Costs 2 Fury, and a miss wastes it.',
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
      {
        id: 'rage-uses-5',
        name: 'More Rage',
        description: 'Rage 4 times per rest instead of 3.',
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
        id: 'brutal-critical',
        name: 'Brutal Critical',
        description: 'Your crits roll one more weapon die.',
        mechanicKey: 'brutal-critical',
      },
    ],
    '11': [
      {
        id: 'relentless-rage',
        name: 'Relentless Rage',
        description: 'Rage lasts 7 rounds instead of 5, and you have 5 uses per rest.',
        mechanicKey: 'relentless-rage',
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
    '15': [
      {
        id: 'persistent-rage',
        name: 'Persistent Rage',
        description: '+2 more damage on melee hits while you rage.',
        mechanicKey: 'persistent-rage',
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
        id: 'rage-uses-17',
        name: 'Endless Anger',
        description: 'Rage 6 times per rest instead of 5.',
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
        id: 'primal-champion',
        name: 'Primal Champion',
        description: '+3 more damage on melee hits while you rage, and Rage never runs out.',
        mechanicKey: 'primal-champion',
      },
    ],
  },
  preset: {
    characterName: 'Korrek Bloodmane',
    recommendedRaceId: 'hill-dwarf',
    // STR-first with a heavy CON cushion — Unarmored Defense leans on both DEX
    // and CON, and a d12 hull wants every point of CON it can hold. With Hill
    // Dwarf's +2 CON / +1 WIS the summary reads CON 16, STR 15, DEX 13,
    // CHA 12, WIS 11, INT 8.
    abilityScores: { str: 15, dex: 13, con: 14, int: 8, wis: 10, cha: 12 },
  },
  subclasses: [
    {
      id: 'berserker',
      name: 'Berserker',
      description: 'A giant weapon in each hand and no plan B.',
      bottomLine: {
        archetype: 'Two-Blades',
        levers: [
          '+2 more damage on melee hits while you rage.',
          'A weapon in your off hand adds one lighter strike each time you Attack.',
          'Level 10: starting a Rage frightens the toughest enemy for 2 rounds.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'frenzy',
            name: 'Frenzy',
            description: '+2 more damage on melee hits while you rage.',
            mechanicKey: 'frenzy',
          },
          {
            id: 'twin-fury',
            name: 'Twin Fury',
            description:
              'You hold two-handed weapons in one hand. A weapon in your off hand adds one lighter strike each time you Attack, and a two-handed one never crits. You get a second greataxe, unless that hand has an item with a power.',
            mechanicKey: 'dual-wielder',
          },
        ],
        '10': [
          {
            id: 'intimidating-presence',
            name: 'Intimidating Presence',
            description:
              'Starting a Rage frightens the toughest enemy for 2 rounds: it attacks with disadvantage.',
            mechanicKey: 'intimidating-presence',
          },
        ],
      },
    },
    {
      id: 'totem-warrior',
      name: 'Bear Totem',
      description: "Thick hide and extra HP. You'll outlast almost anything.",
      bottomLine: {
        archetype: 'Tank',
        levers: [
          'Start every fight with 2 + your level in temporary HP.',
          'Level 10: Rage also halves fire, cold and lightning damage, and gives you temporary HP equal to your level.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'totem-warrior',
            name: "Bear's Hide",
            description: 'Start every fight with 2 + your level in temporary HP.',
            mechanicKey: 'totem-warrior',
          },
        ],
        '10': [
          {
            id: 'aspect-of-the-bear',
            name: 'Bear Aspect',
            description:
              'Rage also halves fire, cold and lightning damage, and starting one gives you temporary HP equal to your level.',
            mechanicKey: 'aspect-of-the-bear',
          },
        ],
      },
    },
  ],
});
