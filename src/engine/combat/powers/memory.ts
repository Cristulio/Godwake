import { getLocalized, t } from '../../../i18n';
import type { CombatLogEntry, CombatState, MonsterInstance } from '../../../types/combat';
import type { PowerMemory, TurnMemory } from '../../../types/powers';
import { getItem } from '../../../content/items';
import { isBlessing } from '../../../content/blessings';
import { isGift } from '../../../content/gifts';
import { powerName, type Power } from '../../items/worn';
import { getActiveRoller } from '../../dice';
import { isRehearsal } from '../rehearsal';
import { appendLog } from '../log';

const NOTHING: PowerMemory = {}, FRESH: TurnMemory = {};

export const recall = (state: CombatState): PowerMemory => state.powers ?? NOTHING;
export const recallTurn = (state: CombatState): TurnMemory => state.powers?.turn ?? FRESH;
export const remember = (state: CombatState, patch: Partial<PowerMemory>): CombatState => ({ ...state, powers: { ...state.powers, ...patch } });
export const rememberTurn = (state: CombatState, patch: Partial<TurnMemory>): CombatState => remember(state, { turn: { ...state.powers?.turn, ...patch } });

/** Powers that work once a fight. */
export const isSpent = (state: CombatState, power: Power): boolean => recall(state).spent?.includes(power) === true;
export const spend = (state: CombatState, power: Power): CombatState => remember(state, { spent: [...(recall(state).spent ?? []), power] });
/** Powers that work once a turn. */
export const isDone = (state: CombatState, power: Power): boolean => recallTurn(state).done?.includes(power) === true;
export const setDone = (state: CombatState, power: Power): CombatState => rememberTurn(state, { done: [...(recallTurn(state).done ?? []), power] });

export const withId = (list: readonly string[] | undefined, id: string): string[] => (list?.includes(id) ? [...list] : [...(list ?? []), id]);

export function nameOf(power: Power): string {
  if (isBlessing(power)) return t(`blessings.${power}.name`);
  if (isGift(power)) return t(`gifts.${power}.name`);
  if (power === 'potion-of-strength' || power === 'potion-of-stone') return getLocalized('items', power, 'name', getItem(power).name);
  return t(`powers.${powerName(power)}.name`);
}

/** A throw of its own for what happens only sometimes. Nobody can promise it, so a forecast leaves it out. */
export const isLucky = (percent: number): boolean => !isRehearsal() && getActiveRoller().roll({ count: 1, die: 100, modifier: 0 }).total <= percent;

/** The stage says the name of whatever has just worked. */
export const worked = (state: CombatState, power: Power): CombatState => ({
  ...state,
  powerEvent: { id: (state.powerEvent?.id ?? 0) + 1, itemId: powerName(power) },
});

/** For what works all the time: said the first time in a fight, and not again at every blow. */
export const workedOnce = (state: CombatState, power: Power): CombatState =>
  recall(state).said?.includes(power) ? state : worked(remember(state, { said: [...(recall(state).said ?? []), power] }), power);

export const tell = (state: CombatState, text: string, kind: CombatLogEntry['kind'] = 'system'): CombatState =>
  appendLog(state, { id: state.log.length + 1, kind, text });

export const heroesTurn = (state: CombatState): boolean => state.turnOrder[state.currentTurnIndex] === 'player';

export function foeOf(state: CombatState, id: string): MonsterInstance | undefined {
  const c = state.combatants.find((q) => q.id === id);
  return c?.kind === 'monster' ? c.instance : undefined;
}

export const livingFoes = (state: CombatState): MonsterInstance[] =>
  state.combatants.flatMap((c) => (c.kind === 'monster' && c.instance.hp.current > 0 ? [c.instance] : []));

export const patchFoe = (state: CombatState, id: string, patch: Partial<MonsterInstance>): CombatState => ({
  ...state,
  combatants: state.combatants.map((c) => (c.kind === 'monster' && c.id === id ? { ...c, instance: { ...c.instance, ...patch } } : c)),
});

/** It loses its next turn. */
export const stagger = (state: CombatState, id: string): CombatState =>
  patchFoe(state, id, { staggeredTurns: Math.max(1, foeOf(state, id)?.staggeredTurns ?? 0) });
