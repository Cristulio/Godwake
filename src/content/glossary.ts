/**
 * The Glossary: the rules of the game for someone who has never played D&D.
 * It explains rolls and numbers only, never story, chapters or bosses.
 *
 * English is the source of truth. The Spanish overlay lives in
 * `i18n/locales/es/glossary.json`, keyed by section id and entry id, and the
 * content-completeness test checks it. Section ids are prefixed `sec-` so they
 * never collide with an entry id in the flat overlay map.
 */
export interface GlossaryEntry {
  id: string;
  term: string;
  desc: string;
}

export interface GlossarySection {
  id: string;
  title: string;
  entries: GlossaryEntry[];
}

export const GLOSSARY: GlossarySection[] = [
  {
    id: 'sec-rolls',
    title: 'The Dice',
    entries: [
      {
        id: 'd20',
        term: 'The d20',
        desc:
          'A die with 20 sides. When something might go wrong, you roll it, add your bonus and try to reach a number.',
      },
      {
        id: 'dice',
        term: 'Reading Dice (2d6+3)',
        desc: 'Two dice with six sides, plus 3. 1d8 is one die with eight sides.',
      },
      {
        id: 'to-hit',
        term: 'To Hit',
        desc:
          'To attack, you roll a d20 and add your bonus. You hit if you reach the enemy\'s AC, so "+2 to hit" adds 2 to every attack roll.',
      },
      {
        id: 'crit',
        term: 'Critical Hit',
        desc:
          'A 20 on the die always hits and rolls the damage dice twice. Some heroes also crit on a 19.',
      },
      {
        id: 'advantage',
        term: 'Advantage and Disadvantage',
        desc:
          'With advantage you roll two d20 and keep the higher one. With disadvantage you keep the lower one, and if you have both, they cancel out.',
      },
      {
        id: 'dc',
        term: 'DC (Difficulty)',
        desc:
          'The number a roll has to reach. Against DC 12, a 9 on the die with a +3 bonus is just enough.',
      },
      {
        id: 'save',
        term: 'Saving Throw (Save)',
        desc:
          'A d20 roll to resist something bad, like poison, fear or a spell. Each one uses an ability: you dodge a Fireball with Dexterity.',
      },
      {
        id: 'skill-check',
        term: 'Checks',
        desc:
          'Outside fights, some choices need a roll: a d20 plus what your hero is good at. Reach the DC and it works.',
      },
    ],
  },
  {
    id: 'sec-vitals',
    title: 'Your Hero',
    entries: [
      {
        id: 'hp',
        term: 'Hit Points (HP)',
        desc: 'Your life. At 0 you die and wake up in Wakeford to start again.',
      },
      {
        id: 'last-breath',
        term: 'Saved at 1 HP',
        desc:
          'Twice per run, a blow that would kill you leaves you at 1 HP instead. Some gifts give you more of these.',
      },
      {
        id: 'temp-hp',
        term: 'Temporary HP',
        desc:
          "Extra HP that damage takes first. It doesn't add up: if you get it twice, you keep the bigger amount.",
      },
      {
        id: 'ac',
        term: 'Armor Class (AC)',
        desc: 'How hard you are to hit. If your AC is 16, an attack needs 16 or more to reach you.',
      },
      {
        id: 'level',
        term: 'Level and XP',
        desc:
          'Fights give you XP, and enough XP gives you a level: more HP and often a new power. Every life starts at level 1.',
      },
      {
        id: 'proficiency',
        term: 'Proficiency',
        desc:
          'A bonus to everything your hero has trained for, like attacks and spells. It starts at +2 and reaches +6 at level 17.',
      },
    ],
  },
  {
    id: 'sec-attributes',
    title: 'The Six Abilities',
    entries: [
      {
        id: 'ability-bonus',
        term: 'Ability Bonus',
        desc:
          'Every 2 points above 10 give +1, so Strength 16 is +3. When a text says "+ Strength", it means that +3.',
      },
      {
        id: 'str',
        term: 'Strength (STR)',
        desc: 'For heavy weapons, and for breaking whatever is in the way.',
      },
      {
        id: 'dex',
        term: 'Dexterity (DEX)',
        desc:
          'For bows and light blades, and for sneaking and dodging. In light armor or none, it also raises your AC.',
      },
      {
        id: 'con',
        term: 'Constitution (CON)',
        desc: 'How tough you are. It gives you more HP at every level and helps you resist poison.',
      },
      {
        id: 'int',
        term: 'Intelligence (INT)',
        desc: 'Wizards cast with it. It also helps with old books and odd clues.',
      },
      {
        id: 'wis',
        term: 'Wisdom (WIS)',
        desc:
          'Druids cast with it, and it raises the AC of monks. It also helps you notice a trap or a lie.',
      },
      {
        id: 'cha',
        term: 'Charisma (CHA)',
        desc: 'Bards and paladins cast with it. It also helps you talk people into things.',
      },
    ],
  },
  {
    id: 'sec-combat',
    title: 'In a Fight',
    entries: [
      {
        id: 'action',
        term: 'Action',
        desc: 'The main thing you do on your turn: attack or cast a spell.',
      },
      {
        id: 'bonus-action',
        term: 'Bonus Action',
        desc: 'A quick extra, once per turn, like drinking a potion or starting a Rage.',
      },
      {
        id: 'reaction',
        term: 'Reaction',
        desc:
          "Something you do on an enemy's turn, once per round. It happens by itself, like a wizard's Shield going up just before a blow.",
      },
      {
        id: 'points',
        term: 'Resolve, Fury, Focus and Ki',
        desc:
          'Points that some heroes spend on special moves, like Power Attack. They come back at the start of every fight.',
      },
      {
        id: 'affinity',
        term: 'Affinity',
        desc:
          'Some weapons suit your hero, like a rapier for a rogue. Every hit with one does 1 more damage, and the log calls it affinity.',
      },
      {
        id: 'damage-types',
        term: 'Damage Types',
        desc:
          'Every hit has a type, like slashing, fire or poison. If you resist a type, it does half damage to you: a tiefling resists fire and poison.',
      },
      {
        id: 'conditions',
        term: 'Paralyzed, Poisoned and Others',
        desc:
          'Paralyzed: you lose your turn and are easier to hit. Blinded or restrained: you attack with disadvantage and are easier to hit. Poisoned or frightened: you attack with disadvantage.',
      },
      {
        id: 'bleed',
        term: 'Bleeding and Burning',
        desc:
          'Damage that comes back every turn for a few turns. Bleeding adds up with each cut, to 20 a turn at most.',
      },
      {
        id: 'telegraph',
        term: 'Charged Attacks',
        desc:
          'Some enemies spend a turn preparing a much harder hit, and you can see it coming. Kill them first, make them lose the turn or guard.',
      },
      {
        id: 'guard',
        term: 'Guard',
        desc:
          'Takes your action. Every blow does half damage until your next turn, and an enemy that lands a charged attack on your guard is off balance: it takes double damage from you on your next turn.',
      },
      {
        id: 'elites',
        term: 'Elites and Bosses',
        desc:
          "Elites are the hardest fights on the map, and you choose whether to take them. Every chapter ends with a boss, and that one you can't skip.",
      },
    ],
  },
  {
    id: 'sec-casting',
    title: 'Spells',
    entries: [
      {
        id: 'spell-slots',
        term: 'Spell Slots',
        desc:
          'What you pay to cast. A level 2 spell costs a level 2 slot, and your slots come back when you rest.',
      },
      {
        id: 'cantrip',
        term: 'Free Spells',
        desc: 'Spells that need no slot, like Fire Bolt. You can cast them every turn.',
      },
      {
        id: 'spell-dc',
        term: 'Spell Save DC',
        desc:
          'The number an enemy has to reach to resist your spell. The higher yours is, the more of them fail.',
      },
      {
        id: 'spell-attack',
        term: 'Spell Attack',
        desc:
          "Some spells have to hit, just like an arrow. You roll a d20, add this bonus and try to reach the enemy's AC.",
      },
      {
        id: 'spell-damage',
        term: 'Spell Damage',
        desc: 'Added once to the damage of each spell you cast.',
      },
    ],
  },
  {
    id: 'sec-between',
    title: 'Between Fights',
    entries: [
      {
        id: 'run',
        term: 'Run',
        desc:
          'One trip down from Wakeford, until you die or finish the road. Your gold and your levels end with it.',
      },
      {
        id: 'rest',
        term: 'Rest and Camp',
        desc:
          'A rest heals 70% of your HP and gives back your powers and spell slots, or you use the time to improve one piece of gear. A camp heals everything, or you skip that and train for a boon that lasts the whole run.',
      },
      {
        id: 'blessing',
        term: 'Blessings',
        desc: 'Gifts from the gods, found at shrines. They last until the end of the run.',
      },
      {
        id: 'quirks-blessings',
        term: 'Quirks',
        desc:
          'What your soul is born with. Boons help you, banes hurt you, and every new life brings different ones.',
      },
      {
        id: 'soul-mark',
        term: 'Soul Mark',
        desc:
          'Every bane you carry gives you about 20% more gold, XP and renown. A hard life pays better.',
      },
      {
        id: 'renown',
        term: 'Renown',
        desc:
          'What people say about you after you die. You keep it, and the druids of the Grove trade it for upgrades that last forever.',
      },
      {
        id: 'relic',
        term: 'Relics',
        desc:
          'Rare gear that elites drop. You keep it when you die, and choose what to wear at the Reliquary in Wakeford.',
      },
    ],
  },
];
