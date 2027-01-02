import { BLESSINGS_OF, isBlessing, getBlessing, listBlessings, type BlessingId, type God } from '../content/blessings';
import { rankCost } from '../content/upgrades';
import { hasMagic } from '../engine/character/blessings';
import { bornScores, bornWith } from '../engine/character/initialize';
import { fitMaxHp } from '../engine/character/maxHp';
import { ascensionUpgradeCostMult } from '../engine/delve/ascension';
import type { ItemRef } from '../schemas/item';
import type { Character } from '../types/character';
import type { DelveState } from '../types/delve';
import type { PaidBack } from './persistMigration';

/**
 * Save version 24: quirks and camp boons are gone, blessings and potions are
 * new ones, and what a race gave is part of the hero. A hero who already has
 * `born` is a converted one, so this can run on every load.
 */

type Loose = Record<string, unknown>;

const GOD_OF: Record<string, God> = {
  tymoras: 'tyche', helms: 'argus', tempus: 'ares', mystras: 'hecate', lathanders: 'eos', selunes: 'selene', ilmaters: 'atlas', silvanus: 'silvanus',
};

const POTION: Record<string, string> = {
  'potion-of-greater-healing': 'potion-of-healing',
  'potion-of-superior-healing': 'potion-of-healing',
  'potion-of-heroism': 'potion-of-healing',
  'potion-of-vigor': 'potion-of-healing',
  antitoxin: 'potion-of-healing',
  'elixir-of-iron': 'potion-of-stone',
  'oil-of-sharpness': 'potion-of-strength',
};

/** One new blessing for each old one: the same name if there is one, or else another of the same god, or of any god. */
function newBlessings(old: readonly string[], character: Pick<Character, 'resources'>): BlessingId[] {
  const magic = hasMagic(character), got: BlessingId[] = [];
  for (const id of old) {
    const [, whose, what] = /^(\w+)-(.+)$/.exec(id) ?? [], god = GOD_OF[whose];
    const fits = (b: string | undefined): b is BlessingId => b !== undefined && isBlessing(b) && !got.includes(b) && (magic || !getBlessing(b).magic);
    const found = [`${god}-${what}`, ...(god ? BLESSINGS_OF[god] : []), ...listBlessings().filter((b) => b.gods.length === 1).map((b) => b.id)].find(fits);
    if (found) got.push(found);
  }
  return got;
}

/** Old potions become new ones wherever an item can be: the pack, a reward not taken yet, a room. */
function newPotions<T>(value: T): T {
  if (Array.isArray(value)) return value.map(newPotions) as T;
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, key === 'itemId' && typeof inner === 'string' ? (POTION[inner] ?? inner) : newPotions(inner)])) as T;
}

const GONE = [
  'quirks', 'campBoons', 'permanentRenownBonusPerBane', 'delveStabiliseBonus', 'poisonImmuneEncounter', 'damageReductionEncounter', 'attackBonusEncounter', 'damageBonusEncounter',
];

function newHero(old: Character): Character {
  const hero = { ...old } as Character & Loose;
  for (const field of GONE) delete hero[field];
  const { stabilisesUsed: _, quirkRerollMissesRemaining: rerolls, ...budgets } = (hero.delveBudgets ?? {}) as Loose;
  if (hero.delveBudgets) hero.delveBudgets = { ...budgets, ...(typeof rerolls === 'number' && rerolls > 0 ? { rerollsLeft: rerolls } : {}) };
  if (hero.resources) {
    const { vitalityRegenTurnsRemaining: _turns, vitalityRegenHealPerTurn: _heal, ...resources } = hero.resources as unknown as Loose;
    hero.resources = resources as unknown as Character['resources'];
  }
  if (Array.isArray(hero.inventory)) hero.inventory = newPotions<ItemRef[]>(hero.inventory);
  try {
    hero.born = bornWith(hero.raceId);
    hero.baseAbilityScores = bornScores(hero.baseAbilityScores, hero.raceId);
  } catch {
    hero.born = { hpPerLevel: 0, resists: [] };
  }
  hero.blessings = hero.resources ? newBlessings(hero.blessings ?? [], hero) : [];
  return hero.blessings.includes('atlas-crown') ? fitMaxHp(hero) : hero;
}

function newRun(old: DelveState, hero: Character): DelveState {
  const { campBoons: _, campRisk: _risk, campChoice, restChoice, altar, ...rest } = newPotions(old) as DelveState & Loose;
  const run = rest as unknown as DelveState, room = run.rooms?.[run.currentRoomIdx];
  const at = altar as { roomId: string; options?: string[]; chosen?: string | null; taken?: string[] } | undefined;
  // An altar or a camp already used stays used. One still open makes its offer again.
  if (at?.chosen) run.altar = { roomId: at.roomId, options: [], taken: newBlessings([at.chosen], hero) };
  if (room && (campChoice || restChoice)) run.camp = { roomId: room.id, did: restChoice === 'hone' ? 'smith' : 'rest' };
  return run;
}

/** What a hero's banes multiplied their renown by, when there were quirks. Most weighed 1. */
const BANES: Record<string, number> = {
  vertigo: 1, 'touched-beyond': 1, 'late-sleeper': 1, glassbone: 1, pinchpurse: 1, limping: 1.5, 'hollow-coin': 1, 'brittle-boned': 1.4, 'slow-to-rouse': 1.3, 'empty-purse': 1, squeamish: 1, 'faint-hearted': 1,
};

export function renownOfBanes(character: Character): number {
  const { quirks = [], permanentRenownBonusPerBane = 0 } = character as unknown as { quirks?: string[]; permanentRenownBonusPerBane?: number };
  return 1 + (0.2 + permanentRenownBonusPerBane) * quirks.reduce((sum, id) => sum + (BANES[id] ?? 0), 0);
}

/** What the two nodes that left the Grove cost, rank by rank. */
const REFUND: Record<string, number> = { 'hardier-soul': 80, 'soul-marrow': 200 };

/** At today's price for this soul: what was bought before an ascension comes back with a little more, never with less. */
function groveRenown(unlocked: Record<string, number>, ascension: number): number {
  const dearer = ascensionUpgradeCostMult(ascension);
  let back = 0;
  for (const [id, base] of Object.entries(REFUND)) {
    for (let rank = 1; rank <= (unlocked[id] ?? 0); rank++) back += Math.round(rankCost(base, rank) * dearer);
    delete unlocked[id];
  }
  return back;
}

/** Changes the snapshot in place. */
export function toGiftsAndBlessings(state: Loose, unlocked: Record<string, number>): void {
  delete state.quirksTutorialSeen;
  const back = groveRenown(unlocked, Number(state.ascensionUnlocked) || 0);
  const hero = state.character as Character | null | undefined;
  if (!hero) return;
  if (!hero.born) {
    state.character = newHero(hero);
    if (state.delve) state.delve = newRun(state.delve as DelveState, state.character as Character);
    const loot = state.lastLoot as { potions?: string[] } | null | undefined;
    if (loot?.potions) state.lastLoot = { ...loot, potions: loot.potions.map((id) => POTION[id] ?? id) };
    if (state.combat) {
      const { rerollMissesEncounterRemaining: _, bladeOfVowRerollsRemaining: _vow, ...combat } = state.combat as Loose;
      state.combat = combat;
    }
  }
  if (back > 0) {
    state.character = { ...(state.character as Character), renown: ((state.character as Character).renown ?? 0) + back };
    state.paidBack = { ...((state.paidBack as PaidBack | null) ?? { run: 0, relics: 0, relicRenown: 0 }), grove: back } satisfies PaidBack;
  }
}
