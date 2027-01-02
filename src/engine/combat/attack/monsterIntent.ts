import type { Character } from '../../../types/character';
import type {
  CombatState,
  MonsterCombatant,
  MonsterInstance,
  MonsterIntent,
} from '../../../types/combat';
import type {
  Monster,
  MonsterAction,
  MonsterAttack,
  MonsterDebuff,
  MonsterSummon,
  MonsterSustain,
} from '../../../schemas/monster';
import { parseDiceExpression } from '../../dice';
import { getMonster } from '../../../content/monsters';
import { isPlayerParalyzed } from '../holdPerson';
import { conditionLasts, DEFAULT_WEAKENED_AMOUNT, playerHasCondition } from '../playerConditions';
import { hasPower, type Power } from '../../items/worn';
import { shareTaken, whatMakesItMiss } from '../powers/defence';
import { mostFromOneHit, sharpen } from '../powers/toll';

/**
 * enemy-telegraph: monster action selection + the intent telegraph derived from
 * it. Lives in its own module (rather than monsterAttack.ts) because both
 * createCombat.ts and turn.ts need to (re)select intents, and monsterAttack.ts
 * imports createCombat — keeping the picker here breaks that cycle.
 *
 * Pick-then-resolve: `selectMonsterIntent` chooses the next action ahead of the
 * player's turn; `resolveIntentAction` re-derives that exact action from the
 * canonical content def on the monster's turn, so the telegraph never lies.
 */

export function liveMonsters(state: CombatState): MonsterCombatant[] {
  return state.combatants.filter(
    (c): c is MonsterCombatant => c.kind === 'monster' && c.instance.hp.current > 0,
  );
}

/**
 * boss-framework: the action list the picker chooses from, factoring entered
 * phases. A phase can extend (append) or replace the base action list; phases
 * are re-folded from the canonical def each call (only the entered indices are
 * stored on the instance), so the pool stays light and never drifts. A monster
 * with no phases returns its def actions unchanged.
 */
export function effectiveMonsterActions(def: Monster, instance: MonsterInstance): MonsterAction[] {
  const entered = instance.phasesEntered;
  if (!entered?.length || !def.phases?.length) return def.actions;
  let actions = def.actions;
  for (const idx of entered) {
    const phase = def.phases[idx];
    if (!phase?.addActions?.length) continue;
    actions = phase.replaceActions ? phase.addActions : [...actions, ...phase.addActions];
  }
  return actions;
}

/**
 * boss-framework: how many actions this monster resolves on its turn. The
 * instance value (seeded from the def at spawn, possibly raised by a phase) wins;
 * falls back to the def then to 1 so every ordinary monster acts exactly once.
 */
export function effectiveActionsPerTurn(def: Monster, instance: MonsterInstance): number {
  return Math.max(1, instance.actionsPerTurn ?? def.actionsPerTurn ?? 1);
}

/** Flat cut a `weakened` monster takes on its own blows. */
export function monsterWeakness(instance: MonsterInstance): number {
  return instance.conditions
    .filter((c) => c.name === 'weakened')
    .reduce((sum, c) => sum + (c.level ?? DEFAULT_WEAKENED_AMOUNT), 0);
}

/** Battle Rage takes hold the first time the monster swings at or below half HP. */
export function fightsInBattleRage(def: Monster, instance: MonsterInstance): boolean {
  return (
    def.bossMechanic === 'battle-rage' &&
    (instance.bossRageActive === true || instance.hp.current * 2 <= instance.hp.max)
  );
}

function debuffCanLand(character: Readonly<Character>, { condition, durationRounds }: MonsterDebuff): boolean {
  return conditionLasts(character, condition, durationRounds) > 0 && !playerHasCondition(character, condition);
}

function specialOnCooldown(
  instance: MonsterInstance,
  name: string,
  once: boolean | undefined,
  cooldownRounds: number | undefined,
  round: number,
): boolean {
  const st = instance.actionState?.[name];
  if (once && (st?.uses ?? 0) >= 1) return true;
  const cd = cooldownRounds ?? 2;
  if (st && round - st.lastRound < cd) return true;
  return false;
}

function summonAvailable(
  action: MonsterSummon,
  instance: MonsterInstance,
  state: CombatState,
): boolean {
  if (action.minRound !== undefined && state.round < action.minRound) return false;
  if (specialOnCooldown(instance, action.name, action.once, action.cooldownRounds, state.round)) {
    return false;
  }
  if (action.maxActive !== undefined) {
    const alive = liveMonsters(state).filter(
      (c) => c.instance.defId === action.summonDefId,
    ).length;
    if (alive >= action.maxActive) return false;
  }
  return true;
}

