import type { RoomMonster } from '../../types/delve';

/**
 * Chapter 7 · The Drowned Archive. Fights by tier, then the text of its quiet rooms and boss.
 * The captions follow the way down: the clerks still at their desks (warmup), the stacks
 * (early mid), the readers who learned too much (mid), the forbidden door (elite), the
 * rotunda (boss). Warmups CR 7, early mid and mid CR 8-9, elites CR 9-10, boss CR 11.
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
    title: 'Still at Work',
    flavorText:
      'A drowned acolyte is copying a book that turned to pulp years ago. You just splashed the page.',
    monsters: [{ defId: 'drowned-acolyte', count: 1 }],
    xpReward: 760,
    goldReward: 66,
  },
  {
    title: 'Loose Pages',
    flavorText:
      'The pages floating in the hall all get up together. One paper cut is nothing. This is four hundred.',
    monsters: [{ defId: 'page-wraith', count: 1 }],
    xpReward: 770,
    goldReward: 70,
  },
  {
    title: 'The Copyists',
    flavorText:
      'Two acolytes share one desk and one quill. They stop fighting over it when you wade in.',
    monsters: [{ defId: 'drowned-acolyte', count: 2, displayPrefix: 'Acolyte' }],
    xpReward: 790,
    goldReward: 68,
  },
  {
    title: 'The Falconer',
    flavorText:
      'An acolyte walks the aisle with a book perched on its wrist, flapping. It opens its hand.',
    monsters: [
      { defId: 'drowned-acolyte', count: 1 },
      { defId: 'page-wraith', count: 1 },
    ],
    xpReward: 780,
    goldReward: 72,
  },
  {
    title: 'Two Volumes',
    flavorText:
      'Two books come apart in the air, one on each side of the aisle. Nobody has read them in a long time.',
    monsters: [{ defId: 'page-wraith', count: 2, displayPrefix: 'Wraith' }],
    xpReward: 790,
    goldReward: 70,
  },
  {
    title: 'Quiet, Please',
    flavorText:
      'Three acolytes are reading at a table under the water. One lifts a finger to its lips, and all three stand up.',
    monsters: [{ defId: 'drowned-acolyte', count: 3, displayPrefix: 'Acolyte' }],
    xpReward: 810,
    goldReward: 66,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'Standing Ink',
    flavorText:
      "The ink in the water stands up, and there's a scholar inside it. It goes for your eyes first.",
    monsters: [{ defId: 'ink-drowned-scholar', count: 1 }],
    xpReward: 1160,
    goldReward: 92,
  },
  {
    title: 'Lights Out',
    flavorText: 'The scholar throws ink in your eyes. The acolyte knows these aisles by touch.',
    monsters: [
      { defId: 'ink-drowned-scholar', count: 1 },
      { defId: 'drowned-acolyte', count: 1 },
    ],
    xpReward: 1220,
    goldReward: 96,
  },
  {
    title: 'Damaged Stock',
    flavorText:
      "The archivist mends acolytes the way others mend books, with thread and salt. It won't let you ruin this one.",
    monsters: [
      { defId: 'brine-archivist', count: 1 },
      { defId: 'drowned-acolyte', count: 1 },
    ],
    xpReward: 1240,
    goldReward: 98,
  },
  {
    title: 'Fallen Shelf',
    flavorText:
      'A shelf gives way behind you. Two encyclopedias come apart in the air before they hit the water.',
    monsters: [{ defId: 'page-wraith', count: 2, displayPrefix: 'Wraith' }],
    xpReward: 1180,
    goldReward: 92,
  },
  {
    title: 'Reading Blind',
    flavorText:
      "The scholar clouds the water until you can't see the aisle. You can hear pages turning, very close.",
    monsters: [
      { defId: 'ink-drowned-scholar', count: 1 },
      { defId: 'page-wraith', count: 1 },
    ],
    xpReward: 1240,
    goldReward: 98,
  },
  {
    title: 'Restoration',
    flavorText:
      "The scholar leaks and the archivist plugs the holes. They've been at it for years.",
    monsters: [
      { defId: 'brine-archivist', count: 1 },
      { defId: 'ink-drowned-scholar', count: 1 },
    ],
    xpReward: 1280,
    goldReward: 102,
  },
  {
    title: 'The Lecture',
    flavorText:
      "A scholar made of ink is teaching a class to two drowned acolytes. You're late, and everyone has turned to look.",
    monsters: [
      { defId: 'ink-drowned-scholar', count: 1 },
      { defId: 'drowned-acolyte', count: 2, displayPrefix: 'Acolyte' },
    ],
    xpReward: 1300,
    goldReward: 100,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: "Someone Else's Memory",
    flavorText:
      "All that's left of this reader is what it remembered. It pours that into your head until you can't move.",
    monsters: [{ defId: 'drowned-mnemonic', count: 1 }],
    xpReward: 1420,
    goldReward: 112,
  },
  {
    title: 'Read Too Much',
    flavorText:
      "It read everything on the forbidden shelves, and it didn't all fit. The arms come at you in the wrong order.",
    monsters: [{ defId: 'the-unindexed', count: 1 }],
    xpReward: 1460,
    goldReward: 116,
  },
  {
    title: 'A Long Story',
    flavorText:
      'A memory with no body stops you to tell you its life. An acolyte comes up behind you with both hands out.',
    monsters: [
      { defId: 'drowned-mnemonic', count: 1 },
      { defId: 'drowned-acolyte', count: 1 },
    ],
    xpReward: 1480,
    goldReward: 118,
  },
  {
    title: 'Too Many Elbows',
    flavorText:
      'The scholar turns the hall black with ink. Something with too many elbows is running through it.',
    monsters: [
      { defId: 'the-unindexed', count: 1 },
      { defId: 'ink-drowned-scholar', count: 1 },
    ],
    xpReward: 1500,
    goldReward: 122,
  },
  {
    title: 'Two Teachers',
    flavorText:
      "The memory wants to fill your head. The scholar wants to put out your eyes. Both think they're teaching.",
    monsters: [
      { defId: 'drowned-mnemonic', count: 1 },
      { defId: 'ink-drowned-scholar', count: 1 },
    ],
    xpReward: 1500,
    goldReward: 120,
  },
  {
    title: 'Its Own Memory',
    flavorText:
      "The archivist guards one memory above the rest: its own. It'll keep sewing it together as long as it can stand.",
    monsters: [
      { defId: 'brine-archivist', count: 1 },
      { defId: 'drowned-mnemonic', count: 1 },
    ],
    xpReward: 1520,
    goldReward: 124,
  },
  {
    title: 'Filing Error',
    flavorText:
      'The archivist insists this one can still be put back in order. It has the thread between its teeth.',
    monsters: [
      { defId: 'the-unindexed', count: 1 },
      { defId: 'brine-archivist', count: 1 },
    ],
    xpReward: 1540,
    goldReward: 126,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Chained Book',
    flavorText:
      'A guard made of books and brass blocks the forbidden shelves. It sheds its own pages to fight beside it.',
    monsters: [{ defId: 'tidebound-codex', count: 1 }],
    xpReward: 1980,
    goldReward: 150,
  },
  {
    title: 'No Permit',
    flavorText:
      'An acolyte asks to see your permit. Behind it, the codex swings a book the size of a door on a chain.',
    monsters: [
      { defId: 'tidebound-codex', count: 1 },
      { defId: 'drowned-acolyte', count: 1 },
    ],
    xpReward: 2040,
    goldReward: 158,
  },
  {
    title: 'Dark Doorway',
    flavorText:
      "The scholar blots out the light at the forbidden door. The codex doesn't need to see to hit a doorway.",
    monsters: [
      { defId: 'tidebound-codex', count: 1 },
      { defId: 'ink-drowned-scholar', count: 1 },
    ],
    xpReward: 2080,
    goldReward: 164,
  },
  {
    title: 'They Got In',
    flavorText:
      "Two people got past the door and read what they shouldn't have. This is how they came back out.",
    monsters: [{ defId: 'the-unindexed', count: 2, displayPrefix: 'The Unindexed' }],
    xpReward: 2060,
    goldReward: 156,
  },
  {
    title: 'One Page',
    flavorText:
      'The memory holds up a forbidden page and tells you to look. Beside it is someone who read them all.',
    monsters: [
      { defId: 'drowned-mnemonic', count: 1 },
      { defId: 'the-unindexed', count: 1 },
    ],
    xpReward: 2100,
    goldReward: 166,
  },
  {
    title: 'Good Condition',
    flavorText:
      'The archivist keeps rebinding the codex while you tear it. Start with the one holding the glue.',
    monsters: [
      { defId: 'tidebound-codex', count: 1 },
      { defId: 'brine-archivist', count: 1 },
    ],
    xpReward: 2120,
    goldReward: 168,
  },
];

export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

export const CHAPTER7_FLAVOR = {
  chapter: 7 as const,
  prefix: 'c7',
  title: 'The Drowned Archive',
  shrines: [
    {
      title: 'A Dry Page',
      flavorText:
        "One page in this library stayed dry. It's a prayer in a child's handwriting, and someone keeps the candles lit.",
    },
    {
      title: 'Your Name, Filed',
      flavorText:
        'Someone filed a card with your name on it and set a saint to guard it. The card is older than you are.',
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'The Dry Room',
      flavorText:
        'The water never reached this reading room. The lamp still works and the bench is long enough to lie on.',
    },
    {
      title: 'Staff Only',
      flavorText:
        "The keepers used to eat their lunch in here. There's a blanket on a shelf and a whetstone in the drawer.",
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'Found Floating',
    flavorText:
      'A junior keeper sells whatever floats up. He says the library still owes him his wages.',
  } as ChapterRoomFlavor,
  bossDefId: 'drowned-custodian',
  boss: {
    title: 'The Flooded Rotunda',
    flavorText:
      'The Custodian opened the floodgates so nobody could read these books, then stayed with them. It wants your name for the files.',
    xpReward: 2800,
    goldReward: 360,
  },
} as const;
