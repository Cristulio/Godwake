import type { Weapon } from '../../../schemas/item';
import { t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState, MonsterInstance } from '../../../types/combat';
import { rogueCunningActionMax } from '../../character/actions';
import { isRangedWeapon } from '../../character/equip';
import type { DiceRoller } from '../../dice';
import { hasPower, wearsPowers, type Power } from '../../items/worn';
import { applyDamage } from '../attack/damage';
import { isPlayerParalyzed } from '../holdPerson';
import { isInTheLight } from './resist';
import { stunUnlessSaved } from '../stun';
import { combatResult, patchResources, type CombatActionResult } from '../types';
import { attachCombatVfx } from '../vfx';
import { attacked, critHit, isMarked, tideIsIn } from './damage';
import {
  foeOf, heroesTurn, isDone, isSpent, livingFoes, nameOf, recall, recallTurn, remember, rememberTurn, setDone, spend, stagger, tell, withId, worked,
} from './memory';

/** Attacks that powers still give this turn, besides the Attack action. */
export function swingsFromPowers(state: CombatState, character: Readonly<Character>): number {
  if (!heroesTurn(state) || isPlayerParalyzed(character)) return 0;
  return (recallTurn(state).moreSwings ?? 0) + (lastCoinReady(state, character) ? 1 : 0);
}

const lastCoinReady = (state: CombatState, character: Readonly<Character>): boolean =>
  character.hp.current < character.hp.max / 2 && !isDone(state, 'last-coin') && hasPower(character, 'last-coin');

export function spendSwingFromPowers(state: CombatState): CombatState {
  const more = recallTurn(state).moreSwings ?? 0;
  return more > 0 ? rememberTurn(state, { moreSwings: more - 1 }) : worked(setDone(state, 'last-coin'), 'last-coin');
}

/** Second Opinion: the second attack of a turn whose first one missed can't miss. Selene's Beacon: nor can any on an enemy below half HP. */
export function surelyHits(state: CombatState, character: Readonly<Character>, targetId: string): Power | undefined {
  if (heroesTurn(state) && recallTurn(state).swings === 1 && recallTurn(state).firstMissed && hasPower(character, 'second-opinion')) return 'second-opinion';
  return isInTheLight(state, character, targetId) ? 'selene-beacon' : undefined;
}

/** The power that turns this hit into a crit, if one does. */
export function surelyCrits(state: CombatState, character: Readonly<Character>, targetId: string): Power | undefined {
  if (hasPower(character, 'first-impression') && !recall(state).hits?.[targetId]) return 'first-impression';
  if (tideIsIn(state, character)) return 'selene-tide';
  return recall(state).nextCrits && hasPower(character, 'long-goodbye') ? 'long-goodbye' : undefined;
}

/** Nightveil Garb allows a second Sneak Attack a turn, on another enemy. */
export function mayStillSneak(state: CombatState, character: Readonly<Character>, targetId: string): boolean {
  if (!state.sneakAttackUsedThisTurn) return true;
  const { sneaked } = recallTurn(state);
  return hasPower(character, 'nightveil-garb-3') && sneaked?.length === 1 && sneaked[0] !== targetId;
}

/** Turns saved in the Ember Jar that went into the flurry or the stun this blow belongs to. */
export function embersBehind(state: CombatState, kind: { flurry: boolean; stunning: boolean }): number {
  const { emberMove } = recall(state);
  if (!emberMove) return 0;
  return (emberMove.move === 'flurry-of-blows' ? kind.flurry : kind.stunning) ? emberMove.embers : 0;
}

/** The enemy a shot goes on to: the next one in the line that still stands. */
export function enemyBehind(state: CombatState, targetId: string): MonsterInstance | undefined {
  const line = state.combatants.flatMap((c) => (c.kind === 'monster' ? [c.instance] : []));
  return line.slice(line.findIndex((foe) => foe.id === targetId) + 1).find((foe) => foe.hp.current > 0);
}

/** Dancing Shoes: a crit gives one more attack, once a turn. */
export function critMade(state: CombatState, character: Readonly<Character>): CombatState {
  if (!heroesTurn(state) || !hasPower(character, 'dancing-shoes') || isDone(state, 'dancing-shoes')) return state;
  const next = rememberTurn(setDone(worked(state, 'dancing-shoes'), 'dancing-shoes'), { moreSwings: (recallTurn(state).moreSwings ?? 0) + 1 });
  return tell(next, t('combat.log.moreSwings', { item: nameOf('dancing-shoes'), name: character.name }));
}

