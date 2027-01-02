import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState, MonsterInstance } from '../../../types/combat';
import type { PowerMemory, SpellInFlight, TurnMemory } from '../../../types/powers';
import { critRange, isWildShaped, ragedHealAmount } from '../../character/derived';
import { heal, healOf } from '../../character/heal';
import { carry, potionRoom } from '../../character/potions';
import { getActiveRoller } from '../../dice';
import { hasPower, wearsPowers, type Power } from '../../items/worn';
import { combatResult, patchHp, patchResources, type CombatActionResult } from '../types';
import { grantTurn } from './extraTurn';
import { atRandom } from '../rehearsal';
import { foeOf, heroesTurn, isLucky, livingFoes, nameOf, patchFoe, recall, recallTurn, remember, rememberTurn, tell, withId, worked, workedOnce } from './memory';

/** How damage gets to an enemy. With nothing said it is the hero's but no hit: it burns, bleeds or spills over. */
export interface Blow {
  /** It is a hit: of a weapon, or of a blast that isn't a spell. Spells say so with `spellInFlight`. */
  hit?: 'weapon' | 'blast';
  /** Turns saved in the Ember Jar behind it. */
  embers?: number;
  /** A crit with the crown on is three normal hits. `once`: the share of the damage that only crits do, which isn't tripled. */
  tripled?: { once: number };
  /** What the enemy's d20 showed when it tried to resist. */
  face?: number;
  /** It was resisted, or missed, and only part of it gets through. */
  resisted?: boolean;
  /** The hero's own d20 made it a crit, and the amount counts that already. */
  crit?: boolean;
  /** The amount is final: it is a share of damage that was already worked out. */
  settled?: boolean;
  /** Somebody else's blow: none of the hero's powers care about it. */
  friend?: boolean;
}

interface Look {
  state: CombatState;
  hero: Readonly<Character>;
  memory: PowerMemory;
  turn: TurnMemory;
  foe: MonsterInstance;
  blow: Blow;
  spell?: SpellInFlight;
  /** By weapon, blast or spell. */
  isHit: boolean;
}

const EMBER_SHARE = 0.25, STREAK_SHARE = 0.1, STREAK_MOST = 5, LATE = 5, MARCH_SHARE = 0.1;

const isHurt = (hero: Readonly<Character>): boolean => hero.hp.current < hero.hp.max / 2;

/** What each power multiplies the damage by, 1 when it has nothing to say. Several of them multiply together. */
const FACTORS: Partial<Record<Power, (look: Look) => number>> = {
  'old-grudge': ({ memory, foe }) => (memory.grudge === foe.id ? 1.5 : 1),
  'low-door': ({ state, memory, foe }) => (heroesTurn(state) && memory.open?.includes(foe.id) ? 2 : 1),
  blindfold: () => 1.33,
  'early-bird': ({ state }) => (state.round >= LATE ? 0.75 : 1),
  'hunters-eye': ({ state, memory, foe }) =>
    (foeOf(state, memory.prey ?? '')?.hp.current ?? 0) > 0 ? (memory.prey === foe.id ? 1.33 : 0.67) : 1,
  'gauntlets-of-the-titan': ({ foe }) => (foe.hp.current > foe.hp.max * 0.75 ? 1.5 : 1),
  'wandering-soles': ({ memory, foe, isHit }) =>
    isHit && memory.lastAttacked?.length && !memory.lastAttacked.includes(foe.id) ? 1.5 : 1,
  'duelists-whetstone': ({ memory, foe, isHit }) =>
    isHit && memory.streak?.id === foe.id ? 1 + STREAK_SHARE * Math.min(STREAK_MOST, memory.streak.hits) : 1,
  'the-patient-man': ({ memory, isHit }) => (isHit && memory.afterGuard ? 2 : 1),
  'road-worn': ({ memory, isHit }) => (isHit && memory.tripleHit ? 3 : 1),
  'third-time': ({ memory, foe, blow }) => (blow.hit === 'weapon' && memory.hits?.[foe.id] === 2 ? 3 : 1),
  'loud-knuckles': ({ turn, blow }) => (blow.hit === 'weapon' && (turn.hits ?? 0) % 3 === 2 ? 2 : 1),
  'ember-jar': ({ blow, spell }) => 1 + EMBER_SHARE * (blow.embers ?? spell?.embers ?? 0),
  'crown-of-bad-ideas': ({ blow }) => (blow.tripled ? 3 - 2 * blow.tripled.once : 1),
  cinderwick: ({ memory, foe, spell }) => (spell?.type && memory.element?.[foe.id] && memory.element[foe.id] !== spell.type ? 2 : 1),
  'crowd-pleaser': ({ spell }) => (spell?.shared ? 0.5 : 1),
  'arcanists-study-2': ({ memory, foe, spell }) => (spell?.free && memory.spellHurt?.includes(foe.id) ? 2 : 1),
  glassbone: () => 1.4,
  'berserkers-patience': ({ hero }) => (isHurt(hero) ? 1.5 : 1),
  'potion-of-strength': () => 1.5,
  'ares-fury': ({ memory, isHit }) => (isHit && !memory.hasHit ? 2 : 1),
  'ares-bloodfury': ({ hero }) => (isHurt(hero) ? 1.3 : 1),
  'ares-march': ({ memory }) => 1 + MARCH_SHARE * (memory.marched ?? 0),
  'winning-streak': ({ memory }) => 1 + MARCH_SHARE * (memory.streaked ?? 0),
  'hecate-surge': ({ spell }) => (spell && !spell.free ? 1.3 : 1),
  'hecate-echo': ({ spell }) => (spell?.echo ? 0.6 : 1),
  'new-moon': ({ spell }) => (spell?.first ? 2 : 1),
  'tyche-gambit': ({ isHit }) => (isHit ? atRandom(0.5, 2, () => (getActiveRoller().roll('1d100').total - 1) / 99) : 1),
};

