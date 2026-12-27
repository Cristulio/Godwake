import type { RoomMonster } from '../../types/delve';

/**
 * Chapter 9 · The Court of Masks. Fights by tier, then the text of its quiet rooms and boss.
 * The captions follow a guest through the party: the door (warmup), the fencing master and
 * the courtiers (early mid), the ball (mid), the chamberlain (elite), the throne (boss).
 * Warmups CR 8, early mid CR 9, mid CR 10, elites CR 12, boss CR 13.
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
    title: 'Your Coat, Please',
    flavorText:
      "A masked servant bows and takes your coat. The mask has a friend's face. The other hand has a knife.",
    monsters: [{ defId: 'masque-wisp', count: 1 }],
    xpReward: 1090,
    goldReward: 90,
  },
  {
    title: 'It Stayed Behind',
    flavorText:
      "You walk past a mirror and your reflection doesn't follow. It climbs out of the frame behind you.",
    monsters: [{ defId: 'mirror-double', count: 1 }],
    xpReward: 1090,
    goldReward: 92,
  },
  {
    title: 'Dance Partners',
    flavorText:
      'Two masks are waltzing without music. They open their arms to let you in. There are blades up their sleeves.',
    monsters: [{ defId: 'masque-wisp', count: 2, displayPrefix: 'Masque' }],
    xpReward: 1110,
    goldReward: 88,
  },
  {
    title: 'Shut the Door',
    flavorText: 'A mask greets you at the door. Behind you, your own reflection closes it.',
    monsters: [
      { defId: 'masque-wisp', count: 1 },
      { defId: 'mirror-double', count: 1 },
    ],
    xpReward: 1120,
    goldReward: 94,
  },
  {
    title: "Who's the Copy?",
    flavorText:
      'Two reflections step out of the glass. They look at you, look at each other, and agree that the copy is you.',
    monsters: [{ defId: 'mirror-double', count: 2, displayPrefix: 'Double' }],
    xpReward: 1110,
    goldReward: 90,
  },
  {
    title: 'Receiving Line',
    flavorText:
      'Three masks line up to shake your hand, each with a face you know. Only the knives are their own.',
    monsters: [{ defId: 'masque-wisp', count: 3, displayPrefix: 'Masque' }],
    xpReward: 1130,
    goldReward: 86,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'Someone You Failed',
    flavorText:
      "The courtier's mask turns into someone you once let down. It hopes you'll look away from the rapier.",
    monsters: [{ defId: 'veilsworn-courtier', count: 1 }],
    xpReward: 1570,
    goldReward: 120,
  },
  {
    title: 'The Fencing Lesson',
    flavorText:
      'The fencing master taps a mirror with his rapier and your reflection steps out to help. He taught your captor, too.',
    monsters: [{ defId: 'glasswright-duelist', count: 1 }],
    xpReward: 1580,
    goldReward: 124,
  },
  {
    title: 'Good Manners',
    flavorText:
      "The courtier bows first, then the servant. It's all very polite until you see where their hands are.",
    monsters: [
      { defId: 'veilsworn-courtier', count: 1 },
      { defId: 'masque-wisp', count: 1 },
    ],
    xpReward: 1620,
    goldReward: 128,
  },
  {
    title: 'Two Against One',
    flavorText: 'The fencing master never fights alone. Tonight his partner is you.',
    monsters: [
      { defId: 'glasswright-duelist', count: 1 },
      { defId: 'mirror-double', count: 1 },
    ],
    xpReward: 1640,
    goldReward: 130,
  },
  {
    title: 'The Dance Floor',
    flavorText:
      'The fencing master beats time with his heel. Two masks circle you to the rhythm while he picks his moment.',
    monsters: [
      { defId: 'glasswright-duelist', count: 1 },
      { defId: 'masque-wisp', count: 2, displayPrefix: 'Masque' },
    ],
    xpReward: 1660,
    goldReward: 126,
  },
  {
    title: "Don't Look",
    flavorText:
      "The courtier shows you a face you can't bear to see. The fencing master is standing right where you turn.",
    monsters: [
      { defId: 'veilsworn-courtier', count: 1 },
      { defId: 'glasswright-duelist', count: 1 },
    ],
    xpReward: 1680,
    goldReward: 132,
  },
  {
    title: 'A Word With You',
    flavorText:
      "On your left, someone you let down. On your right, someone you betrayed. They'd both like a word.",
    monsters: [{ defId: 'veilsworn-courtier', count: 2, displayPrefix: 'Courtier' }],
    xpReward: 1640,
    goldReward: 128,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Favourite',
    flavorText:
      "The court's favourite holds out its hands to you. What it touches goes cold, and its blank mask starts to look like you.",
    monsters: [{ defId: 'pale-favourite', count: 1 }],
    xpReward: 1990,
    goldReward: 148,
  },
  {
    title: 'The Party Starts',
    flavorText:
      'The master of revels claps twice and the empty hall fills with dancers. None of them are real. His cane is.',
    monsters: [{ defId: 'masquerade-warden', count: 1 }],
    xpReward: 2000,
    goldReward: 150,
  },
  {
    title: 'Two Admirers',
    flavorText:
      "The favourite wants to hold your hand. Your reflection wants everything else you've got.",
    monsters: [
      { defId: 'pale-favourite', count: 1 },
      { defId: 'mirror-double', count: 1 },
    ],
    xpReward: 2010,
    goldReward: 152,
  },
  {
    title: 'Face in the Crowd',
    flavorText:
      'The master of revels fills the hall with false dancers. One of them is real: he has the face of someone you hurt.',
    monsters: [
      { defId: 'masquerade-warden', count: 1 },
      { defId: 'veilsworn-courtier', count: 1 },
    ],
    xpReward: 2040,
    goldReward: 156,
  },
  {
    title: 'Masked Duel',
    flavorText:
      'Somewhere in this crowd, the fencing master is trying to run you through. The master of revels keeps adding guests.',
    monsters: [
      { defId: 'masquerade-warden', count: 1 },
      { defId: 'glasswright-duelist', count: 1 },
    ],
    xpReward: 2040,
    goldReward: 154,
  },
  {
    title: 'The Last Dance',
    flavorText:
      'The crowd passes you from partner to partner until you reach the favourite. The master of revels calls for another song.',
    monsters: [
      { defId: 'pale-favourite', count: 1 },
      { defId: 'masquerade-warden', count: 1 },
    ],
    xpReward: 2060,
    goldReward: 158,
  },
  {
    title: 'A Kind Shoulder',
    flavorText:
      "The courtier makes you cry and the favourite offers you a shoulder. Don't take it.",
    monsters: [
      { defId: 'pale-favourite', count: 1 },
      { defId: 'veilsworn-courtier', count: 1 },
    ],
    xpReward: 2060,
    goldReward: 156,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Chamberlain',
    flavorText:
      'He handed out every mask in this house and never wore one. He bangs his staff, and your reflections file out of the mirrors.',
    monsters: [{ defId: 'mask-chamberlain', count: 1 }],
    xpReward: 2780,
    goldReward: 204,
  },
  {
    title: 'Your Seat Is Taken',
    flavorText:
      "The chamberlain has given your chair to your reflection. He's very sorry, but there's only room for one of you.",
    monsters: [
      { defId: 'mask-chamberlain', count: 1 },
      { defId: 'mirror-double', count: 1 },
    ],
    xpReward: 2820,
    goldReward: 210,
  },
  {
    title: 'The Grand Ball',
    flavorText:
      "The chamberlain calls out your name and the master of revels brings in the crowd. You won't see the staff coming.",
    monsters: [
      { defId: 'mask-chamberlain', count: 1 },
      { defId: 'masquerade-warden', count: 1 },
    ],
    xpReward: 2860,
    goldReward: 216,
  },
  {
    title: 'Too Many Mirrors',
    flavorText:
      "The chamberlain and the fencing master both call copies of you out of the glass. Be quick, or you'll be fighting a crowd.",
    monsters: [
      { defId: 'mask-chamberlain', count: 1 },
      { defId: 'glasswright-duelist', count: 1 },
    ],
    xpReward: 2900,
    goldReward: 220,
  },
  {
    title: 'Lost Among Dancers',
    flavorText:
      "The favourite hides in the crowd and feeds on you as you pass. The master of revels won't let you see where it is.",
    monsters: [
      { defId: 'masquerade-warden', count: 1 },
      { defId: 'pale-favourite', count: 1 },
    ],
    xpReward: 2880,
    goldReward: 214,
  },
  {
    title: 'Dinner Is Served',
    flavorText:
      "The chamberlain seats you next to the favourite, who hasn't eaten yet. Your own reflections are waiting tables.",
    monsters: [
      { defId: 'mask-chamberlain', count: 1 },
      { defId: 'pale-favourite', count: 1 },
    ],
    xpReward: 2920,
    goldReward: 220,
  },
];

export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

export const CHAPTER9_FLAVOR = {
  chapter: 9 as const,
  prefix: 'c9',
  title: 'The Court of Masks',
  shrines: [
    {
      title: 'An Honest Mirror',
      flavorText:
        "The silver has worn off this mirror, so it can't lie. It shows you a saint, a few candles and your own tired face.",
    },
    {
      title: "The Servants' Altar",
      flavorText:
        'The servants left their masks at this altar the night they quit. Nobody ever came to collect them.',
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'The Dressing Room',
      flavorText:
        'Nobody here bothers the actors before a show. Lock the door and take your boots off.',
    },
    {
      title: 'Behind the Curtain',
      flavorText:
        'The servants used to hide back here between dances. They left half a candle and most of a bottle.',
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'The Cloakroom',
    flavorText:
      "The attendant still has the things of every guest who never went home. Nobody has the ticket anymore, so it's all for sale.",
  } as ChapterRoomFlavor,
  bossDefId: 'the-hollow-pretender',
  boss: {
    title: 'The Empty Throne',
    flavorText:
      'The Pretender has tried on the face of every king this house ever had. None of them fit. Yours might.',
    xpReward: 3800,
    goldReward: 540,
  },
} as const;