export function pickAllyTarget(
  state: CombatState,
  selfId: string,
  action: MonsterSustain,
): MonsterCombatant | undefined {
  const allies = liveMonsters(state).filter((c) => c.id !== selfId);
  if (allies.length === 0) return undefined;
  const mostWounded = (list: MonsterCombatant[]) =>
    [...list].sort(
      (a, b) =>
        a.instance.hp.current / a.instance.hp.max -
        b.instance.hp.current / b.instance.hp.max,
    )[0];
  if (action.heal) {
    const wounded = allies.filter((c) => c.instance.hp.current < c.instance.hp.max);
    if (wounded.length) return mostWounded(wounded);
  }
  if (action.wardTempHp !== undefined) {
    const unwarded = allies.filter((c) => c.instance.hp.temp < action.wardTempHp!);
    if (unwarded.length) return mostWounded(unwarded);
  }
  return undefined;
}

function sustainAvailable(
  action: MonsterSustain,
  instance: MonsterInstance,
  state: CombatState,
): boolean {
  if (specialOnCooldown(instance, action.name, action.once, action.cooldownRounds, state.round)) {
    return false;
  }
  const target = action.target ?? 'self';
  if (target === 'self') {
    return instance.hp.current > 0 && instance.hp.current * 2 <= instance.hp.max;
  }
  return pickAllyTarget(state, instance.id, action) !== undefined;
}

/**
 * Monster-side action picker. Walks the def's actions in author order and takes
 * the first "gated special" that is live this turn (signature ability first),
 * otherwise falls back to multiattack, then a plain attack. Bosses keep their
 * round-1 paralyze opener; regular monsters drive their own toolkit.
 */
export function pickMonsterAction(
  actions: MonsterAction[],
  instance: MonsterInstance,
  state: CombatState,
  character: Readonly<Character>,
): MonsterAction {
  const playerParalyzed = isPlayerParalyzed(character);
  for (const a of actions) {
    if (a.kind === 'paralyze' && !playerParalyzed && state.round === 1) return a;
    if (a.kind === 'debuff' && debuffCanLand(character, a)) return a;
    if (a.kind === 'summon' && summonAvailable(a, instance, state)) return a;
    if (a.kind === 'sustain' && sustainAvailable(a, instance, state)) return a;
  }
  const multi = actions.find((a) => a.kind === 'multiattack');
  if (multi) return multi;
  const attack = actions.find((a) => a.kind === 'attack');
  if (attack) return attack;
  return actions[0];
}

/**
 * Min–max damage the attack can deal, matching monsterAttack's resolution:
 * dice (min = count, max = count·die) + the flat modifier + ascension bonus +
 * rage, less its own weakness. Pre-resistance, like the resolver's `rawDamage`.
 */
function attackDamageRange(
  action: Pick<MonsterAttack, 'damage'>,
  instance: MonsterInstance,
  def: Monster,
): { min: number; max: number } {
  const expr = parseDiceExpression(action.damage);
  const rage = fightsInBattleRage(def, instance) ? 2 : 0;
  // boss-framework: an entered enrage phase adds flat damage; fold it in so the
  // telegraphed range stays honest once the boss has shifted.
  const flat =
    expr.modifier + (instance.bonusDamage ?? 0) + (instance.phaseDamageBonus ?? 0) + rage;
  // Ascension damage multiplier scales the whole blow (matches the resolver).
  const mult = instance.damageMult ?? 1;
  const weakness = monsterWeakness(instance);
  return {
    min: Math.max(1, Math.round((expr.count + flat) * mult) - weakness),
    max: Math.max(1, Math.round((expr.count * expr.die + flat) * mult) - weakness),
  };
}

/** Build the display telegraph for an already-picked action. */
function buildMonsterIntent(
  action: MonsterAction,
  instance: MonsterInstance,
  def: Monster,
): MonsterIntent {
  const base = { actionKind: action.kind, actionName: action.name };
  switch (action.kind) {
    case 'attack': {
      const range = attackDamageRange(action, instance, def);
      return {
        ...base,
        kind: action.lifeDrain ? 'drain' : 'attack',
        damageMin: range.min,
        damageMax: range.max,
      };
    }
    case 'multiattack': {
      const swing = effectiveMonsterActions(def, instance).find(
        (a): a is MonsterAttack => a.kind === 'attack',
      );
      const range = swing ? attackDamageRange(swing, instance, def) : undefined;
      return {
        ...base,
        kind: 'multiattack',
        damageMin: range?.min,
        damageMax: range?.max,
        hits: action.attacks,
      };
    }
    case 'paralyze':
      return { ...base, kind: 'paralyze' };
    case 'debuff':
      return { ...base, kind: 'debuff', condition: action.condition };
    case 'summon':
      return { ...base, kind: 'summon' };
    case 'sustain':
      return { ...base, kind: action.heal ? 'sustain-heal' : 'ward' };
  }
}