const ALL_THE_TIME: readonly Power[] = [
  'blindfold', 'early-bird', 'hunters-eye', 'glassbone', 'berserkers-patience', 'potion-of-strength', 'ares-bloodfury', 'ares-march', 'winning-streak', 'hecate-surge', 'hecate-echo', 'tyche-gambit',
];

/** With any of these, spells can crit as well. */
const CARES_ABOUT_CRITS: readonly Power[] = ['tyche-wink', 'ares-hunger', 'winning-streak', 'gamblers-soul'];

/** Spells have no d20 of the hero's, so the enemy's says it, the other way round: a 1 where a weapon needs a 20. */
function spellCrits({ state, hero, blow, spell }: Look): Power | undefined {
  if (!(spell || blow.face !== undefined) || blow.crit) return undefined;
  if (tideIsIn(state, hero)) return 'selene-tide';
  if (blow.face === undefined || blow.resisted) return undefined;
  return blow.face <= 21 - critRange(hero)[0] ? CARES_ABOUT_CRITS.find((power) => hasPower(hero, power)) : undefined;
}

/** Selene's Tide: whether the next hit is the first one of a third round. */
export const tideIsIn = (state: CombatState, character: Readonly<Character>): boolean =>
  state.round % 3 === 0 && recall(state).hitInRound !== state.round && hasPower(character, 'selene-tide');

/** Damage about to land on an enemy, with everything the hero wears counted in. */
export function raise(state: CombatState, character: Readonly<Character>, foe: MonsterInstance, amount: number, blow: Blow): { state: CombatState; amount: number; note: string; crit?: boolean } {
  if (amount <= 0 || blow.settled || blow.friend || !wearsPowers(character)) return { state, amount, note: '' };
  const memory = recall(state), spell = state.spellInFlight, isHit = !!(blow.hit || spell);
  const look: Look = { state, hero: character, memory, turn: recallTurn(state), foe, blow, spell, isHit };
  const by: Power[] = [];
  let times = 1, added = 0;
  for (const [power, factor] of Object.entries(FACTORS) as [Power, (look: Look) => number][]) {
    if (!hasPower(character, power)) continue;
    const f = factor(look);
    if (f === 1) continue;
    times *= f;
    by.push(power);
  }
  const crit = spellCrits(look);
  if (crit) {
    times *= 2;
    by.push(crit);
  }
  if (isHit && memory.scars && hasPower(character, 'scar-coat')) {
    added = memory.scars;
    by.push('scar-coat');
  }
  if (by.length === 0) return { state, amount, note: '' };
  // Scars go on top of what a crit triples: they are not part of a normal hit.
  const to = Math.max(1, Math.round((amount + added / (blow.tripled ? 3 : 1)) * times));
  let told = by.reduce((now, power) => (ALL_THE_TIME.includes(power) ? workedOnce(now, power) : worked(now, power)), state);
  if (crit && spell) told = { ...told, spellInFlight: { ...spell, crits: (spell.crits ?? 0) + 1 } };
  return {
    state: told,
    amount: to,
    crit: crit !== undefined,
    note: ` ${t('combat.log.powerDamage', { item: by.map(nameOf).join(', '), from: amount, to })}`,
  };
}

