import { getMonster } from './monsters';

/**
 * People a run remembers. Help one and they owe you a favour: call it in once,
 * in any later fight. Cross one and they wait for you in a room further on.
 */

/**
 * strike: one hard hit on the toughest enemy. volley: a hit on every enemy.
 * cover: temporary HP. mend: healing. stop: an enemy loses its next turn, and
 * whatever it was charging.
 */
export type FavourKind = 'strike' | 'volley' | 'cover' | 'mend' | 'stop';

export interface Bond {
  id: string;
  name: string;
  /** Their sheet in the cast. */
  figure: string;
  friend?: { does: FavourKind; line: string };
  /** `debt` is what settles it without a fight, before the chapter's gold scale. */
  foe?: { monster: string; line: string; debt: number };
}

const BONDS: Bond[] = [
  {
    id: 'captain',
    name: 'The bandit captain',
    figure: 'bandit-captain',
    friend: { does: 'strike', line: '"You bled for me. Which one do you want dead?"' },
    foe: { monster: 'bandit-captain', line: '"I still know how much was in that purse," says the captain. "Do you?"', debt: 36 },
  },
  {
    id: 'soldier',
    name: 'The soldier they left behind',
    figure: 'hobgoblin',
    friend: { does: 'cover', line: '"They never came back for me. I came back for you."' },
    foe: { monster: 'hobgoblin', line: '"Those are my boots," says the soldier. He has walked all this way without them.', debt: 24 },
  },
  {
    id: 'licence',
    name: 'The licence wizard',
    figure: 'cowled-enforcer',
    foe: { monster: 'cowled-enforcer', line: '"Fighting without a licence. Robbing an officer," she reads. "And you never filled in the form."', debt: 48 },
  },
  {
    id: 'prisoner',
    name: 'The man with the purse',
    figure: 'mad-mage-prisoner',
    friend: { does: 'volley', line: '"The purse says duck!"' },
    foe: { monster: 'mad-mage-prisoner', line: '"It cries when I\'m not there," says the prisoner. He wants his purse back.', debt: 60 },
  },
  {
    id: 'warden',
    name: 'The warden with the key',
    figure: 'warden-lictor',
    friend: { does: 'stop', line: '"Still honest? Then I\'ll lock this one up for you."' },
    foe: { monster: 'warden-lictor', line: '"They gave me nights because of you," says the warden. She\'s very tired and very angry.', debt: 110 },
  },
  {
    id: 'priestess',
    name: "Arachne's priestess",
    figure: 'drow-war-priestess',
    friend: { does: 'stop', line: '"The one who liked her eyes," she says, and a web drops from the ceiling.' },
  },
  {
    id: 'pilgrim',
    name: 'The pilgrim on the stair',
    figure: 'threadbare-penitent',
    friend: { does: 'mend', line: '"Twelve times now," he says. "Here, I packed bandages."' },
  },
  {
    id: 'unwound',
    name: 'The unwound soul',
    figure: 'the-unwound',
    friend: { does: 'mend', line: '"I remembered the recipe," they say, and hand you a warm loaf.' },
    foe: { monster: 'the-unwound', line: '"Sorry to bother you again," they say. "I think you have my hands."', debt: 40 },
  },
  {
    id: 'archivist',
    name: 'The drowned archivist',
    figure: 'drowned-mnemonic',
    friend: { does: 'stop', line: '"Quiet, please," she says. Everything goes quiet.' },
  },
  {
    id: 'sentry',
    name: "The guard who wouldn't go home",
    figure: 'ember-conscript',
    friend: { does: 'cover', line: '"Relief\'s here," he says, and steps in front of you.' },
    foe: { monster: 'ember-conscript', line: '"Password," says the guard. He\'s wearing no pack, and he has remembered why.', debt: 45 },
  },
  {
    id: 'host',
    name: 'The host in the gold mask',
    figure: 'mask-chamberlain',
    friend: { does: 'volley', line: '"Dessert," says the host, and the whole hall throws its knives.' },
    foe: { monster: 'veilsworn-courtier', line: '"You looked under the mask," says a courtier. "Now everybody wants to see under yours."', debt: 50 },
  },
  {
    id: 'elf',
    name: 'The elf on the last stair',
    figure: 'suldanessellar-bladesinger',
    friend: { does: 'strike', line: '"You\'ve got my charm," she says. "I\'ve got your back."' },
  },
  {
    id: 'deserter',
    name: 'The deserter',
    figure: 'saradush-marauder',
    friend: { does: 'strike', line: '"I got halfway home," he says. "Then I felt bad."' },
    foe: { monster: 'saradush-marauder', line: '"That\'s my candlestick," says the man the axe belonged to.', debt: 45 },
  },
  {
    id: 'toll',
    name: 'The half-dragon at the desk',
    figure: 'half-dragon-reaver',
    foe: { monster: 'half-dragon-reaver', line: '"One sack missing," he says, and shows you the page. "I also charge interest."', debt: 60 },
  },
  {
    id: 'angel',
    name: 'The angel at the last door',
    figure: 'hollow-seraph',
    friend: { does: 'strike', line: '"I said she goes first," says the angel. "I meant it."' },
  },
];

