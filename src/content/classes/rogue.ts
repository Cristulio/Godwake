import { ClassSchema, type Class } from '../../schemas/class';

export const ROGUE: Class = ClassSchema.parse({
  id: 'rogue',
  name: 'Rogue',
  hitDie: 8,
  primaryAbility: ['dex'],
  savingThrowProficiencies: ['dex', 'int'],
  // Light, quick, and quiet: any simple weapon plus finesse/light blades and
  // sidearms — rapier, dagger, shortbow, hand-crossbow.
  weaponProficiency: { categories: ['simple'], properties: ['finesse', 'light'] },
  // Stays light to stay quiet — leather and studded leather only, no shield.
  armorProficiency: { categories: ['light'] },
  subclassLevel: 3,
  featuresByLevel: {
    '1': [
      {
        id: 'sneak-attack',
        name: 'Sneak Attack',
        description:
          '+1d6 damage once per turn when you have an opening: your first attack of a fight, advantage, an enemy at half HP or less, or a dagger in your hand. It grows by 1d6 every 2 levels.',
        mechanicKey: 'sneak-attack',
      },
      {
        id: 'nimble-dodge',
        name: 'Nimble Dodge',
        description:
          'The first attack against you each round has disadvantage. At level 5, Uncanny Dodge replaces it.',
        mechanicKey: 'nimble-dodge',
      },
      {
        id: 'cunning-action',
        name: 'Cunning Action',
        description:
          'Bonus action: hide, strike again, set up a Sneak Attack or get ready for a save. One use per fight, and it comes back on rounds 3, 5 and 7.',
        mechanicKey: 'cunning-action',
      },
    ],
    '3': [
      {
        id: 'sneak-3',
        name: 'Sneak Attack 2d6',
        description: 'Sneak Attack does 2d6 damage instead of 1d6.',
      },
    ],
    '4': [
      {
        id: 'assassinate',
        name: 'Assassinate',
        description:
          'Your first attack of each fight has advantage and does +2d6 Sneak Attack damage.',
        mechanicKey: 'assassinate',
      },
    ],
    '5': [
      {
        id: 'sneak-5',
        name: 'Sneak Attack 3d6',
        description: 'Sneak Attack does 3d6 damage instead of 2d6.',
      },
      {
        id: 'uncanny-dodge',
        name: 'Uncanny Dodge',
        description: 'The first hit you take each round does half damage.',
        mechanicKey: 'uncanny-dodge',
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
        id: 'sneak-7',
        name: 'Sneak Attack 4d6',
        description: 'Sneak Attack does 4d6 damage instead of 3d6.',
      },
    ],
    '8': [
      {
        id: 'envenom',
        name: 'Envenom',
        description: 'Sneak Attack also poisons the wound: 2 damage a turn for 2 turns.',
        mechanicKey: 'envenom',
      },
    ],
    '9': [
      {
        id: 'sneak-9',
        name: 'Sneak Attack 5d6',
        description: 'Sneak Attack does 5d6 damage instead of 4d6.',
      },
      {
        id: 'cunning-mastery',
        name: 'Cunning Mastery',
        description: '+1 Cunning Action per fight.',
        mechanicKey: 'cunning-mastery',
      },
    ],
    '10': [
      {
        id: 'evasion',
        name: 'Evasion',
        description: 'The big attacks an enemy spends a turn preparing do half damage to you.',
        mechanicKey: 'evasion',
      },
    ],
    '11': [
      {
        id: 'sneak-11',
        name: 'Sneak Attack 6d6',
        description: 'Sneak Attack does 6d6 damage instead of 5d6.',
      },
    ],
    '12': [
      {
        id: 'opportunist',
        name: 'Opportunist',
        description:
          'Once per round, an enemy that misses you takes half your Sneak Attack dice in damage.',
        mechanicKey: 'opportunist',
      },
    ],
    '13': [
      {
        id: 'sneak-13',
        name: 'Sneak Attack 7d6',
        description: 'Sneak Attack does 7d6 damage instead of 6d6.',
      },
      {
        id: 'deadly-finesse',
        name: 'Deadly Finesse',
        description: 'Your weapon attacks crit on 19-20.',
        mechanicKey: 'deadly-finesse',
      },
    ],
    '15': [
      {
        id: 'sneak-15',
        name: 'Sneak Attack 8d6',
        description: 'Sneak Attack does 8d6 damage instead of 7d6.',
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
        id: 'sneak-17',
        name: 'Sneak Attack 9d6',
        description: 'Sneak Attack does 9d6 damage instead of 8d6.',
      },
    ],
    '19': [
      {
        id: 'sneak-19',
        name: 'Sneak Attack 10d6',
        description: 'Sneak Attack does 10d6 damage instead of 9d6.',
      },
    ],
    '20': [
      {
        id: 'death-strike',
        name: 'Death Strike',
        description: '+2d6 Sneak Attack damage.',
        mechanicKey: 'death-strike',
      },
    ],
  },
  preset: {
    characterName: 'Maelis Vell',
    recommendedRaceId: 'half-elf',
    // DEX-first with a CON cushion so the back-rank archer doesn't fold on
    // the first stray hit. With Half-Elf's +2 CHA / +1 DEX (auto-routed
    // primary) / +1 CON (fallback secondary) the summary reads
    // DEX 15, CON 15, WIS 12, INT 12, CHA 12, STR 8.
    abilityScores: { str: 8, dex: 14, con: 14, int: 12, wis: 12, cha: 10 },
    flavorBlurb:
      'You wait for an opening, land one enormous hit, and try not to be there when they swing back.',
  },
  subclasses: [
    {
      id: 'thief',
      name: 'Thief',
      description: 'Two knives and more tricks per fight than anyone.',
      bottomLine: {
        archetype: 'Two-Blades',
        levers: [
          '2 Cunning Actions per fight instead of 1 (level 9: 3, level 11: 4).',
          'A light blade in your off hand adds one strike each time you Attack.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'fast-hands',
            name: 'Fast Hands',
            description: '2 Cunning Actions per fight instead of 1.',
            mechanicKey: 'fast-hands',
          },
          {
            id: 'second-knife',
            name: 'Second Knife',
            description:
              'A light blade in your off hand adds one strike each time you Attack, and gives Sneak Attack a second chance if the first one misses.',
            mechanicKey: 'dual-wielder',
          },
        ],
        '11': [
          {
            id: 'deft-hands',
            name: 'Deft Hands',
            description: '+1 Cunning Action per fight.',
            mechanicKey: 'deft-hands',
          },
        ],
      },
    },
    {
      id: 'assassin',
      name: 'Assassin',
      description: 'Ends fights before the other side is ready.',
      bottomLine: {
        archetype: 'Ambusher',
        levers: [
          'Any hit on an enemy at full HP is a Sneak Attack, with +2d6 damage.',
          'Level 11: your first attack of a fight is always a crit when the enemy is at full HP.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'assassin',
            name: 'First Blood',
            description: 'Any hit on an enemy at full HP is a Sneak Attack, with +2d6 damage.',
            mechanicKey: 'assassin',
          },
        ],
        '11': [
          {
            id: 'mortal-strike',
            name: 'Mortal Strike',
            description:
              'Your first attack of a fight is always a crit when the enemy is at full HP.',
            mechanicKey: 'mortal-strike',
          },
        ],
      },
    },
    {
      id: 'swashbuckler',
      name: 'Swashbuckler',
      description: 'Fights in the open and never needs to hide.',
      bottomLine: {
        archetype: 'Duelist',
        levers: [
          'Sneak Attack every turn, with no opening needed.',
          'Level 11: +2 to hit when only one enemy is left.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'swashbuckler',
            name: 'Bold Blade',
            description: 'You can Sneak Attack every turn, with no opening needed.',
            mechanicKey: 'swashbuckler',
          },
        ],
        '11': [
          {
            id: 'rakish-duelist',
            name: 'Rakish Duelist',
            description: '+2 to hit when only one enemy is left.',
            mechanicKey: 'rakish-duelist',
          },
        ],
      },
    },
  ],
});