/** A hit, by weapon or by spell, has reached this enemy. */
export function afterHit(state: CombatState, character: Readonly<Character>, id: string, blow: Blow): CombatState {
  if (!(blow.hit || state.spellInFlight) || blow.settled || blow.friend || !wearsPowers(character)) return state;
  const memory = recall(state), spell = state.spellInFlight;
  let next = state;
  if (spell) next = { ...next, spellInFlight: { ...spell, landed: spell.landed || !blow.resisted, crits: (spell.crits ?? 0) + (blow.crit ? 1 : 0) } };
  if (hasPower(character, 'silvanus-venom')) next = envenom(next, id);
  if (hasPower(character, 'duelists-whetstone')) {
    next = remember(next, { streak: { id, hits: memory.streak?.id === id ? memory.streak.hits + 1 : 1 } });
  }
  if (memory.scars) next = remember(next, { scars: 0 });
  if (blow.hit === 'weapon') {
    next = struck(next, character, id);
    if (hasPower(character, 'loud-knuckles')) next = rememberTurn(next, { hits: (recallTurn(next).hits ?? 0) + 1 });
    next = spendFirstHit(next);
  }
  if (hasPower(character, 'wandering-soles')) next = attacked(next, id);
  return hasPower(character, 'crows-foot') ? delayCharge(next, id) : next;
}

/** An attack roll that hit, for the powers that count them by enemy. */
export function struck(state: CombatState, character: Readonly<Character>, id: string): CombatState {
  if (!hasPower(character, 'first-impression') && !hasPower(character, 'third-time')) return state;
  const { hits } = recall(state);
  return remember(state, { hits: { ...hits, [id]: (hits?.[id] ?? 0) + 1 } });
}

/** The powers that wait for one hit have had it. A spell or a blast is one hit, over when all its enemies have been hit. */
export function spendFirstHit(state: CombatState): CombatState {
  const { afterGuard, tripleHit, hitInRound } = recall(state);
  if (afterGuard || tripleHit) return remember(state, { afterGuard: false, tripleHit: false, hasHit: true, hitInRound: state.round });
  return hitInRound === state.round ? state : remember(state, { hasHit: true, hitInRound: state.round });
}

const VENOM_TURNS = 3;

/** Silvanus's Venom: 3 damage a turn, and 1 more for every 2 chapters. */
export const venomOf = (chapter: number): number => 3 + Math.floor(chapter / 2);

const envenom = (state: CombatState, id: string): CombatState =>
  (foeOf(state, id)?.hp.current ?? 0) > 0 ? patchFoe(state, id, { venom: { damage: venomOf(state.chapter ?? 1), turns: VENOM_TURNS } }) : state;

const HUNGER_SHARE = 0.08;

/** A crit has hit, by weapon, blast or spell. */
export function critHit(state: CombatState, character: Character): CombatActionResult {
  let next = state, hero = character;
  if (hasPower(hero, 'winning-streak')) next = remember(next, { streaked: (recall(next).streaked ?? 0) + 1 });
  const healed = healOf(hero, ragedHealAmount(hero, Math.round(hero.hp.max * HUNGER_SHARE)));
  if (healed > 0 && hero.hp.current > 0 && hasPower(hero, 'ares-hunger')) {
    hero = patchHp(hero, { current: hero.hp.current + healed });
    next = tell(worked(next, 'ares-hunger'), t('combat.log.powerHeals', { item: nameOf('ares-hunger'), n: healed }));
  }
  return combatResult(next, hero);
}

export const attacked = (state: CombatState, id: string): CombatState => rememberTurn(state, { attacked: withId(recallTurn(state).attacked, id) });

/** Crow's Foot: a charged attack hit while it is being prepared takes one turn more, once per enemy. */
function delayCharge(state: CombatState, id: string): CombatState {
  const foe = foeOf(state, id), delayed = recall(state).delayed;
  if (!foe?.pendingTelegraph || foe.hp.current <= 0 || delayed?.includes(id)) return state;
  const held = patchFoe(state, id, {
    pendingTelegraph: { ...foe.pendingTelegraph, delayed: true, resolveOnRound: foe.pendingTelegraph.resolveOnRound + 1 },
    intent: foe.intent && { ...foe.intent, imminent: false },
  });
  return tell(worked(remember(held, { delayed: withId(delayed, id) }), 'crows-foot'), t('combat.log.chargeDelayed', { target: foe.displayName }));
}

/** Before the first blow of the turn on an enemy at full HP, for the Mask of the Perfect Kill. */
export function sizeUp(state: CombatState, character: Readonly<Character>, foe: MonsterInstance, blow: Blow): CombatState {
  if (blow.friend || foe.hp.current < foe.hp.max || !heroesTurn(state) || !hasPower(character, 'mask-of-the-perfect-kill')) return state;
  return rememberTurn(state, { fromFull: withId(recallTurn(state).fromFull, foe.id) });
}

const FINISH_BELOW = 0.12, PURSE_CHANCE = 20;

