import type { RoomMonster } from '../../types/delve';

/**
 * Chapter 14 · "The Throne of the Slain God" encounter pools — the game's final chapter
 * and L20 finale. Mirrors chapter9Pools: pooled compositions for each combat slot
 * on the last climb, across the Threshold and up the steps of the dead god's
 * empty seat to Maevra the Blackhearted, who engineered the whole Slainkin
 * crisis to harvest the Children's essence and ascend as the new God of Murder.
 *
 * Theme: the harvest at the altar. The hall is hung with pools of the Slain God rendered
 * down, and the murder in them buds — motes, blood-fiends, fiendish wardens up
 * from the Hells to keep the seat, priest-heralds singing the harvest along, and,
 * this close to the Throne, the player's own the Slain God taint walking out of their
 * shadow as the Slayer. The fiercest, heaviest bestiary in the game, capped by the
 * biggest statblock there is. Bands escalate a clear tier past every prior
 * chapter: warmups CR 12, early-mid CR 13, mid CR 14, elite (the Marilith of the
 * Throne) CR 16, boss (Maevra) CR 18.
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
    title: 'Something in the Pool',
    flavorText:
      "These pools are what's left of your brothers and sisters. One of them has just stood up.",
    monsters: [{ defId: 'bhaal-essence-mote', count: 1 }],
    xpReward: 1930,
    goldReward: 136,
  },
  {
    title: 'The Doorman',
    flavorText:
      'A Pitscale has guarded this door since your father died. Nobody with your blood has ever got past him.',
    monsters: [{ defId: 'throne-abishai', count: 1 }],
    xpReward: 1950,
    goldReward: 142,
  },
  {
    title: 'Family Reunion',
    flavorText:
      'Two shapes climb out of the blood and come at you with their arms open. They were your kin.',
    monsters: [{ defId: 'bhaal-essence-mote', count: 2 }],
    xpReward: 1960,
    goldReward: 138,
  },
  {
    title: "Don't Meet His Eyes",
    flavorText:
      'Look the Pitscale in the eye and your legs stop working. Meanwhile, something climbs out of the pool behind him.',
    monsters: [
      { defId: 'throne-abishai', count: 1 },
      { defId: 'bhaal-essence-mote', count: 1 },
    ],
    xpReward: 1980,
    goldReward: 146,
  },
  {
    title: 'Two at the Door',
    flavorText:
      "Two Pitscales with barbed whips stand watch. They've been bored for centuries, and here you are.",
    monsters: [{ defId: 'throne-abishai', count: 2 }],
    xpReward: 1985,
    goldReward: 144,
  },
  {
    title: 'The Pool Overflows',
    flavorText:
      'Three bodies made of blood stand up at once. They want what you still have: a heartbeat.',
    monsters: [{ defId: 'bhaal-essence-mote', count: 3 }],
    xpReward: 1995,
    goldReward: 140,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'Too Many Arms',
    flavorText:
      'The pool took its time with this one. It has four arms, and when it cuts you its own wounds close.',
    monsters: [{ defId: 'blood-fiend', count: 1 }],
    xpReward: 2480,
    goldReward: 170,
  },
  {
    title: 'The Herald Sings',
    flavorText:
      'A herald swings an iron censer over the pool and sings. Something comes up with every verse.',
    monsters: [{ defId: 'murder-herald', count: 1 }],
    xpReward: 2500,
    goldReward: 174,
  },
  {
    title: 'First Verse',
    flavorText:
      "The herald has finished one verse, and a body of blood already stands in front of him. Don't let him finish another.",
    monsters: [
      { defId: 'murder-herald', count: 1 },
      { defId: 'bhaal-essence-mote', count: 1 },
    ],
    xpReward: 2520,
    goldReward: 178,
  },
  {
    title: 'Whip and Claws',
    flavorText:
      'A Pitscale drives a blood-fiend toward you with a whip. The fiend heals with whatever it tears off you.',
    monsters: [
      { defId: 'blood-fiend', count: 1 },
      { defId: 'throne-abishai', count: 1 },
    ],
    xpReward: 2540,
    goldReward: 182,
  },
  {
    title: 'The Choir',
    flavorText:
      'The herald sings at the back. In front of him, something with four arms keeps the beat.',
    monsters: [
      { defId: 'murder-herald', count: 1 },
      { defId: 'blood-fiend', count: 1 },
    ],
    xpReward: 2560,
    goldReward: 180,
  },
  {
    title: 'Twins',
    flavorText:
      'Two blood-fiends walk out of the same pool. Each one heals from the wounds it gives you.',
    monsters: [{ defId: 'blood-fiend', count: 2 }],
    xpReward: 2545,
    goldReward: 176,
  },
  {
    title: 'Late for Mass',
    flavorText:
      "The herald is raising the dead out of the pool and a Pitscale is minding the door. He wants to know why you're late.",
    monsters: [
      { defId: 'murder-herald', count: 1 },
      { defId: 'throne-abishai', count: 1 },
    ],
    xpReward: 2565,
    goldReward: 184,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Slayer',
    flavorText:
      "This close to the Throne, your shadow stands up by itself. It's what you'd be if you ever stopped holding back.",
    monsters: [{ defId: 'slayer-echo', count: 1 }],
    xpReward: 3080,
    goldReward: 206,
  },
  {
    title: "The Warden's Floor",
    flavorText:
      "The warden of the pools is a patient man with a ladle and a heavy mallet. You're dripping on his floor.",
    monsters: [{ defId: 'essence-warden', count: 1 }],
    xpReward: 3100,
    goldReward: 210,
  },
  {
    title: 'Two of the Family',
    flavorText:
      'The Slayer has your reach and your timing. The thing of blood at its heel used to be your brother.',
    monsters: [
      { defId: 'slayer-echo', count: 1 },
      { defId: 'bhaal-essence-mote', count: 1 },
    ],
    xpReward: 3110,
    goldReward: 212,
  },
  {
    title: 'He Keeps Refilling It',
    flavorText:
      'The warden keeps pouring blood back into his fiend while you cut it. Stop him first.',
    monsters: [
      { defId: 'essence-warden', count: 1 },
      { defId: 'blood-fiend', count: 1 },
    ],
    xpReward: 3130,
    goldReward: 216,
  },
  {
    title: 'Blood in Your Eyes',
    flavorText:
      "The warden throws blood in your eyes, then heals the Slayer while you can't see.",
    monsters: [
      { defId: 'essence-warden', count: 1 },
      { defId: 'slayer-echo', count: 1 },
    ],
    xpReward: 3150,
    goldReward: 220,
  },
  {
    title: 'It Knows Your Name',
    flavorText:
      'The herald is singing your name. The Slayer is the one who answers.',
    monsters: [
      { defId: 'slayer-echo', count: 1 },
      { defId: 'murder-herald', count: 1 },
    ],
    xpReward: 3155,
    goldReward: 218,
  },
  {
    title: 'Nobody Stays Dead',
    flavorText:
      "The herald raises them out of the pool and the warden patches them up. You're the only one they want to keep dead.",
    monsters: [
      { defId: 'essence-warden', count: 1 },
      { defId: 'murder-herald', count: 1 },
    ],
    xpReward: 3160,
    goldReward: 222,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'Six Swords',
    flavorText:
      'A six-armed marilith guards the last stairs. Her coils can hold you still, and she strikes three times a turn.',
    monsters: [{ defId: 'marilith-warden', count: 1 }],
    xpReward: 4180,
    goldReward: 274,
  },
  {
    title: 'The Stair Guard',
    flavorText:
      'The marilith has a Pitscale beside her. He frightens you, she holds you down, and then she starts cutting.',
    monsters: [
      { defId: 'marilith-warden', count: 1 },
      { defId: 'throne-abishai', count: 1 },
    ],
    xpReward: 4220,
    goldReward: 280,
  },
  {
    title: 'Crowded Stairs',
    flavorText:
      'The marilith holds the stairs and the herald keeps filling them with the dead. Get to him before they fill up.',
    monsters: [
      { defId: 'marilith-warden', count: 1 },
      { defId: 'murder-herald', count: 1 },
    ],
    xpReward: 4260,
    goldReward: 286,
  },
  {
    title: 'Someone Heals Her',
    flavorText:
      'The warden stands behind the marilith and keeps closing her wounds. Get to him first.',
    monsters: [
      { defId: 'marilith-warden', count: 1 },
      { defId: 'essence-warden', count: 1 },
    ],
    xpReward: 4300,
    goldReward: 292,
  },
  {
    title: 'Her and You',
    flavorText:
      "The marilith doesn't hate you. The Slayer standing next to her does, and it has your face.",
    monsters: [
      { defId: 'marilith-warden', count: 1 },
      { defId: 'slayer-echo', count: 1 },
    ],
    xpReward: 4320,
    goldReward: 290,
  },
  {
    title: 'Foot of the Stairs',
    flavorText:
      'The Slayer waits at the bottom of the last stairs with your face on. The warden is there to patch it up.',
    monsters: [
      { defId: 'essence-warden', count: 1 },
      { defId: 'slayer-echo', count: 1 },
    ],
    xpReward: 4290,
    goldReward: 284,
  },
];

/** Title + flavor for a non-combat Chapter 14 room (shrine / rest / shop). */
export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

