import type { RoomMonster } from '../../types/delve';
import type { BossIntelCard } from '../../content/bossIntel';

/**
 * Chapter 11 · "The Trials of the Pit" encounter pools. The climax of the whole
 * soul-theft arc: at the Tree of Life the captor finished the theft, struck you
 * down, and you both fell into Hell — his pocket of the Abyss. Here the Slainkin
 * nature is put to the five trials — Fear, Pride, Wrath, Greed, Selfishness — each
 * with a moral fork and a guardian-manifestation, before the Tear of the Slain God and the
 * final battle with Velnaris himself, the Voice that has narrated the descent.
 *
 * Theme: the pit measures your father's blood. Each trial-altar poses a question
 * about what a child of Murder is willing to be, and the sin you would answer it
 * with rises as a guardian — the dread you flee, the vanity you keep, the rage you
 * lash out in, the wealth you grasp, the self you will not spend. Between the
 * trials, Hell's own vermin (abishai) and the Slayer-echoes the burning ground
 * pries out of you. Mechanically the apex of the chapters: paralysis, fear, blind,
 * life-drain, hoard-wards, summoned reflections, and a final boss gorged on a
 * stolen god. Continues the curve a band past Chapter 9: warmups CR 10, early-mid
 * CR 11, mid CR 12, elite CR 14, boss (Velnaris) CR 16.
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
    title: 'Where You Landed',
    flavorText:
      "You and Velnaris fell together. He's gone, and a Pitscale is walking around you to see if you're dead.",
    monsters: [{ defId: 'spined-abishai', count: 1 }],
    xpReward: 1420,
    goldReward: 110,
  },
  {
    title: 'Your Shadow Gets Up',
    flavorText:
      'The hot ground pulls at your shadow until it stands. It has your face, and it wants the rest of you.',
    monsters: [{ defId: 'slayer-shade', count: 1 }],
    xpReward: 1430,
    goldReward: 112,
  },
  {
    title: 'They Saw You First',
    flavorText:
      "Two Pitscales drop out of the smoke and shove each other aside. They're arguing about who gets you.",
    monsters: [{ defId: 'spined-abishai', count: 2 }],
    xpReward: 1440,
    goldReward: 108,
  },
  {
    title: 'One Ahead, One Behind',
    flavorText:
      'A Pitscale blocks the tunnel. Behind you, your own shadow has just stood up.',
    monsters: [
      { defId: 'spined-abishai', count: 1 },
      { defId: 'slayer-shade', count: 1 },
    ],
    xpReward: 1460,
    goldReward: 116,
  },
  {
    title: 'Two More of You',
    flavorText:
      "Two shades climb out of your shadow. They both think they're the real one.",
    monsters: [{ defId: 'slayer-shade', count: 2 }],
    xpReward: 1450,
    goldReward: 114,
  },
  {
    title: 'The Welcome Party',
    flavorText:
      'Three Pitscales guard the way down. They take a bite out of everyone who passes.',
    monsters: [{ defId: 'spined-abishai', count: 3 }],
    xpReward: 1470,
    goldReward: 106,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'The Trial of Fear',
    flavorText:
      'Velnaris rebuilt the room where you first died. A cold, hooded thing stands where your body fell.',
    monsters: [{ defId: 'wraith-of-fear', count: 1 }],
    xpReward: 1920,
    goldReward: 142,
  },
  {
    title: 'The Trial of Wrath',
    flavorText:
      "The slaver from the cells kneels here, unarmed. Your anger wants him dead, and it isn't asking you.",
    monsters: [{ defId: 'avatar-of-wrath', count: 1 }],
    xpReward: 1930,
    goldReward: 144,
  },
  {
    title: 'Fear and Poison',
    flavorText:
      'The Wraith of Fear keeps you shaking. A Pitscale circles behind you with poison on its spines.',
    monsters: [
      { defId: 'wraith-of-fear', count: 1 },
      { defId: 'spined-abishai', count: 1 },
    ],
    xpReward: 1960,
    goldReward: 148,
  },
  {
    title: 'Bad Blood',
    flavorText:
      'Your anger and your shadow walk in side by side. One hits hard, the other drinks what you bleed.',
    monsters: [
      { defId: 'avatar-of-wrath', count: 1 },
      { defId: 'slayer-shade', count: 1 },
    ],
    xpReward: 1970,
    goldReward: 150,
  },
  {
    title: 'Your Two Worst Nights',
    flavorText:
      'Fear and Wrath share this hall. One makes your hands shake, the other comes in swinging.',
    monsters: [
      { defId: 'wraith-of-fear', count: 1 },
      { defId: 'avatar-of-wrath', count: 1 },
    ],
    xpReward: 2000,
    goldReward: 146,
  },
  {
    title: 'Outnumbered by Yourself',
    flavorText:
      'The Avatar of Wrath has brought two of your shadows. All three fight the way you do when you lose your temper.',
    monsters: [
      { defId: 'avatar-of-wrath', count: 1 },
      { defId: 'slayer-shade', count: 2 },
    ],
    xpReward: 1990,
    goldReward: 148,
  },
  {
    title: 'Eyes on the Floor',
    flavorText:
      "You can't bring yourself to look at the Wraith of Fear. Its two Pitscales are counting on it.",
    monsters: [
      { defId: 'wraith-of-fear', count: 1 },
      { defId: 'spined-abishai', count: 2 },
    ],
    xpReward: 1980,
    goldReward: 150,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Trial of Pride',
    flavorText:
      'This mirror shows you winning every fight you ever lost. Then your reflection steps out to prove it.',
    monsters: [{ defId: 'mirror-of-pride', count: 1 }],
    xpReward: 2460,
    goldReward: 176,
  },
  {
    title: 'The Trial of Greed',
    flavorText:
      "Here's all the gold you dropped in every life you lost. The fiend sitting on it won't give back a coin.",
    monsters: [{ defId: 'hoarding-fiend-of-greed', count: 1 }],
    xpReward: 2470,
    goldReward: 178,
  },
  {
    title: 'The Better You',
    flavorText:
      "The Mirror of Pride has already let one reflection out. It's taller than you and very sure of itself.",
    monsters: [
      { defId: 'mirror-of-pride', count: 1 },
      { defId: 'slayer-shade', count: 1 },
    ],
    xpReward: 2500,
    goldReward: 182,
  },
  {
    title: 'It Kept Your Shadow',
    flavorText:
      'The Fiend of Greed has your shadow on a chain, next to the rest of its collection. Now it wants the original.',
    monsters: [
      { defId: 'hoarding-fiend-of-greed', count: 1 },
      { defId: 'slayer-shade', count: 1 },
    ],
    xpReward: 2510,
    goldReward: 184,
  },
  {
    title: "The Collector's Mirror",
    flavorText:
      'The Mirror of Pride keeps making copies of you. The Fiend of Greed wants every one.',
    monsters: [
      { defId: 'mirror-of-pride', count: 1 },
      { defId: 'hoarding-fiend-of-greed', count: 1 },
    ],
    xpReward: 2560,
    goldReward: 180,
  },
  {
    title: 'Break the Mirror',
    flavorText:
      'The Avatar of Wrath keeps you busy while the Mirror of Pride sends out one copy of you after another.',
    monsters: [
      { defId: 'mirror-of-pride', count: 1 },
      { defId: 'avatar-of-wrath', count: 1 },
    ],
    xpReward: 2540,
    goldReward: 182,
  },
  {
    title: 'What You Could Lose',
    flavorText:
      'The Wraith of Fear shows you Inara dead. The Fiend of Greed has already cleared a spot for her.',
    monsters: [
      { defId: 'hoarding-fiend-of-greed', count: 1 },
      { defId: 'wraith-of-fear', count: 1 },
    ],
    xpReward: 2550,
    goldReward: 184,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Trial of Selfishness',
    flavorText:
      'Someone here is dying, and a little of your blood would save them. The part of you that says no has grown a mouth.',
    monsters: [{ defId: 'devourer-of-selfishness', count: 1 }],
    xpReward: 3340,
    goldReward: 236,
  },
  {
    title: 'Two Mouths',
    flavorText:
      'The Devourer of Selfishness can hold you in place, and your own shadow drinks from you while it does.',
    monsters: [
      { defId: 'devourer-of-selfishness', count: 1 },
      { defId: 'slayer-shade', count: 1 },
    ],
    xpReward: 3380,
    goldReward: 240,
  },
  {
    title: 'Nowhere to Run',
    flavorText:
      "The Wraith of Fear makes you want to run. The Devourer of Selfishness makes sure you can't.",
    monsters: [
      { defId: 'devourer-of-selfishness', count: 1 },
      { defId: 'wraith-of-fear', count: 1 },
    ],
    xpReward: 3400,
    goldReward: 242,
  },
  {
    title: 'You Deserve Everything',
    flavorText:
      'The Mirror of Pride says you deserve everything. The Devourer of Selfishness agrees, and plans to start with you.',
    monsters: [
      { defId: 'devourer-of-selfishness', count: 1 },
      { defId: 'mirror-of-pride', count: 1 },
    ],
    xpReward: 3420,
    goldReward: 244,
  },
  {
    title: 'Nothing to Spare',
    flavorText:
      "The Devourer won't share and the Fiend of Greed won't let go. You're the only thing left in the room to fight over.",
    monsters: [
      { defId: 'devourer-of-selfishness', count: 1 },
      { defId: 'hoarding-fiend-of-greed', count: 1 },
    ],
    xpReward: 3460,
    goldReward: 240,
  },
  {
    title: 'Teamwork',
    flavorText:
      'The Devourer holds you down and the Avatar of Wrath does the hitting. They learned it from watching you.',
    monsters: [
      { defId: 'devourer-of-selfishness', count: 1 },
      { defId: 'avatar-of-wrath', count: 1 },
    ],
    xpReward: 3440,
    goldReward: 242,
  },
];

/** Title + flavor for a non-combat Chapter 11 room (shrine / rest / shop). */
export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

