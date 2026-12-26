import type { RoomMonster } from '../../types/delve';

/**
 * The Godwake / Chapter 5 encounter pools. The endgame chapter beyond the
 * Deepdark: past Zhal Vasha the soul breaks through to the power behind the
 * death-and-rebirth cycle it has been caught in — a fallen god of dawns that
 * could not let anything, itself least of all, stay ended.
 *
 * Mirrors chapter4Pools — pooled compositions for each combat slot. This is the
 * hardest band in the game: warmups draw CR 3-4, early-mid CR 4-5, mid CR 5-6,
 * elites CR 6-7, with the fixed boss (Aurelach, the Hollow Dawn, CR 8) wired in
 * separately. Rewards scale roughly +45% over Ch4 to match the tier.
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
    title: 'One Like You',
    flavorText:
      "Somebody else who keeps waking up is standing in the road. She's died more times than you have, and she wants your warmth.",
    monsters: [{ defId: 'reborn-husk', count: 1 }],
    xpReward: 420,
    goldReward: 40,
  },
  {
    title: 'The Slow Walkers',
    flavorText:
      "Two reborn husks come up the road with light showing through their stitches. They've died so often they've stopped hurrying.",
    monsters: [{ defId: 'reborn-husk', count: 2, displayPrefix: 'Husk' }],
    xpReward: 430,
    goldReward: 36,
  },
  {
    title: 'The First Singer',
    flavorText:
      'A burnt angel kneels in the road and sings you a lullaby. It would be very easy to lie down.',
    monsters: [{ defId: 'ashen-chorister', count: 1 }],
    xpReward: 460,
    goldReward: 44,
  },
  {
    title: 'The Duet',
    flavorText:
      'A burnt angel hits a high note, and the dead man at her feet sits up. He knows the chorus.',
    monsters: [
      { defId: 'ashen-chorister', count: 1 },
      { defId: 'reborn-husk', count: 1 },
    ],
    xpReward: 470,
    goldReward: 42,
  },
  {
    title: 'The Gatekeepers',
    flavorText:
      "Two husks have guarded this gate through a thousand deaths. They've forgotten why. They still won't let you through.",
    monsters: [{ defId: 'reborn-husk', count: 2, displayPrefix: 'Husk' }],
    xpReward: 410,
    goldReward: 34,
  },
  {
    title: 'The Empty Chapel',
    flavorText:
      "There's one singer left in this choir. She's been doing all the parts for centuries, and she'd like you to join in.",
    monsters: [{ defId: 'ashen-chorister', count: 1 }],
    xpReward: 450,
    goldReward: 46,
  },
  {
    title: 'The Faceless Angel',
    flavorText:
      "An angel in blackened armor is standing guard, sword drawn. There's no face inside the helmet.",
    monsters: [{ defId: 'hollow-seraph', count: 1 }],
    xpReward: 540,
    goldReward: 50,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'The Same Drill',
    flavorText:
      "This angel has practiced the same four sword strokes for a thousand years. You're standing where the fourth one lands.",
    monsters: [{ defId: 'hollow-seraph', count: 1 }],
    xpReward: 760,
    goldReward: 64,
  },
  {
    title: 'The Shepherd',
    flavorText:
      "A hooded shepherd walks the dead back to life with a crook of bone. One is already up. Now he's looking at you.",
    monsters: [
      { defId: 'cycle-shepherd', count: 1 },
      { defId: 'reborn-husk', count: 1 },
    ],
    xpReward: 820,
    goldReward: 70,
  },
  {
    title: 'The Kneeling Man',
    flavorText:
      'This man has been killed a hundred times, and he always goes back to his prayers. He asks you, politely, to try.',
    monsters: [{ defId: 'deathless-penitent', count: 1 }],
    xpReward: 780,
    goldReward: 66,
  },
  {
    title: 'The Pool',
    flavorText:
      "There's a pool of glowing blood on the floor. The god lost it long ago. Now it crawls toward anything warm.",
    monsters: [{ defId: 'godsblood-welter', count: 1 }],
    xpReward: 800,
    goldReward: 60,
  },
  {
    title: 'Song and Sword',
    flavorText:
      "The burnt angel's song scares you stiff, and the one with the sword does the rest. They've had the same act for centuries.",
    monsters: [
      { defId: 'ashen-chorister', count: 1 },
      { defId: 'hollow-seraph', count: 1 },
    ],
    xpReward: 880,
    goldReward: 72,
  },
  {
    title: 'The Open Graves',
    flavorText:
      "The shepherd is opening these graves one at a time. He'll keep going for as long as he's standing.",
    monsters: [{ defId: 'cycle-shepherd', count: 1 }],
    xpReward: 800,
    goldReward: 68,
  },
  {
    title: 'The Guarded Door',
    flavorText:
      "An angel and a dead man guard a door that goes nowhere. You're their first visitor in centuries.",
    monsters: [
      { defId: 'hollow-seraph', count: 1 },
      { defId: 'reborn-husk', count: 1 },
    ],
    xpReward: 840,
    goldReward: 62,
  },
  {
    title: 'The Red Chapel',
    flavorText:
      'The chapel floor is covered in living blood. The burnt angel at the altar is singing it toward you.',
    monsters: [
      { defId: 'godsblood-welter', count: 1 },
      { defId: 'ashen-chorister', count: 1 },
    ],
    xpReward: 880,
    goldReward: 64,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Short Sermon',
    flavorText:
      'The apostle puts a finger to its lips. "Hush," it says. "The sermon is short." Your feet won\'t move.',
    monsters: [{ defId: 'apostle-of-stillness', count: 1 }],
    xpReward: 1040,
    goldReward: 90,
  },
  {
    title: 'The Fallen Star',
    flavorText:
      "A star fell here and went bad. All that's left is a ring of teeth with light inside.",
    monsters: [{ defId: 'starflensed-mawn', count: 1 }],
    xpReward: 1080,
    goldReward: 86,
  },
  {
    title: 'The Twin Angels',
    flavorText:
      "Two angels guard the arch and swing their swords in perfect time. There's a gap between them, for about a second.",
    monsters: [{ defId: 'hollow-seraph', count: 2, displayPrefix: 'Seraph' }],
    xpReward: 1020,
    goldReward: 80,
  },
  {
    title: 'Win It Twice',
    flavorText:
      "The shepherd raises the dead, and the man on his knees won't stay dead. Plan on winning this one twice.",
    monsters: [
      { defId: 'cycle-shepherd', count: 1 },
      { defId: 'deathless-penitent', count: 1 },
    ],
    xpReward: 1100,
    goldReward: 88,
  },
  {
    title: 'Morning Service',
    flavorText:
      'A burnt angel sings while an apostle preaches. The song makes you shake. The sermon stops you where you stand.',
    monsters: [
      { defId: 'apostle-of-stillness', count: 1 },
      { defId: 'ashen-chorister', count: 1 },
    ],
    xpReward: 1120,
    goldReward: 92,
  },
  {
    title: 'The Follower',
    flavorText:
      'A fallen star full of teeth drags itself across the hall. A dead man walks behind it, in case it leaves him anything.',
    monsters: [
      { defId: 'starflensed-mawn', count: 1 },
      { defId: 'reborn-husk', count: 1 },
    ],
    xpReward: 1080,
    goldReward: 82,
  },
  {
    title: 'The Far Bank',
    flavorText:
      'You have to wade through living blood to cross. An angel with a sword is waiting on the far side. It has all day.',
    monsters: [
      { defId: 'godsblood-welter', count: 1 },
      { defId: 'hollow-seraph', count: 1 },
    ],
    xpReward: 1100,
    goldReward: 84,
  },
  {
    title: 'The Queue',
    flavorText:
      "A man who can't die is praying in the doorway. The shepherd stands behind him, with the dead waiting their turn.",
    monsters: [
      { defId: 'deathless-penitent', count: 1 },
      { defId: 'cycle-shepherd', count: 1 },
    ],
    xpReward: 1100,
    goldReward: 86,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Last General',
    flavorText:
      "The god's last general lost the war and stayed at his post. He salutes you before he draws his sword.",
    monsters: [{ defId: 'fallen-archon', count: 1 }],
    xpReward: 1480,
    goldReward: 110,
  },
  {
    title: 'The Inner Door',
    flavorText:
      'The apostle holds you still, and the angel swings twice. Nobody has ever touched the door behind them.',
    monsters: [
      { defId: 'apostle-of-stillness', count: 1 },
      { defId: 'hollow-seraph', count: 1 },
    ],
    xpReward: 1500,
    goldReward: 114,
  },
  {
    title: 'Feeding the Star',
    flavorText:
      'The shepherd wakes the dead and feeds them to the fallen star. Today the star wants something fresh.',
    monsters: [
      { defId: 'starflensed-mawn', count: 1 },
      { defId: 'cycle-shepherd', count: 1 },
    ],
    xpReward: 1500,
    goldReward: 108,
  },
  {
    title: 'The Last Soldier',
    flavorText:
      "The god's army is down to one general and one dead soldier. The general gives the order to charge.",
    monsters: [
      { defId: 'fallen-archon', count: 1 },
      { defId: 'reborn-husk', count: 1 },
    ],
    xpReward: 1500,
    goldReward: 112,
  },
  {
    title: 'The Dark Sermon',
    flavorText:
      'The apostle tells you not to move, and then the light goes out. You can hear teeth.',
    monsters: [
      { defId: 'apostle-of-stillness', count: 1 },
      { defId: 'starflensed-mawn', count: 1 },
    ],
    xpReward: 1540,
    goldReward: 116,
  },
  {
    title: 'The Army Hymn',
    flavorText:
      "A burnt angel sings the army's old hymn to its last general. He hums along and lifts a sword longer than you are.",
    monsters: [
      { defId: 'fallen-archon', count: 1 },
      { defId: 'ashen-chorister', count: 1 },
    ],
    xpReward: 1500,
    goldReward: 110,
  },
  {
    title: 'The Volunteer',
    flavorText:
      "A man who can't die feeds himself to the fallen star every morning. It's always morning here.",
    monsters: [
      { defId: 'starflensed-mawn', count: 1 },
      { defId: 'deathless-penitent', count: 1 },
    ],
    xpReward: 1500,
    goldReward: 106,
  },
  {
    title: 'The Dry Stone',
    flavorText:
      "The floor is covered in living blood. The apostle is standing on the only dry stone, and it won't share.",
    monsters: [
      { defId: 'apostle-of-stillness', count: 1 },
      { defId: 'godsblood-welter', count: 1 },
    ],
    xpReward: 1520,
    goldReward: 112,
  },
];
