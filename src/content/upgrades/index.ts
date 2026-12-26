import type { Character } from '../../types/character';
import type { ClassId } from '../../schemas/ids';
import { ascensionUpgradeCostMult } from '../../engine/delve/ascension';
import { t } from '../../i18n';

/**
 * Localized effect text for an upgrade rank. The numbers are computed by each
 * upgrade's `effectAtRank` (the single source of truth for the maths) and handed
 * to the `upgrades.<id>.effect` template, which carries the English source and
 * the Spanish overlay (with `{ one, other }` plural forms where a count appears).
 * Pass `count` for the countable-noun upgrades so the right plural form is picked.
 */
function fx(id: string, params?: Record<string, string | number>): string {
  return t(`upgrades.${id}.effect`, params);
}

/**
 * Druid Grove upgrades. The Wellspring of Mielikki blesses the soul, not the
 * flesh — purchases persist across reincarnations.
 *
 * Each upgrade is ranked. Buying rank N at cost `costForRank(N)` unlocks rank
 * N+1. Effects compound. Two kinds:
 *  - `permanent` upgrades: applied once at purchase time via
 *    `applyPermanentUpgrade` — the new rank's effect is the DELTA from the
 *    previous rank, baked into character stats and surviving reincarnation.
 *  - `delveStart` upgrades: applied at the top of every delve via
 *    `applyDelveStartUpgrades` — the apply function takes the current rank
 *    and seeds the character's per-delve fields.
 *
 * Nodes are grouped two ways for the Grove UI:
 *  - `category` buckets the SHARED (class-agnostic) nodes into the functional
 *    tabs every soul sees: survival / offense / economy / fortune / soul.
 *  - `classId`, when set, moves the node into that class's own tab instead — a
 *    player only ever sees their active class's tab plus the shared ones.
 */
export type UpgradeKind = 'delveStart' | 'permanent';
export type UpgradeCategory = 'survival' | 'offense' | 'economy' | 'fortune' | 'soul';

export interface Upgrade {
  id: string;
  category: UpgradeCategory;
  /**
   * When set, this is a class-specific node: it lives in that class's Grove tab
   * and is only shown/buyable for that class. Absent = shared (all classes).
   */
  classId?: ClassId;
  name: string;
  flavor: string;
  /** Human-facing description of the effect AT the given rank. rank 0 means "not yet owned". */
  effectAtRank: (rank: number) => string;
  /** Renown cost to BUY rank N (where N = 1..maxRank). cost(1) === base. */
  costForRank: (rank: number) => number;
  maxRank: number;
  /**
   * Apply this upgrade at the given rank to the character. For `permanent`
   * upgrades this is called once at purchase with the new rank; the function
   * applies the DELTA from rank-1 (i.e. only the new rank's effect). For
   * `delveStart` upgrades this is called at delve start with the owned rank;
   * the function applies the FULL effect at that rank.
   */
  apply: (character: Character, rank: number) => Character;
  kind: UpgradeKind;
  /**
   * Progression gate for deeper Grove tiers. Absent = always available.
   * `ascension` is the minimum `metaStore.ascensionUnlocked` required to buy
   * (1 = "clear the chain once"). Until met the Grove shows the upgrade as
   * "clear to unlock" (same category as the existing druidGroveUnlocked gate —
   * a real, reachable upgrade, never a phantom no-op) and purchase is refused.
   */
  unlock?: { ascension: number; label: string };
}

/** Standard cost curve: base * rank^1.3, rounded. cost(1) === base; the exponent keeps the top ranks of multi-rank trees reachable in a normal play schedule. */
export function rankCost(base: number, rank: number): number {
  return Math.round(base * Math.pow(rank, 1.3));
}

type PermanentBonusKey = keyof NonNullable<Character['permanentBonuses']>;

/** Add `delta` to `character.permanentBonuses[key]`, treating undefined as 0. */
function addPermanentBonus(
  c: Character,
  key: PermanentBonusKey,
  delta: number,
): Character {
  const current = c.permanentBonuses?.[key] ?? 0;
  return {
    ...c,
    permanentBonuses: { ...c.permanentBonuses, [key]: current + delta },
  };
}

/** Set an absolute rank value on `permanentBonuses[key]` (for delveStart upgrades). */
function setPermanentBonus(
  c: Character,
  key: PermanentBonusKey,
  value: number,
): Character {
  return {
    ...c,
    permanentBonuses: { ...c.permanentBonuses, [key]: value },
  };
}

