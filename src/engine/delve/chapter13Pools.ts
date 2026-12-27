import type { RoomMonster } from '../../types/delve';

/**
 * Chapter 13 · "The Last of the Five" encounter pools. Mirrors chapter9Pools —
 * pooled compositions for each combat slot in the hunt for the last of the Five,
 * the rival Slainkin whose deaths feed the survivor. The road runs through two
 * canonical strongholds at once: Szendra's Enclave, the drow city carved in rock
 * and riddled with her petrified kin posed mid-ambush, and the storm-charged deep
 * caverns of Korvazel's Lair, filled end to end with the half-blue-dragon's brood.
 *
 * Theme: the held ambush and the breeding storm. Szendra keeps her halls by
 * patience — statuary that wakes, faithful that mend, a matron certain the rock
 * will take you before you reach her seat. Korvazel keeps his by force — wyrmlings
 * and drakes and half-dragon reavers, lightning in every throat, all of it sired
 * by the great cobalt wyrm at the bottom. Mechanically the chapter leans on hold,
 * blind, lightning, and reach, escalating a clear band past Chapter 9: warmups
 * CR 11, early-mid CR 12, mid CR 13, elite CR 15 (Szendra), boss (Korvazel) CR 16.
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
    title: 'The Statue Moved',
    flavorText:
      'The hall is full of stone drow, caught in the middle of running. One of them just finished its step.',
    monsters: [{ defId: 'petrified-ambusher', count: 1 }],
    xpReward: 1680,
    goldReward: 128,
  },
  {
    title: 'Up to the Waist',
    flavorText:
      'The cave slopes into black water. One of the Drownfolk is standing in it with a net ready for you.',
    monsters: [{ defId: 'kuo-toa-deepguard', count: 1 }],
    xpReward: 1690,
    goldReward: 130,
  },
  {
    title: 'One on Each Side',
    flavorText:
      "Two statues face each other across the corridor. Szendra put them there so you'd only watch one.",
    monsters: [{ defId: 'petrified-ambusher', count: 2 }],
    xpReward: 1700,
    goldReward: 126,
  },
  {
    title: 'Where the Caves Meet',
    flavorText:
      "Szendra's statues end here and Korvazel's water begins. Each of them left somebody on guard.",
    monsters: [
      { defId: 'petrified-ambusher', count: 1 },
      { defId: 'kuo-toa-deepguard', count: 1 },
    ],
    xpReward: 1720,
    goldReward: 132,
  },
  {
    title: 'Fishing for You',
    flavorText:
      'Two Drownfolk wade in with nets and harpoons. They think Korvazel is a god, and gods like presents.',
    monsters: [{ defId: 'kuo-toa-deepguard', count: 2 }],
    xpReward: 1710,
    goldReward: 130,
  },
  {
    title: 'Three Statues Wake',
    flavorText:
      "The stone cracks in three places at once. Szendra knows you're here.",
    monsters: [{ defId: 'petrified-ambusher', count: 3 }],
    xpReward: 1730,
    goldReward: 124,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: "Korvazel's Youngest",
    flavorText:
      'A young blue dragon sits up on its ledge with sparks between its teeth. Its father told it to wait for you.',
    monsters: [{ defId: 'blue-wyrmling', count: 1 }],
    xpReward: 2220,
    goldReward: 162,
  },
  {
    title: 'Lights Out',
    flavorText:
      "A drow says one word and your torch goes out. She's Szendra's handmaiden, and she sees fine in the dark.",
    monsters: [{ defId: 'sendai-handmaiden', count: 1 }],
    xpReward: 2230,
    goldReward: 166,
  },
  {
    title: 'The Babysitter',
    flavorText:
      "Szendra's handmaiden is looking after a young dragon. Hurt it and she'll patch it up.",
    monsters: [
      { defId: 'blue-wyrmling', count: 1 },
      { defId: 'sendai-handmaiden', count: 1 },
    ],
    xpReward: 2270,
    goldReward: 170,
  },
  {
    title: 'Feeding Time',
    flavorText:
      'Two young blue dragons come running down the tunnel. Nobody has fed them today.',
    monsters: [{ defId: 'blue-wyrmling', count: 2 }],
    xpReward: 2250,
    goldReward: 164,
  },
  {
    title: 'She Mends Stone',
    flavorText:
      'The handmaiden puts out the light and a statue wakes beside her. Whatever you break, she puts back together.',
    monsters: [
      { defId: 'sendai-handmaiden', count: 1 },
      { defId: 'petrified-ambusher', count: 1 },
    ],
    xpReward: 2290,
    goldReward: 172,
  },
  {
    title: 'Net and Lightning',
    flavorText:
      'One of the Drownfolk throws the net. The young dragon is waiting for you to be in it.',
    monsters: [
      { defId: 'blue-wyrmling', count: 1 },
      { defId: 'kuo-toa-deepguard', count: 1 },
    ],
    xpReward: 2280,
    goldReward: 168,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Guard Dog',
    flavorText:
      "A drake as big as a horse was asleep across the passage, humming with lightning. It isn't asleep any more.",
    monsters: [{ defId: 'stormscale-drake', count: 1 }],
    xpReward: 2820,
    goldReward: 198,
  },
  {
    title: "Korvazel's Son",
    flavorText:
      'A half-dragon with a greataxe guards the inner caves. Korvazel promised him that one day all this would be his.',
    monsters: [{ defId: 'half-dragon-reaver', count: 1 }],
    xpReward: 2840,
    goldReward: 202,
  },
  {
    title: 'Out for a Walk',
    flavorText:
      'A half-dragon comes around the corner with a drake on a chain. He lets go of the chain.',
    monsters: [
      { defId: 'half-dragon-reaver', count: 1 },
      { defId: 'stormscale-drake', count: 1 },
    ],
    xpReward: 2880,
    goldReward: 206,
  },
  {
    title: "Don't Run",
    flavorText:
      'Two drakes have caught your scent. They chase anything that runs, so stay where you are.',
    monsters: [{ defId: 'stormscale-drake', count: 2 }],
    xpReward: 2860,
    goldReward: 200,
  },
  {
    title: 'Big Brother',
    flavorText:
      "A half-dragon is teaching his little brother, a young blue dragon, to hunt. You're the lesson.",
    monsters: [
      { defId: 'half-dragon-reaver', count: 1 },
      { defId: 'blue-wyrmling', count: 1 },
    ],
    xpReward: 2870,
    goldReward: 204,
  },
  {
    title: 'Lightning in the Dark',
    flavorText:
      "Szendra's handmaiden puts out the light. The drake doesn't need it, and she heals whatever you manage to hit.",
    monsters: [
      { defId: 'stormscale-drake', count: 1 },
      { defId: 'sendai-handmaiden', count: 1 },
    ],
    xpReward: 2890,
    goldReward: 208,
  },
  {
    title: 'Both His Sons',
    flavorText:
      'Two half-dragons cross their axes in front of a tunnel. Behind them you can hear their father breathing.',
    monsters: [{ defId: 'half-dragon-reaver', count: 2 }],
    xpReward: 2880,
    goldReward: 204,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'Your Sister Szendra',
    flavorText:
      "Your sister sits on a throne made of her own people. She can freeze you where you stand, and she's had practice.",
    monsters: [{ defId: 'sendai', count: 1 }],
    xpReward: 3780,
    goldReward: 258,
  },
  {
    title: "Szendra's Favorite",
    flavorText:
      "Szendra has a favorite statue, and she's already woken it. It used to be her daughter.",
    monsters: [
      { defId: 'sendai', count: 1 },
      { defId: 'petrified-ambusher', count: 1 },
    ],
    xpReward: 3820,
    goldReward: 264,
  },
  {
    title: 'The Last Believer',
    flavorText:
      'One priestess still believes in Szendra. She puts out the light and keeps healing her in the dark.',
    monsters: [
      { defId: 'sendai', count: 1 },
      { defId: 'sendai-handmaiden', count: 1 },
    ],
    xpReward: 3860,
    goldReward: 270,
  },
  {
    title: 'A Loan from Korvazel',
    flavorText:
      'Korvazel lent his sister one of his sons. Szendra holds you still and the half-dragon does the rest.',
    monsters: [
      { defId: 'sendai', count: 1 },
      { defId: 'half-dragon-reaver', count: 1 },
    ],
    xpReward: 3900,
    goldReward: 274,
  },
  {
    title: "Szendra Isn't Home",
    flavorText:
      "Szendra's throne is empty. She left her handmaiden to receive you, and the handmaiden brought a drake.",
    monsters: [
      { defId: 'sendai-handmaiden', count: 1 },
      { defId: 'stormscale-drake', count: 1 },
    ],
    xpReward: 3840,
    goldReward: 266,
  },
  {
    title: 'Nets at the Throne',
    flavorText:
      'Two Drownfolk stand guard for Szendra. They throw the nets, and she takes her time.',
    monsters: [
      { defId: 'sendai', count: 1 },
      { defId: 'kuo-toa-deepguard', count: 2 },
    ],
    xpReward: 3920,
    goldReward: 276,
  },
];

/** Title + flavor for a non-combat Chapter 13 room (shrine / rest / shop). */
export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

