import { getSpell } from '../../../content/spells';
import { getLocalized, t } from '../../../i18n';
import type { Character } from '../../../types/character';
import type { CombatState } from '../../../types/combat';
import { characterHasMechanic } from '../../character/derived';
import { getActiveRoller } from '../../dice';
import { hasPower, wearsPowers } from '../../items/worn';
import { applyDamage, evaluateCombatEnd, loseHealth } from '../attack/damage';
import { bardInspirationLeft, bardInspirationMax, bardKnownSongs, fadeSongs } from '../bard';
import { isMartialClass, martialFlavor } from '../martialResource';
import { monkKitActive } from '../monk';
import { combatResult, patchResources, type CombatActionResult } from '../types';
import { grantTurn } from './extraTurn';
import { livingFoes, nameOf, patchFoe, recall, recallTurn, remember, tell, worked } from './memory';

const MOST_EMBERS = 4, INSPIRATION_EVERY = 3;

/** The moves of this hero that take points or a slot, for Fool's Motley to pick from. */
export function costlyMoves(character: Character): string[] {
  const knows = (mechanic: string) => characterHasMechanic(character, mechanic);
  const martial = isMartialClass(character) ? ['martial-offense', 'martial-defense', 'martial-disrupt'] : [];
  const ki = monkKitActive(character) ? ['flurry-of-blows', 'patient-defense', 'stunning-strike', 'elemental-burst'] : [];
  const spells = (character.resources.knownSpells ?? []).filter((id) => {
    const { level, effectKey } = getSpell(id);
    // Shield answers a blow by itself, and a wizard starts every fight in Mage Armor.
    return level > 0 && effectKey !== 'shield' && effectKey !== 'mage-armor';
  });
  return [
    ...[...martial, ...ki, 'cunning-action', 'divine-smite'].filter(knows),
    ...(bardKnownSongs(character).length > 0 ? ['bard-song'] : []),
    ...spells,
  ];
}

/** What the screens call the move that `freeMove` names. */
export function moveName(character: Character, move: string): string {
  const flavor = martialFlavor(character);
  switch (move) {
    case 'martial-offense': return flavor?.offense ?? move;
    case 'martial-defense': return flavor?.defense ?? move;
    case 'martial-disrupt': return flavor?.disrupt ?? move;
    case 'flurry-of-blows': return t('combat.move.flurry');
    case 'patient-defense': return t('combat.move.patientDefense');
    case 'stunning-strike': return t('combat.move.stunningStrike');
    case 'elemental-burst': return t('combat.move.elementalBurst');
    case 'cunning-action': return t('combat.move.cunning');
    case 'divine-smite': return t('combat.move.divineSmite');
    case 'bard-song': return t('combat.move.changeSong');
    default: return getLocalized('spells', move, 'name', getSpell(move).name);
  }
}

function pickFreeMove(state: CombatState, character: Character): CombatState {
  const moves = costlyMoves(character);
  if (moves.length === 0 || !hasPower(character, 'fools-motley')) return state;
  const move = moves[(getActiveRoller().roll({ count: 1, die: 100, modifier: 0 }).total - 1) % moves.length];
  return tell(remember(worked(state, 'fools-motley'), { freeMove: move }), t('combat.log.freeMove', { item: nameOf('fools-motley'), move: moveName(character, move) }));
}

/** The fight is about to start: before the first turn, and before the shot that comes ahead of it. */
export function powersEnter(state: CombatState, character: Character, hpOnArrival: number): CombatActionResult {
  if (!wearsPowers(character)) return combatResult(state, character);
  let next = state;
  if (hpOnArrival < character.hp.max / 2 && hasPower(character, 'road-worn')) next = remember(next, { tripleHit: true });
  if (hasPower(character, 'hunters-eye')) {
    next = remember(next, { prey: livingFoes(next).sort((a, b) => b.hp.current - a.hp.current)[0]?.id });
  }
  if (next.turnOrder[0] === 'player') next = pickFreeMove(next, character);
  const early = (['early-bird', 'featherlight'] as const).find((power) => hasPower(character, power));
  return early ? grantTurn(next, character, early) : combatResult(next, character);
}