/**
 * Ready-to-wire non-combat flavor for Chapter 14. Shaped to drop straight into
 * the `GODWAKE_CHAPTERS` `ChapterContent` entry in createDelve.ts (shrines /
 * rests / shop / boss + bossDefId), beside the pools, so the wiring re-authors
 * nothing.
 *
 * NOTE: there are no clean gods to pray to at the Throne of a dead one — the
 * "shrines" here are the few places on the Threshold where the harvest has not
 * yet reached: a still pool that has not learned to bud, and the worn altar where
 * the dead god once received what is now being made of you.
 */
export const CHAPTER14_FLAVOR = {
  chapter: 14 as const,
  prefix: 'c14',
  title: 'The Throne of the Slain God',
  shrines: [
    {
      title: 'The Still Pool',
      flavorText:
        "Nothing moves in this pool. You look in and see your own face, and for once there's nobody behind it.",
    },
    {
      title: "Your Father's Altar",
      flavorText:
        "People were killed on this stone for thousands of years. You're the first to walk up to it alone.",
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'The Grey Place',
      flavorText:
        "You pass through this grey place every time you die. You've never had the chance to sit down in it.",
    },
    {
      title: 'Behind the Throne',
      flavorText:
        "Maevra can't see the back of the Throne from where she's standing. Lean on it. It's only a chair.",
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'The Last Shop',
    flavorText:
      'This shopkeeper got as far as you, saw the Throne and decided to open a store instead.',
  } as ChapterRoomFlavor,
  bossDefId: 'melissan',
  boss: {
    title: 'The Empty Throne',
    flavorText:
      'Maevra smiles the way she always has. "Your share was the biggest of all," she says. "Thank you for bringing it. Hold still now."',
    xpReward: 6800,
    goldReward: 950,
  },
} as const;

/**
 * Boss intel card for Chapter 14, shaped to {@link BossIntelCard} (the chapter
 * field is widened by the integration lane that wires this in; defined here as a
 * plain const so this file stays disjoint from bossIntel.ts). Coin cost follows
 * the super-linear `5·ch² + 20·ch` curve at ch 14: 5·196 + 20·14 = 1260.
 */
export const CHAPTER14_BOSS_INTEL = {
  bossDefId: 'melissan',
  chapter: 14,
  roomTitle: 'The Last Camp',
  roomFlavor:
    'Someone with your blood camped here and never went up. The last page of their notes says: "It\'s Maevra. It was always her."',
  weakSpotResolution:
    "The notes say she lifts an open hand before anything else, and that it stops your heart. You'll be moving before the hand is up.",
  battlePlanResolution:
    'She opens by paralyzing you (Wisdom save). Then she calls blood-fiends out of the pools, two at most. When she raises the scepter, the blow lands on her next turn. Below half health she takes three actions a turn, hits for 2 more and heals herself.',
  walkPastResolution:
    "You close the notes and climb. Beat her with no help and she'll drop 10% more gold.",
  coinCost: 5 * 196 + 20 * 14,
} as const;