/**
 * Ready-to-wire non-combat flavor for Chapter 13. Shaped to drop straight into
 * the `GODWAKE_CHAPTERS` `ChapterContent` entry in createDelve.ts (shrines /
 * rests / shop / boss + bossDefId), beside the pools, so the wiring re-authors
 * nothing.
 *
 * NOTE: there are no clean gods this deep into the hunt for the Five — the
 * "shrines" here are the unsettled places where the divine essence of the slain
 * Slainkin pools thick enough to touch: a seam where Szendra's frozen kin lie
 * thickest, and a scorched hollow where Korvazel's storm has burned the rock to
 * glass.
 */
export const CHAPTER13_FLAVOR = {
  chapter: 13 as const,
  prefix: 'c13',
  title: 'The Last of the Five',
  shrines: [
    {
      title: 'The Forgotten Statues',
      flavorText:
        'Szendra turned these people to stone and never came back for them. Leave them a light, and somebody may answer.',
    },
    {
      title: 'Glass Lightning',
      flavorText:
        "Korvazel's breath hit this wall years ago and turned it to glass. Touch it: his blood is yours, and it knows you.",
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'An Old Guard Post',
      flavorText:
        "Szendra's living guards used to sit here. She trusts the statues more these days, so the bench is free.",
    },
    {
      title: 'Above the Dragon',
      flavorText:
        "The rock is warm here because Korvazel sleeps underneath. For now, he's still asleep.",
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'The Small Hoard',
    flavorText:
      "One of Korvazel's children is too small to fight and too smart to try. He sells what the others leave lying around.",
  } as ChapterRoomFlavor,
  bossDefId: 'abazigal',
  boss: {
    title: 'Your Brother, the Dragon',
    flavorText:
      'Korvazel was a man once. Now he lifts a head the size of a cart. "So the family finally comes to visit. Come closer, I\'m hungry."',
    xpReward: 5400,
    goldReward: 720,
  },
} as const;

/**
 * Pre-boss intel card for Korvazel, shaped to {@link BossIntelCard}. Chapter 13
 * sits past the typed 1-9 union the card currently widens to, so this is held
 * here beside the pools until integration widens the union and registers it in
 * bossIntel.ts. coinCost = 5·13² + 20·13 = 1105.
 */
export const CHAPTER13_BOSS_INTEL = {
  bossDefId: 'abazigal',
  chapter: 13,
  roomTitle: "The Thief's Notes",
  roomFlavor:
    "A thief who lived off Korvazel's leftovers kept notes on this wall. Every line is somebody who died down there, and how.",
  weakSpotResolution:
    "He always starts with a roar, to frighten whoever walks in. You know it's coming, and you know when to move.",
  battlePlanResolution:
    'He roars first and it frightens you (Wisdom save). When his chest lights up, his lightning lands on the next turn, and nothing he does hurts more. Below half health he hits for 2 more and loses 2 AC. Lightning does nothing to him.',
  walkPastResolution:
    "You leave the notes alone. Beat him with no help and he'll drop 10% more gold.",
  coinCost: 5 * 13 * 13 + 20 * 13,
} as const;
