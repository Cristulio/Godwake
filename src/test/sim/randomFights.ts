/**
 * Random-fight fuzzer: builds a random hero (any class, level, archetype, gear,
 * blessings), throws a random room at it, plays the fight through the public
 * engine functions and checks the rules every fight must obey.
 *
 * Used by randomFights.sim.test.ts (a few seconds) and scripts/fuzz-fights.ts
 * (as long as you like). Everything is a function of the seed.
 */
import { listBonds } from '../../content/bonds';
import { POWER_GEAR, type Place } from '../../content/items/powers';
import { RELIC_KINDS } from '../../content/relicPowers';
import { canChoosePrey, choosePrey } from '../../engine/combat/powers/choices';
import { hasPower, wearsPowers } from '../../engine/items/worn';
import type { BardSongId, Character } from '../../types/character';
import type { ActiveCondition } from '../../types/conditions';
import type { CombatState, MonsterCombatant } from '../../types/combat';
import type { ClassId } from '../../schemas/ids';
import {
  createDiceRoller,
  getActiveRoller,
  setActiveRoller,
  setActiveRollerFromState,
  type DiceRoller,
} from '../../engine/dice';
import { buildPlayerCharacter, presetCreationInput } from '../../engine/character/defaultCharacter';
import {
  MAX_LEVEL,
  applyLevelUp,
  availableWizardSpellsForLearn,
  wizardSpellLearnTierForLevel,
} from '../../engine/character/leveling';
import { casterSpellSlots, longRest, withResetActionEconomy } from '../../engine/character/actions';
import { canEquip, equipItem } from '../../engine/character/equip';
import { rollItem } from '../../engine/items';
import { createCombat, _resetMonsterInstanceCounter } from '../../engine/combat/createCombat';
import { attackWeaponId, monsterAttack, playerAttack } from '../../engine/combat/attack';
import { currentCombatantId, endTurn, isPlayerTurn } from '../../engine/combat/turn';
import { applyPlannedAction, chooseCombatAction, type PlannedAction } from '../../engine/combat/actionPolicy';
import { castSpell } from '../../engine/combat/spells';
import { useConsumable as consume } from '../../engine/combat/useItem';
import { isPlayerParalyzed } from '../../engine/combat/holdPerson';
import { listMonsters } from '../../content/monsters';
import { listBlessings } from '../../content/blessings';
import { GIFTS } from '../../content/gifts';
import { giveBlessing } from '../../engine/character/blessings';
import { takeGift } from '../../engine/character/gifts';
import { listItems } from '../../content/items';
import { getClass, listClasses } from '../../content/classes';
import { useMetaStore } from '../../stores/metaStore';

export type Player = 'auto' | 'random';

export interface FightResult {
  seed: number;
  player: Player;
  label: string;
  outcome: 'player-victory' | 'player-defeat' | 'stalemate';
  rounds: number;
  problems: string[];
  /** The whole end state, for comparing two runs of the same fight. */
  final: string;
}

/** A fight this long is one nobody can finish. */
export const MAX_ROUNDS = 200;
const MAX_ACTIONS_PER_TURN = 60;
const FRIENDS = listBonds().flatMap((b) => (b.friend ? [b.id] : []));
const TWISTS = [undefined, 'cursed-ground', 'gloom', 'bloodscent', 'sealed-wards', 'quickening'];
const PLAYABLE = listClasses().filter((c) => c.preset).map((c) => c.id);
const SONGS: BardSongId[] = ['song-of-spite', 'song-of-steel', 'leaden-dirge', 'quickstep-reel'];

function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const v of Object.values(value)) deepFreeze(v);
  return value;
}

function pick<T>(rng: DiceRoller, list: readonly T[]): T {
  const upTo9999 = (rng.roll('1d100').total - 1) * 100 + rng.roll('1d100').total - 1;
  return list[upTo9999 % list.length];
}

function upTo(rng: DiceRoller, n: number): number {
  return pick(rng, Array.from({ length: n + 1 }, (_, i) => i));
}

