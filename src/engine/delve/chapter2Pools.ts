import type { RoomMonster } from '../../types/delve';

/**
 * Stormhaven / Chapter 2 encounter pools. Mirrors the chapter1Pools layout but
 * raised in CR — slot 1 is the alley warmup, slot 3 the counting-house
 * mid-fight, slot 5 the cowled-patrol mid-elite, slot 7 the rooftop-chase
 * pre-boss. The fixed boss is The Magistrate in chapter2Rooms.
 */

export interface EncounterEntry {
  title: string;
  flavorText: string;
  monsters: RoomMonster[];
  /** XP awarded for clearing this specific composition. */
  xpReward: number;
  /** Optional gold bonus dropped on victory. */
  goldReward?: number;
}

export const WARMUP_POOL: EncounterEntry[] = [
  {
    title: 'Wanted',
    flavorText:
      "There's a poster in this alley with your face on it. A cultist and a hired kobold are reading it when you walk past.",
    monsters: [{ defId: 'cult-fanatic', count: 1 }, { defId: 'kobold', count: 1 }],
    xpReward: 165,
    goldReward: 12,
  },
  {
    title: 'The City Gate',
    flavorText:
      'The slaver on the gate has a list of runaways. He runs a finger down to your name and picks up his mace.',
    monsters: [{ defId: 'slaver-cuirassier', count: 1 }],
    xpReward: 160,
    goldReward: 18,
  },
  {
    title: 'Two Employers',
    flavorText:
      "Two different bosses are paying to have you caught. One sent a hobgoblin and the other a cultist. They've agreed to split it.",
    monsters: [
      { defId: 'hobgoblin', count: 1 },
      { defId: 'cult-fanatic', count: 1 },
    ],
    xpReward: 150,
  },
  {
    title: 'The Broken Lamp',
    flavorText:
      'The shadow under this street lamp is standing up. Somebody gave a kobold a copper to make noise and distract you.',
    monsters: [{ defId: 'shadow', count: 1 }, { defId: 'kobold', count: 1 }],
    xpReward: 165,
    goldReward: 8,
  },
  {
    title: 'Walking the Hound',
    flavorText:
      "A kobold is walking his masters' hound. The hound is made of shadow, and it pulls a lot harder than he does.",
    monsters: [{ defId: 'shadow-hound', count: 1 }, { defId: 'kobold', count: 1 }],
    xpReward: 165,
    goldReward: 10,
  },
  {
    title: 'The Toll',
    flavorText:
      "A bandit captain in a good black coat is leaning in a doorway. This is his street. The toll is everything you've got.",
    monsters: [{ defId: 'bandit-captain', count: 1 }],
    xpReward: 170,
    goldReward: 22,
  },
  {
    title: 'The Slave Road',
    flavorText:
      'A slave driver cracks his whip an inch from your ear. He wants to know who you belong to.',
    monsters: [{ defId: 'lash-captain', count: 1 }],
    xpReward: 175,
    goldReward: 18,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'The Counting House',
    flavorText:
      'These are the people who bought you. A slaver minds the front desk, and a cultist keeps his hand on the ledger.',
    monsters: [
      { defId: 'slaver-cuirassier', count: 1 },
      { defId: 'cult-fanatic', count: 1 },
    ],
    xpReward: 260,
    goldReward: 20,
  },
  {
    title: 'The Cellar Choir',
    flavorText:
      'Two cultists are sharpening knives in a cellar and singing out of tune. They need somebody to bleed for the last verse.',
    monsters: [{ defId: 'cult-fanatic', count: 2, displayPrefix: 'Fanatic' }],
    xpReward: 250,
    goldReward: 14,
  },
  {
    title: 'The Checkpoint',
    flavorText:
      "A hobgoblin and a slaver stop everyone who crosses this bridge. The hobgoblin asks for your papers. You haven't got any.",
    monsters: [
      { defId: 'hobgoblin', count: 1 },
      { defId: 'slaver-cuirassier', count: 1 },
    ],
    xpReward: 260,
    goldReward: 16,
  },
  {
    title: 'The Last Lamp',
    flavorText:
      "Every lamp in the yard is out but one. A cultist stands under it, and his shadow moves when he doesn't.",
    monsters: [
      { defId: 'shadow', count: 1 },
      { defId: 'cult-fanatic', count: 1 },
    ],
    xpReward: 240,
  },
  {
    title: 'Hired Help',
    flavorText:
      'A bandit captain has hired a cultist for the afternoon to help him rob you. The cultist wants to be paid in blood.',
    monsters: [
      { defId: 'bandit-captain', count: 1 },
      { defId: 'cult-fanatic', count: 1 },
    ],
    xpReward: 270,
    goldReward: 24,
  },
  {
    title: 'The Kennel Gate',
    flavorText:
      'A slaver opens the kennel and lets out one hound. You can see the wall through it.',
    monsters: [
      { defId: 'shadow-hound', count: 1 },
      { defId: 'slaver-cuirassier', count: 1 },
    ],
    xpReward: 260,
    goldReward: 14,
  },
  {
    title: 'The Narrow Street',
    flavorText:
      'A man with a whip drives you down the street. A cultist with a knife is waiting at the other end.',
    monsters: [
      { defId: 'lash-captain', count: 1 },
      { defId: 'cult-fanatic', count: 1 },
    ],
    xpReward: 270,
    goldReward: 18,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Silver Masks',
    flavorText:
      'The mages of the Veiled Court wear silver masks, and this city is theirs. One of their enforcers stops you, with a slaver beside him.',
    monsters: [
      { defId: 'cowled-enforcer', count: 1 },
      { defId: 'slaver-cuirassier', count: 1 },
    ],
    xpReward: 360,
    goldReward: 22,
  },
  {
    title: 'The Graveyard Wall',
    flavorText:
      'Two shadows are sitting on the graveyard wall with nobody there to cast them. They climb down when you pass.',
    monsters: [{ defId: 'shadow', count: 2, displayPrefix: 'Shadow' }],
    xpReward: 320,
  },
  {
    title: 'The New Member',
    flavorText:
      "A cultist is swearing in a hobgoblin. The last step is to kill a stranger, and you've just opened the door.",
    monsters: [
      { defId: 'cult-fanatic', count: 1 },
      { defId: 'hobgoblin', count: 1 },
    ],
    xpReward: 340,
    goldReward: 16,
  },
  {
    title: 'The Slave Pens',
    flavorText:
      'A cultist has come to buy, and the slaver tells him the pens are empty today. Then they both look at you.',
    monsters: [
      { defId: 'slaver-cuirassier', count: 1 },
      { defId: 'cult-fanatic', count: 1 },
    ],
    xpReward: 340,
    goldReward: 22,
  },
  {
    title: "The Captain's Hound",
    flavorText:
      'A bandit captain is holding back a shadow hound. He gives you a count of three to run. He lets go at two.',
    monsters: [
      { defId: 'bandit-captain', count: 1 },
      { defId: 'shadow-hound', count: 1 },
    ],
    xpReward: 370,
    goldReward: 28,
  },
  {
    title: 'The Night Market',
    flavorText:
      'The stalls of the night market close when they see you. A slaver bars the gate, and a shadow comes off the wall.',
    monsters: [
      { defId: 'shadow', count: 1 },
      { defId: 'slaver-cuirassier', count: 1 },
    ],
    xpReward: 350,
    goldReward: 18,
  },
  {
    title: 'The Clerk',
    flavorText:
      "A mage of the Veiled Court looks up from his paperwork and sighs. He doesn't get up. He sends for an imp.",
    monsters: [{ defId: 'cowled-conjurer', count: 1 }],
    xpReward: 360,
    goldReward: 24,
  },
  {
    title: 'The Escort',
    flavorText:
      "A priestess in a silver mask walks behind a slaver and shields him with gray light. She'd rather not get her robe dirty.",
    monsters: [
      { defId: 'cowled-wardpriest', count: 1 },
      { defId: 'slaver-cuirassier', count: 1 },
    ],
    xpReward: 360,
    goldReward: 20,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Audit',
    flavorText:
      "A senior mage of the Veiled Court has found a mistake in his books: you. He's brought a slaver to correct it.",
    monsters: [
      { defId: 'cowled-magus', count: 1 },
      { defId: 'slaver-cuirassier', count: 1 },
    ],
    xpReward: 460,
    goldReward: 28,
  },
  {
    title: 'The Long Pier',
    flavorText:
      'Two silver masks are waiting at the end of the pier, a mage and his enforcer. The sailors have all gone below deck.',
    monsters: [
      { defId: 'cowled-magus', count: 1 },
      { defId: 'cowled-enforcer', count: 1 },
    ],
    xpReward: 480,
    goldReward: 24,
  },
  {
    title: 'The Black Carriage',
    flavorText:
      "A black carriage stops beside you. A slaver climbs down from the driver's seat. What gets out of the back is only a shadow.",
    monsters: [
      { defId: 'slaver-cuirassier', count: 1 },
      { defId: 'shadow', count: 1 },
    ],
    xpReward: 460,
    goldReward: 24,
  },
  {
    title: 'The Missed Boat',
    flavorText:
      "The mage who has your bill of sale has just missed his ship. He's stuck on the pier with you and a hobgoblin bodyguard.",
    monsters: [
      { defId: 'cowled-magus', count: 1 },
      { defId: 'hobgoblin', count: 1 },
    ],
    xpReward: 500,
    goldReward: 30,
  },
  {
    title: 'The Auction Block',
    flavorText:
      "There's no auction today, so the overseer has time for you. His whip makes you flinch, and a bandit captain picks his moment.",
    monsters: [
      { defId: 'bandit-captain', count: 1 },
      { defId: 'slaver-overseer', count: 1 },
    ],
    xpReward: 480,
    goldReward: 32,
  },
  {
    title: 'The Houndmaster',
    flavorText:
      "The Veiled Court's houndmaster opens his hand, and a hound climbs out of the dark beside him. There are more in there.",
    monsters: [
      { defId: 'cowled-houndmaster', count: 1 },
      { defId: 'shadow-hound', count: 1 },
    ],
    xpReward: 470,
    goldReward: 26,
  },
  {
    title: 'The Conjurer',
    flavorText:
      "The conjurer has hired the biggest slaver in the port and is hiding behind him. He's calling an imp, too.",
    monsters: [
      { defId: 'cowled-conjurer', count: 1 },
      { defId: 'slaver-cuirassier', count: 1 },
    ],
    xpReward: 490,
    goldReward: 28,
  },
  {
    title: 'The Patched Soldier',
    flavorText:
      'This hobgoblin should be dead by now. The priestess behind him keeps wrapping him in a light that takes the blows.',
    monsters: [
      { defId: 'cowled-wardpriest', count: 1 },
      { defId: 'hobgoblin', count: 1 },
    ],
    xpReward: 470,
    goldReward: 26,
  },
];