/**
 * boss-framework: a windup telegraph. `imminent` distinguishes the charged
 * special that RESOLVES on the coming monster turn (the reactive window) from
 * one the boss is only just beginning to wind up.
 */
function windupIntent(
  ref: Pick<MonsterIntent, 'actionKind' | 'actionName'>,
  imminent: boolean,
  instance: MonsterInstance,
  def: Monster,
): MonsterIntent {
  const action = effectiveMonsterActions(def, instance).find(
    (a) => a.kind === ref.actionKind && a.name === ref.actionName,
  );
  const damage = action && 'damage' in action ? action.damage : undefined;
  const range = damage ? attackDamageRange({ damage }, instance, def) : undefined;
  return {
    kind: 'windup',
    actionKind: ref.actionKind,
    actionName: ref.actionName,
    imminent,
    damageMin: range?.min,
    damageMax: range?.max,
  };
}

/** Choose the monster's next action and package it as a display intent. */
export function selectMonsterIntent(
  instance: MonsterInstance,
  state: CombatState,
  character: Readonly<Character>,
): MonsterIntent {
  const def = getMonster(instance.defId);
  // boss-framework: a charged special outranks any fresh pick — it WILL resolve
  // on the monster's next turn, so the badge reads it as the incoming threat.
  if (instance.pendingTelegraph) {
    return windupIntent(instance.pendingTelegraph, !instance.pendingTelegraph.delayed, instance, def);
  }
  const action = pickMonsterAction(
    effectiveMonsterActions(def, instance),
    instance,
    state,
    character,
  );
  // A telegraphed action the picker just chose will spend the coming turn
  // CHARGING (not landing) — surface that lighter "winding up" read.
  if (action.telegraph) return windupIntent({ actionKind: action.kind, actionName: action.name }, false, instance, def);
  return buildMonsterIntent(action, instance, def);
}

/**
 * Resolve the action a monster will actually take this turn. Re-derives the
 * stored intent's action from the canonical def (kind + name) so what resolves
 * equals what was telegraphed; falls back to a fresh pick when no intent is
 * stored (freshly summoned add, or a legacy save).
 */
export function resolveIntentAction(
  def: Monster,
  instance: MonsterInstance,
  state: CombatState,
  character: Readonly<Character>,
): MonsterAction {
  const actions = effectiveMonsterActions(def, instance);
  const intent = instance.intent;
  if (intent) {
    const found = actions.find(
      (a) => a.kind === intent.actionKind && a.name === intent.actionName,
    );
    // Help announced for an ally that has since fallen would waste the turn.
    const helpless =
      found?.kind === 'sustain' &&
      found.target === 'ally' &&
      pickAllyTarget(state, instance.id, found) === undefined;
    if (found && !helpless) return found;
  }
  return pickMonsterAction(actions, instance, state, character);
}

function intentsEqual(
  a: MonsterIntent | undefined,
  b: MonsterIntent | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.kind === b.kind &&
    a.actionKind === b.actionKind &&
    a.actionName === b.actionName &&
    a.damageMin === b.damageMin &&
    a.damageMax === b.damageMax &&
    a.hits === b.hits &&
    a.condition === b.condition &&
    a.misses === b.misses &&
    // boss-framework: a windup flipping charging→imminent must re-render the
    // badge even though every other field is identical.
    a.imminent === b.imminent
  );
}

/**
 * Recompute every live monster's intent against the current state — called at
 * the start of the player's turn (and combat start) so the telegraph reflects
 * what the player is deciding against. Paralyzed monsters carry no intent (they
 * lose the turn). Returns the same state reference when nothing changed, to
 * keep memoized sprites from re-rendering.
 */
export function refreshMonsterIntents(
  state: CombatState,
  character: Readonly<Character>,
): CombatState {
  let changed = false;
  const combatants = state.combatants.map((c) => {
    if (c.kind !== 'monster') return c;
    const inst = c.instance;
    if (inst.hp.current <= 0) return c;
    // A held foe (paralyzed by Hold Person, or rooted by Entangle) carries no
    // intent — it will lose its turn, so telegraphing an attack would lie.
    const held = inst.conditions.some(
      (cond) => cond.name === 'paralyzed' || cond.name === 'restrained',
    );
    const next = held ? undefined : selectMonsterIntent(inst, state, character);
    if (intentsEqual(inst.intent, next)) return c;
    changed = true;
    return { ...c, instance: { ...inst, intent: next } };
  });
  return announce(changed ? { ...state, combatants } : state, character);
}