/**
 * Ready-to-wire non-combat flavor for Chapter 11. Shaped to drop straight into the
 * `GODWAKE_CHAPTERS` `ChapterContent` entry in createDelve.ts (shrines / rests /
 * shop / boss + bossDefId), beside the pools, so the wiring re-authors nothing.
 *
 * NOTE: there are no clean gods to pray to in the captor's pocket of Hell — the
 * "shrines" here are the trial-altars themselves, the moments of moral fork where
 * passing the test leaves you steadier; the "rests" are the rare still pockets of
 * the pit, and the calm of the Tear of the Slain God once it is claimed.
 */
export const CHAPTER11_FLAVOR = {
  chapter: 11 as const,
  prefix: 'c11',
  title: 'The Trials of the Pit',
  shrines: [
    {
      title: 'A Trial Passed',
      flavorText:
        'This altar has gone cold: you passed its trial. For once, something down here owes you a favor.',
    },
    {
      title: "Your Father's Tear",
      flavorText:
        "Your father cried once, when he was dying. The tear is still here, and Velnaris can't touch it.",
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'A Cold Corner',
      flavorText:
        "The fire has gone out in this corner and nothing comes here. Even his Voice doesn't reach this far.",
    },
    {
      title: 'Before the Bottom',
      flavorText:
        "The ground doesn't burn here. Sit down. Velnaris will wait: he wants you to see all of it.",
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'A Fiend With Prices',
    flavorText:
      'A small fiend sells what the dead left behind. It works for nobody, which is why nobody has eaten it yet.',
  } as ChapterRoomFlavor,
  bossDefId: 'irenicus',
  boss: {
    title: 'A Face at Last',
    flavorText:
      'Velnaris stands in the middle of his hell with your soul lit up under his skin. "You came back to me," he says. "I\'m almost moved."',
    xpReward: 5400,
    goldReward: 750,
  },
} as const;

/**
 * Ready-to-wire boss intel card for Chapter 11 (the pre-boss BG2 preparatory beat).
 * Integration appends this to `BOSS_INTEL_CARDS` in bossIntel.ts when it wires the
 * chapter; authored here so the wiring re-authors nothing. Typed against the
 * `BossIntelCard` shape but pinned to chapter 11 (the union in bossIntel.ts is
 * widened by the integration lane). `coinCost = 5·11² + 20·11 = 825`.
 */
export const CHAPTER11_BOSS_INTEL: Omit<BossIntelCard, 'chapter'> & { chapter: 11 } = {
  bossDefId: 'irenicus',
  chapter: 11,
  roomTitle: 'Scratched into the Wall',
  roomFlavor:
    'Someone got this far before you and left a warning: "When he starts to talk, don\'t stand there. After half, it isn\'t him any more."',
  weakSpotResolution:
    "He always opens with the same word, the one that paralyzes you, and he needs a whole turn to say it. You'll be ready before he finishes.",
  battlePlanResolution:
    'He spends his first turn on a word that hurts and paralyzes (Wisdom save for half and no paralysis). Then he weakens your blows (Constitution save) and strikes twice at a time. Below half health he becomes the Slayer: three actions a turn, blows that heal him, and 2 less AC.',
  walkPastResolution:
    "You walk past without reading it. Beat him with no help and he'll drop 10% more gold.",
  coinCost: 5 * 11 * 11 + 20 * 11,
};
