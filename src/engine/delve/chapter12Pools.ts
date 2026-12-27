import type { RoomMonster } from '../../types/delve';

/**
 * Chapter 12 · "The Siege of Karthen" encounter pools. Mirrors chapter9Pools —
 * pooled compositions for each combat slot in the burning, besieged city the
 * Throne of the Slain God crisis pulls the player into. After Velnaris, the dead god's
 * blood drags the heir on; Maevra sends them in past the line, through the
 * fire, to break the siege of a city packed with refugee Slainkin and ringed
 * by the fire-giant army of Hargan-Vor, one of the Five.
 *
 * Theme: a city dying twice over — burned from without by the giants and held
 * from within by the mad Slainkin warlord Brogmar, with the immolated dead
 * walking the streets between. Mechanically the chapter leans into fire,
 * reach, and attrition: huge hitters that strike from a distance, dead that
 * frighten and re-kindle, a shaman that never runs out of bodies, and a boss
 * whose ritually-hidden heart means wounds only stoke him. Continues the curve
 * a clear notch past Chapter 9: warmups CR 10, early-mid CR 11, mid CR 12,
 * elite CR 14, boss (Hargan-Vor) CR 15.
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
    title: 'Hole in the Wall',
    flavorText:
      "Maevra sent you to save this city. The first thing you see is a marauder going through a dead man's pack.",
    monsters: [{ defId: 'saradush-marauder', count: 1 }],
    xpReward: 1490,
    goldReward: 116,
  },
  {
    title: 'Still on Fire',
    flavorText:
      "A baker walks down the street, burning. He died days ago and he's still reaching out for help.",
    monsters: [{ defId: 'burning-dead', count: 1 }],
    xpReward: 1490,
    goldReward: 120,
  },
  {
    title: 'Dice Game',
    flavorText:
      "Two marauders are rolling dice for somebody's wedding silver. You just became the next prize.",
    monsters: [{ defId: 'saradush-marauder', count: 2 }],
    xpReward: 1510,
    goldReward: 114,
  },
  {
    title: "Somebody Else's Problem",
    flavorText:
      "A marauder is backing away from a burning corpse. He's found someone to hand it to: you.",
    monsters: [
      { defId: 'saradush-marauder', count: 1 },
      { defId: 'burning-dead', count: 1 },
    ],
    xpReward: 1520,
    goldReward: 122,
  },
  {
    title: 'The Neighbors',
    flavorText:
      'Two of the burning dead come out of the same house. They used to live there.',
    monsters: [{ defId: 'burning-dead', count: 2 }],
    xpReward: 1510,
    goldReward: 118,
  },
  {
    title: 'Nobody Leaves',
    flavorText:
      'Three marauders hold the corner. Their orders are simple: no one gets out of Karthen alive.',
    monsters: [{ defId: 'saradush-marauder', count: 3 }],
    xpReward: 1530,
    goldReward: 112,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'What Broke the Gate',
    flavorText:
      'The gate is gone. The half-giant who knocked it down is still here, looking for something else to break.',
    monsters: [{ defId: 'half-giant-siegebreaker', count: 1 }],
    xpReward: 2030,
    goldReward: 146,
  },
  {
    title: "The Shaman's Prayer",
    flavorText:
      "A fire-giant shaman is praying over the dead in the street. One by one, they're getting up.",
    monsters: [{ defId: 'fire-giant-shaman', count: 1 }],
    xpReward: 2040,
    goldReward: 150,
  },
  {
    title: 'Hammer and Torch',
    flavorText:
      'A half-giant with a battering ram, and a dead woman on fire walking beside him. The street is narrow.',
    monsters: [
      { defId: 'half-giant-siegebreaker', count: 1 },
      { defId: 'burning-dead', count: 1 },
    ],
    xpReward: 2050,
    goldReward: 152,
  },
  {
    title: 'Blind in the Smoke',
    flavorText:
      "The shaman throws ash in your eyes. You can hear the burning corpse, but you can't see it coming.",
    monsters: [
      { defId: 'fire-giant-shaman', count: 1 },
      { defId: 'burning-dead', count: 1 },
    ],
    xpReward: 2060,
    goldReward: 154,
  },
  {
    title: 'Paid by the Day',
    flavorText:
      "Two marauders stand between you and a fire-giant shaman. They're paid to keep you off him while he wakes the dead.",
    monsters: [
      { defId: 'fire-giant-shaman', count: 1 },
      { defId: 'saradush-marauder', count: 2 },
    ],
    xpReward: 2070,
    goldReward: 150,
  },
  {
    title: 'The Blocked Street',
    flavorText:
      'A half-giant fills the only gap in the rubble. A burning corpse is coming up behind you.',
    monsters: [
      { defId: 'half-giant-siegebreaker', count: 1 },
      { defId: 'burning-dead', count: 1 },
    ],
    xpReward: 2070,
    goldReward: 152,
  },
  {
    title: 'Shoulder to Shoulder',
    flavorText:
      'Two half-giants come down the avenue together, knocking in doors. There are families behind some of them.',
    monsters: [{ defId: 'half-giant-siegebreaker', count: 2 }],
    xpReward: 2080,
    goldReward: 156,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'Your Own Blood',
    flavorText:
      "One of Brogmar's soldiers holds the barricade. He's your father's child too, and he thinks you came to kill him.",
    monsters: [{ defId: 'gromnir-defender', count: 1 }],
    xpReward: 2580,
    goldReward: 182,
  },
  {
    title: 'The Whole Street',
    flavorText:
      "A fire giant takes up the whole street. He's been at this siege for nine days and he's in a bad mood.",
    monsters: [{ defId: 'fire-giant', count: 1 }],
    xpReward: 2600,
    goldReward: 186,
  },
  {
    title: 'The Furnace',
    flavorText:
      'A fire giant has turned the street into a furnace. One of the neighbors walks out of it toward you, burning.',
    monsters: [
      { defId: 'fire-giant', count: 1 },
      { defId: 'burning-dead', count: 1 },
    ],
    xpReward: 2610,
    goldReward: 184,
  },
  {
    title: 'You Interrupted Them',
    flavorText:
      "One of Brogmar's soldiers was fighting a fire-giant shaman. They've both stopped to look at you.",
    monsters: [
      { defId: 'gromnir-defender', count: 1 },
      { defId: 'fire-giant-shaman', count: 1 },
    ],
    xpReward: 2630,
    goldReward: 188,
  },
  {
    title: 'Big and Bigger',
    flavorText:
      "A fire giant and a half-giant are emptying the avenue house by house. You're next.",
    monsters: [
      { defId: 'fire-giant', count: 1 },
      { defId: 'half-giant-siegebreaker', count: 1 },
    ],
    xpReward: 2630,
    goldReward: 186,
  },
  {
    title: 'The Shaman Behind Him',
    flavorText:
      'A fire giant holds the street. Behind him a shaman keeps waking the dead, so the street never empties.',
    monsters: [
      { defId: 'fire-giant', count: 1 },
      { defId: 'fire-giant-shaman', count: 1 },
    ],
    xpReward: 2640,
    goldReward: 190,
  },
  {
    title: 'Brothers at the Gate',
    flavorText:
      "Two of Brogmar's soldiers guard the citadel. They're your kin, and he told them there isn't room for you.",
    monsters: [{ defId: 'gromnir-defender', count: 2 }],
    xpReward: 2640,
    goldReward: 188,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Siege Captain',
    flavorText:
      'This giant runs one whole side of the siege. His sword reaches farther than yours, and he can close his own wounds.',
    monsters: [{ defId: 'fire-giant-warlord', count: 1 }],
    xpReward: 3460,
    goldReward: 240,
  },
  {
    title: "The Captain's Guard",
    flavorText:
      'The siege captain keeps another fire giant beside him. Each of them swings twice before you can answer.',
    monsters: [
      { defId: 'fire-giant-warlord', count: 1 },
      { defId: 'fire-giant', count: 1 },
    ],
    xpReward: 3500,
    goldReward: 246,
  },
  {
    title: 'Smoke in the Plaza',
    flavorText:
      "The siege captain waits in the smoke. His shaman throws ash in your eyes so you won't see the sword.",
    monsters: [
      { defId: 'fire-giant-warlord', count: 1 },
      { defId: 'fire-giant-shaman', count: 1 },
    ],
    xpReward: 3520,
    goldReward: 250,
  },
  {
    title: 'A Better Prize',
    flavorText:
      "The siege captain and one of Brogmar's soldiers were killing each other. Then they both saw you.",
    monsters: [
      { defId: 'fire-giant-warlord', count: 1 },
      { defId: 'gromnir-defender', count: 1 },
    ],
    xpReward: 3540,
    goldReward: 248,
  },
  {
    title: 'All Three of Them',
    flavorText:
      "The siege captain, a fire giant and a half-giant with a ram. They've already burned the rest of the street.",
    monsters: [
      { defId: 'fire-giant-warlord', count: 1 },
      { defId: 'fire-giant', count: 1 },
      { defId: 'half-giant-siegebreaker', count: 1 },
    ],
    xpReward: 3540,
    goldReward: 244,
  },
  {
    title: 'The Dead Keep Coming',
    flavorText:
      'The siege captain comes at you from the front while his shaman wakes the dead behind you. Stop the shaman first.',
    monsters: [
      { defId: 'fire-giant-warlord', count: 1 },
      { defId: 'fire-giant-shaman', count: 1 },
    ],
    xpReward: 3560,
    goldReward: 250,
  },
];

/** Title + flavor for a non-combat Chapter 12 room (shrine / rest / shop). */
export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

