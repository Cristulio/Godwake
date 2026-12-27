import type { RoomMonster } from '../../types/delve';

/**
 * Glassreach / Chapter 3 encounter pools. Mirrors the chapter1Pools and
 * chapter2Pools layout — pooled compositions for each combat slot in the
 * Glassreach side-delve. Rewards scale roughly +50% over Ch2 to match the
 * tougher CR band (warmups around CR 2, elites a mix of CR 3-4).
 *
 * Slot ordering (8-room side-delve):
 *   warmup (R1) → shrine (R2) → mid (R3) → rest (R4) → elite (R5) →
 *   shrine (R6) → elite (R7) → boss (R8, Asylum Director, fixed).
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
    title: 'Visiting Hours',
    flavorText:
      "A mage in a patient's gown is casting spells at the wall. A stirge is feeding on his neck, and he hasn't noticed.",
    monsters: [{ defId: 'mad-mage-prisoner', count: 1 }, { defId: 'stirge', count: 1 }],
    xpReward: 258,
    goldReward: 18,
  },
  {
    title: 'The Stitched Man',
    flavorText:
      'They took this man apart and sewed him back up, mouth included. He walks toward you with a stirge on his shoulder.',
    monsters: [{ defId: 'bonebound-test-subject', count: 1 }, { defId: 'stirge', count: 1 }],
    xpReward: 268,
  },
  {
    title: 'The Front Door',
    flavorText:
      'The front door of the asylum is open. A big gray hound is lying across it, and it gets up when it smells you.',
    monsters: [{ defId: 'slayer-hound', count: 1 }],
    xpReward: 230,
    goldReward: 14,
  },
  {
    title: 'Cell Twelve',
    flavorText:
      'A patient has been repeating the same spell for three days. He finishes it just as you walk past his door.',
    monsters: [{ defId: 'mad-mage-prisoner', count: 1 }],
    xpReward: 200,
  },
  {
    title: 'Lights Out',
    flavorText:
      "The lamps go out at the far end of the ward. One of the wardens' hounds is coming toward you, in no hurry at all.",
    monsters: [{ defId: 'slayer-hound', count: 1 }],
    xpReward: 220,
    goldReward: 12,
  },
  {
    title: 'First Day',
    flavorText:
      "A young apprentice has been told to stop intruders. It's her first day, and she's holding the wand upside down.",
    monsters: [{ defId: 'wardens-apprentice', count: 1 }],
    xpReward: 250,
    goldReward: 16,
  },
  {
    title: 'The Operating Table',
    flavorText:
      "There's a gray lump on the operating table. It's a leech that feeds on minds, and it has just felt yours.",
    monsters: [{ defId: 'mind-leech', count: 1 }],
    xpReward: 230,
    goldReward: 16,
  },
];

export const EARLY_MID_POOL: EncounterEntry[] = [
  {
    title: 'Next-Door Cells',
    flavorText:
      'Two patients learned to cast in time by knocking on the wall between them. Today somebody left their doors open.',
    monsters: [{ defId: 'mad-mage-prisoner', count: 2, displayPrefix: 'Inmate' }],
    xpReward: 420,
    goldReward: 22,
  },
  {
    title: 'Roommates',
    flavorText:
      "These two were operated on the same morning. One can't stop talking. The other has his mouth sewn shut.",
    monsters: [
      { defId: 'bonebound-test-subject', count: 1 },
      { defId: 'mad-mage-prisoner', count: 1 },
    ],
    xpReward: 440,
    goldReward: 24,
  },
  {
    title: 'The Sewing Room',
    flavorText:
      "Two stitched patients are waiting here to be finished. They've waited a long time, and they think you're the surgeon.",
    monsters: [{ defId: 'bonebound-test-subject', count: 2, displayPrefix: 'Subject' }],
    xpReward: 430,
  },
  {
    title: 'The Daily Walk',
    flavorText:
      "A warden's hound takes this patient for a walk every day. He throws spells at anything that moves, and today that's you.",
    monsters: [
      { defId: 'slayer-hound', count: 1 },
      { defId: 'mad-mage-prisoner', count: 1 },
    ],
    xpReward: 450,
    goldReward: 20,
  },
  {
    title: 'Walking Lessons',
    flavorText:
      "An apprentice is grading how well her stitched patient walks. She'd like to see how he fights, too.",
    monsters: [
      { defId: 'wardens-apprentice', count: 1 },
      { defId: 'bonebound-test-subject', count: 1 },
    ],
    xpReward: 460,
    goldReward: 26,
  },
  {
    title: 'The Kennels',
    flavorText:
      'Two hounds live in this kennel and eat whatever falls in. The wardens left the gate open on purpose.',
    monsters: [{ defId: 'slayer-hound', count: 2, displayPrefix: 'Hound' }],
    xpReward: 480,
    goldReward: 18,
  },
  {
    title: 'The Padded Cell',
    flavorText:
      "A patient is talking in a hundred voices at once. One of them is yours, and it's telling the others where you are.",
    monsters: [{ defId: 'gibbering-husk', count: 1 }],
    xpReward: 440,
    goldReward: 22,
  },
  {
    title: 'The Headache',
    flavorText:
      "This patient says his head hurts. There's a leech on the back of his neck, and it's the leech that lifts his hands to cast.",
    monsters: [
      { defId: 'mind-leech', count: 1 },
      { defId: 'mad-mage-prisoner', count: 1 },
    ],
    xpReward: 450,
  },
];

export const MID_POOL: EncounterEntry[] = [
  {
    title: 'The Reading Room',
    flavorText:
      'A scholar stands at the lectern with his back to you. When he turns around, there are no eyes in his face.',
    monsters: [{ defId: 'hollow-sage', count: 1 }],
    xpReward: 540,
    goldReward: 32,
  },
  {
    title: 'The Night Shift',
    flavorText:
      'An apprentice is writing the night report. She adds a line about you and picks up her wand.',
    monsters: [{ defId: 'wardens-apprentice', count: 1 }],
    xpReward: 560,
    goldReward: 36,
  },
  {
    title: 'The Professors',
    flavorText:
      'Two old scholars are staring at the same wall. The Veiled Court emptied their heads and left the spells in.',
    monsters: [{ defId: 'hollow-sage', count: 2, displayPrefix: 'Sage' }],
    xpReward: 580,
    goldReward: 30,
  },
  {
    title: 'The Hunt',
    flavorText:
      'The wardens have set two hounds on you. You can only see one of them, so the other must be behind you.',
    monsters: [{ defId: 'slayer-hound', count: 2, displayPrefix: 'Hound' }],
    xpReward: 560,
  },
  {
    title: 'The Library Trap',
    flavorText:
      'The eyeless scholar at the lectern is there to draw you in. A patient is hiding between the shelves with a spell ready.',
    monsters: [
      { defId: 'hollow-sage', count: 1 },
      { defId: 'mad-mage-prisoner', count: 1 },
    ],
    xpReward: 600,
    goldReward: 28,
  },
  {
    title: 'The Final Exam',
    flavorText:
      "This apprentice has to stop an intruder to graduate. She's brought her best stitched patient. You're the intruder.",
    monsters: [
      { defId: 'wardens-apprentice', count: 1 },
      { defId: 'bonebound-test-subject', count: 1 },
    ],
    xpReward: 560,
    goldReward: 28,
  },
  {
    title: 'The Gray Ward',
    flavorText:
      "A hill of gray flesh drags itself between the beds, closing its own wounds. Fire is the one thing it's afraid of.",
    monsters: [{ defId: 'sphere-aberration', count: 1 }],
    xpReward: 580,
    goldReward: 30,
  },
  {
    title: 'Too Many Voices',
    flavorText:
      "One patient screams in a hundred voices. The other has his mouth sewn shut, so you don't hear him coming.",
    monsters: [
      { defId: 'gibbering-husk', count: 1 },
      { defId: 'bonebound-test-subject', count: 1 },
    ],
    xpReward: 560,
    goldReward: 24,
  },
  {
    title: 'The Little Eyes',
    flavorText:
      'Two eyes the size of fists float down the corridor after you. Something bigger sent them to find out where you are.',
    monsters: [{ defId: 'witness-mote', count: 2, displayPrefix: 'Witness' }],
    xpReward: 540,
    goldReward: 22,
  },
  {
    title: 'The Stairwell Eye',
    flavorText:
      'An eye as big as your head hangs over the stairs, with a smaller one beside it. They want you to go down.',
    monsters: [
      { defId: 'gloaming-eye', count: 1 },
      { defId: 'witness-mote', count: 1 },
    ],
    xpReward: 600,
    goldReward: 30,
  },
];

export const ELITE_POOL: EncounterEntry[] = [
  {
    title: 'The Lictor',
    flavorText:
      'The lictor breaks patients for the Veiled Court. She takes your strength with one touch of her wand, then whistles for the hound.',
    monsters: [
      { defId: 'warden-lictor', count: 1 },
      { defId: 'slayer-hound', count: 1 },
    ],
    xpReward: 760,
    goldReward: 46,
  },
  {
    title: 'The Lecture',
    flavorText:
      'An eyeless scholar is teaching an apprentice how to hold a patient still. All they need is a patient.',
    monsters: [
      { defId: 'hollow-sage', count: 1 },
      { defId: 'wardens-apprentice', count: 1 },
    ],
    xpReward: 800,
    goldReward: 40,
  },
  {
    title: 'The Test Pit',
    flavorText:
      'The wardens make patients fight down here and write down who wins. An eyeless scholar and a stitched man won yesterday.',
    monsters: [
      { defId: 'hollow-sage', count: 1 },
      { defId: 'bonebound-test-subject', count: 1 },
    ],
    xpReward: 720,
    goldReward: 30,
  },
  {
    title: 'One Good Spell',
    flavorText:
      "The lictor has taught this patient a single spell. He casts it at whatever she points to, and she's pointing at you.",
    monsters: [
      { defId: 'warden-lictor', count: 1 },
      { defId: 'mad-mage-prisoner', count: 1 },
    ],
    xpReward: 700,
    goldReward: 34,
  },
  {
    title: 'The Glass Tanks',
    flavorText: 'Two old scholars are floating in glass tanks. When you walk past, the lids open.',
    monsters: [
      { defId: 'hollow-sage', count: 2, displayPrefix: 'Sage' },
    ],
    xpReward: 800,
    goldReward: 42,
  },
  {
    title: 'The List',
    flavorText:
      'A scholar crosses names off a list while a stitched patient holds the book for him. Yours is next.',
    monsters: [
      { defId: 'hollow-sage', count: 1 },
      { defId: 'bonebound-test-subject', count: 1 },
    ],
    xpReward: 740,
    goldReward: 36,
  },
  {
    title: 'The Surgeon',
    flavorText:
      '"I\'ll be right with you," says the surgeon, still sawing. He claps his hands, and something on the next table sits up.',
    monsters: [{ defId: 'asylum-fleshwright', count: 1 }],
    xpReward: 760,
    goldReward: 46,
  },
  {
    title: 'The Gray Horror',
    flavorText:
      'A mass of gray flesh fills the doorway and heals while you watch. The leech on its back heals by drinking from you.',
    monsters: [
      { defId: 'sphere-aberration', count: 1 },
      { defId: 'mind-leech', count: 1 },
    ],
    xpReward: 740,
    goldReward: 36,
  },
  {
    title: 'The Blind Eye',
    flavorText:
      "A huge eye hangs in the dark with its lid sewn shut. Small eyes are opening all around it, and they've all found you.",
    monsters: [{ defId: 'hollow-gaze', count: 1 }],
    xpReward: 840,
    goldReward: 50,
  },
  {
    title: 'The Seeing Eye',
    flavorText:
      'The great blind eye has brought a smaller one to see for it. The smaller one is looking at you.',
    monsters: [
      { defId: 'hollow-gaze', count: 1 },
      { defId: 'gloaming-eye', count: 1 },
    ],
    xpReward: 900,
    goldReward: 54,
  },
];
