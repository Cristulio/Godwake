import type { RoomMonster } from '../../types/delve';

/**
 * Chapter 6 · The Wheel. Fights by tier, then the text of its quiet rooms and boss.
 * The captions follow the climb inward: the queue on the rim (warmup), the Loom's
 * workers (early mid), your own deaths (mid), the axle (elite), the hub (boss).
 * Warmups CR 6, early mid and mid CR 7-8, elites CR 9, boss CR 10.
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
    title: 'Back of the Line',
    flavorText:
      'The dead queue here to be born again. This penitent saw you skip ahead and wants you back in your place.',
    monsters: [{ defId: 'threadbare-penitent', count: 1 }],
    xpReward: 680,
    goldReward: 56,
  },
  {
    title: 'Your Old Face',
    flavorText:
      "A revenant comes up the rim wearing your face from three lives ago. It wants that life back. You're using it.",
    monsters: [{ defId: 'cycle-revenant', count: 1 }],
    xpReward: 700,
    goldReward: 60,
  },
  {
    title: 'The Groove',
    flavorText:
      "Two penitents have walked this lap so many times that their feet have worn a groove in the stone. You're standing in it.",
    monsters: [{ defId: 'threadbare-penitent', count: 2, displayPrefix: 'Penitent' }],
    xpReward: 720,
    goldReward: 58,
  },
  {
    title: 'A Friendly Wave',
    flavorText:
      'Someone you used to be waves hello. The penitent behind them is already coming around the side.',
    monsters: [
      { defId: 'cycle-revenant', count: 1 },
      { defId: 'threadbare-penitent', count: 1 },
    ],
    xpReward: 700,
    goldReward: 62,
  },
  {
    title: 'Second Opinion',
    flavorText:
      'Two of your past lives meet you on the rim and compare notes. They agree the new one is the worst so far.',
    monsters: [{ defId: 'cycle-revenant', count: 2, displayPrefix: 'Revenant' }],
    xpReward: 700,
    goldReward: 60,
  },
  {
    title: 'The Line Breaks',
    flavorText:
      "The queue has fallen apart. Three penitents are rushing for the front, and you're in the way.",
    monsters: [{ defId: 'threadbare-penitent', count: 3, displayPrefix: 'Penitent' }],
    xpReward: 720,
    goldReward: 54,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'Your Thread',
    flavorText:
      'A fate-spinner sorts threads, one for each life. It finds yours, counts the knots, and starts to pull.',
    monsters: [{ defId: 'fate-spinner', count: 1 }],
    xpReward: 1000,
    goldReward: 74,
  },
  {
    title: 'Tied Down',
    flavorText:
      'The spinner throws its thread around your legs. After that, the penitent only has to walk over.',
    monsters: [
      { defId: 'fate-spinner', count: 1 },
      { defId: 'threadbare-penitent', count: 1 },
    ],
    xpReward: 1060,
    goldReward: 80,
  },
  {
    title: 'Stitched Up',
    flavorText:
      'A loom-apostle is patching a worn-out penitent. Whatever you cut open, it will sew shut again.',
    monsters: [
      { defId: 'loom-apostle', count: 1 },
      { defId: 'threadbare-penitent', count: 1 },
    ],
    xpReward: 1080,
    goldReward: 82,
  },
  {
    title: 'Short Lives',
    flavorText: "Two of your lives ended on their first day. They're still cold. You're warm.",
    monsters: [{ defId: 'cycle-revenant', count: 2, displayPrefix: 'Revenant' }],
    xpReward: 980,
    goldReward: 76,
  },
  {
    title: 'On a Leash',
    flavorText:
      'A spinner has your thread wound around its fist like a leash. Someone you used to be walks beside it.',
    monsters: [
      { defId: 'fate-spinner', count: 1 },
      { defId: 'cycle-revenant', count: 1 },
    ],
    xpReward: 1080,
    goldReward: 84,
  },
  {
    title: 'A Hundred Stitches',
    flavorText:
      "This loom-apostle has mended one of your old selves a hundred times. It's proud of the work and has no plans to stop.",
    monsters: [
      { defId: 'loom-apostle', count: 1 },
      { defId: 'cycle-revenant', count: 1 },
    ],
    xpReward: 1100,
    goldReward: 86,
  },
  {
    title: 'Strings',
    flavorText:
      'Two penitents move on strings. The spinner holding the other ends has a third string ready for you.',
    monsters: [
      { defId: 'fate-spinner', count: 1 },
      { defId: 'threadbare-penitent', count: 2, displayPrefix: 'Penitent' },
    ],
    xpReward: 1100,
    goldReward: 80,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'Every Death at Once',
    flavorText:
      "You remember all of your deaths in the same second. The echo that brought them walks closer while you can't move.",
    monsters: [{ defId: 'karmic-echo', count: 1 }],
    xpReward: 1240,
    goldReward: 96,
  },
  {
    title: 'It Got Out',
    flavorText:
      'This soul got off the wheel, the way you mean to. It came apart doing it, and now it hates anything still in one piece.',
    monsters: [{ defId: 'the-unwound', count: 1 }],
    xpReward: 1280,
    goldReward: 100,
  },
  {
    title: 'Old Funerals',
    flavorText:
      "The echo fills your head with your own funerals. The penitent would rather you didn't look up.",
    monsters: [
      { defId: 'karmic-echo', count: 1 },
      { defId: 'threadbare-penitent', count: 1 },
    ],
    xpReward: 1280,
    goldReward: 98,
  },
  {
    title: 'Loose Ends',
    flavorText:
      'A revenant leads something shapeless along the rim by the hand. When it sees you, it lets go.',
    monsters: [
      { defId: 'the-unwound', count: 1 },
      { defId: 'cycle-revenant', count: 1 },
    ],
    xpReward: 1320,
    goldReward: 104,
  },
  {
    title: 'The Night Shift',
    flavorText:
      'A spinner and an apostle are working on the same cloth. One ties, the other patches, and the hole is you.',
    monsters: [
      { defId: 'fate-spinner', count: 1 },
      { defId: 'loom-apostle', count: 1 },
    ],
    xpReward: 1320,
    goldReward: 102,
  },
  {
    title: 'Last Time',
    flavorText:
      'The echo shows you how you died last time. The spinner ties you down so you can watch it again.',
    monsters: [
      { defId: 'karmic-echo', count: 1 },
      { defId: 'fate-spinner', count: 1 },
    ],
    xpReward: 1340,
    goldReward: 106,
  },
  {
    title: 'Hopeless Case',
    flavorText:
      'A loom-apostle is trying to sew a ruined soul back into a person. It cries while it works.',
    monsters: [
      { defId: 'the-unwound', count: 1 },
      { defId: 'loom-apostle', count: 1 },
    ],
    xpReward: 1340,
    goldReward: 104,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Axle-Warden',
    flavorText:
      'The warden pushes the great wheel around by hand. One at a time, penitents step off it and come for you.',
    monsters: [{ defId: 'axle-warden', count: 1 }],
    xpReward: 1760,
    goldReward: 132,
  },
  {
    title: 'First One Off',
    flavorText:
      'The warden stops the wheel so a penitent can climb down. Then it picks up its maul, because there are more to come.',
    monsters: [
      { defId: 'axle-warden', count: 1 },
      { defId: 'threadbare-penitent', count: 1 },
    ],
    xpReward: 1820,
    goldReward: 140,
  },
  {
    title: 'Hold Still',
    flavorText:
      'The spinner wants you tied to the rim. The warden already has its maul raised over the spot.',
    monsters: [
      { defId: 'axle-warden', count: 1 },
      { defId: 'fate-spinner', count: 1 },
    ],
    xpReward: 1860,
    goldReward: 146,
  },
  {
    title: 'Two That Got Out',
    flavorText:
      'Two souls escaped the wheel and fell to pieces. Hurt one badly and it stops holding back.',
    monsters: [{ defId: 'the-unwound', count: 2, displayPrefix: 'The Unwound' }],
    xpReward: 1840,
    goldReward: 138,
  },
  {
    title: 'Before and After',
    flavorText:
      "The echo shows you every life behind you. The ruined soul beside it is what's ahead if you slip.",
    monsters: [
      { defId: 'karmic-echo', count: 1 },
      { defId: 'the-unwound', count: 1 },
    ],
    xpReward: 1880,
    goldReward: 148,
  },
  {
    title: 'Maintenance',
    flavorText:
      'The warden moves the wheel, and the apostle keeps the warden running. Kill the mechanic first.',
    monsters: [
      { defId: 'axle-warden', count: 1 },
      { defId: 'loom-apostle', count: 1 },
    ],
    xpReward: 1880,
    goldReward: 150,
  },
];

export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

export const CHAPTER6_FLAVOR = {
  chapter: 6 as const,
  prefix: 'c6',
  title: 'The Wheel',
  shrines: [
    {
      title: 'A Crack of Light',
      flavorText:
        'Warm light comes up through a crack in the wheel. Somebody has set candles around it.',
    },
    {
      title: 'The Still Point',
      flavorText:
        'One spot on the wheel never turns. Somebody built an altar there. The dead go around it.',
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'Behind the Axle',
      flavorText:
        "The dead never come around behind the axle. There's time to sleep, or to sharpen something.",
    },
    {
      title: 'Slack Thread',
      flavorText:
        "Cut thread has piled up here, as soft as a blanket. Whoever it belonged to won't need it.",
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'Lost Property',
    flavorText:
      'He used to mend souls for the Loom. Now he sells what they drop. He counts your coins twice.',
  } as ChapterRoomFlavor,
  bossDefId: 'the-unmade',
  boss: {
    title: 'The Still Center',
    flavorText:
      "The Unmade stands at the hub and turns the wheel with one hand. It's been expecting you, in one body or another.",
    xpReward: 2400,
    goldReward: 320,
  },
} as const;