/**
 * Ready-to-wire non-combat flavor for Chapter 12. Shaped to drop straight into
 * the `GODWAKE_CHAPTERS` `ChapterContent` entry in createDelve.ts (shrines /
 * rests / shop / boss + bossDefId), beside the pools, so the wiring re-authors
 * nothing.
 *
 * NOTE: the gods of Karthen burned with it — the "shrines" here are the few
 * places the fire has not yet reached, where a refugee Slainkin can stand
 * out of the heat and the murder in the blood for a moment before the siege
 * finds them again.
 */
export const CHAPTER12_FLAVOR = {
  chapter: 12 as const,
  prefix: 'c12',
  title: 'The Siege of Karthen',
  shrines: [
    {
      title: 'The Cistern',
      flavorText:
        'Refugees hid by this cistern and carved their prayers into the rim. Somebody is still answering them.',
    },
    {
      title: 'The Last Candle',
      flavorText:
        "The wall fell on this street shrine and its candle didn't go out. The priest is dead. The god is still in.",
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'Behind the Tower',
      flavorText:
        'A guard tower fell across the street and keeps the smoke out of this corner. You can breathe here for a while.',
    },
    {
      title: 'An Empty Cellar',
      flavorText:
        "A family hid down here. They left a child's blanket and seven marks on the wall, one per day. It has been nine.",
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'The Quartermaster',
    flavorText:
      "The city quartermaster still sells from a barred cellar. There's nowhere left to spend the gold, but rules are rules.",
  } as ChapterRoomFlavor,
  bossDefId: 'yaga-shura',
  boss: {
    title: 'Your Brother, the Giant',
    flavorText:
      'Hargan-Vor turns around with his sword on fire, delighted to meet you. "Cut me if you like. They took my heart out years ago."',
    xpReward: 4800,
    goldReward: 660,
  },
} as const;

/**
 * Boss intel card for Hargan-Vor, shaped to match `BossIntelCard` (the integration
 * lane folds this into `bossIntel.ts`; the `chapter` field there is widened to
 * include 12). The paid edge follows the standard curve: `coinCost = 5·ch² + 20·ch`
 * = 5·144 + 20·12 = 960, a real gold sink against the deep purse a Chapter 12
 * delver carries.
 */
export const CHAPTER12_BOSS_INTEL = {
  bossDefId: 'yaga-shura',
  chapter: 12 as const,
  roomTitle: "The Giant's Heart",
  roomFlavor:
    'The siege captains left their maps in this tent. One of them is a drawing of Hargan-Vor with a hole in his chest and an arrow pointing out.',
  weakSpotResolution:
    "He never guards himself, because he thinks nothing can hurt him. He'll let you get close before he lifts a finger.",
  battlePlanResolution:
    'His heart floats beside him as a red ember. While it burns he takes a tenth of the damage, so put it out first. He needs a whole turn to lift a block of wall, and throws it on the next. Below half health he hits for 2 more and loses 2 AC. Fire only does half to him.',
  walkPastResolution:
    "You leave the tent as it was. Beat him with no help and he'll drop 10% more gold.",
  coinCost: 5 * 144 + 20 * 12,
} as const;