const RAW: Upgrade[] = [
  // ─── SURVIVAL (shared) — flesh that endures ──────────────────────────────
  {
    id: 'pilgrims-boots',
    category: 'survival',
    name: "Pilgrim's Boots",
    flavor: 'Good leather, already broken in by somebody else.',
    effectAtRank: (r) => fx('pilgrims-boots', { n: r * 2 }),
    costForRank: () => 25,
    maxRank: 1,
    apply: (c) => addPermanentBonus(c, 'hp', 2),
    kind: 'permanent',
  },
  {
    id: 'iron-will',
    category: 'survival',
    name: 'Iron Will',
    flavor: 'You came out of the water angry. It helps.',
    effectAtRank: () => fx('iron-will'),
    costForRank: () => 60,
    maxRank: 1,
    apply: (c) => addPermanentBonus(c, 'hp', 5),
    kind: 'permanent',
  },
  {
    id: 'mantle-of-the-wakened',
    category: 'survival',
    name: 'Waking Mantle',
    flavor: "The druids wrap you in it before you've stopped coughing.",
    effectAtRank: (r) => fx('mantle-of-the-wakened', { n: r * 5 }),
    costForRank: (r) => rankCost(80, r),
    maxRank: 5,
    apply: (c) => addPermanentBonus(c, 'hp', 5),
    kind: 'permanent',
  },
  {
    id: 'hardier-soul',
    category: 'survival',
    name: 'Hardier Soul',
    flavor: "There's a mark over your heart. Atlas leaves it on people he means to pick up again.",
    effectAtRank: (r) => fx('hardier-soul', { count: r, n: r }),
    costForRank: (r) => rankCost(80, r),
    maxRank: 3,
    apply: (c, rank) => ({
      ...c,
      delveStabiliseBonus: rank,
    }),
    kind: 'delveStart',
  },
  {
    id: 'cloak-of-the-grove',
    category: 'survival',
    name: 'Grove Cloak',
    flavor: "Spider silk and fern. It moves when there's no wind.",
    effectAtRank: (r) => fx('cloak-of-the-grove', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 3,
    apply: (c) => addPermanentBonus(c, 'ac', 1),
    kind: 'permanent',
  },
  {
    // Deeper Grove tier — sealed until the soul has walked the whole chain and
    // returned. Raises the HP ceiling past what the base trees reach.
    id: 'wellspring-depths',
    category: 'survival',
    name: 'Deep Water',
    flavor: "You've seen the whole road. Now the pool lets you go a little deeper.",
    effectAtRank: (r) => fx('wellspring-depths', { n: r * 10 }),
    costForRank: (r) => rankCost(200, r),
    maxRank: 3,
    apply: (c) => addPermanentBonus(c, 'hp', 10),
    kind: 'permanent',
    unlock: { ascension: 1, label: 'Finish the game once to unlock it.' },
  },

  // ─── OFFENSE (shared) — steel that strikes truer ─────────────────────────
  {
    id: 'first-cut',
    category: 'offense',
    name: 'First Cut',
    flavor: 'A red thread tied to your wrist. That hand is always a little early.',
    effectAtRank: (r) => fx('first-cut', { n: r }),
    costForRank: (r) => rankCost(90, r),
    maxRank: 3,
    apply: (c) => ({
      ...c,
      permanentFirstAttackDamage: (c.permanentFirstAttackDamage ?? 0) + 1,
    }),
    kind: 'permanent',
  },
  {
    id: 'bleed-out',
    category: 'offense',
    name: 'Owl Feather',
    flavor:
      "A little girl pinned it to your collar and wouldn't say why. Owls hear hurt things from far away.",
    effectAtRank: (r) => fx('bleed-out', { n: r }),
    costForRank: (r) => rankCost(110, r),
    maxRank: 2,
    apply: (c) => ({
      ...c,
      permanentWoundedTargetDamage: (c.permanentWoundedTargetDamage ?? 0) + 1,
    }),
    kind: 'permanent',
  },
  {
    id: 'fellfast-strike',
    category: 'offense',
    name: 'Hawk-Bone Grip',
    flavor: 'A splinter of hawk bone set in the grip. It hums when you hit well.',
    effectAtRank: (r) => fx('fellfast-strike', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 3,
    apply: (c) => ({
      ...c,
      permanentCritDamageBonus: (c.permanentCritDamageBonus ?? 0) + 1,
    }),
    kind: 'permanent',
  },
  {
    id: 'whetstone-resolve',
    category: 'offense',
    name: 'Old Whetstone',
    flavor: 'The size of your thumb and black with old grease. Nothing stays dull near it.',
    effectAtRank: (r) => fx('whetstone-resolve', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 4,
    apply: (c) => addPermanentBonus(c, 'damage', 1),
    kind: 'permanent',
  },
  {
    id: 'heirloom-blade',
    category: 'offense',
    name: 'Heirloom Blade',
    flavor:
      'They left it on the stones the night you last died. Someone wore the grip smooth before you.',
    effectAtRank: (r) => fx('heirloom-blade', { n: r }),
    costForRank: (r) => rankCost(180, r),
    maxRank: 4,
    apply: (c) => addPermanentBonus(c, 'attack', 1),
    kind: 'permanent',
  },
  {
    id: 'killers-eye',
    category: 'offense',
    name: "Killer's Eye",
    flavor: "A necklace of wolf teeth. The druids won't say whose it was.",
    effectAtRank: (r) => fx('killers-eye', { lo: 20 - r }),
    costForRank: (r) => rankCost(200, r),
    maxRank: 2,
    apply: (c) => addPermanentBonus(c, 'critRange', 1),
    kind: 'permanent',
  },
  {
    // Deeper Grove tier — sealed until the soul has cleared the chain at
    // Ascension 3. A mixed offensive crown for both martials and casters.
    id: 'crown-of-the-returned',
    category: 'offense',
    name: 'Ash Crown',
    flavor: "Made from the ash of everything you've already beaten. It's still warm.",
    effectAtRank: (r) => fx('crown-of-the-returned', { n: r }),
    costForRank: (r) => rankCost(350, r),
    maxRank: 2,
    apply: (c) => addPermanentBonus(addPermanentBonus(c, 'attack', 1), 'spellAttack', 1),
    kind: 'permanent',
    unlock: { ascension: 3, label: 'Unlocks at Ascension 3.' },
  },

  // ─── ECONOMY (shared) — pockets never quite empty ────────────────────────
  {
    id: 'quartermasters-stipend',
    category: 'economy',
    name: "Quartermaster's Pay",
    flavor: 'A note sealed in green wax. The further from home you show it, the more they pay.',
    effectAtRank: (r) => fx('quartermasters-stipend', { n: 10 * r }),
    costForRank: (r) => rankCost(70, r),
    maxRank: 3,
    apply: (c, rank) => ({ ...c, chapterClearGoldBonus: 10 * rank }),
    kind: 'delveStart',
  },
  {
    id: 'shrine-tithe',
    category: 'economy',
    name: 'Shrine Tithe',
    flavor: 'For once, the temple pays you.',
    effectAtRank: (r) => fx('shrine-tithe', { n: 20 * r }),
    costForRank: (r) => rankCost(80, r),
    maxRank: 2,
    apply: (c, rank) => ({ ...c, shrineTitheGold: 20 * rank }),
    kind: 'delveStart',
  },
  {
    id: 'coin-in-pocket',
    category: 'economy',
    name: 'Pocket Money',
    flavor: 'The druids sew a few coins into your hem. You jingle when you run.',
    effectAtRank: (r) => fx('coin-in-pocket', { n1: r * 25, n2: r * 5 }),
    costForRank: (r) => rankCost(90, r),
    maxRank: 3,
    apply: (c) => {
      const withStart = addPermanentBonus(c, 'startingGold', 25);
      return addPermanentBonus(withStart, 'chapterClearGold', 5);
    },
    kind: 'permanent',
  },
  {
    id: 'mielikki-cache',
    category: 'economy',
    name: "Mielikki's Cache",
    flavor: 'Sealed with wax. It tastes of pine sap and summer rain.',
    effectAtRank: (r) => fx('mielikki-cache', { count: r, n: r }),
    costForRank: (r) => rankCost(100, r),
    maxRank: 4,
    apply: (c, rank) => ({
      ...c,
      inventory: [
        ...c.inventory,
        ...Array.from({ length: rank }, () => ({ itemId: 'potion-of-healing' })),
      ],
    }),
    kind: 'delveStart',
  },

  // ─── FORTUNE (shared) — gods and luck lean closer ────────────────────────
  {
    id: 'wider-pantheon',
    category: 'fortune',
    name: 'Wider Pantheon',
    flavor: 'Mielikki put in a word with her cousins. Now they all want a turn.',
    effectAtRank: (r) => fx('wider-pantheon', { n: 3 + r }),
    costForRank: (r) => rankCost(40, r),
    maxRank: 2,
    apply: (c, rank) => ({ ...c, shrineOptionBonus: rank }),
    kind: 'delveStart',
  },
  {
    id: 'pilgrims-step',
    category: 'fortune',
    name: "Pilgrim's Step",
    flavor: "You wake up and a god is already talking. You haven't even stood up yet.",
    effectAtRank: (r) => fx('pilgrims-step', { count: r, n: r }),
    costForRank: (r) => rankCost(60, r),
    maxRank: 2,
    // Pilgrim's Step blessings are rolled in gameStore.startDelve (needs the
    // active roller). The apply function is a no-op marker — the store reads
    // the rank directly.
    apply: (c) => c,
    kind: 'delveStart',
  },
  {
    id: 'tymoras-wager',
    category: 'fortune',
    name: "Tyche's Wager",
    flavor: "A priestess flips a copper, laughs, and won't show you the result.",
    effectAtRank: (r) => fx('tymoras-wager', { count: r, n: r }),
    costForRank: (r) => rankCost(80, r),
    maxRank: 3,
    apply: (c, rank) => ({
      ...c,
      delveBudgets: {
        ...c.delveBudgets,
        quirkRerollMissesRemaining:
          (c.delveBudgets?.quirkRerollMissesRemaining ?? 0) + rank,
      },
    }),
    kind: 'delveStart',
  },

  // ─── SOUL (shared) — the thread the wheel cannot cut ─────────────────────
  {
    id: 'soul-marrow',
    category: 'soul',
    name: 'Soul Marrow',
    flavor: 'The druids say a soul that hurts is worth more. They say it kindly.',
    effectAtRank: (r) => fx('soul-marrow', { n: 5 * r }),
    costForRank: (r) => rankCost(200, r),
    maxRank: 3,
    apply: (c, rank) => ({ ...c, permanentRenownBonusPerBane: 0.05 * rank }),
    kind: 'permanent',
  },
  {
    id: 'wheelturner',
    category: 'soul',
    name: 'Bright Thread',
    flavor: 'An old druid ties something around your soul and tells you not to pull it.',
    effectAtRank: () => fx('wheelturner'),
    costForRank: () => 300,
    maxRank: 1,
    apply: (c) => ({ ...c, wheelturnerUnlocked: true }),
    kind: 'permanent',
  },
  {
    // Game-speed gates: ×2 / ×4 are renown unlocks, not free toggles. Cheap
    // first-buy traction with a real, felt payoff (owner directive 2026-06-10).
    // The mechanic lives UI-side: the speed controls read maxUnlockedSpeed()
    // below, so `apply` is identity — the upgrade's whole effect is the unlock.
    id: 'wheel-quickened',
    category: 'soul',
    name: 'Quick Wheel',
    flavor: 'An old druid winds up the day like a clock, and it starts to run faster.',
    effectAtRank: () => fx('wheel-quickened'),
    costForRank: () => 15,
    maxRank: 1,
    apply: (c) => c,
    kind: 'permanent',
  },
  {
    id: 'wheel-unbound',
    category: 'soul',
    name: 'Loose Wheel',
    flavor: 'She takes a pin out of the wheel. Hold on to something.',
    effectAtRank: () => fx('wheel-unbound'),
    costForRank: () => 90,
    maxRank: 1,
    apply: (c) => c,
    kind: 'permanent',
  },

  // ─── CLASS: FIGHTER ──────────────────────────────────────────────────────
  {
    id: 'wellspring-vigil',
    category: 'survival',
    classId: 'fighter',
    name: 'Wellspring Vigil',
    flavor: 'The druids sit up all night breathing for you. You take some of it along.',
    effectAtRank: (r) => fx('wellspring-vigil', { count: r, n: r }),
    costForRank: (r) => rankCost(100, r),
    maxRank: 3,
    apply: (c, rank) => {
      if (c.classId !== 'fighter') return c;
      return {
        ...c,
        resources: {
          ...c.resources,
          secondWindAvailable: true,
          secondWindBonusRemaining: rank,
        },
      };
    },
    kind: 'delveStart',
  },

  {
    id: 'tactician-reserve',
    category: 'survival',
    classId: 'fighter',
    name: "Tactician's Reserve",
    flavor:
      'Always keep one more blow than they expect. An old sergeant taught you that, mostly by hitting you.',
    effectAtRank: (r) => fx('tactician-reserve', { count: r, n: r }),
    costForRank: (r) => rankCost(130, r),
    maxRank: 2,
    apply: (c, rank) => {
      if (c.classId !== 'fighter') return c;
      return setPermanentBonus(c, 'martialPool', rank);
    },
    kind: 'permanent',
  },
  {
    id: 'drilled-opening',
    category: 'offense',
    classId: 'fighter',
    name: 'Drilled Opening',
    flavor: 'The same first step, ten thousand times. Your knees hate it, but it works.',
    effectAtRank: (r) => fx('drilled-opening', { n: r }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'fighter') return c;
      return { ...c, permanentFirstAttackDamage: (c.permanentFirstAttackDamage ?? 0) + 1 };
    },
    kind: 'permanent',
  },
  {
    id: 'tempered-edge',
    category: 'offense',
    classId: 'fighter',
    name: 'Tempered Edge',
    flavor:
      "You sharpen your blade every night, even when you're dead tired. Even when you're dead.",
    effectAtRank: (r) => fx('tempered-edge', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'fighter') return c;
      return addPermanentBonus(c, 'damage', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'executioners-cut',
    category: 'offense',
    classId: 'fighter',
    name: "Executioner's Cut",
    flavor: 'You know where a suit of armor has its seams.',
    effectAtRank: (r) => fx('executioners-cut', { n: r * 2 }),
    costForRank: (r) => rankCost(160, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'fighter') return c;
      return { ...c, permanentCritDamageBonus: (c.permanentCritDamageBonus ?? 0) + 2 };
    },
    kind: 'permanent',
  },

  // ─── CLASS: ROGUE ────────────────────────────────────────────────────────
  {
    id: 'shadowstep',
    category: 'offense',
    classId: 'rogue',
    name: 'Shadowstep',
    flavor: "Your shadow has learned to go first and see if it's safe.",
    effectAtRank: (r) => fx('shadowstep', { count: r, n: r }),
    costForRank: (r) => rankCost(100, r),
    maxRank: 3,
    apply: (c, rank) => {
      if (c.classId !== 'rogue') return c;
      return setPermanentBonus(c, 'cunningAction', rank);
    },
    kind: 'delveStart',
  },
  {
    id: 'knife-in-the-dark',
    category: 'offense',
    classId: 'rogue',
    name: 'Dark Knife',
    flavor: "It's painted black. You've lost it twice on your own table.",
    effectAtRank: (r) => fx('knife-in-the-dark', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 3,
    apply: (c, rank) => {
      if (c.classId !== 'rogue') return c;
      return setPermanentBonus(c, 'sneakAttackDice', rank);
    },
    kind: 'permanent',
  },
  {
    id: 'opening-feint',
    category: 'offense',
    classId: 'rogue',
    name: 'Opening Feint',
    flavor: 'You look left. They look left. It always works.',
    effectAtRank: (r) => fx('opening-feint', { n: r * 2 }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'rogue') return c;
      return { ...c, permanentFirstAttackDamage: (c.permanentFirstAttackDamage ?? 0) + 2 };
    },
    kind: 'permanent',
  },
  {
    id: 'throat-finder',
    category: 'offense',
    classId: 'rogue',
    name: 'Throat-Finder',
    flavor: 'Hurt people forget to keep their chin down.',
    effectAtRank: (r) => fx('throat-finder', { n: r * 2 }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'rogue') return c;
      return { ...c, permanentWoundedTargetDamage: (c.permanentWoundedTargetDamage ?? 0) + 2 };
    },
    kind: 'permanent',
  },
  {
    id: 'cat-feet',
    category: 'survival',
    classId: 'rogue',
    name: 'Cat Feet',
    flavor: "You haven't been where the blow lands in years.",
    effectAtRank: (r) => fx('cat-feet', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'rogue') return c;
      return addPermanentBonus(c, 'ac', 1);
    },
    kind: 'permanent',
  },

  // ─── CLASS: WIZARD ───────────────────────────────────────────────────────
  {
    id: 'arcane-focus',
    category: 'offense',
    classId: 'wizard',
    name: 'Arcane Focus',
    flavor: 'A pebble from the Wellspring. It points at things when you think about them.',
    effectAtRank: (r) => fx('arcane-focus', { n: r }),
    costForRank: (r) => rankCost(100, r),
    maxRank: 3,
    apply: (c) => (c.classId !== 'wizard' ? c : addPermanentBonus(c, 'spellAttack', 1)),
    kind: 'permanent',
  },
  {
    id: 'burning-tongue',
    category: 'offense',
    classId: 'wizard',
    name: 'Burning Tongue',
    flavor:
      'Mielikki burned one word into the back of your throat. Soup has never tasted the same.',
    effectAtRank: (r) => fx('burning-tongue', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 5,
    apply: (c) => (c.classId !== 'wizard' ? c : addPermanentBonus(c, 'spellDamage', 1)),
    kind: 'permanent',
  },
  {
    id: 'sigil-of-the-wakened-mind',
    category: 'offense',
    classId: 'wizard',
    name: 'Waking Sigil',
    flavor: 'A druid draws a rune over your eyes with cold mud. The world listens better now.',
    effectAtRank: (r) => fx('sigil-of-the-wakened-mind', { n: r }),
    costForRank: (r) => rankCost(180, r),
    maxRank: 3,
    apply: (c) => (c.classId !== 'wizard' ? c : addPermanentBonus(c, 'spellDc', 1)),
    kind: 'permanent',
  },

  // ─── CLASS: BARBARIAN ────────────────────────────────────────────────────
  {
    id: 'brutal-scars',
    category: 'offense',
    classId: 'barbarian',
    name: 'Brutal Scars',
    flavor: "Your old wounds healed crooked and hard. They'd like some company.",
    effectAtRank: (r) => fx('brutal-scars', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'barbarian') return c;
      return { ...c, permanentCritDamageBonus: (c.permanentCritDamageBonus ?? 0) + 1 };
    },
    kind: 'permanent',
  },
  {
    id: 'reckless-eye',
    category: 'offense',
    classId: 'barbarian',
    name: 'Reckless Eye',
    flavor: 'Once you stop guarding yourself, both your hands are free.',
    effectAtRank: (r) => fx('reckless-eye', { lo: 20 - r }),
    costForRank: (r) => rankCost(180, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'barbarian') return c;
      return addPermanentBonus(c, 'critRange', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'unbroken-hide',
    category: 'survival',
    classId: 'barbarian',
    name: 'Unbroken Hide',
    flavor: 'Mountain winters turned you to leather. You creak a bit when you bend.',
    effectAtRank: (r) => fx('unbroken-hide', { n: r * 8 }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 4,
    apply: (c) => {
      if (c.classId !== 'barbarian') return c;
      return addPermanentBonus(c, 'hp', 8);
    },
    kind: 'permanent',
  },
  {
    id: 'blood-frenzy',
    category: 'offense',
    classId: 'barbarian',
    name: 'Blood Frenzy',
    flavor: 'You smell blood and stop hearing anything else.',
    effectAtRank: (r) => fx('blood-frenzy', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'barbarian') return c;
      return { ...c, permanentWoundedTargetDamage: (c.permanentWoundedTargetDamage ?? 0) + 1 };
    },
    kind: 'permanent',
  },
  {
    id: 'thundering-arm',
    category: 'offense',
    classId: 'barbarian',
    name: 'Thundering Arm',
    flavor: 'Every life, your arm comes back a little heavier. Doors have started to worry.',
    effectAtRank: (r) => fx('thundering-arm', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 4,
    apply: (c) => {
      if (c.classId !== 'barbarian') return c;
      return addPermanentBonus(c, 'damage', 1);
    },
    kind: 'permanent',
  },

  // ─── CLASS: RANGER ───────────────────────────────────────────────────────
  {
    id: 'first-arrow',
    category: 'offense',
    classId: 'ranger',
    name: 'First Arrow',
    flavor: "It's in the air before anyone has asked who you are.",
    effectAtRank: (r) => fx('first-arrow', { n: r }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'ranger') return c;
      return { ...c, permanentFirstAttackDamage: (c.permanentFirstAttackDamage ?? 0) + 1 };
    },
    kind: 'permanent',
  },
  {
    id: 'colossus-slayer',
    category: 'offense',
    classId: 'ranger',
    name: 'Blood Trail',
    flavor: "You go after the one that limps. It's nothing personal.",
    effectAtRank: (r) => fx('colossus-slayer', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'ranger') return c;
      return { ...c, permanentWoundedTargetDamage: (c.permanentWoundedTargetDamage ?? 0) + 1 };
    },
    kind: 'permanent',
  },
  {
    id: 'hunters-eye',
    category: 'offense',
    classId: 'ranger',
    name: "Hunter's Eye",
    flavor: 'You see which leg they favor before they take a step.',
    effectAtRank: (r) => fx('hunters-eye', { n: r }),
    costForRank: (r) => rankCost(130, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'ranger') return c;
      return addPermanentBonus(c, 'attack', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'barbed-broadhead',
    category: 'offense',
    classId: 'ranger',
    name: 'Barbed Head',
    flavor: 'It goes in easily. Coming out is another matter.',
    effectAtRank: (r) => fx('barbed-broadhead', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'ranger') return c;
      return { ...c, permanentCritDamageBonus: (c.permanentCritDamageBonus ?? 0) + 1 };
    },
    kind: 'permanent',
  },
  {
    id: 'wilds-patience',
    category: 'survival',
    classId: 'ranger',
    name: "Wolf's Patience",
    flavor: "You once waited three days for a deer. A long road doesn't scare you.",
    effectAtRank: (r) => fx('wilds-patience', { n: r * 5 }),
    costForRank: (r) => rankCost(110, r),
    maxRank: 4,
    apply: (c) => {
      if (c.classId !== 'ranger') return c;
      return addPermanentBonus(c, 'hp', 5);
    },
    kind: 'permanent',
  },

  // ─── CLASS: DRUID ────────────────────────────────────────────────────────
  {
    id: 'primal-reservoir',
    category: 'survival',
    classId: 'druid',
    name: 'Primal Reservoir',
    flavor: 'The bear in you sleeps with one eye open these days.',
    effectAtRank: (r) => fx('primal-reservoir', { count: r, n: r }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 2,
    apply: (c, rank) => {
      if (c.classId !== 'druid') return c;
      return setPermanentBonus(c, 'wildShapeUses', rank);
    },
    kind: 'delveStart',
  },
  {
    id: 'verdant-wrath',
    category: 'offense',
    classId: 'druid',
    name: 'Verdant Wrath',
    flavor: 'Forests are slow to get angry. This one got there.',
    effectAtRank: (r) => fx('verdant-wrath', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 4,
    apply: (c) => {
      if (c.classId !== 'druid') return c;
      return addPermanentBonus(c, 'spellDamage', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'deep-roots',
    category: 'offense',
    classId: 'druid',
    name: 'Deep Roots',
    flavor: "You sleep with your feet in the pool. In the morning you aren't thirsty.",
    effectAtRank: (r) => fx('deep-roots', { count: r, n: r }),
    costForRank: (r) => rankCost(160, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'druid') return c;
      return addPermanentBonus(c, 'bonusSpellSlotsL1', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'storms-eye',
    category: 'offense',
    classId: 'druid',
    name: "Storm's Eye",
    flavor: 'Rain always finds the hole in the roof. So do your spells.',
    effectAtRank: (r) => fx('storms-eye', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'druid') return c;
      return addPermanentBonus(c, 'spellDc', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'thornbound-husk',
    category: 'survival',
    classId: 'druid',
    name: 'Thorn Husk',
    flavor: 'You wake with bark on your knuckles. It itches, but it stops knives.',
    effectAtRank: (r) => fx('thornbound-husk', { n: r * 6 }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 4,
    apply: (c) => {
      if (c.classId !== 'druid') return c;
      return addPermanentBonus(c, 'hp', 6);
    },
    kind: 'permanent',
  },

  // ─── CLASS: MONK ─────────────────────────────────────────────────────────
  {
    id: 'brimming-well',
    category: 'survival',
    classId: 'monk',
    name: 'Brimming Well',
    flavor: 'You can hold your breath until everyone else gets bored.',
    effectAtRank: (r) => fx('brimming-well', { count: r, n: r }),
    costForRank: (r) => rankCost(110, r),
    maxRank: 2,
    apply: (c, rank) => {
      if (c.classId !== 'monk') return c;
      return setPermanentBonus(c, 'kiPoints', rank);
    },
    kind: 'delveStart',
  },
  {
    id: 'pressure-points',
    category: 'offense',
    classId: 'monk',
    name: 'Pressure Points',
    flavor:
      'An old monk put one finger on your neck and you slept for two days. Then he taught you where.',
    effectAtRank: (r) => fx('pressure-points', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'monk') return c;
      return { ...c, permanentCritDamageBonus: (c.permanentCritDamageBonus ?? 0) + 1 };
    },
    kind: 'permanent',
  },
  {
    id: 'opening-palm',
    category: 'offense',
    classId: 'monk',
    name: 'Opening Palm',
    flavor: 'The first move they teach you, and the last one you stop practicing.',
    effectAtRank: (r) => fx('opening-palm', { n: r }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'monk') return c;
      return { ...c, permanentFirstAttackDamage: (c.permanentFirstAttackDamage ?? 0) + 1 };
    },
    kind: 'permanent',
  },
  {
    id: 'flowing-water',
    category: 'survival',
    classId: 'monk',
    name: 'Flowing Water',
    flavor: "You can punch a river all day. The river won't mind.",
    effectAtRank: (r) => fx('flowing-water', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'monk') return c;
      return addPermanentBonus(c, 'ac', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'crippling-strike',
    category: 'offense',
    classId: 'monk',
    name: 'Mercy Strike',
    flavor: 'The masters called it mercy. They were smiling.',
    effectAtRank: (r) => fx('crippling-strike', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'monk') return c;
      return { ...c, permanentWoundedTargetDamage: (c.permanentWoundedTargetDamage ?? 0) + 1 };
    },
    kind: 'permanent',
  },

  // ─── CLASS: WIZARD (caster slot) ─────────────────────────────────────────
  {
    id: 'wellspring-of-mysteries',
    category: 'offense',
    classId: 'wizard',
    name: 'Blank Page',
    flavor: 'Torn from a book nobody has written yet. It fills itself in every morning.',
    effectAtRank: (r) => fx('wellspring-of-mysteries', { count: r, n: r }),
    costForRank: (r) => rankCost(160, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'wizard') return c;
      return addPermanentBonus(c, 'bonusSpellSlotsL1', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'mind-ward',
    category: 'survival',
    classId: 'wizard',
    name: 'Mind-Ward',
    flavor: 'A small knot of magic at the back of your head. It flinches before you do.',
    effectAtRank: (r) => fx('mind-ward', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'wizard') return c;
      return addPermanentBonus(c, 'ac', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'overchannel',
    category: 'offense',
    classId: 'wizard',
    name: 'Overchannel',
    flavor: 'Your teachers said never to pour in that much. They said it from very far away.',
    effectAtRank: (r) => fx('overchannel', { n: r }),
    costForRank: (r) => rankCost(160, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'wizard') return c;
      return addPermanentBonus(c, 'spellDamage', 1);
    },
    kind: 'permanent',
  },

  // ─── CLASS: BARD ─────────────────────────────────────────────────────────
  {
    id: 'wellspring-refrain',
    category: 'survival',
    classId: 'bard',
    name: 'Extra Verse',
    flavor: "There's a tune in the water. Each time you wake up humming one more line of it.",
    effectAtRank: (r) => fx('wellspring-refrain', { count: r, n: r }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 2,
    apply: (c, rank) => {
      if (c.classId !== 'bard') return c;
      return setPermanentBonus(c, 'inspirationDice', rank);
    },
    kind: 'permanent',
  },
  {
    id: 'cutting-verse',
    category: 'offense',
    classId: 'bard',
    name: 'Cutting Verse',
    flavor: 'It rhymes with their name. Nobody forgives that.',
    effectAtRank: (r) => fx('cutting-verse', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 4,
    apply: (c) => {
      if (c.classId !== 'bard') return c;
      return addPermanentBonus(c, 'spellDamage', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'piercing-key',
    category: 'offense',
    classId: 'bard',
    name: 'Piercing Key',
    flavor: 'One very high note. Dogs leave the room.',
    effectAtRank: (r) => fx('piercing-key', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'bard') return c;
      return addPermanentBonus(c, 'spellDc', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'practiced-hand',
    category: 'offense',
    classId: 'bard',
    name: 'Practiced Hand',
    flavor: "The rapier and the lute use the same wrist. Don't tell your lute teacher.",
    effectAtRank: (r) => fx('practiced-hand', { n: r }),
    costForRank: (r) => rankCost(130, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'bard') return c;
      return addPermanentBonus(addPermanentBonus(c, 'attack', 1), 'spellAttack', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'crowd-pleaser',
    category: 'survival',
    classId: 'bard',
    name: 'Crowd-Pleaser',
    flavor: 'You always save some breath for the encore. Nobody down here has asked for one yet.',
    effectAtRank: (r) => fx('crowd-pleaser', { n: r * 5 }),
    costForRank: (r) => rankCost(110, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'bard') return c;
      return addPermanentBonus(c, 'hp', 5);
    },
    kind: 'permanent',
  },

  // ─── CLASS: PALADIN ──────────────────────────────────────────────────────
  {
    id: 'deepwell-mercy',
    category: 'survival',
    classId: 'paladin',
    name: 'Deep Mercy',
    flavor: 'Your hands are warm now even before you pray.',
    effectAtRank: (r) => fx('deepwell-mercy', { n: r * 4 }),
    costForRank: (r) => rankCost(120, r),
    maxRank: 3,
    apply: (c, rank) => {
      if (c.classId !== 'paladin') return c;
      return setPermanentBonus(c, 'layOnHands', rank * 4);
    },
    kind: 'permanent',
  },
  {
    id: 'radiant-oath',
    category: 'offense',
    classId: 'paladin',
    name: 'Radiant Oath',
    flavor: 'You swore it out loud once. Your sword was listening.',
    effectAtRank: (r) => fx('radiant-oath', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'paladin') return c;
      return addPermanentBonus(c, 'damage', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'sworn-aim',
    category: 'offense',
    classId: 'paladin',
    name: 'Sworn Aim',
    flavor: 'You promised not to miss. You take promises seriously.',
    effectAtRank: (r) => fx('sworn-aim', { n: r }),
    costForRank: (r) => rankCost(130, r),
    maxRank: 3,
    apply: (c) => {
      if (c.classId !== 'paladin') return c;
      return addPermanentBonus(c, 'attack', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'consecrated-plate',
    category: 'survival',
    classId: 'paladin',
    name: 'Blessed Plate',
    flavor: 'Pip got blessed at the same time. He was sitting on it.',
    effectAtRank: (r) => fx('consecrated-plate', { n: r }),
    costForRank: (r) => rankCost(150, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'paladin') return c;
      return addPermanentBonus(c, 'ac', 1);
    },
    kind: 'permanent',
  },
  {
    id: 'avenging-strike',
    category: 'offense',
    classId: 'paladin',
    name: 'Avenging Strike',
    flavor: "You don't hit people when they're down. You hit them on the way.",
    effectAtRank: (r) => fx('avenging-strike', { n: r }),
    costForRank: (r) => rankCost(140, r),
    maxRank: 2,
    apply: (c) => {
      if (c.classId !== 'paladin') return c;
      return { ...c, permanentWoundedTargetDamage: (c.permanentWoundedTargetDamage ?? 0) + 1 };
    },
    kind: 'permanent',
  },
];

const BY_ID = new Map(RAW.map((u) => [u.id, u]));

/**
 * The renown price to buy `rank` of `upgrade`, scaled by the soul's ascension
 * STANDING (metaStore.ascensionUnlocked). The base curve is `costForRank`; a
 * higher standing soul earns more renown per run (ascension.renownMult) and the
 * Grove asks correspondingly more for the same depth. At Ascension 0 the
 * multiplier is 1, so a first-chain price is unchanged. This is the single source
 * of truth for the scaled price — both the purchase path (metaStore) and the
 * Grove display read it.
 */
export function groveUpgradeCost(upgrade: Upgrade, rank: number, ascensionLevel: number): number {
  return Math.round(upgrade.costForRank(rank) * ascensionUpgradeCostMult(ascensionLevel));
}

export function getUpgrade(id: string): Upgrade {
  const u = BY_ID.get(id);
  if (!u) throw new Error(`Upgrade not found: ${id}`);
  return u;
}

/** Safe variant: returns undefined for unknown ids (used by migrations). */
export function findUpgrade(id: string): Upgrade | undefined {
  return BY_ID.get(id);
}

export function listUpgrades(): Upgrade[] {
  return RAW;
}

/** Shared (class-agnostic) nodes in a functional category, for the shared tabs. */
export function listUpgradesByCategory(category: UpgradeCategory): Upgrade[] {
  return RAW.filter((u) => !u.classId && u.category === category);
}

/** Class-specific nodes for a given class, for that class's Grove tab. */
export function listClassUpgrades(classId: ClassId): Upgrade[] {
  return RAW.filter((u) => u.classId === classId);
}

export const UPGRADE_CATEGORIES: UpgradeCategory[] = [
  'survival',
  'offense',
  'economy',
  'fortune',
  'soul',
];

/**
 * Highest game-speed multiplier the account has unlocked at the Grove.
 * ×2 and ×4 are renown purchases (wheel-quickened / wheel-unbound); ×1 is
 * always available. ×4 implies nothing about ×2 — each is its own purchase —
 * but the clamp below naturally lets an owned ×4 stand alone. The speed
 * controls stay VISIBLE at every tier and render locked tiers greyed; the
 * single enforcement point is useGameSpeed(), which clamps the persisted
 * setting to this ceiling so a pre-gate save can't keep a speed it no longer
 * owns.
 */
export function maxUnlockedSpeed(unlocked: Record<string, number>): 1 | 2 | 4 {
  if ((unlocked['wheel-unbound'] ?? 0) >= 1) return 4;
  if ((unlocked['wheel-quickened'] ?? 0) >= 1) return 2;
  return 1;
}
