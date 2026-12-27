import { ClassSchema, type Class } from '../../schemas/class';

export const PALADIN: Class = ClassSchema.parse({
  id: 'paladin',
  name: 'Paladin',
  hitDie: 10,
  // A true hybrid: Strength swings the martial arm in plate, Charisma drives the
  // smites, the half-caster spells, Lay on Hands, and the auras. Both axes matter;
  // the Oath decides which leads.
  primaryAbility: ['str', 'cha'],
  savingThrowProficiencies: ['wis', 'cha'],
  // Every simple and martial arm — the holy warrior trains with the whole rack.
  weaponProficiency: {
    categories: ['simple', 'martial'],
  },
  // The second heavy-armour class (after the Fighter): light through heavy plate,
  // and a shield. STR 15 clears the heavy-armour requirement (the same gate that
  // keeps a STR-8 caster out of plate).
  armorProficiency: { categories: ['light', 'medium', 'heavy', 'shield'] },
  subclassLevel: 3,
  featuresByLevel: {
    '1': [
      {
        id: 'lay-on-hands',
        name: 'Lay on Hands',
        description:
          'Bonus action: heal half of a pool of 14 + 2 per level + Charisma HP. The pool refills every fight.',
        mechanicKey: 'lay-on-hands',
      },
      {
        id: 'aura-of-protection',
        name: 'Aura of Protection',
        description: 'Add your Charisma to all your saving throws.',
        mechanicKey: 'aura-of-protection',
      },
    ],
    '2': [
      {
        id: 'spellcasting',
        name: 'Spellcasting',
        description:
          'You get 2 spell slots per rest, for spells like Castigate or for Divine Smite.',
        mechanicKey: 'spellcasting',
      },
      {
        id: 'divine-smite',
        name: 'Divine Smite',
        description:
          'Free: your next weapon hit also spends your lowest spell slot to do 2d8 radiant damage. Higher slots add 1d8 per level, up to 5d8.',
        mechanicKey: 'divine-smite',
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
        id: 'improved-divine-smite',
        name: 'Improved Smite',
        description: 'Every weapon hit does +2d8 radiant damage, with no spell slot spent.',
        mechanicKey: 'improved-divine-smite',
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
        id: 'oathkeeper',
        name: 'Unyielding Oath',
        description: '+20 HP in your Lay on Hands pool.',
        mechanicKey: 'oathkeeper',
      },
    ],
  },
  preset: {
    characterName: 'Halvar (and Pip)',
    recommendedRaceId: 'human',
    // Hybrid STR + CHA. STR 15 clears the heavy-armour gate and swings the martial
    // arm; CHA 15 drives smites, spells, Lay on Hands and the auras; CON cushions
    // the front line. With Human's +1 to all the summary reads STR 16, CHA 16,
    // CON 15, WIS 12, DEX 11, INT 9.
    abilityScores: { str: 15, dex: 10, con: 14, int: 8, wis: 11, cha: 15 },
    flavorBlurb:
      'You walk in front in heavy armor, heal yourself with a touch and hit with holy light, and a mouse called Pip cheers you on from your shoulder.',
  },
  subclasses: [
    {
      id: 'radiant',
      name: 'Oath of Radiance',
      description: 'Leans on Charisma and hits hardest when it spends a slot.',
      bottomLine: {
        archetype: 'Caster',
        levers: [
          '+2d8 damage on every Divine Smite.',
          'Level 10: +4d8 instead.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'radiant-smite',
            name: 'Radiant Smite',
            description: '+2d8 damage on every Divine Smite.',
            mechanicKey: 'radiant-smite',
          },
        ],
        '10': [
          {
            id: 'sears-the-wicked',
            name: 'Searing Judgment',
            description: '+4d8 damage on every Divine Smite, instead of +2d8.',
            mechanicKey: 'sears-the-wicked',
          },
        ],
      },
    },
    {
      id: 'bulwark',
      name: 'Oath of Shields',
      description: "Stands in front and doesn't fall over.",
      bottomLine: {
        archetype: 'Tank',
        levers: [
          'Start every fight with 4 + your level in temporary HP.',
          'Every crit becomes a Divine Smite on its own. It still spends a spell slot.',
          'Level 10: 6 + your level instead, and every hit you take does 3 less damage.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'aura-of-the-bulwark',
            name: 'Shielding Aura',
            description: 'Start every fight with 4 + your level in temporary HP.',
            mechanicKey: 'aura-of-the-bulwark',
          },
          {
            id: 'crit-smite',
            name: 'Critical Smite',
            description:
              'Every crit becomes a Divine Smite on its own. It still spends a spell slot.',
            mechanicKey: 'crit-smite',
          },
        ],
        '10': [
          {
            id: 'unbreakable-aura',
            name: 'Unbreakable Aura',
            description:
              'Start every fight with 6 + your level in temporary HP, and every hit you take does 3 less damage.',
            mechanicKey: 'unbreakable-aura',
          },
        ],
      },
    },
    {
      id: 'vengeance',
      name: 'Oath of Vengeance',
      description: 'Picks one enemy and does not let go.',
      bottomLine: {
        archetype: 'Striker',
        levers: [
          'Each fight you mark the toughest enemy: advantage and +3 damage against it.',
          'Level 10: when it falls, the mark jumps to the next enemy and gives +6 damage.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'vow-of-enmity',
            name: 'Vow of Enmity',
            description:
              'At the start of a fight you mark the toughest enemy. You have advantage and +3 damage against it.',
            mechanicKey: 'vow-of-enmity',
          },
        ],
        '10': [
          {
            id: 'relentless-avenger',
            name: 'Relentless Avenger',
            description:
              'When your marked enemy falls, the mark jumps to the next one, and it gives +6 damage instead of +3.',
            mechanicKey: 'relentless-avenger',
          },
        ],
      },
    },
  ],
});
