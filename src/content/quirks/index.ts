import { QuirkSchema, type Quirk } from '../../schemas/quirk';

const RAW: Quirk[] = [
  QuirkSchema.parse({
    id: 'tymoras-eye',
    name: "Tyche's Eye",
    sentiment: 'boon',
    flavor: 'The lady of luck lent you one coin. You can feel it against your ribs.',
    effect: 'Once per run, reroll a weapon attack that missed.',
    modifiers: { rerollMissesPerDelve: 1 },
  }),
  QuirkSchema.parse({
    id: 'iron-stomach',
    name: 'Iron Stomach',
    sentiment: 'odd',
    flavor: 'You ate something in the cells that disagreed with you, and you won the argument.',
    effect: 'Poison does no damage to you.',
    modifiers: { poisonImmune: true },
  }),
  QuirkSchema.parse({
    id: 'bargain-hunter',
    name: 'Bargain Hunter',
    sentiment: 'boon',
    flavor: "You know where merchants keep the second purse. The one they swear they don't have.",
    effect: '+25% to all the gold you find.',
    modifiers: { goldMultiplier: 1.25 },
  }),
  QuirkSchema.parse({
    id: 'vertigo',
    name: 'Vertigo',
    sentiment: 'bane',
    flavor: "The floor tilts when it shouldn't. Your first swing is the good one.",
    effect: '+2 to hit on your first attack of every fight. -1 AC.',
    modifiers: { firstTurnAttackBonus: 2, acMod: -1 },
  }),
  QuirkSchema.parse({
    id: 'hangry',
    name: 'Hangry',
    sentiment: 'boon',
    flavor: "You haven't eaten today, and now somebody has stabbed you.",
    effect: "+2 damage on weapon hits while you're at half HP or less.",
    modifiers: { hangryDamageBonus: 2 },
  }),
  QuirkSchema.parse({
    id: 'sun-touched',
    name: 'Sun-Touched',
    sentiment: 'odd',
    flavor: 'Your skin is always a little warm. Cats sit on you.',
    effect: 'It does nothing in a fight.',
    modifiers: {},
    enabled: false,
  }),
  QuirkSchema.parse({
    id: 'bloody-minded',
    name: 'Bloody-Minded',
    sentiment: 'odd',
    flavor: "You finish what you start. You don't always look both ways first.",
    effect: '+1 to hit against enemies at half HP or less. -1 AC.',
    modifiers: { woundedAttackBonus: 1, acMod: -1 },
  }),
  QuirkSchema.parse({
    id: 'cursed-coin',
    name: 'Cursed Coin',
    sentiment: 'odd',
    flavor: "A copper that always comes back. It's warm, and you don't know the face on it.",
    effect: 'Start every run with +30 gold.',
    modifiers: { startBonusGold: 30 },
  }),
  QuirkSchema.parse({
    id: 'bardic-memory',
    name: 'Bardic Memory',
    sentiment: 'odd',
    flavor: "You hum songs you've never heard, in a language nobody knows.",
    effect: 'It does nothing in a fight.',
    modifiers: {},
    enabled: false,
  }),
  QuirkSchema.parse({
    id: 'touched-beyond',
    name: 'Dead Company',
    sentiment: 'bane',
    flavor: "When you blink you see the dead. They're still in the room, and very busy.",
    effect: '-1 to hit on your first attack of every fight.',
    modifiers: { firstAttackPenalty: -1 },
  }),
  QuirkSchema.parse({
    id: 'featherlight',
    name: 'Featherlight',
    sentiment: 'boon',
    flavor: 'You move before you decide to. Mostly it works out.',
    effect: '+1 to hit on your first attack of every fight.',
    modifiers: { firstTurnAttackBonus: 1 },
  }),
  QuirkSchema.parse({
    id: 'late-sleeper',
    name: 'Late Sleeper',
    sentiment: 'bane',
    flavor: 'By the time your boots are on, someone is already shouting.',
    effect: '-1 to hit on your first attack of every fight.',
    modifiers: { firstAttackPenalty: -1 },
  }),
  QuirkSchema.parse({
    id: 'silver-tongue',
    name: 'Silver Tongue',
    sentiment: 'odd',
    flavor: 'You can talk your way into any inn. Now and then you even talk your way out.',
    effect: 'It does nothing in a fight.',
    modifiers: {},
    enabled: false,
  }),
  QuirkSchema.parse({
    id: 'plain-face',
    name: 'Plain Face',
    sentiment: 'odd',
    flavor: 'Nobody remembers your name the first time. Sometimes not the second.',
    effect: 'It does nothing in a fight.',
    modifiers: {},
    enabled: false,
  }),
  QuirkSchema.parse({
    id: 'glassbone',
    name: 'Glassbone',
    sentiment: 'bane',
    flavor: 'You fell off something high once, in another life. Your bones still talk about it.',
    effect: '-1 AC.',
    modifiers: { acMod: -1 },
  }),
  QuirkSchema.parse({
    id: 'carrion-eye',
    name: 'Carrion Eye',
    // Pure upside (+1 to-hit vs wounded, no cost) → a boon, not an "odd" trade.
    // Its sibling Bloody-Minded is the same edge WITH a −1 AC cost (correctly odd).
    sentiment: 'boon',
    flavor: 'You look at the weak the way a vulture looks at a slow cow.',
    effect: '+1 to hit against enemies at half HP or less.',
    modifiers: { woundedAttackBonus: 1 },
  }),
  QuirkSchema.parse({
    id: 'heavy-pockets',
    name: 'Heavy Pockets',
    sentiment: 'boon',
    flavor: "There's always a coin in your boot. You've stopped asking whose.",
    effect: 'Start every run with +5 gold.',
    modifiers: { startBonusGold: 5 },
  }),
  QuirkSchema.parse({
    id: 'pinchpurse',
    name: 'Pinchpurse',
    sentiment: 'bane',
    flavor: "You count your gold, then count it again, and there's less.",
    effect: '-15% to all the gold you find.',
    modifiers: { goldMultiplier: 0.85 },
  }),
  QuirkSchema.parse({
    id: 'cold-touched',
    name: 'Cold-Touched',
    sentiment: 'odd',
    flavor: "Snow takes its time melting on you. You don't notice.",
    effect: 'It does nothing in a fight.',
    modifiers: {},
    enabled: false,
  }),
  QuirkSchema.parse({
    id: 'beast-marked',
    name: 'Beast-Marked',
    sentiment: 'odd',
    flavor: 'Dogs love you. Wolves take one look and go around.',
    effect: 'It does nothing in a fight.',
    modifiers: {},
    enabled: false,
  }),
  QuirkSchema.parse({
    id: 'old-soldier',
    name: 'Old Soldier',
    sentiment: 'boon',
    flavor: 'You once held a wall. You forgot its name, but your feet remember how to stand.',
    effect:
      '+1 to hit on your first attack of every fight. +1 to hit against enemies at half HP or less.',
    modifiers: { firstTurnAttackBonus: 1, woundedAttackBonus: 1 },
  }),
  QuirkSchema.parse({
    id: 'limping',
    name: 'Limping',
    sentiment: 'bane',
    flavor: "An old wound from another body. Your leg hasn't heard that you died.",
    effect: '-1 AC. -1 to hit on your first attack of every fight.',
    modifiers: { acMod: -1, firstAttackPenalty: -1 },
    soulMarkWeight: 1.5,
  }),
  QuirkSchema.parse({
    id: 'crows-favor',
    name: "Crow's Favor",
    sentiment: 'odd',
    flavor:
      'You freeze at the start and wake up at the first blood. Crows follow you around for it.',
    effect:
      '-1 to hit on your first attack of every fight. +1 to hit against enemies at half HP or less.',
    modifiers: { firstAttackPenalty: -1, woundedAttackBonus: 1 },
  }),
  QuirkSchema.parse({
    id: 'magpies-eye',
    name: "Magpie's Eye",
    sentiment: 'boon',
    flavor: 'Everyone else sees a floor. You see the coin in the crack.',
    effect: 'Start every run with +5 gold.',
    modifiers: { startBonusGold: 5 },
  }),
  QuirkSchema.parse({
    id: 'hollow-coin',
    name: 'Hollow Coin',
    sentiment: 'bane',
    flavor: 'You counted it and the count is right. The purse still weighs less.',
    effect: '-10% to all the gold you find.',
    modifiers: { goldMultiplier: 0.9 },
  }),
  QuirkSchema.parse({
    id: 'stonehide',
    name: 'Stonehide',
    sentiment: 'boon',
    flavor: 'Blacksmiths ask if they can sharpen a knife on your forearm.',
    effect: '+1 AC.',
    modifiers: { acMod: 1 },
  }),
  QuirkSchema.parse({
    id: 'quickdraw',
    name: 'Quickdraw',
    sentiment: 'boon',
    flavor: 'Your first blow is on its way before anyone has said a word.',
    effect: '+2 to hit on your first attack of every fight.',
    modifiers: { firstTurnAttackBonus: 2 },
  }),
  QuirkSchema.parse({
    id: 'coinblessed',
    name: 'Coinblessed',
    sentiment: 'boon',
    flavor: 'Some small god of small change likes you.',
    effect: '+10% to all the gold you find.',
    modifiers: { goldMultiplier: 1.1 },
  }),
  QuirkSchema.parse({
    id: 'deep-pockets',
    name: 'Deep Pockets',
    sentiment: 'boon',
    flavor: "You wake up with gold you don't remember earning. You don't ask.",
    effect: 'Start every run with +15 gold.',
    modifiers: { startBonusGold: 15 },
  }),
  QuirkSchema.parse({
    id: 'headhunter',
    name: 'Headhunter',
    sentiment: 'boon',
    flavor: "You can tell who's hurt by the way they breathe.",
    effect: '+2 to hit against enemies at half HP or less.',
    modifiers: { woundedAttackBonus: 2 },
  }),
  QuirkSchema.parse({
    id: 'brittle-boned',
    name: 'Brittle-Boned',
    sentiment: 'bane',
    flavor: 'This body came back thin at the joints. You try not to sneeze.',
    effect: '-2 AC.',
    modifiers: { acMod: -2 },
    soulMarkWeight: 1.4,
  }),
  QuirkSchema.parse({
    id: 'slow-to-rouse',
    name: 'Slow to Rouse',
    sentiment: 'bane',
    flavor: 'Your eyes open at the first scream. The rest of you takes a moment.',
    effect: '-2 to hit on your first attack of every fight.',
    modifiers: { firstAttackPenalty: -2 },
    soulMarkWeight: 1.3,
  }),
  QuirkSchema.parse({
    id: 'empty-purse',
    name: 'Empty Purse',
    sentiment: 'bane',
    flavor: "The gold is in your purse, then you owe it to someone, then it's gone.",
    effect: '-20% to all the gold you find.',
    modifiers: { goldMultiplier: 0.8 },
  }),
  QuirkSchema.parse({
    id: 'squeamish',
    name: 'Squeamish',
    sentiment: 'bane',
    flavor: "You don't mind hitting people. It's the noises afterwards.",
    effect: '-1 to hit against enemies at half HP or less.',
    modifiers: { woundedAttackBonus: -1 },
  }),
  QuirkSchema.parse({
    id: 'faint-hearted',
    name: 'Faint-Hearted',
    sentiment: 'bane',
    flavor: 'You go pale at the sight of blood. Your own, above all.',
    effect: "-1 damage on weapon hits while you're at half HP or less.",
    modifiers: { hangryDamageBonus: -1 },
  }),
  QuirkSchema.parse({
    id: 'berserkers-patience',
    name: "Berserker's Patience",
    sentiment: 'odd',
    flavor: 'You fight with your guard down until it hurts. Then you stop being nice.',
    effect: "+2 damage on weapon hits while you're at half HP or less. -1 AC.",
    modifiers: { hangryDamageBonus: 2, acMod: -1 },
  }),
  QuirkSchema.parse({
    id: 'cowards-guard',
    name: "Coward's Guard",
    sentiment: 'odd',
    flavor: "You flinch first and swing later. You're still alive, so it works.",
    effect: '+1 AC. -1 to hit on your first attack of every fight.',
    modifiers: { acMod: 1, firstAttackPenalty: -1 },
  }),
  QuirkSchema.parse({
    id: 'plaguebound',
    name: 'Plaguebound',
    sentiment: 'odd',
    flavor: "Something rotten moved into your bones. It isn't leaving.",
    effect: 'Poison does no damage to you. -1 AC.',
    modifiers: { poisonImmune: true, acMod: -1 },
  }),
  QuirkSchema.parse({
    id: 'gamblers-soul',
    name: "Gambler's Soul",
    sentiment: 'odd',
    flavor: 'Lucky with dice, terrible with money.',
    effect: 'Once per run, reroll a weapon attack that missed. -15% to all the gold you find.',
    modifiers: { rerollMissesPerDelve: 1, goldMultiplier: 0.85 },
  }),
  QuirkSchema.parse({
    id: 'vultures-patience',
    name: "Vulture's Patience",
    sentiment: 'odd',
    flavor: 'You let the fight wear them down. Then you walk over.',
    effect:
      '-1 to hit on your first attack of every fight. +2 to hit against enemies at half HP or less.',
    modifiers: { firstAttackPenalty: -1, woundedAttackBonus: 2 },
  }),
];

const POOL: Quirk[] = RAW;
const BY_ID: Map<string, Quirk> = new Map(POOL.map((q) => [q.id, q]));

export function getQuirk(id: string): Quirk {
  const q = BY_ID.get(id);
  if (!q) throw new Error(`Quirk not found: ${id}`);
  return q;
}

/**
 * Every quirk in the codebase, including ones currently filtered out of the
 * active reincarnation roll. Read this when you need to look up a stored
 * quirk id (save data may reference a now-disabled quirk).
 */
export function listAllQuirks(): Quirk[] {
  return POOL;
}

/**
 * Active reincarnation pool — quirks with engine consumers. Flavor-only
 * entries (empty modifiers, no mechanic) are kept in the codebase for save
 * compatibility and lore reference but excluded from new rolls per the
 * no-flavor-only rule.
 */
export function listQuirks(): Quirk[] {
  return POOL.filter((q) => q.enabled !== false);
}
