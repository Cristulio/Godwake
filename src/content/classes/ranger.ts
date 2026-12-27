import { ClassSchema, type Class } from '../../schemas/class';

export const RANGER: Class = ClassSchema.parse({
  id: 'ranger',
  name: 'Ranger',
  hitDie: 10,
  primaryAbility: ['dex'],
  savingThrowProficiencies: ['str', 'dex'],
  // A hunter trained on the bow and the long blade — every simple and martial arm.
  weaponProficiency: { categories: ['simple', 'martial'] },
  // Travels light to travel far — light/medium armour and a shield, no heavy plate.
  armorProficiency: { categories: ['light', 'medium', 'shield'] },
  subclassLevel: 3,
  featuresByLevel: {
    '1': [
      {
        id: 'hunters-mark',
        name: "Hunter's Mark",
        description:
          'Bonus action: mark an enemy, and each of your hits on it does +1d6 damage. You can move the mark with another bonus action.',
        mechanicKey: 'hunters-mark',
      },
      {
        id: 'aimed-shot',
        name: 'Aimed Shot',
        description:
          '+3 damage on every strike this turn, and more as you level. Costs 1 Focus; you start each fight with 3.',
        mechanicKey: 'martial-offense',
      },
    ],
    '2': [
      {
        id: 'archery',
        name: 'Archery',
        description: '+2 to hit with ranged weapons.',
        mechanicKey: 'archery',
      },
      {
        id: 'set-stance',
        name: 'Set Stance',
        description: 'The next hit you take does 4 + half your level less damage. Costs 1 Focus.',
        mechanicKey: 'martial-defense',
      },
    ],
    '3': [
      {
        id: 'crippling-shot',
        name: 'Crippling Shot',
        description:
          'Your next hit this turn makes its target lose a turn. Costs 2 Focus, and a miss wastes it.',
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
    '11': [
      {
        id: 'improved-mark',
        name: 'Improved Mark',
        description: "Hunter's Mark does +2d6 damage instead of +1d6.",
        mechanicKey: 'improved-mark',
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
        id: 'foe-slayer',
        name: 'Foe Slayer',
        description: "Hunter's Mark does +4d6 damage instead of +2d6.",
        mechanicKey: 'foe-slayer',
      },
    ],
  },
  preset: {
    characterName: 'Faelar Quill',
    recommendedRaceId: 'wood-elf',
    // DEX-first archer with a CON cushion so the back-rank shot survives the
    // monster that closes. With the Wood Elf +2 DEX / +1 WIS, the summary reads
    // DEX 17, CON 14, WIS 13, STR 12, INT 10, CHA 8.
    abilityScores: { str: 12, dex: 15, con: 14, int: 10, wis: 12, cha: 8 },
    flavorBlurb: 'You pick one enemy, mark it and fill it with arrows before it gets to you.',
  },
  subclasses: [
    {
      id: 'hunter',
      name: 'Colossus Slayer',
      description: 'Best against one tough enemy at a time.',
      bottomLine: {
        archetype: 'Striker',
        levers: [
          'Once per turn, +1d8 damage to an enemy that has already lost HP.',
          'Level 10: +2d8 instead.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'colossus-slayer',
            name: 'Colossus Slayer',
            description: 'Once per turn, +1d8 damage to an enemy that has already lost HP.',
            mechanicKey: 'colossus-slayer',
          },
        ],
        '10': [
          {
            id: 'deeper-wound',
            name: 'Deeper Wound',
            description: 'Colossus Slayer does +2d8 damage instead of +1d8.',
            mechanicKey: 'deeper-wound',
          },
        ],
      },
    },
    {
      id: 'horde-breaker',
      name: 'Horde Breaker',
      description: 'For rooms with too many enemies in them.',
      bottomLine: {
        archetype: 'Cleaver',
        levers: [
          'If your first attack of the turn hits, it also strikes a second enemy for weapon damage.',
          'Level 10: it strikes 2 more enemies.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'horde-breaker',
            name: 'Horde Breaker',
            description:
              'If your first attack of the turn hits, it also strikes a second enemy for weapon damage.',
            mechanicKey: 'horde-breaker',
          },
        ],
        '10': [
          {
            id: 'whirling-hunter',
            name: 'Whirling Hunter',
            description: 'Horde Breaker strikes 2 more enemies instead of 1.',
            mechanicKey: 'whirling-hunter',
          },
        ],
      },
    },
    {
      id: 'giant-killer',
      name: 'Giant Killer',
      description: 'Deadly against elites and bosses, ordinary against the rest.',
      bottomLine: {
        archetype: 'Boss-Killer',
        levers: [
          '+1d10 damage on every hit against elites and bosses.',
          'Level 10: +2d10 instead.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'giant-killer',
            name: 'Giant Killer',
            description: '+1d10 damage on every hit against elites and bosses.',
            mechanicKey: 'giant-killer',
          },
        ],
        '10': [
          {
            id: 'giantsbane',
            name: 'Giantsbane',
            description: '+2d10 damage on every hit against elites and bosses, instead of +1d10.',
            mechanicKey: 'giantsbane',
          },
        ],
      },
    },
    {
      id: 'blade-dancer',
      name: 'Blade Dancer',
      description: 'Leaves the bow at home and fights up close with two light blades.',
      bottomLine: {
        archetype: 'Two-Blades',
        levers: [
          'A light blade in your off hand adds one strike each time you Attack.',
          "Hunter's Mark works on both blades.",
          'Level 10: +3 damage on every blade hit against your marked enemy.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'blade-dancer',
            name: 'Twin Blades',
            description:
              "A light blade in your off hand adds one strike each time you Attack, and Hunter's Mark works on both. You get a second shortsword.",
            mechanicKey: 'dual-wielder',
          },
        ],
        '10': [
          {
            id: 'twin-rend',
            name: 'Twin Rend',
            description: '+3 damage on every blade hit against your marked enemy.',
            mechanicKey: 'twin-rend',
          },
        ],
      },
    },
  ],
});
