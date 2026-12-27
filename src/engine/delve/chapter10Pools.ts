import type { RoomMonster } from '../../types/delve';
import type { BossIntelCard } from '../../content/bossIntel';

/**
 * Chapter 10 · Tor Maladin. Fights by tier, then the text of its quiet rooms and boss.
 * The captions follow the climb: the bridges and the gate (warmup), the sick grove (early
 * mid), the temple terrace (mid), the captor's rakshasa on the stairs (elite), the altar (boss).
 * Warmups CR 9, early mid CR 10, mid CR 11, elites CR 13, boss CR 14.
 */

export interface EncounterEntry {
  title: string;
  flavorText: string;
  monsters: RoomMonster[];
  xpReward: number;
  goldReward?: number;
}

export const WARMUP_POOL: EncounterEntry[] = [
  {
    title: 'Out of the Crypt',
    flavorText:
      "A vampire spawn crawls out of a broken tomb by the path. It's wearing the clothes of the last pilgrim who came this way.",
    monsters: [{ defId: 'bodhi-spawn', count: 1 }],
    xpReward: 1240,
    goldReward: 96,
  },
  {
    title: 'From the Trees',
    flavorText:
      'An arrow hits the bark beside your head. The archer up there guarded this city all her life. Her eyes are empty now.',
    monsters: [{ defId: 'suldanessellar-archer', count: 1 }],
    xpReward: 1250,
    goldReward: 100,
  },
  {
    title: 'Under the Roots',
    flavorText:
      'Two vampires climb out from under the roots, one on each side of you. Both are looking at your throat.',
    monsters: [{ defId: 'bodhi-spawn', count: 2, displayPrefix: 'Spawn' }],
    xpReward: 1280,
    goldReward: 94,
  },
  {
    title: 'Up and Down',
    flavorText: 'The archer makes you look up. The vampire in the bushes was hoping you would.',
    monsters: [
      { defId: 'suldanessellar-archer', count: 1 },
      { defId: 'bodhi-spawn', count: 1 },
    ],
    xpReward: 1300,
    goldReward: 102,
  },
  {
    title: 'Crossfire',
    flavorText:
      'Two archers cover the rope bridge, one from each end. They learned to shoot on it together.',
    monsters: [{ defId: 'suldanessellar-archer', count: 2, displayPrefix: 'Archer' }],
    xpReward: 1290,
    goldReward: 98,
  },
  {
    title: 'The Broken Gate',
    flavorText:
      'Two vampires are feeding at the city gate. The archer above them was posted there to keep them out.',
    monsters: [
      { defId: 'bodhi-spawn', count: 2, displayPrefix: 'Spawn' },
      { defId: 'suldanessellar-archer', count: 1 },
    ],
    xpReward: 1320,
    goldReward: 100,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'The Blade Dance',
    flavorText:
      "A bladesinger salutes you and starts to dance. It's the most beautiful thing left in the city. You're the target.",
    monsters: [{ defId: 'suldanessellar-bladesinger', count: 1 }],
    xpReward: 1740,
    goldReward: 124,
  },
  {
    title: 'Come Here',
    flavorText:
      'A dryad opens her arms to you, the way she used to for lost children. Her fingers have gone black.',
    monsters: [{ defId: 'defiled-dryad', count: 1 }],
    xpReward: 1750,
    goldReward: 130,
  },
  {
    title: 'Mind Your Step',
    flavorText:
      "The bladesinger dances you backward, one step at a time. There's a vampire behind you, keeping count.",
    monsters: [
      { defId: 'suldanessellar-bladesinger', count: 1 },
      { defId: 'bodhi-spawn', count: 1 },
    ],
    xpReward: 1780,
    goldReward: 132,
  },
  {
    title: 'The Sick Grove',
    flavorText:
      "The dryad calls you into the shade, and you'd like to go. The archer overhead is waiting for you to do it.",
    monsters: [
      { defId: 'defiled-dryad', count: 1 },
      { defId: 'suldanessellar-archer', count: 1 },
    ],
    xpReward: 1800,
    goldReward: 134,
  },
  {
    title: 'Dancing in Thorns',
    flavorText:
      'The bladesinger makes you keep moving. The dryad has filled the clearing with thorns.',
    monsters: [
      { defId: 'suldanessellar-bladesinger', count: 1 },
      { defId: 'defiled-dryad', count: 1 },
    ],
    xpReward: 1820,
    goldReward: 136,
  },
  {
    title: "The City's Best",
    flavorText:
      "One bladesinger and two archers, the best this city had. They're defending it from the only person who came to help.",
    monsters: [
      { defId: 'suldanessellar-bladesinger', count: 1 },
      { defId: 'suldanessellar-archer', count: 2, displayPrefix: 'Archer' },
    ],
    xpReward: 1840,
    goldReward: 132,
  },
  {
    title: 'Dying Roots',
    flavorText: 'Two dryads are holding up a dying tree. They think your blood would do it good.',
    monsters: [{ defId: 'defiled-dryad', count: 2, displayPrefix: 'Dryad' }],
    xpReward: 1800,
    goldReward: 130,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'Your Own Funeral',
    flavorText:
      "An elven war-priest is singing the song for the dead. He's singing it at you, and your arms are getting heavy.",
    monsters: [{ defId: 'suldanessellar-warpriest', count: 1 }],
    xpReward: 2240,
    goldReward: 160,
  },
  {
    title: 'Residents Only',
    flavorText:
      "A golem of living wood guards the terrace gate and only lets citizens through. Nobody's told it the city has fallen.",
    monsters: [{ defId: 'palace-golem', count: 1 }],
    xpReward: 2250,
    goldReward: 165,
  },
  {
    title: 'The Hurt Treant',
    flavorText:
      "Something is killing the Tree, and this old treant feels all of it. It can't tell you from whoever's to blame.",
    monsters: [{ defId: 'defiled-treant', count: 1 }],
    xpReward: 2260,
    goldReward: 162,
  },
  {
    title: 'Encore',
    flavorText:
      'The war-priest heals the bladesinger each time you cut him, and the dance starts over. Stop the music first.',
    monsters: [
      { defId: 'suldanessellar-warpriest', count: 1 },
      { defId: 'suldanessellar-bladesinger', count: 1 },
    ],
    xpReward: 2290,
    goldReward: 168,
  },
  {
    title: 'Stay Right There',
    flavorText:
      'The dryad begs you to stay where you are. The golem is walking toward exactly there.',
    monsters: [
      { defId: 'palace-golem', count: 1 },
      { defId: 'defiled-dryad', count: 1 },
    ],
    xpReward: 2310,
    goldReward: 170,
  },
  {
    title: 'Let It Fall',
    flavorText: 'The treant is ready to fall down. The war-priest keeps singing it back up.',
    monsters: [
      { defId: 'defiled-treant', count: 1 },
      { defId: 'suldanessellar-warpriest', count: 1 },
    ],
    xpReward: 2330,
    goldReward: 172,
  },
  {
    title: 'The Temple Stairs',
    flavorText:
      'The golem blocks the stairs and two bladesingers dance in front of it. Farther up, your captor is still climbing.',
    monsters: [
      { defId: 'palace-golem', count: 1 },
      { defId: 'suldanessellar-bladesinger', count: 2, displayPrefix: 'Bladesinger' },
    ],
    xpReward: 2360,
    goldReward: 168,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Lieutenant',
    flavorText:
      "Your captor left a rakshasa on the stairs: a tiger in a dead nobleman's robes. Very politely, he says he's never lost.",
    monsters: [{ defId: 'rakshasa', count: 1 }],
    xpReward: 3140,
    goldReward: 220,
  },
  {
    title: 'Private Choir',
    flavorText:
      'The rakshasa brought a war-priest to keep him healthy. The singing weakens your blows, so end it early.',
    monsters: [
      { defId: 'rakshasa', count: 1 },
      { defId: 'suldanessellar-warpriest', count: 1 },
    ],
    xpReward: 3180,
    goldReward: 226,
  },
  {
    title: 'Behind the Golem',
    flavorText:
      'Nothing will move the golem out of this doorway. The rakshasa leans out from behind it to use his claws.',
    monsters: [
      { defId: 'rakshasa', count: 1 },
      { defId: 'palace-golem', count: 1 },
    ],
    xpReward: 3210,
    goldReward: 230,
  },
  {
    title: 'Dinner Show',
    flavorText:
      "The rakshasa has two bladesingers dance for him while he eats. He'd like you to join in.",
    monsters: [
      { defId: 'rakshasa', count: 1 },
      { defId: 'suldanessellar-bladesinger', count: 2, displayPrefix: 'Bladesinger' },
    ],
    xpReward: 3240,
    goldReward: 234,
  },
  {
    title: 'The Burned City',
    flavorText:
      "The rakshasa shows you the whole city burned to the ground. It hasn't happened yet, but the treant believes him.",
    monsters: [
      { defId: 'rakshasa', count: 1 },
      { defId: 'defiled-treant', count: 1 },
    ],
    xpReward: 3220,
    goldReward: 228,
  },
  {
    title: 'Honor Guard',
    flavorText:
      'A rakshasa, a dryad and an archer hold the temple door. The last two would help you if they could.',
    monsters: [
      { defId: 'rakshasa', count: 1 },
      { defId: 'defiled-dryad', count: 1 },
      { defId: 'suldanessellar-archer', count: 1 },
    ],
    xpReward: 3260,
    goldReward: 236,
  },
];

