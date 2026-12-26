import type { RoomMonster } from '../../types/delve';

/**
 * Chapter 8 · The Ashfall March. Fights by tier, then the text of its quiet rooms and boss.
 * The captions follow the road: the sentries (warmup), the column (early mid), the chaplains
 * and the cold smoke (mid), the broken wall (elite), the marshal (boss).
 * Warmups CR 7, early mid CR 8, mid CR 9, elites CR 10, boss CR 12.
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
    title: 'Still on Guard',
    flavorText:
      'The war ended a hundred years ago and this soldier is still at his post. He asks you for the password.',
    monsters: [{ defId: 'ember-conscript', count: 1 }],
    xpReward: 880,
    goldReward: 72,
  },
  {
    title: 'War Dog',
    flavorText:
      'A dog made of cinders circles you on the open ash. It was trained to bring deserters back.',
    monsters: [{ defId: 'cinderwake-hound', count: 1 }],
    xpReward: 880,
    goldReward: 74,
  },
  {
    title: 'Shield to Shield',
    flavorText:
      'Two dead soldiers lock shields across the road. Their orders say nobody passes. New ones never came.',
    monsters: [{ defId: 'ember-conscript', count: 2, displayPrefix: 'Conscript' }],
    xpReward: 900,
    goldReward: 70,
  },
  {
    title: 'Dog and Handler',
    flavorText:
      "The dog drives you across the ash, straight at its handler. They've clearly done this before.",
    monsters: [
      { defId: 'cinderwake-hound', count: 1 },
      { defId: 'ember-conscript', count: 1 },
    ],
    xpReward: 910,
    goldReward: 76,
  },
  {
    title: 'The Pack',
    flavorText:
      "Two cinder hounds run wide on either side of you. They don't bark. You only hear the ash crunching.",
    monsters: [{ defId: 'cinderwake-hound', count: 2, displayPrefix: 'Hound' }],
    xpReward: 900,
    goldReward: 72,
  },
  {
    title: 'Front Rank',
    flavorText:
      "Three soldiers are still charging an enemy that went home a century ago. You're standing where the enemy was.",
    monsters: [{ defId: 'ember-conscript', count: 3, displayPrefix: 'Conscript' }],
    xpReward: 920,
    goldReward: 68,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'Melted In',
    flavorText:
      'The fire melted this legionary into his own armor. He walks slowly and fills the whole road.',
    monsters: [{ defId: 'slagbound-legionary', count: 1 }],
    xpReward: 1300,
    goldReward: 98,
  },
  {
    title: 'Here Comes the Smoke',
    flavorText:
      'The herald carries smoke the way others carry a flag. It gets to you before he does.',
    monsters: [{ defId: 'ashchoke-herald', count: 1 }],
    xpReward: 1320,
    goldReward: 104,
  },
  {
    title: 'The New Recruit',
    flavorText:
      'One legionary made of iron, and one recruit who looks up to him. The recruit wants to go first.',
    monsters: [
      { defId: 'slagbound-legionary', count: 1 },
      { defId: 'ember-conscript', count: 1 },
    ],
    xpReward: 1360,
    goldReward: 108,
  },
  {
    title: 'Dog in the Smoke',
    flavorText:
      "There's a dog somewhere in the herald's smoke. You'll know where it is by the burns.",
    monsters: [
      { defId: 'ashchoke-herald', count: 1 },
      { defId: 'cinderwake-hound', count: 1 },
    ],
    xpReward: 1380,
    goldReward: 110,
  },
  {
    title: 'Roll Call',
    flavorText:
      'The herald reads out the names of the dead, and two soldiers answer. The next name is yours.',
    monsters: [
      { defId: 'ashchoke-herald', count: 1 },
      { defId: 'ember-conscript', count: 2, displayPrefix: 'Conscript' },
    ],
    xpReward: 1400,
    goldReward: 106,
  },
  {
    title: 'Fetch',
    flavorText:
      "The legionary waits in the middle of the road. He doesn't need to move, because the dog will bring you to him.",
    monsters: [
      { defId: 'slagbound-legionary', count: 1 },
      { defId: 'cinderwake-hound', count: 1 },
    ],
    xpReward: 1400,
    goldReward: 108,
  },
  {
    title: 'The Narrow Road',
    flavorText:
      "Two legionaries stand shoulder to shoulder where the road is narrowest. They haven't slept in a hundred years.",
    monsters: [{ defId: 'slagbound-legionary', count: 2, displayPrefix: 'Legionary' }],
    xpReward: 1420,
    goldReward: 112,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'Cold Smoke',
    flavorText:
      'This smoke is cold and it has hands. It heals itself with whatever it takes from you.',
    monsters: [{ defId: 'gravesmoke-revenant', count: 1 }],
    xpReward: 1620,
    goldReward: 122,
  },
  {
    title: 'Last Rites',
    flavorText:
      "A chaplain is giving last rites to the whole field, one body at a time. He doesn't mind that you're still breathing.",
    monsters: [{ defId: 'pyre-chaplain', count: 1 }],
    xpReward: 1640,
    goldReward: 126,
  },
  {
    title: 'Arm in Arm',
    flavorText:
      'A soldier marches arm in arm with a cloud of smoke. With each step the smoke looks more like him.',
    monsters: [
      { defId: 'gravesmoke-revenant', count: 1 },
      { defId: 'ember-conscript', count: 1 },
    ],
    xpReward: 1660,
    goldReward: 128,
  },
  {
    title: 'Hot Iron',
    flavorText:
      "The chaplain blows on the legionary's coals whenever they dim. Put out the chaplain first.",
    monsters: [
      { defId: 'pyre-chaplain', count: 1 },
      { defId: 'slagbound-legionary', count: 1 },
    ],
    xpReward: 1700,
    goldReward: 134,
  },
  {
    title: 'Smoke and Prayer',
    flavorText:
      "The herald raises the smoke and the chaplain prays inside it. You can hear them both. You can't see either.",
    monsters: [
      { defId: 'pyre-chaplain', count: 1 },
      { defId: 'ashchoke-herald', count: 1 },
    ],
    xpReward: 1700,
    goldReward: 132,
  },
  {
    title: 'Out of Breath',
    flavorText:
      "The dog will chase you until you can't run. The cold smoke behind it is waiting for exactly that.",
    monsters: [
      { defId: 'gravesmoke-revenant', count: 1 },
      { defId: 'cinderwake-hound', count: 1 },
    ],
    xpReward: 1700,
    goldReward: 130,
  },
  {
    title: 'Two Kinds of Smoke',
    flavorText: "The herald's smoke stings your eyes. The other smoke puts its arms around you.",
    monsters: [
      { defId: 'ashchoke-herald', count: 1 },
      { defId: 'gravesmoke-revenant', count: 1 },
    ],
    xpReward: 1720,
    goldReward: 134,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Slag-Colossus',
    flavorText:
      'A whole company melted into one giant. You can still see the faces, and now and then one climbs out to fight.',
    monsters: [{ defId: 'slag-colossus', count: 1 }],
    xpReward: 2300,
    goldReward: 172,
  },
  {
    title: 'Volunteer',
    flavorText:
      'One soldier has already climbed out of the giant and is standing at attention. There are plenty more inside.',
    monsters: [
      { defId: 'slag-colossus', count: 1 },
      { defId: 'ember-conscript', count: 1 },
    ],
    xpReward: 2360,
    goldReward: 180,
  },
  {
    title: 'Look Up',
    flavorText:
      "The herald covers the road in smoke. Somewhere above it there's a fist the size of a cart.",
    monsters: [
      { defId: 'slag-colossus', count: 1 },
      { defId: 'ashchoke-herald', count: 1 },
    ],
    xpReward: 2400,
    goldReward: 186,
  },
  {
    title: 'Feeding the Giant',
    flavorText:
      "The chaplain shovels coal into the giant's chest, and the cracks close up. Get to the shovel first.",
    monsters: [
      { defId: 'slag-colossus', count: 1 },
      { defId: 'pyre-chaplain', count: 1 },
    ],
    xpReward: 2440,
    goldReward: 190,
  },
  {
    title: "Nobody's Wall",
    flavorText:
      'Three soldiers are defending a wall nobody wants. The chaplain keeps the other two on their feet, so start with him.',
    monsters: [
      { defId: 'pyre-chaplain', count: 1 },
      { defId: 'slagbound-legionary', count: 1 },
      { defId: 'ember-conscript', count: 1 },
    ],
    xpReward: 2420,
    goldReward: 184,
  },
  {
    title: 'Hot and Cold',
    flavorText:
      "The giant is red hot and the smoke is freezing. Back away from one and you're in the arms of the other.",
    monsters: [
      { defId: 'slag-colossus', count: 1 },
      { defId: 'gravesmoke-revenant', count: 1 },
    ],
    xpReward: 2460,
    goldReward: 190,
  },
];

export interface ChapterRoomFlavor {
  title: string;
  flavorText: string;
}

export const CHAPTER8_FLAVOR = {
  chapter: 8 as const,
  prefix: 'c8',
  title: 'The Ashfall March',
  shrines: [
    {
      title: 'Pile of Helmets',
      flavorText:
        'Someone stacked helmets over a grave, back when there was still time for graves. The candles are newer.',
    },
    {
      title: 'The Cold Forge',
      flavorText:
        "The army's forge went cold a century ago. The saint over the anvil still keeps the dead away.",
    },
  ] as ChapterRoomFlavor[],
  rests: [
    {
      title: 'The Overturned Wagon',
      flavorText:
        "Somebody left a tent behind this wagon, out of the ash. You could sleep here if you don't count the graves.",
    },
    {
      title: 'The Quiet Camp',
      flavorText:
        "The fire jumped over this camp. The men here died in their sleep and never got up. They won't mind company.",
    },
  ] as ChapterRoomFlavor[],
  shop: {
    title: 'Army Surplus',
    flavorText:
      "He's been stripping the dead on this field for years. He says the good boots go fast.",
  } as ChapterRoomFlavor,
  bossDefId: 'ashen-marshal',
  boss: {
    title: 'The Last Order',
    flavorText:
      "Nobody ever told Marshal Dravok to stop. He has a dead army lined up behind him. He's decided the enemy is you.",
    xpReward: 3100,
    goldReward: 440,
  },
} as const;
