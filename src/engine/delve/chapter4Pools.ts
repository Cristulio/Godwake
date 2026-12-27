import type { RoomMonster } from '../../types/delve';

/**
 * Zhal Vasha / Chapter 4 encounter pools. Mirrors chapter3Pools — pooled
 * compositions for each combat slot in the Zhal Vasha side-delve. Rewards
 * scale roughly +50% over Ch3 to match the tougher CR band (warmups CR 2-3,
 * elites CR 4-5, boss CR 6).
 *
 * Slot ordering (8-room side-delve):
 *   warmup (R1) → shrine (R2) → early-mid (R3) → rest (R4) → mid (R5) →
 *   shrine (R6) → elite (R7) → Matron Mother (R8, fixed).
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
    title: 'The Lookout',
    flavorText:
      "A drow sentry is aiming a crossbow at you from a ledge. He hasn't fired yet. He's trying to work out which house you serve.",
    monsters: [{ defId: 'drow-crossbowman', count: 1 }],
    xpReward: 300,
    goldReward: 30,
  },
  {
    title: 'The Polite Guard',
    flavorText:
      "A drow guard steps out, bows and wishes you a quick death. Down here that's good manners.",
    monsters: [{ defId: 'drow-warrior', count: 1 }],
    xpReward: 310,
    goldReward: 34,
  },
  {
    title: 'The Moving Web',
    flavorText:
      'The web on the floor is moving. Two driderlings crawl out of the cracks, spiders the size of dogs.',
    monsters: [{ defId: 'driderling', count: 2, displayPrefix: 'Driderling' }],
    xpReward: 320,
    goldReward: 22,
  },
  {
    title: 'First Hunt',
    flavorText:
      "Two young driderlings are out on their first hunt. So far they've only caught rats.",
    monsters: [{ defId: 'driderling', count: 2, displayPrefix: 'Driderling' }],
    xpReward: 290,
    goldReward: 20,
  },
  {
    title: 'The Corner',
    flavorText:
      "A crossbowman has been aiming at this corner since breakfast. You're the first person to come around it.",
    monsters: [{ defId: 'drow-crossbowman', count: 1 }],
    xpReward: 290,
    goldReward: 28,
  },
  {
    title: 'The Hunting Pair',
    flavorText:
      'This crossbowman hunts with a driderling. He shoots, and it brings back the pieces.',
    monsters: [
      { defId: 'drow-crossbowman', count: 1 },
      { defId: 'driderling', count: 1 },
    ],
    xpReward: 330,
    goldReward: 32,
  },
  {
    title: 'The Low Ceiling',
    flavorText:
      'You look up too late. A spider as big as a wolf drops from the ceiling, and your legs are already stuck.',
    monsters: [{ defId: 'cavern-hunting-spider', count: 1 }],
    xpReward: 340,
    goldReward: 22,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'The House Patrol',
    flavorText:
      "Two drow guards are walking their house's street. One asks for your pass. The other is already aiming.",
    monsters: [
      { defId: 'drow-warrior', count: 1 },
      { defId: 'drow-crossbowman', count: 1 },
    ],
    xpReward: 560,
    goldReward: 44,
  },
  {
    title: 'The Nursery',
    flavorText:
      'The cave is full of silk and empty eggs. Two driderlings are still at home, and nobody has fed them.',
    monsters: [{ defId: 'driderling', count: 2, displayPrefix: 'Driderling' }],
    xpReward: 460,
    goldReward: 26,
  },
  {
    title: 'The Bet',
    flavorText:
      'Two crossbowmen have a bet on who hits you first. They wave you closer, to keep it fair.',
    monsters: [{ defId: 'drow-crossbowman', count: 2, displayPrefix: 'Crossbowman' }],
    xpReward: 580,
    goldReward: 46,
  },
  {
    title: 'The Trainer',
    flavorText: 'A drow guard has trained a driderling to attack when he whistles. He whistles.',
    monsters: [
      { defId: 'drow-warrior', count: 1 },
      { defId: 'driderling', count: 1 },
    ],
    xpReward: 520,
    goldReward: 36,
  },
  {
    title: 'The Borrowed Guard',
    flavorText:
      "This guard's sword follows you, but his eyes don't. The thing with tentacles behind him is doing his thinking.",
    monsters: [
      { defId: 'mind-flayer-fragment', count: 1 },
      { defId: 'drow-warrior', count: 1 },
    ],
    xpReward: 620,
    goldReward: 48,
  },
  {
    title: 'The Slave Arch',
    flavorText:
      'Two drow guards cross their swords in front of the arch. Slaves come in this way. Nobody goes out.',
    monsters: [{ defId: 'drow-warrior', count: 2, displayPrefix: 'Warrior' }],
    xpReward: 580,
    goldReward: 40,
  },
  {
    title: 'The Larder',
    flavorText:
      'Everything in this cave is hanging up in silk. A big spider does the wrapping, and a driderling does the eating.',
    monsters: [
      { defId: 'cavern-hunting-spider', count: 1 },
      { defId: 'driderling', count: 1 },
    ],
    xpReward: 580,
    goldReward: 30,
  },
  {
    title: 'The Bodyguard',
    flavorText:
      'A priestess of Arachne, the spider goddess, walks behind her bodyguard. When you cut him, she closes the wound.',
    monsters: [
      { defId: 'drow-war-priestess', count: 1 },
      { defId: 'drow-warrior', count: 1 },
    ],
    xpReward: 600,
    goldReward: 44,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Failed Priestess',
    flavorText:
      "This drider was a priestess until she failed Arachne's test. The goddess gave her eight legs, and she's still angry about it.",
    monsters: [{ defId: 'drider', count: 1 }],
    xpReward: 680,
    goldReward: 52,
  },
  {
    title: 'The Quiet Visitor',
    flavorText:
      'A young mindrender has wandered up from the deep caves. It asks who you are without opening its mouth.',
    monsters: [{ defId: 'mind-flayer-fragment', count: 1 }],
    xpReward: 720,
    goldReward: 60,
  },
  {
    title: 'The Replacements',
    flavorText:
      'The last patrol on this road never came back. This guard and his driderling are the replacements, and they blame you.',
    monsters: [
      { defId: 'drow-warrior', count: 1 },
      { defId: 'driderling', count: 1 },
    ],
    xpReward: 600,
    goldReward: 42,
  },
  {
    title: 'The Hunting Lesson',
    flavorText:
      'A drider is teaching her young one to hunt. She pushes it toward you and stays close, in case you win.',
    monsters: [
      { defId: 'drider', count: 1 },
      { defId: 'driderling', count: 1 },
    ],
    xpReward: 660,
    goldReward: 42,
  },
  {
    title: 'The Long Gallery',
    flavorText:
      "The gallery is long and straight, with nowhere to hide. There's a crossbowman at each end.",
    monsters: [{ defId: 'drow-crossbowman', count: 2, displayPrefix: 'Crossbowman' }],
    xpReward: 720,
    goldReward: 54,
  },
  {
    title: 'The Waiting Room',
    flavorText:
      'A guard asks you to wait here for the Matron. The web in the corner belongs to the drider who eats the visitors.',
    monsters: [
      { defId: 'drider', count: 1 },
      { defId: 'drow-warrior', count: 1 },
    ],
    xpReward: 760,
    goldReward: 56,
  },
  {
    title: 'The Temple Road',
    flavorText:
      'A priestess and her crossbowman are blocking the road to the temple. He shoots, and she keeps him on his feet.',
    monsters: [
      { defId: 'drow-war-priestess', count: 1 },
      { defId: 'drow-crossbowman', count: 1 },
    ],
    xpReward: 700,
    goldReward: 50,
  },
  {
    title: 'The Sticky Floor',
    flavorText:
      'A big spider glues your feet to the floor. A drow guard walks over to finish the job. He takes his time.',
    monsters: [
      { defId: 'cavern-hunting-spider', count: 1 },
      { defId: 'drow-warrior', count: 1 },
    ],
    xpReward: 720,
    goldReward: 48,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Temple Steps',
    flavorText:
      "A crossbowman stands alone on the temple steps. He's the bait, and nobody has told him about the drider overhead.",
    monsters: [
      { defId: 'drider', count: 1 },
      { defId: 'drow-crossbowman', count: 1 },
    ],
    xpReward: 960,
    goldReward: 70,
  },
  {
    title: 'The Puppet',
    flavorText:
      'A mindrender is steering a drow warrior by the mind. The warrior mouths the word "please" and lifts his sword.',
    monsters: [
      { defId: 'mind-flayer-fragment', count: 1 },
      { defId: 'drow-warrior', count: 1 },
    ],
    xpReward: 1000,
    goldReward: 74,
  },
  {
    title: 'The Silver Leash',
    flavorText:
      "The temple guard has a drider on a silver leash. The leash isn't tied to anything, and they both know it.",
    monsters: [
      { defId: 'drow-warrior', count: 1 },
      { defId: 'drider', count: 1 },
    ],
    xpReward: 920,
    goldReward: 64,
  },
  {
    title: 'The Crossfire',
    flavorText:
      'There are old bolts in the walls and old webs overhead. The crossbowman and the drider who left them are still here.',
    monsters: [
      { defId: 'drider', count: 1 },
      { defId: 'drow-crossbowman', count: 1 },
    ],
    xpReward: 940,
    goldReward: 68,
  },
  {
    title: 'The Experiment',
    flavorText:
      'A mindrender is teaching a driderling to talk. So far it knows one word, and the word is "food."',
    monsters: [
      { defId: 'mind-flayer-fragment', count: 1 },
      { defId: 'driderling', count: 1 },
    ],
    xpReward: 920,
    goldReward: 60,
  },
  {
    title: "The Matron's Door",
    flavorText:
      "The Matron keeps two guards at her door, a crossbowman and a drider. She's never needed a third.",
    monsters: [
      { defId: 'drow-crossbowman', count: 1 },
      { defId: 'drider', count: 1 },
    ],
    xpReward: 960,
    goldReward: 72,
  },
  {
    title: 'The Brood Mother',
    flavorText:
      "A spider the size of a wagon fills this cave, and she's laying eggs. The first ones are already hatching.",
    monsters: [{ defId: 'spider-broodmother', count: 1 }],
    xpReward: 1000,
    goldReward: 76,
  },
  {
    title: 'Two Sisters',
    flavorText:
      "One of them passed Arachne's test. The other has eight legs. The priestess still heals her sister.",
    monsters: [
      { defId: 'drow-war-priestess', count: 1 },
      { defId: 'drider', count: 1 },
    ],
    xpReward: 980,
    goldReward: 70,
  },
];