/** Stunned, paralyzed or held by roots: whatever it had announced isn't coming. */
export const losesItsTurn = ({ staggeredTurns, conditions }: MonsterInstance): boolean =>
  (staggeredTurns ?? 0) > 0 || conditions.some((c) => c.name === 'paralyzed' || c.name === 'restrained');

/** The damage that comes in the enemies' next turn if every attack they have announced hits. */
export const damageComing = (state: CombatState): number =>
  state.combatants.reduce((sum, c) => {
    if (c.kind !== 'monster' || c.instance.hp.current <= 0 || losesItsTurn(c.instance)) return sum;
    const { intent } = c.instance;
    return !intent || (intent.kind === 'windup' && !intent.imminent) ? sum : sum + (intent.damageMax ?? 0) * (intent.hits ?? 1);
  }, 0);

/** The attacks an intent will roll on the enemy's next turn. */
function rollsToHit(intent: MonsterIntent): boolean {
  if (intent.kind === 'windup') return intent.imminent === true && (intent.actionKind === 'attack' || intent.actionKind === 'multiattack');
  return intent.kind === 'attack' || intent.kind === 'drain' || intent.kind === 'multiattack';
}

/** Fencer's Coat and Selene's Veil: whose first attack is the one that will miss, and because of which. */
function whoMissesFirst(state: CombatState, character: Readonly<Character>): { id: string; by: NonNullable<MonsterIntent['misses']> } | undefined {
  const { turnOrder, currentTurnIndex: now, round } = state;
  const veiled = whatMakesItMiss(state, character) === 'selene-veil';
  if (!veiled && !hasPower(character, 'fencers-coat')) return undefined;
  const fenced = veiled ? undefined : state.powers?.fencedRound;
  const coming = [...turnOrder.keys()].map((i) => (now + 1 + i) % turnOrder.length);
  for (const i of coming) {
    if ((i > now ? round : round + 1) === fenced) continue;
    const c = state.combatants.find((q) => q.id === turnOrder[i]);
    if (c?.kind !== 'monster' || c.instance.hp.current <= 0 || (c.instance.staggeredTurns ?? 0) > 0) continue;
    if (c.instance.intent && rollsToHit(c.instance.intent)) return { id: c.id, by: veiled ? 'selene-veil' : 'fencers-coat' };
  }
  return undefined;
}

const CHANGE_WHAT_COMES: readonly Power[] = [
  'fencers-coat', 'selene-veil', 'wardstone-of-the-unbroken', 'potion-of-stone', 'argus-watch', 'atlas-forbearance', 'atlas-shoulders',
];

/**
 * Rewrites the damage the intents announce when something the hero wears
 * changes it, so that they never promise what won't come.
 */
export function announce(state: CombatState, character: Readonly<Character>): CombatState {
  if (!CHANGE_WHAT_COMES.some((power) => hasPower(character, power))) return state;
  const most = mostFromOneHit(character), misses = whoMissesFirst(state, character);
  // The first hit of the round is whole, and nobody knows yet which one it will be.
  const later = hasPower(character, 'atlas-shoulders') ? 0.75 : 1;
  return {
    ...state,
    combatants: state.combatants.map((c) => {
      const intent = c.kind === 'monster' ? c.instance.intent : undefined;
      if (c.kind !== 'monster' || !intent) return c;
      const { instance } = c;
      const def = getMonster(instance.defId);
      const action = effectiveMonsterActions(def, instance).find((a) => a.kind === intent.actionKind && a.name === intent.actionName);
      const plain = intent.kind === 'windup' ? windupIntent(intent, intent.imminent === true, instance, def) : action && buildMonsterIntent(action, instance, def);
      if (!plain || plain.damageMin === undefined || plain.damageMax === undefined) return c;
      const isAttack = plain.actionKind === 'attack' || plain.actionKind === 'multiattack';
      const { times } = shareTaken({ ...state, powers: { ...state.powers, struckInRound: undefined } }, character, intent.kind === 'windup');
      const hurts = (n: number) => Math.min(most, Math.round(sharpen(character, n, { isAttack, crit: false }).raw * times));
      const next: MonsterIntent = { ...plain, damageMin: hurts(Math.round(plain.damageMin * later)), damageMax: hurts(plain.damageMax) };
      if (c.id === misses?.id) {
        if ((next.hits ?? 1) > 1) next.hits = next.hits! - 1;
        else Object.assign(next, { damageMin: 0, damageMax: 0, misses: misses.by });
      }
      return { ...c, instance: { ...instance, intent: next } };
    }),
  };
}
