import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import type { ConditionName } from '../../../types/conditions';
import { hasPower, type Power } from '../../items/worn';
import { applyDamage } from '../attack/damage';
import { strikeOnce, type AttackContext } from '../attack/playerAttack';
import { combatResult, type CombatActionResult } from '../types';
import { computeAC } from '../../character/derived';
import { plainHit } from '../plainHit';
import { foeOf, isSpent, livingFoes, nameOf, patchFoe, recall, remember, spend, tell, withId, worked, workedOnce } from './memory';
import { mostFromOneHit } from './toll';

const VEIL = 'selene-veil';

/** The power that makes this attack miss whatever its die says: the first one of a round for a coat, the first one of the fight for a veil. */
export function whatMakesItMiss(state: CombatState, character: Readonly<Character>): Power | undefined {
  if (hasPower(character, VEIL) && !isSpent(state, VEIL)) return VEIL;
  return hasPower(character, 'fencers-coat') && recall(state).fencedRound !== state.round ? 'fencers-coat' : undefined;
}

export const firstAttackMissed = (state: CombatState, by: Power): CombatState => {
  const told = worked(state, by);
  return tell(by === VEIL ? spend(told, VEIL) : remember(told, { fencedRound: state.round }), t('combat.log.firstAttackMisses', { item: nameOf(by) }));
};

/** Eos's Mantle: what every enemy misses on its d20 in the first round. */
export const startledAim = (state: CombatState, character: Readonly<Character>): number => (state.round === 1 && hasPower(character, 'eos-mantle') ? 4 : 0);

/** Armor with what depends on who is in the fight. Silvanus's Root: 1 more for each living enemy after the first. */
export const armorNow = (state: CombatState, character: Readonly<Character>): number =>
  computeAC(character) + (hasPower(character, 'silvanus-root') ? Math.max(0, livingFoes(state).length - 1) : 0);

/** The share of a hit that gets through what the hero has been given or has drunk. `charged`: it took the enemy a turn to prepare. */
export function shareTaken(state: CombatState, character: Readonly<Character>, charged: boolean): { times: number; by: Power[] } {
  const shares: [Power, boolean, number][] = [
    ['potion-of-stone', true, 0.5],
    ['argus-watch', charged, 0.5],
    ['atlas-forbearance', character.hp.current < character.hp.max / 2, 0.75],
    ['atlas-shoulders', recall(state).struckInRound === state.round, 0.75],
  ];
  const by = shares.filter(([power, when]) => when && hasPower(character, power));
  return { times: by.reduce((all, [, , share]) => all * share, 1), by: by.map(([power]) => power) };
}

/** What the hero wears for himself, once his own resistance has had its say. */
export function soften(state: CombatState, character: Readonly<Character>, amount: number, isHit: boolean): { state: CombatState; amount: number; by: Power[] } {
  const struck = isHit && hasPower(character, 'atlas-shoulders') ? remember(state, { struckInRound: state.round }) : state;
  if (isHit && amount > 0 && hasPower(character, 'bulwark-sigil') && !isSpent(state, 'bulwark-sigil')) {
    return { state: spend(worked(struck, 'bulwark-sigil'), 'bulwark-sigil'), amount: 0, by: ['bulwark-sigil'] };
  }
  const { times, by } = shareTaken(state, character, state.evasionWindowActive === true);
  const left = Math.round(amount * times), most = mostFromOneHit(character);
  const told = by.reduce(workedOnce, struck);
  return left > most ? { state: worked(told, 'wardstone-of-the-unbroken'), amount: most, by: [...by, 'wardstone-of-the-unbroken'] } : { state: told, amount: left, by: left === amount ? [] : by };
}

/** Old Grudge: it was this enemy. */
export const holdGrudge = (state: CombatState, character: Readonly<Character>, attackerId: string, damage: number): CombatState =>
  damage > 0 && hasPower(character, 'old-grudge') ? remember(state, { grudge: attackerId }) : state;

const THORN_SHARE = 0.25, HEDGE_SHARE = 0.5;

/** An enemy's attack has hit. Briar Coat gives it the same back on a raised guard, and Silvanus's Thorn a part of it always. */
export function afterBeingHit(state: CombatState, character: Character, attackerId: string, damage: number): CombatActionResult {
  const coat = character.guarding ? pricks(state, character, attackerId, damage, 'briar-coat') : combatResult(state, character);
  return pricks(coat.state, coat.character, attackerId, Math.round(damage * THORN_SHARE), 'silvanus-thorn');
}

/** Hedge: on a raised guard every attack costs the enemy who makes it, hit or miss. */
export const afterBeingAttacked = (state: CombatState, character: Character, attackerId: string): CombatActionResult =>
  character.guarding ? pricks(state, character, attackerId, hedgeOf(character), 'hedge') : combatResult(state, character);

/** Half of what the hero's own weapon does on an average hit, with nothing else counted. */
export const hedgeOf = (character: Readonly<Character>): number => Math.max(1, Math.round(plainHit(character) * HEDGE_SHARE));

function pricks(state: CombatState, character: Character, attackerId: string, damage: number, power: Power): CombatActionResult {
  const foe = foeOf(state, attackerId);
  if (damage <= 0 || character.hp.current <= 0 || !foe || foe.hp.current <= 0 || !hasPower(character, power)) return combatResult(state, character);
  const pricked = applyDamage(worked(state, power), attackerId, damage, character, { settled: true });
  return combatResult(tell(pricked.state, t('combat.log.alsoHits', { item: nameOf(power), target: foe.displayName, dmg: pricked.landed }), 'damage'), pricked.character);
}

/** An enemy's attack has missed. Low Door leaves it open next turn, and Open Door strikes it at once. */
export function afterBeingMissed(ctx: AttackContext, attackerId: string): CombatActionResult {
  const { state, character } = ctx, foe = foeOf(state, attackerId);
  if (!foe || foe.hp.current <= 0 || character.hp.current <= 0) return combatResult(state, character);
  if (character.guarding && hasPower(character, 'low-door')) {
    return combatResult(
      tell(remember(worked(state, 'low-door'), { open: withId(recall(state).open, attackerId) }), t('combat.log.leftOpen', { item: nameOf('low-door'), target: foe.displayName })),
      character,
    );
  }
  if (!hasPower(character, 'open-door')) return combatResult(state, character);
  const struck = strikeOnce({ ...ctx, state: tell(worked(state, 'open-door'), t('combat.log.answersMiss', { item: nameOf('open-door'), target: foe.displayName })) }, attackerId, { sure: true });
  // The blow the screens are waiting to show is still the enemy's, so this one is only told by its own lines.
  const before = new Set(state.log), log = struck.state.log.map((line) => (line.attack && !before.has(line) ? { ...line, attack: undefined } : line));
  return combatResult({ ...struck.state, log, lastAttack: state.lastAttack }, struck.character);
}

const CATCHING: readonly ConditionName[] = ['poisoned', 'blinded', 'frightened'];

/** Plague Mask: what an enemy does to the hero happens to it as well, for as long. */
export function catchToo(state: CombatState, character: Readonly<Character>, attackerId: string, name: ConditionName, rounds: number): CombatState {
  const foe = foeOf(state, attackerId);
  if (!foe || !CATCHING.includes(name) || !hasPower(character, 'plague-mask')) return state;
  const conditions = [...foe.conditions.filter((c) => c.name !== name), { name, duration: { kind: 'rounds' as const, value: rounds } }];
  return tell(worked(patchFoe(state, attackerId, { conditions }), 'plague-mask'), t(`combat.log.catches.${name}`, { item: nameOf('plague-mask'), target: foe.displayName }));
}
