import type { RoomMonster } from '../../types/delve';

/**
 * Pre-authored encounter compositions for each combat-room slot in Ch1.
 *
 * Slot ordering reflects the difficulty curve we want a single-life player
 * to feel:
 *   - warmup  (R1): one weak enemy. The player just woke up.
 *   - earlyMid (R3): a real fight but still single-mid or pair.
 *   - mid    (R5): elite-solo or two coordinated foes.
 *   - elite  (R7): pre-boss spike. Solo elite or coordinated trio.
 * Boss (R8) is fixed (Karzok) and not in this file.
 *
 * Each entry carries the flavor text used for that specific composition so
 * the room reads coherent when it's, say, "a kobold pack" vs "a lone goblin".
 */

export interface EncounterEntry {
  title: string;
  flavorText: string;
  monsters: RoomMonster[];
  /** XP awarded for clearing this specific composition. */
  xpReward: number;
  /** Optional gold bonus dropped on victory (e.g., bugbear's stash). */
  goldReward?: number;
  /**
   * Chapter-agnostic encounters (the ascendant elites) set this so the elite-room
   * builder normalizes their stats AND rewards to the chapter they land in — a
   * fixed CR-15 block is ruinous in Ch1 and underwhelming in the final chapter.
   * See {@link ascendantChapterScale}.
   */
  scaleToChapter?: boolean;
}