/** Reaver's Chain: a hit that leaves an enemy with next to nothing finishes it. */
export function finishes(state: CombatState, character: Readonly<Character>, hp: number, max: number, blow: Blow): boolean {
  return hp > 0 && hp < max * FINISH_BELOW && !!(blow.hit || state.spellInFlight) && !blow.settled && !blow.friend && hasPower(character, 'reavers-chain');
}

/** An enemy the hero has just killed, with the damage that was left over. */
export function afterKill(state: CombatState, character: Character, id: string, spare: number, blow: Blow): CombatActionResult {
  if (blow.friend || !wearsPowers(character)) return combatResult(state, character);
  let next = state, hero = character;
  const rested = ragedHealAmount(hero, Math.round(hero.hp.max / 10));
  if (hasPower(hero, 'heartwood-talisman') && hero.hp.current > 0 && healOf(hero, rested) > 0) {
    next = tell(worked(next, 'heartwood-talisman'), t('combat.log.powerHeals', { item: nameOf('heartwood-talisman'), n: healOf(hero, rested) }));
    hero = heal(hero, rested);
  }
  if (hasPower(hero, 'ares-march')) next = worked(remember(next, { marched: (recall(next).marched ?? 0) + 1 }), 'ares-march');
  if (hasPower(hero, 'tyche-purse') && potionRoom(hero) > 0 && isLucky(PURSE_CHANCE)) {
    hero = carry(hero, { itemId: 'potion-of-healing' });
    next = tell(worked(next, 'tyche-purse'), t('combat.log.dropsPotion', { item: nameOf('tyche-purse'), target: foeOf(next, id)?.displayName ?? '' }));
  }
  if (spare > 0 && hasPower(hero, 'bears-share') && isWildShaped(hero)) {
    hero = patchHp(hero, { temp: hero.hp.temp + spare });
    next = tell(worked(next, 'bears-share'), t('combat.log.powerTempHp', { item: nameOf('bears-share'), n: spare }));
  }
  if (hasPower(hero, 'wolfpack-kit-2')) next = moveMark(next, id);
  if (!heroesTurn(next)) return combatResult(next, hero);

  const turn = recallTurn(next), kills = (turn.kills ?? 0) + 1;
  next = rememberTurn(next, { kills });
  if (turn.kiSpent && hasPower(hero, 'borrowed-breath')) {
    hero = patchResources(hero, { kiPointsRemaining: (hero.resources.kiPointsRemaining ?? 0) + turn.kiSpent });
    next = tell(worked(rememberTurn(next, { kiSpent: 0 }), 'borrowed-breath'), t('combat.log.kiBack', { name: hero.name, n: turn.kiSpent }));
  }
  if (livingFoes(next).length === 0) return combatResult(next, hero);
  if (turn.fromFull?.includes(id) && hasPower(hero, 'mask-of-the-perfect-kill')) {
    ({ state: next, character: hero } = grantTurn(next, hero, 'mask-of-the-perfect-kill'));
  }
  return kills === 2 && hasPower(hero, 'the-tally') ? grantTurn(next, hero, 'the-tally') : combatResult(next, hero);
}

/** Wolfpack Kit: the mark of a dead enemy goes to the one with the most HP that has none. */
function moveMark(state: CombatState, deadId: string): CombatState {
  const first = state.huntersMarkTargetId, second = recall(state).secondMark;
  if (deadId !== first && deadId !== second) return state;
  const next = livingFoes(state).filter((foe) => foe.id !== first && foe.id !== second).sort((a, b) => b.hp.current - a.hp.current)[0];
  if (!next) return state;
  const marked = deadId === first ? { ...state, huntersMarkTargetId: next.id } : remember(state, { secondMark: next.id });
  return tell(worked(marked, 'wolfpack-kit-2'), t('combat.log.markMoves', { target: next.displayName }));
}

/** The enemies that carry a mark. */
export const isMarked = (state: CombatState, id: string): boolean => state.huntersMarkTargetId === id || state.powers?.secondMark === id;

export const isBlinded = (state: CombatState, id: string): boolean => foeOf(state, id)?.conditions.some((c) => c.name === 'blinded') === true;

/** Duelist's Mask: against the last enemy the higher of two dice counts, even for a hero who is frightened or can't see. */
export const isDuel = (state: CombatState, character: Readonly<Character>): boolean =>
  hasPower(character, 'duelists-mask') && livingFoes(state).length === 1;

export const duelBegins = (state: CombatState): CombatState =>
  recall(state).said?.includes('duelists-mask') ? state : tell(workedOnce(state, 'duelists-mask'), t('combat.log.duel', { item: nameOf('duelists-mask') }));