function chance(rng: DiceRoller, pct: number): boolean {
  return rng.roll('1d100').total <= pct;
}

function randomHero(rng: DiceRoller, classId: ClassId, level: number): Character {
  let hero = buildPlayerCharacter(presetCreationInput(classId));
  const archetype = pick(rng, getClass(classId).subclasses).id;
  while (hero.level < level) {
    const next = hero.level + 1;
    if (!hero.subclassId && next >= getClass(classId).subclassLevel) {
      hero = { ...hero, subclassId: archetype };
    }
    const tier = classId === 'wizard' ? wizardSpellLearnTierForLevel(next) : null;
    const learnable = tier === null ? [] : availableWizardSpellsForLearn(hero, tier);
    if (learnable.length > 0) {
      const known = [...(hero.resources.knownSpells ?? []), pick(rng, learnable).id];
      hero = { ...hero, resources: { ...hero.resources, knownSpells: known } };
    }
    hero = applyLevelUp(hero);
  }
  hero = longRest(hero);
  for (let i = upTo(rng, 8); i > 0; i--) {
    const rarity = pick(rng, ['white', 'green', 'blue', 'purple'] as const);
    hero = { ...hero, inventory: [...hero.inventory, rollItem(rng, { rarity, classId, depth: Math.max(1, Math.ceil(level / 2)) })] };
    const idx = hero.inventory.length - 1;
    if (canEquip(hero, hero.inventory[idx].itemId)) hero = equipItem(hero, idx);
  }
  const potions = listItems().filter((i) => i.kind === 'consumable');
  for (let i = upTo(rng, 4); i > 0; i--) {
    hero = { ...hero, inventory: [...hero.inventory, { itemId: pick(rng, potions).id }] };
  }
  const some = <Id extends string>(list: readonly { id: Id }[], max: number): Id[] =>
    [...new Set(Array.from({ length: upTo(rng, max) }, () => pick(rng, list).id))];
  hero = some(listBlessings(), 5).reduce(giveBlessing, hero);
  if (chance(rng, 70)) hero = takeGift(hero, pick(rng, GIFTS));
  const hp = chance(rng, 60) ? hero.hp.max : 1 + upTo(rng, hero.hp.max - 1);
  return withResetActionEconomy({ ...hero, hp: { ...hero.hp, current: hp } });
}