export const otherMarked = (state: CombatState, targetId: string): string | undefined =>
  isMarked(state, targetId) ? livingFoes(state).find((foe) => foe.id !== targetId && isMarked(state, foe.id))?.id : undefined;

/** An attack has been made, whatever came of it. */
export function swingMade(state: CombatState, character: Readonly<Character>, targetId: string, hit: boolean): CombatState {
  if (!wearsPowers(character) || !heroesTurn(state)) return state;
  let next = state;
  if (hasPower(character, 'second-opinion')) {
    const { swings = 0, firstMissed } = recallTurn(next);
    next = rememberTurn(next, { swings: swings + 1, firstMissed: swings === 0 ? !hit : firstMissed });
  }
  return hasPower(character, 'wandering-soles') ? attacked(next, targetId) : next;
}

export interface Landed {
  targetId: string;
  weapon: Weapon;
  /** Damage that got through, with whatever was left over. */
  damage: number;
  crit: boolean;
  /** One of the strikes of a Flurry of Blows. */
  flurry: boolean;
  /** The blow that carries a Stunning Strike. */
  stunning: boolean;
  sneaked: boolean;
  /** The other marked enemy, when this one carried a mark too. */
  otherMarked?: string;
  roller: DiceRoller;
}

/** What a weapon's hit sets off once its own damage is done. */
export function afterSwing(state: CombatState, character: Character, blow: Landed): CombatActionResult {
  if (!wearsPowers(character)) return combatResult(state, character);
  const { targetId, weapon, damage } = blow;
  let next = state, hero = character;
  if (recall(next).nextCrits) next = remember(next, { nextCrits: false });
  if (blow.stunning && recall(next).emberMove?.move === 'stunning-strike') next = remember(next, { emberMove: undefined });

  if (blow.crit) ({ state: next, character: hero } = critHit(critMade(next, hero), hero));
  if (blow.sneaked) ({ state: next, character: hero } = afterSneak(next, hero, targetId));

  const share = Math.round(damage / 2);
  const spill = (power: Power, foe: MonsterInstance | undefined) => {
    if (!foe || share <= 0) return;
    const dealt = applyDamage(attachCombatVfx(worked(next, power), isRangedWeapon(weapon) ? 'bow-shot' : 'slash', 'player', foe.id), foe.id, [{ amount: share, type: weapon.damageType }], hero, { settled: true });
    next = tell(dealt.state, t('combat.log.alsoHits', { item: nameOf(power), target: foe.displayName, dmg: dealt.landed }) + dealt.note, 'damage');
    hero = dealt.character;
  };
  if (isRangedWeapon(weapon) && hasPower(hero, 'two-birds')) spill('two-birds', enemyBehind(next, targetId));
  if (blow.otherMarked && hasPower(hero, 'wolfpack-kit-3')) spill('wolfpack-kit-3', livingFoes(next).find((foe) => foe.id === blow.otherMarked));
  if (blow.flurry && hasPower(hero, 'cloudstep-regalia-3') && !foeOf(next, targetId)?.staggeredTurns) {
    const tried = stunUnlessSaved(next, hero, targetId, blow.roller);
    next = tried.stunned ? worked(tried.state, 'cloudstep-regalia-3') : tried.state;
  }
  return combatResult(next, hero);
}

function afterSneak(state: CombatState, character: Character, targetId: string): CombatActionResult {
  let next = hasPower(character, 'nightveil-garb-3') ? rememberTurn(state, { sneaked: withId(recallTurn(state).sneaked, targetId) }) : state;
  let hero = character;
  const alive = (foeOf(next, targetId)?.hp.current ?? 0) > 0;
  if (hasPower(hero, 'quiet-word') && !isSpent(next, 'quiet-word')) {
    next = spend(next, 'quiet-word');
    if (alive) next = tell(stagger(worked(next, 'quiet-word'), targetId), t('combat.log.stunned', { target: foeOf(next, targetId)!.displayName }));
  }
  const uses = hero.resources.cunningActionUsesRemaining ?? 0;
  if (!alive && hasPower(hero, 'nightveil-garb-2') && uses < rogueCunningActionMax(hero)) {
    hero = patchResources(hero, { cunningActionUsesRemaining: uses + 1 });
    next = tell(worked(next, 'nightveil-garb-2'), t('combat.log.cunningRegen', { name: hero.name }));
  }
  return combatResult(next, hero);
}