/** The hero's turn is over, whoever plays next. */
export function powersEndTurn(state: CombatState, character: Character): CombatState {
  if (!wearsPowers(character)) return state;
  const memory = recall(state), turn = recallTurn(state);
  let next = state;
  if (hasPower(character, 'ember-jar') && !turn.spentOne) {
    const embers = Math.min(MOST_EMBERS, (memory.embers ?? 0) + 1);
    next = tell(remember(next, { embers }), t('combat.log.emberSaved', { item: nameOf('ember-jar'), pct: embers * 25 }));
  }
  if (hasPower(character, 'waiting-shoes')) {
    next = remember(next, { waited: !character.actionEconomy.actionUsed && (state.playerAttacksThisTurn ?? 0) === 0 });
  }
  if (memory.deathless) next = remember(next, { deathless: memory.deathless - 1 });
  if (turn.attacked?.length) next = remember(next, { lastAttacked: turn.attacked });
  return next.powers ? remember(next, { turn: undefined, open: undefined, emberMove: undefined, hurt: false }) : next;
}

/** A turn of the hero starts. `again`: it is his second in a row, so no enemy has moved. */
export function powersStartTurn(state: CombatState, character: Character, again: boolean): CombatActionResult {
  if (!wearsPowers(character)) return combatResult(state, character);
  // A blow struck back at an enemy belongs to the enemies' turn, so this one starts from nothing.
  let next = recall(state).turn ? remember(state, { turn: undefined }) : state;
  let hero = again ? character : fadeSongs(character);
  if (recall(next).waited) {
    next = remember(next, { waited: false, turn: { secondAction: true } });
    next = tell(worked(next, 'waiting-shoes'), t('combat.log.twoActions', { item: nameOf('waiting-shoes'), name: hero.name }));
  }
  if (!again) {
    if (recall(next).fullGuard && !hero.guarding) next = remember(next, { fullGuard: false });
    if (hasPower(hero, 'long-goodbye') && !recall(next).hurt) {
      next = tell(remember(worked(next, 'long-goodbye'), { nextCrits: true }), t('combat.log.nextHitCrits', { item: nameOf('long-goodbye') }));
    }
    if (hasPower(hero, 'troubadours-motley-2') && next.round > 1 && (next.round - 1) % INSPIRATION_EVERY === 0 && bardInspirationLeft(hero) < bardInspirationMax(hero)) {
      hero = patchResources(hero, { inspirationDiceRemaining: bardInspirationLeft(hero) + 1 });
      next = tell(worked(next, 'troubadours-motley-2'), t('combat.log.inspirationBack', { name: hero.name }));
    }
    ({ state: next, character: hero } = payDebt(next, hero));
    if (next.status === 'active') ({ state: next, character: hero } = venomBites(next, hero));
    if (next.status !== 'active') return combatResult(next, hero);
  }
  return combatResult(pickFreeMove(next, hero), hero);
}

/** Silvanus's Venom: every poisoned enemy loses what its poison says, whatever it resists. */
function venomBites(state: CombatState, character: Character): CombatActionResult {
  let next = state, hero = character;
  for (const { id, venom, displayName } of livingFoes(state)) {
    if (!venom) continue;
    const bitten = applyDamage(patchFoe(next, id, { venom: venom.turns > 1 ? { ...venom, turns: venom.turns - 1 } : undefined }), id, venom.damage, hero, { settled: true });
    next = tell(bitten.state, t('combat.log.venomBites', { item: nameOf('silvanus-venom'), name: displayName, dmg: bitten.landed }), 'damage');
    hero = bitten.character;
  }
  return evaluateCombatEnd(next, hero);
}

/** Slow Debt: the thirds that were put off. */
function payDebt(state: CombatState, character: Character): CombatActionResult {
  const { debt } = recall(state);
  if (!debt || debt[0] + debt[1] === 0) return combatResult(state, character);
  const [due, later] = debt;
  const next = remember(state, { debt: [later, 0] });
  if (due === 0) return combatResult(next, character);
  const paid = loseHealth(tell(worked(next, 'slow-debt'), t('combat.log.debtPaid', { item: nameOf('slow-debt'), n: due }), 'damage'), character, due);
  return evaluateCombatEnd(paid.state, paid.character);
}