export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

export const CHAPTER10_FLAVOR = {
  chapter: 10 as const,
  prefix: 'c10',
  title: 'Tor Maladin',
  shrines: [
    {
      title: 'The Green Branch',
      flavorText:
        'One branch of the Tree is still green. Someone has set a saint and a row of candles under it.',
    },
    {
      title: "The Oakfather's Altar",
      flavorText:
        'The fire went around this chapel. The priests are all gone, but the Oakfather still answers.',
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'The Quiet Pond',
      flavorText:
        'Someone left the lanterns lit around this pond. The fire is on the far side of the hill. You can hear frogs.',
    },
    {
      title: 'Under the Great Root',
      flavorText:
        "One of the Tree's roots makes a dry roof over a pile of leaves. The city can burn without you for an hour.",
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'The Old Steward',
    flavorText:
      "The family ran, and the steward stayed to mind the strongroom. He'd rather sell it to you than leave it to the fire.",
  } as ChapterRoomFlavor,
  bossDefId: 'nizidramaniiyt',
  boss: {
    title: "The Dragon's Bed",
    flavorText:
      "Nethrazyl, a green dragon, sleeps on the Oakfather's broken altar. One eye opens, looks you over and closes again.",
    xpReward: 4200,
    goldReward: 600,
  },
} as const;

export const CHAPTER10_BOSS_INTEL: Omit<BossIntelCard, 'chapter'> & { chapter: 10 } = {
  bossDefId: 'nizidramaniiyt',
  chapter: 10,
  roomTitle: "The Druid's Slate",
  roomFlavor:
    'A dying druid left notes on the dragon. First it breathes in, then poison, then wings, then teeth. Hurt it badly and it hits harder, but its guard drops.',
  weakSpotResolution:
    'The dragon spends a whole turn filling its lungs before the poison comes. That turn is yours.',
  battlePlanResolution:
    'You learn the slate by heart. It acts twice a turn: a breath of poison that hurts and spoils your aim (Constitution save for half and a steady hand), wings to sap your strength, then teeth. Below half health it hits harder and guards itself worse.',
  walkPastResolution:
    "You leave the slate on its nail. Beat the dragon without reading it and you'll carry off 10% more gold.",
  coinCost: 5 * 10 * 10 + 20 * 10,
};
