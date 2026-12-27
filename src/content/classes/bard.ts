import { ClassSchema, type Class } from '../../schemas/class';

export const BARD: Class = ClassSchema.parse({
  id: 'bard',
  name: 'Bard',
  hitDie: 8,
  primaryAbility: ['cha'],
  savingThrowProficiencies: ['dex', 'cha'],
  // The lyric craft, not the smith's: every simple arm, plus the finesse blades
  // (rapier, shortsword, dagger), the hand crossbow, and the War Lute — a CHA
  // caster-weapon. The College of Valor opens the full martial rack on top.
  weaponProficiency: {
    categories: ['simple'],
    properties: ['finesse'],
    ids: ['war-lute', 'hand-crossbow'],
  },
  // Light leathers and a caster orb off-hand — the support stays nimble. Valor's
  // Martial Training adds medium armour + shields atop this (enforced in equip).
  armorProficiency: { categories: ['light', 'orb'] },
  subclassLevel: 3,
  featuresByLevel: {
    '1': [
      {
        id: 'spellcasting',
        name: 'Spellcasting',
        description:
          'Each spell costs a spell slot, and your slots come back when you rest. Vicious Mockery is free: an insult that hurts and can spoil the next attack.',
        mechanicKey: 'spellcasting',
      },
      {
        id: 'bardic-inspiration',
        name: 'Battle Songs',
        description:
          'One song is always playing. Spite does 2 damage to every enemy each round, Steel takes 2 off every hit against you, and changing songs costs a bonus action and 1 Inspiration die.',
        mechanicKey: 'bardic-inspiration',
      },
    ],
    '2': [
      {
        id: 'jack-of-all-trades',
        name: 'Jack of all Trades',
        description: "Add half your proficiency bonus to ability checks you aren't trained in.",
        mechanicKey: 'jack-of-all-trades',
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
        id: 'font-of-inspiration',
        name: 'Font of Inspiration',
        description: 'Your songs are stronger: 3 instead of 2. Your song die is now a d8.',
      },
    ],
    '6': [
      {
        id: 'leaden-dirge',
        name: 'Leaden Dirge',
        description: 'New song: enemies have -2 to hit while it plays (-3 from level 10).',
        mechanicKey: 'leaden-dirge',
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
    '10': [
      {
        id: 'magical-secrets',
        name: 'Louder Songs',
        description: 'Your songs are stronger: 5 instead of 3. Your song die is now a d10.',
      },
    ],
    '12': [
      {
        id: 'asi-12',
        name: 'Ability Score Improvement',
        description: 'You get 2 points to raise your abilities. From 18 up, each step costs both.',
        mechanicKey: 'asi',
      },
      {
        id: 'quickstep-reel',
        name: 'Quickstep Reel',
        description: 'New song: while it plays, your first attack each round has advantage.',
        mechanicKey: 'quickstep-reel',
      },
    ],
    '15': [
      {
        id: 'superior-inspiration',
        name: 'Superior Inspiration',
        description: 'Your songs are stronger: 8 instead of 5. Your song die is now a d12.',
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
        id: 'peerless-performer',
        name: 'Peerless Performer',
        description: '+2 Inspiration dice per fight.',
        mechanicKey: 'peerless-performer',
      },
    ],
  },
  preset: {
    characterName: 'Sylvaine Mourncaller',
    recommendedRaceId: 'tiefling',
    // CHA-first (spells + Bardic Inspiration), DEX second for finesse blades and
    // AC, with a CON cushion so the support doesn't fold. With Tiefling's +2 CHA
    // / +1 INT the summary reads CHA 18, DEX 14, CON 14, WIS 12, INT 11, STR 8.
    abilityScores: { str: 8, dex: 14, con: 14, int: 10, wis: 12, cha: 16 },
    flavorBlurb:
      'You play through the whole fight: one song hurts your enemies, another protects you, and you choose when to change the tune.',
  },
  subclasses: [
    {
      id: 'lore',
      name: 'College of Lore',
      description: 'The spellcaster: your songs make every spell stronger.',
      bottomLine: {
        archetype: 'Caster',
        levers: [
          '+1 to your spell save DC, and +2 damage on your spells (up to +8).',
          'Cutting Words: spend an Inspiration die to turn a hit against you into a miss.',
          'Level 10: two songs at once and +1 Inspiration die.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'cutting-words',
            name: 'Cutting Words',
            description:
              'When 1 Inspiration die is enough to turn a hit against you into a miss, you spend it on your own. It uses your reaction.',
            mechanicKey: 'cutting-words',
          },
          {
            id: 'resonant-lore',
            name: 'Resonant Lore',
            description:
              '+1 to your spell save DC, and +2 damage on your spells. The damage grows with your songs, up to +8.',
            mechanicKey: 'resonant-lore',
          },
        ],
        '10': [
          {
            id: 'the-duet',
            name: 'The Duet',
            description: 'Two songs play at once, and you get +1 Inspiration die per fight.',
            mechanicKey: 'the-duet',
          },
        ],
      },
    },
    {
      id: 'valor',
      name: 'College of Valor',
      description: 'The fighter of the three: in the front row, weapon in hand, still singing.',
      bottomLine: {
        archetype: 'Striker',
        levers: [
          'Wear medium armor, carry a shield and use any weapon.',
          '+1 song die of damage on every weapon hit (d6, up to d12), and temporary HP each round.',
          'Level 6: strike twice each time you Attack.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'martial-training',
            name: 'Martial Training',
            description: 'You can wear medium armor, carry a shield and use any weapon.',
            mechanicKey: 'martial-training',
          },
          {
            id: 'war-song',
            name: 'War Song',
            description:
              '+1 song die of damage on every weapon hit, and 4 temporary HP each round. Both grow with your songs.',
            mechanicKey: 'war-song',
          },
        ],
        '6': [
          {
            id: 'extra-attack',
            name: 'Extra Attack',
            description: 'Strike twice each time you Attack.',
            mechanicKey: 'extra-attack',
          },
        ],
        '10': [
          {
            id: 'combat-superiority',
            name: 'Battle Magic',
            description: '+1 Inspiration die per fight.',
            mechanicKey: 'combat-superiority',
          },
        ],
      },
    },
    {
      id: 'whispers',
      name: 'College of Whispers',
      description: "Scares enemies until they can't aim straight.",
      bottomLine: {
        archetype: 'Controller',
        levers: [
          'Each round, the enemy with the most HP must pass a Wisdom save or attack with disadvantage and take +2 damage from you (up to +8).',
          'Level 10: it works on every enemy.',
        ],
      },
      featuresByLevel: {
        '3': [
          {
            id: 'words-of-terror',
            name: 'Words of Terror',
            description:
              'Each round, the enemy with the most HP must pass a Wisdom save or be frightened: it attacks with disadvantage and takes +2 damage from you. The damage grows with your songs, up to +8.',
            mechanicKey: 'words-of-terror',
          },
        ],
        '10': [
          {
            id: 'mantle-of-dread',
            name: 'Mantle of Dread',
            description:
              'Your song can frighten every enemy, not just one.',
            mechanicKey: 'mantle-of-dread',
          },
        ],
      },
    },
  ],
});