const PLACEHOLDER = /\{[a-zA-Z]+\}|undefined|NaN|\[object/;

/** Same content, same text: a reload drops undefined fields and reorders the rest. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v !== null && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  );
}

function numbersIn(value: unknown, path: string, visit: (n: number, path: string) => void): void {
  if (typeof value === 'number') visit(value, path);
  else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) numbersIn(v, `${path}.${k}`, visit);
  }
}

/** The parts of a damage line have to add up to the damage it shows (read from the English log). */
function badSum(text: string, ofEnemy: boolean): boolean {
  const line = /^Damage: (\d+) [^(]*\(([^)]+)\)(.*)$/.exec(text.replace(/ \(\d+d\d+\)/g, ''));
  if (!line) return false;
  let sum = [...` + ${line[2]}`.matchAll(/([+-]) (\d+)/g)].reduce((n, [, sign, x]) => n + (sign === '+' ? +x : -x), 0);
  const halvings = [...line[3].matchAll(/\((halved|(\d+) soaked)/g)], powers = ofEnemy ? [...line[3].matchAll(/: (\d+) becomes (\d+)\./g)].map(([, from, to]) => [+from, +to]) : [];
  // An enemy's line opens with what is left at the end. What makes the blow bigger works before the resistances, and what makes it smaller after them.
  const change = () => {
    while (powers[0]?.[0] === sum) sum = powers.shift()![1];
  };
  change();
  for (const [, , soaked] of halvings) {
    sum = soaked ? sum - +soaked : Math.floor(sum / 2);
    change();
  }
  return powers.length > 0 || (sum !== +line[1] && !(sum < 1 && +line[1] <= 1));
}

/** Rules that hold at every moment of a fight. */
function checkMoment(state: CombatState, hero: Character, report: (problem: string) => void): void {
  numbersIn(hero, 'hero', (n, path) => {
    // The capstone rages without limit, kept as Infinity in memory.
    if (path === 'hero.resources.rageChargesRemaining' && n === Infinity) return;
    if (!Number.isFinite(n)) report(`${path} is ${n}`);
    if (path.startsWith('hero.resources.') && (n < 0 || !Number.isInteger(n))) report(`${path} is ${n}`);
  });
  const { hp } = hero;
  if (hp.current < 0 || hp.current > hp.max) report(`hero hp ${hp.current}/${hp.max}`);
  if (hp.temp < 0) report(`hero temp hp ${hp.temp}`);
  const slots = casterSpellSlots(hero);
  for (const [level, left] of Object.entries(hero.resources.spellSlots ?? {})) {
    const max = (slots as Record<string, number> | undefined)?.[level] ?? 0;
    if (left > max) report(`${left} level ${level} slots, the maximum is ${max}`);
  }

  const monsters = state.combatants.filter((c): c is MonsterCombatant => c.kind === 'monster');
  for (const m of monsters) {
    numbersIn(m.instance, m.instance.defId, (n, path) => {
      if (!Number.isFinite(n)) report(`${path} is ${n}`);
    });
    const mhp = m.instance.hp;
    if (mhp.current < 0 || mhp.current > mhp.max || mhp.temp < 0) {
      report(`${m.instance.defId} hp ${mhp.current}/${mhp.max} temp ${mhp.temp}`);
    }
    if (!/ [A-Z]$/.test(m.instance.displayName) && / .$/u.test(m.instance.displayName)) {
      report(`odd name "${m.instance.displayName}"`);
    }
  }
  for (const c of [...hero.conditions, ...monsters.flatMap((m) => m.instance.conditions)]) {
    if (c.duration.kind === 'rounds' && c.duration.value <= 0) report(`${c.name} lasts ${c.duration.value} rounds`);
  }

  const ids = state.combatants.map((c) => c.id);
  if (new Set(ids).size !== ids.length) report('two combatants share an id');
  if ([...state.turnOrder].sort().join() !== [...ids].sort().join()) report('turn order and combatants differ');

  const alive = monsters.some((m) => m.instance.hp.current > 0);
  if (state.status === 'active' && (!alive || hp.current <= 0)) report('the fight goes on with one side dead');
  if (state.status === 'player-victory' && (alive || hp.current <= 0)) report('victory with a foe standing or the hero down');
  if (state.status === 'player-defeat' && hp.current > 0) report('defeat with the hero standing');

  let last = -Infinity;
  for (const entry of state.log) {
    if (!entry.text.trim() || PLACEHOLDER.test(entry.text)) report(`log line "${entry.text}"`);
    if (entry.id <= last) report(`log id ${entry.id} after ${last}`);
    last = entry.id;
  }
}

function roundsLeft(conditions: readonly ActiveCondition[]): Map<string, number> {
  return new Map(
    conditions.flatMap((c) => (c.duration.kind === 'rounds' ? [[c.name, c.duration.value] as const] : [])),
  );
}

/** Every button a player could press, whether it makes sense or not. */
function randomAction(rng: DiceRoller, state: CombatState, hero: Character): PlannedAction | { kind: 'cast-any'; spellId: string; targetId?: string } {
  const foes = state.combatants.filter((c) => c.kind === 'monster');
  const alive = foes.filter((c) => c.instance.hp.current > 0);
  const targetId = (chance(rng, 90) ? pick(rng, alive) : pick(rng, foes)).id;
  const spells = hero.resources.knownSpells ?? [];
  if (spells.length > 0 && chance(rng, 45)) {
    return { kind: 'cast-any', spellId: pick(rng, spells), targetId: chance(rng, 90) ? targetId : undefined };
  }
  const buttons: PlannedAction[] = [
    { kind: 'attack', targetId },
    { kind: 'attack', targetId },
    { kind: 'attack', targetId },
    { kind: 'guard' },
    { kind: 'second-wind' },
    { kind: 'action-surge' },
    { kind: 'cunning-action', choice: pick(rng, ['quick-strike', 'hide', 'feint', 'steel'] as const) },
    { kind: 'rage' },
    { kind: 'martial-offense' },
    { kind: 'martial-defense' },
    { kind: 'martial-disrupt' },
    { kind: 'hunters-mark', targetId },
    { kind: 'wild-shape' },
    { kind: 'flurry-of-blows' },
    { kind: 'elemental-burst' },
    { kind: 'patient-defense' },
    { kind: 'stunning-strike' },
    { kind: 'bard-song', songId: pick(rng, SONGS) },
    { kind: 'lay-on-hands' },
    { kind: 'divine-smite' },
    ...(state.favours ?? []).map((who): PlannedAction => ({ kind: 'favour', who })),
  ];
  if (wearsPowers(hero)) buttons.push({ kind: 'ring-bell' });
  const potion = hero.inventory.findIndex((ref) => listItems().find((i) => i.id === ref.itemId)?.kind === 'consumable');
  if (potion >= 0) buttons.push({ kind: 'item', inventoryIndex: potion });
  return pick(rng, buttons);
}

export interface FightOptions {
  player: Player;
  /** Send the whole fight through JSON after every step, as a reload would. */
  reload?: boolean;
  classId?: ClassId;
  level?: number;
  /** Five things with powers, or a whole set with a weapon, and a relic of each kind. */
  powers?: boolean;
}

/** Puts on, by the rules of the game, one thing with a power in each place, and a relic of each kind. */
function wearPowers(rng: DiceRoller, hero: Character): Character {
  const forHero = (place: Place) => [...POWER_GEAR.values()].filter((gear) => gear.place === place && gear.heroes.includes(hero.classId));
  const set = chance(rng, 50) ? pick(rng, forHero('head').filter((gear) => gear.set)).set : undefined;
  let worn = hero;
  for (const place of ['weapon', 'off', 'head', 'body', 'boots'] as const) {
    const choices = forHero(place).filter((gear) => (set && place !== 'weapon' && place !== 'off' ? gear.set === set : gear.power));
    const { id } = pick(rng, choices).item;
    if (!canEquip(worn, id)) continue;
    const next = equipItem({ ...worn, inventory: [...worn.inventory, { itemId: id }] }, worn.inventory.length);
    // A shield takes a two-handed weapon out of the hero's hands, and then he has nothing to fight with.
    if (next.equipped.mainHand) worn = next;
  }
  return { ...worn, powerRelics: Object.values(RELIC_KINDS).map((relics) => pick<string>(rng, relics)) };
}

export function playRandomFight(seed: number, options: FightOptions): FightResult {
  const setup = createDiceRoller(`setup-${seed}`);
  const choices = createDiceRoller(`choices-${seed}`);
  const classId = options.classId ?? pick(setup, PLAYABLE);
  const level = options.level ?? 1 + upTo(setup, MAX_LEVEL - 1);
  const problems: string[] = [];
  let step = 'start';
  const report = (problem: string) => {
    const line = `${step}: ${problem}`;
    if (problems.length < 8 && !problems.includes(line)) problems.push(line);
  };

  setActiveRoller(`dice-${seed}`);
  _resetMonsterInstanceCounter();
  useMetaStore.setState({ monsterDefeats: {} });

  let hero = randomHero(setup, classId, level);
  if (options.powers) hero = wearPowers(createDiceRoller(`powers-${seed}`), hero);
  const cr = level / 1.5;
  const pool = listMonsters().filter((m) => m.maxHp <= 12 + level * 14);
  const isBoss = chance(setup, 25);
  const defs = Array.from({ length: 1 + upTo(setup, isBoss ? 1 : 3) }, () => pick(setup, pool));
  const worn = options.powers ? ` in ${Object.values(hero.equipped).flatMap((ref) => (ref && POWER_GEAR.has(ref.itemId) ? [ref.itemId] : [])).concat(hero.powerRelics ?? []).join(', ')}` : '';
  const label = `${classId} L${level} ${hero.subclassId ?? '-'}${worn} vs ${defs.map((d) => d.id).join(' + ')}`;
  let state: CombatState;

  const settle = (next: { state: CombatState; character: Character }) => {
    checkMoment(next.state, next.character, report);
    if (options.reload) {
      const saved = JSON.parse(JSON.stringify({ ...next, dice: getActiveRoller().serialize() }));
      setActiveRollerFromState(saved.dice);
      state = deepFreeze(saved.state);
      hero = deepFreeze(saved.character);
    } else {
      state = deepFreeze(next.state);
      hero = deepFreeze(next.character);
    }
  };

  deepFreeze(hero);
  const opened = createCombat({
    roller: getActiveRoller(),
    character: hero,
    monsters: defs.map((def) => ({ def })),
    isBoss,
    isElite: !isBoss && chance(setup, 25),
    ascension: chance(setup, 40) ? upTo(setup, 6) : 0,
    chapter: Math.min(14, 1 + Math.floor(cr)),
    twistId: chance(setup, 30) ? pick(setup, TWISTS) : undefined,
    favours: chance(setup, 40) ? [pick(setup, FRIENDS), pick(setup, FRIENDS)] : undefined,
  });
  state = opened.state;
  settle(opened);

  const turnsIn = new Map<number, number>();
  let timeStopped = false;
  try {
    while (state.status === 'active' && state.round <= MAX_ROUNDS) {
      if (isPlayerTurn(state)) {
        turnsIn.set(state.round, (turnsIn.get(state.round) ?? 0) + 1);
        if (turnsIn.get(state.round)! > 2 && !timeStopped) report('more than one extra turn in a round');
        playHeroTurn();
      } else {
        playMonsterTurn();
      }
      if (state.status !== 'active') break;
      const from = currentCombatantId(state);
      const before = roundsLeft(hero.conditions);
      step = `round ${state.round}, end of turn of ${from}`;
      settle(endTurn(state, hero));
      if (state.status === 'active') {
        const now = currentCombatantId(state);
        const holder = state.combatants.find((c) => c.id === now);
        if (holder?.kind === 'monster' && holder.instance.hp.current <= 0) report(`the dead ${now} takes a turn`);
        if (now === 'player' && from !== 'player') {
          for (const [name, left] of roundsLeft(hero.conditions)) {
            if (left >= (before.get(name) ?? Infinity)) report(`${name} did not count down`);
          }
        }
      }
    }
    if (state.status !== 'active') checkAftermath();
    state.log.forEach((entry, i) => {
      // A guard that logs its own line comes between the swing and what is left of the blow.
      // The log is trimmed, so its first line may have lost that explanation.
      const guarded = i === 0 || (entry.source === 'enemy' && state.log[i - 1].kind === 'system');
      if (!guarded && badSum(entry.text, entry.source === 'enemy')) report(`does not add up: ${entry.text}`);
    });
  } catch (error) {
    report(error instanceof Error ? (error.stack ?? error.message).split('\n').slice(0, 4).join(' | ') : String(error));
  }

  return {
    seed,
    player: options.player,
    label,
    outcome: state.status === 'active' ? 'stalemate' : state.status,
    rounds: state.round,
    problems,
    final: canonical({ state, hero }),
  };

  function playHeroTurn(): void {
    if (options.player === 'random' && canChoosePrey(state, hero) && chance(choices, 50)) {
      const foes = state.combatants.filter((c) => c.kind === 'monster');
      settle({ state: choosePrey(state, hero, pick(choices, foes).id), character: hero });
    }
    const held = isPlayerParalyzed(hero);
    let taken = 0;
    while (state.status === 'active') {
      if (taken >= MAX_ACTIONS_PER_TURN) {
        report('the turn never runs out of things to do');
        return;
      }
      const action = options.player === 'auto' ? chooseCombatAction(state, hero) : randomAction(choices, state, hero);
      step = `round ${state.round}, hero ${JSON.stringify(action)}`;
      timeStopped ||= (action.kind === 'cast' || action.kind === 'cast-any') && action.spellId === 'time-stop';
      if (action.kind === 'end-turn') {
        if (!hero.actionEconomy.actionUsed && attackWeaponId(hero)) report('auto ends the turn with its action unspent');
        return;
      }
      const ctx = { roller: getActiveRoller(), state, character: hero };
      const next =
        action.kind === 'cast-any'
          ? castSpell({ ...ctx, spellId: action.spellId, targetId: action.targetId })
          : action.kind === 'item'
            ? consume(ctx, action.inventoryIndex)
            : action.kind === 'attack' && options.player === 'random'
              ? randomSwing(ctx, action.targetId)
              : applyPlannedAction(ctx, action);
      const refused = next.state === state && next.character === hero;
      if ('cast' in next && !next.cast && !refused) report('a refused spell changed something');
      if (!refused && held && hero.actionEconomy.actionUsed) report('the hero acts while paralyzed');
      if (refused && options.player === 'auto') {
        report('auto chose something the engine refuses');
        return;
      }
      if (!refused) {
        settle({ state: next.state, character: next.character });
        taken += 1;
      }
      if (options.player === 'random' && chance(choices, 12)) return;
    }
  }

  function randomSwing(ctx: { roller: DiceRoller; state: CombatState; character: Character }, targetId: string) {
    const weapon = attackWeaponId(ctx.character);
    return weapon ? playerAttack(ctx, targetId, weapon) : { state: ctx.state, character: ctx.character };
  }

  function playMonsterTurn(): void {
    const id = currentCombatantId(state);
    const foe = () => state.combatants.find((c): c is MonsterCombatant => c.id === id && c.kind === 'monster');
    const acting = foe()?.instance;
    const before = roundsLeft(acting?.conditions ?? []);
    step = `round ${state.round}, ${id} acts`;
    settle(monsterAttack({ roller: getActiveRoller(), state, character: hero }, id));
    const after = foe();
    if (state.status !== 'active' || !after || after.instance.hp.current <= 0) return;
    const now = roundsLeft(after.instance.conditions);
    const staggered = (acting?.staggeredTurns ?? 0) > 0;
    const hold = ['paralyzed', 'restrained'].find((name) => before.has(name));
    for (const name of before.keys()) {
      // Wither weakens a foe until the end of the fight, on purpose.
      if (name === 'weakened') continue;
      // A foe that loses its turn only works off what holds it.
      if (staggered || (hold && name !== hold)) continue;
      // Plague Mask: it has just caught it again.
      if (hasPower(hero, 'plague-mask')) continue;
      if ((now.get(name) ?? 0) >= (before.get(name) ?? 0)) report(`${name} on ${after.instance.defId} did not count down`);
    }
  }

  function checkAftermath(): void {
    step = `after the ${state.status}`;
    const ended = endTurn(state, hero);
    if (ended.state !== state) report('a finished fight still takes turns');
    const foes = state.combatants.filter((c): c is MonsterCombatant => c.kind === 'monster');
    const late = monsterAttack({ roller: getActiveRoller(), state, character: hero }, foes[0].id);
    if (late.state !== state || late.character !== hero) report('a foe acts after the fight');
    if (hero.conditions.length > 0) report('conditions outlive the fight');
    const fallen = foes.filter((m) => m.instance.hp.current <= 0).length;
    const counted = Object.values(useMetaStore.getState().monsterDefeats).reduce((a, b) => a + b, 0);
    if (fallen !== counted) report(`${fallen} foes fell and the library counted ${counted}`);
  }
}