/**
 * Ordinary enemies that can talk their way out of dying, and what each does for
 * you if you let it. Beasts, puppets and things without a mouth aren't here.
 */
export const SURVIVORS: Record<string, FavourKind> = {
  goblin: 'strike', kobold: 'stop', 'goblin-warden': 'cover', imp: 'volley',
  'cult-fanatic': 'mend', 'slaver-cuirassier': 'cover', hobgoblin: 'strike', 'bandit-captain': 'strike', 'lash-captain': 'volley',
  'cowled-conjurer': 'volley', 'cowled-wardpriest': 'mend', 'cowled-enforcer': 'stop',
  'mad-mage-prisoner': 'volley', 'wardens-apprentice': 'stop', 'hollow-sage': 'mend', 'bonebound-test-subject': 'strike',
  'drow-warrior': 'strike', 'drow-crossbowman': 'volley', 'drow-war-priestess': 'mend',
  'reborn-husk': 'cover', 'ashen-chorister': 'mend', 'cycle-shepherd': 'stop', 'deathless-penitent': 'strike', 'hollow-seraph': 'strike',
  'threadbare-penitent': 'cover', 'fate-spinner': 'stop', 'cycle-revenant': 'strike', 'loom-apostle': 'mend', 'the-unwound': 'mend',
  'ink-drowned-scholar': 'stop', 'drowned-acolyte': 'mend', 'brine-archivist': 'volley', 'drowned-mnemonic': 'stop',
  'slagbound-legionary': 'cover', 'ashchoke-herald': 'volley', 'ember-conscript': 'strike', 'pyre-chaplain': 'mend',
  'veilsworn-courtier': 'stop', 'glasswright-duelist': 'strike', 'pale-favourite': 'mend', 'masquerade-warden': 'cover',
  'suldanessellar-bladesinger': 'strike', 'suldanessellar-archer': 'volley', 'suldanessellar-warpriest': 'mend', 'defiled-dryad': 'stop', 'bodhi-spawn': 'strike',
  'spined-abishai': 'volley', 'hoarding-fiend-of-greed': 'cover', 'avatar-of-wrath': 'strike',
  'fire-giant-shaman': 'volley', 'half-giant-siegebreaker': 'strike', 'fire-giant': 'cover', 'gromnir-defender': 'cover', 'saradush-marauder': 'strike',
  'sendai-handmaiden': 'mend', 'half-dragon-reaver': 'strike', 'kuo-toa-deepguard': 'cover', 'blue-wyrmling': 'volley',
  'murder-herald': 'strike', 'essence-warden': 'cover', 'throne-abishai': 'volley', 'blood-fiend': 'strike',
};

/** What one of them says on the ground, when it comes to help, and when it comes back for you. */
export const SURVIVOR_LINES = {
  beg: [
    '"I have a family. They can\'t stand me, but I have one."',
    '"Best of three?"',
    'Not moving. Eyes shut. Holding a very big breath.',
    '"I only came for the money. There wasn\'t any."',
    '"I can change. I can at least leave."',
    '"Wait. Which side am I on? Yours. Definitely yours."',
    '"It was my first day."',
    '"If you\'re going to do it, don\'t make a speech."',
    '"You again. You\'ve killed me before. Could we skip it this once?"',
    '"They told us you couldn\'t die. They told us a lot of things."',
  ],
  friend: ['"You let me go. Now we\'re even."', '"I was in the area."', '"My family says hello."', '"I told you I could change."'],
  foe: [
    '"You should have finished the job. Now give me my money."',
    '"I practised what I was going to say, and I\'ve forgotten it. Get them!"',
    '"Remember me? You took my lunch too."',
    '"That was for the rent."',
  ],
};

const SURVIVOR = 'mob:';
const SURVIVOR_DEBT = 30;

/** The bond somebody leaves behind when they get up again. */
export const survivorBond = (defId: string) => `${SURVIVOR}${defId}`;
export const survivorOf = (who: string) => (who.startsWith(SURVIVOR) ? who.slice(SURVIVOR.length) : undefined);

const BY_ID = new Map(BONDS.map((b) => [b.id, b]));

export function getBond(id: string): Bond {
  const defId = survivorOf(id);
  if (defId) {
    return {
      id,
      name: getMonster(defId).name,
      figure: defId,
      friend: { does: SURVIVORS[defId] ?? 'strike', line: SURVIVOR_LINES.friend[0] },
      foe: { monster: defId, line: SURVIVOR_LINES.foe[0], debt: SURVIVOR_DEBT },
    };
  }
  const bond = BY_ID.get(id);
  if (!bond) throw new Error(`Bond not found: ${id}`);
  return bond;
}

export function listBonds(): Bond[] {
  return BONDS;
}