export const WARMUP_POOL: EncounterEntry[] = [
  {
    title: 'The Open Cell',
    flavorText:
      "Your cell door wasn't locked. The goblin on guard has just noticed. So has the stirge on the ceiling, which drinks blood.",
    monsters: [{ defId: 'goblin', count: 1 }, { defId: 'stirge', count: 1 }],
    xpReward: 90,
  },
  {
    title: 'The Breakfast Tray',
    flavorText:
      "Two kobolds are bringing the prisoners' breakfast. They see you out of your cell, drop the tray and pull knives.",
    monsters: [{ defId: 'kobold', count: 2, displayPrefix: 'Kobold' }],
    xpReward: 90,
  },
  {
    title: 'The Neighbors',
    flavorText:
      "The prisoners next door starved years ago. Their skeletons heard you open your door. Now they're opening theirs.",
    monsters: [{ defId: 'skeleton', count: 2, displayPrefix: 'Skeleton' }],
    xpReward: 96,
  },
  {
    title: 'The Lamplighter',
    flavorText:
      "A kobold on a ladder is lighting the lamps. The light wakes a stirge in the rafters. Now they've both seen you.",
    monsters: [{ defId: 'stirge', count: 1 }, { defId: 'kobold', count: 1 }],
    xpReward: 84,
  },
  {
    title: 'The Loose Dog',
    flavorText:
      'A sick guard dog has slipped its chain and is running at you. Its goblin handler chases after it, yelling its name.',
    monsters: [{ defId: 'plaguebound-cur', count: 1 }, { defId: 'goblin', count: 1 }],
    xpReward: 102,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'The Card Game',
    flavorText:
      "A goblin and a kobold are playing cards on a barrel. The goblin was losing, so he's glad to see you.",
    monsters: [
      { defId: 'goblin', count: 1 },
      { defId: 'kobold', count: 1 },
    ],
    xpReward: 108,
  },
  {
    title: 'The Kobold Den',
    flavorText: 'Two kobolds are fighting over a pair of boots. The boots are yours.',
    monsters: [{ defId: 'kobold', count: 2, displayPrefix: 'Kobold' }],
    xpReward: 96,
  },
  {
    title: 'The Bone Pit',
    flavorText:
      "Karzok's guards throw the dead down here. A skeleton is climbing back out. A stirge is checking who still has blood.",
    monsters: [
      { defId: 'skeleton', count: 1 },
      { defId: 'stirge', count: 1 },
    ],
    xpReward: 108,
  },
  {
    title: 'The Broken Jar',
    flavorText:
      'The man who took you keeps living things in jars. This one has cracked, and the dust inside it has claws.',
    monsters: [{ defId: 'dust-mephit', count: 1 }],
    xpReward: 90,
  },
  {
    title: 'The Shared Grave',
    flavorText:
      'Three paupers were buried here together to save on digging. One got up as a skeleton. The other two got up as one body.',
    monsters: [
      { defId: 'skeleton', count: 1 },
      { defId: 'bone-stalker', count: 1 },
    ],
    xpReward: 114,
  },
  {
    title: 'The Stirge Nest',
    flavorText:
      'Two stirges are asleep above the only way through. You step on a bone. They wake up hungry.',
    monsters: [{ defId: 'stirge', count: 2, displayPrefix: 'Stirge' }],
    xpReward: 96,
  },
  {
    title: 'The Prison Kitchen',
    flavorText:
      "A ghoul has broken into the prison kitchen. It's eating something that still has an apron on.",
    monsters: [{ defId: 'ghoul', count: 1 }],
    xpReward: 102,
  },
  {
    title: "The Dog's Dinner",
    flavorText:
      "A kobold is trying to feed a sick guard dog without losing a hand. They both think you'd be less trouble.",
    monsters: [
      { defId: 'plaguebound-cur', count: 1 },
      { defId: 'kobold', count: 1 },
    ],
    xpReward: 108,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Empty Armor',
    flavorText:
      "A suit of armor guards the strongroom. There's nobody inside it. It turns its head to look at you anyway.",
    monsters: [{ defId: 'animated-armor', count: 1 }],
    xpReward: 168,
  },
  {
    title: 'The Butler',
    flavorText:
      'A ghoul lives in this crypt with a skeleton for a butler. The skeleton holds the door open for you.',
    monsters: [
      { defId: 'ghoul', count: 1 },
      { defId: 'skeleton', count: 1 },
    ],
    xpReward: 192,
  },
  {
    title: "The Warden's Round",
    flavorText:
      'The goblin warden walks the block with a chain on his shoulder. A stirge follows him, because he always leaves someone bleeding.',
    monsters: [
      { defId: 'goblin-warden', count: 1 },
      { defId: 'stirge', count: 1 },
    ],
    xpReward: 180,
  },
  {
    title: 'The Cage Room',
    flavorText:
      'An imp is kicking the cages to hear things scream. One of them breaks, and a dust mephit gets out.',
    monsters: [
      { defId: 'imp', count: 1 },
      { defId: 'dust-mephit', count: 1 },
    ],
    xpReward: 204,
  },
  {
    title: 'The Biggest Jar',
    flavorText:
      "The biggest jar on the shelf is empty. Whatever lived in it was three times the size of the others. It's behind you.",
    monsters: [{ defId: 'dust-mephit-elder', count: 1 }],
    xpReward: 216,
  },
  {
    title: 'The Key Room',
    flavorText:
      "The goblin warden is counting his keys with a helper. He's one prisoner short, and you've just walked in.",
    monsters: [
      { defId: 'goblin-warden', count: 1 },
      { defId: 'goblin', count: 1 },
    ],
    xpReward: 192,
  },
  {
    title: 'The Last Cell',
    flavorText:
      "A prisoner died in here with the chain still on his wrist. He got up again. He doesn't want you to leave without him.",
    monsters: [{ defId: 'cell-wight', count: 1 }],
    xpReward: 192,
  },
  {
    title: 'The Dead End',
    flavorText:
      'A goblin ran in here to hide from a ghoul. Now he has a better idea: the ghoul can eat you first.',
    monsters: [
      { defId: 'ghoul', count: 1 },
      { defId: 'goblin', count: 1 },
    ],
    xpReward: 192,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Headsman',
    flavorText:
      "Karzok's executioner is a bugbear with a spiked maul. He says he can fit you in now.",
    monsters: [{ defId: 'bugbear-headsman', count: 1 }],
    xpReward: 240,
    goldReward: 35,
  },
  {
    title: 'Marching Practice',
    flavorText:
      'A hobgoblin drillmaster is teaching one terrified goblin to march. He barks an order, and your own legs almost obey.',
    monsters: [
      { defId: 'hobgoblin-drillmaster', count: 1 },
      { defId: 'goblin', count: 1 },
    ],
    xpReward: 216,
  },
  {
    title: "The Imp's Court",
    flavorText:
      'An imp pays a hobgoblin to guard it and call it Your Majesty. Watch its tail: the needle is poisoned.',
    monsters: [
      { defId: 'imp-needler', count: 1 },
      { defId: 'hobgoblin', count: 1 },
    ],
    xpReward: 264,
  },
  {
    title: "The Rich Man's Tomb",
    flavorText:
      'A rich man was buried here with all his gold. An empty suit of armor looks after the gold. A ghoul looks after the rich man.',
    monsters: [
      { defId: 'animated-armor', count: 1 },
      { defId: 'ghoul', count: 1 },
    ],
    xpReward: 264,
  },
  {
    title: 'The Gallows',
    flavorText:
      "The hanged man is climbing down while a skeleton holds the ladder for him. If he grabs you, you won't be able to move.",
    monsters: [
      { defId: 'gallows-wight', count: 1 },
      { defId: 'skeleton', count: 1 },
    ],
    xpReward: 252,
  },
  {
    title: 'The Alarm Bell',
    flavorText:
      "The goblin warden is ringing the alarm, and a hobgoblin soldier has come running. They're between you and the stair.",
    monsters: [
      { defId: 'goblin-warden', count: 1 },
      { defId: 'hobgoblin', count: 1 },
    ],
    xpReward: 276,
    goldReward: 18,
  },
  {
    title: 'The Hungry Pet',
    flavorText:
      "A bugbear walks a ghoul on a rusty chain. He hasn't fed it all week. When he sees you, he lets go.",
    monsters: [
      { defId: 'bugbear', count: 1 },
      { defId: 'ghoul', count: 1 },
    ],
    xpReward: 288,
    goldReward: 28,
  },
  {
    title: 'The Taskmaster',
    flavorText:
      'The gray dwarf who runs the work gangs is waiting by the stair with a maul. When he whistles, goblins come running.',
    monsters: [{ defId: 'duergar-taskmaster', count: 1 }],
    xpReward: 264,
    goldReward: 30,
  },
  {
    title: 'The Sick Ward',
    flavorText:
      'There are two patients left in the prison sick ward. One takes the strength out of you, and the other is starving.',
    monsters: [
      { defId: 'cell-wight', count: 1 },
      { defId: 'famished-ghast', count: 1 },
    ],
    xpReward: 276,
  },
];
