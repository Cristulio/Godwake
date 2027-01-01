/**
 * Live-run harness: plays whole lives through the REAL stores (delveStore,
 * characterStore, metaStore) instead of a copy of their logic, so rewards, camps,
 * shops, events, level-ups and renown can never drift from the game. Not a sim by
 * itself: sim-first-rooms, sim-tiers and sim-choices drive it.
 *
 * What a life does here that the older sims don't: spends its ability score
 * improvements, passes the chapter to createCombat (the ramp) and to the loot tables,
 * plays events, picks a gift, and buys only the Grove nodes its class can see.
 *
 * Players:
 *  - bot: the in-game Auto-Battle policy (chooseCombatAction).
 *  - careless: a first-timer who only ever presses the plain attack (Fire Bolt for a
 *    Wizard, the first thing its coach teaches). No abilities, no potions, random
 *    targets, random roads.
 */
import { setActiveRoller, getActiveRoller, parseDiceExpression } from '../src/engine/dice';
import { getMonster } from '../src/content/monsters';
import { getItem } from '../src/content/items';
import { getEvent } from '../src/content/events';
import { listUpgrades, type Upgrade } from '../src/content/upgrades';
import { LEGENDARIES, RELIC_SLOTS, canEquipLegendary } from '../src/content/legendaries';
import { getClass } from '../src/content/classes';
import type { BlessingId } from '../src/content/blessings';
import type { GiftId } from '../src/content/gifts';
import { createGodwakeDelve } from '../src/engine/delve/createDelve';
import {
  applyEventOutcome,
  canTakeChoice,
  eventGoldScale,
  eventHpScale,
  grudgeIn,
  readyFavours,
  rememberOutcome,
  rollChoiceCheck,
  roomFoes,
} from '../src/engine/delve';
import { slotsToStake, type CampDeed } from '../src/engine/delve/camp';
import { slotsToRaise } from '../src/engine/delve/hone';
import { createCombat, _resetMonsterInstanceCounter } from '../src/engine/combat/createCombat';
import { monsterAttack } from '../src/engine/combat/attack/monsterAttack';
import { weaponDamageDice } from '../src/engine/combat/attack/playerAttack';
import { endTurn, isPlayerTurn } from '../src/engine/combat/turn';
import {
  applyPlannedAction,
  runAutoTurn,
  type Archetype,
  type PlannedAction,
} from '../src/engine/combat/actionPolicy';
import { liveMonstersOf } from '../src/engine/combat/targets';
import { isMonkWeaponId } from '../src/engine/combat/monk';
import { withResetActionEconomy } from '../src/engine/character/actions';
import { combatLean } from '../src/engine/character/combatLean';
import { computeAC, effectiveAbilityScores } from '../src/engine/character/derived';
import { buildPlayerCharacter, presetCreationInput } from '../src/engine/character/defaultCharacter';
import { campDeed, chooseBlessing, chooseGift } from '../src/engine/character/picks';
import { buyShopConsumables } from '../src/engine/character/shopPolicy';
import {
  ABILITY_SCORE_CAP,
  ASI_POINT_BUDGET,
  asiBumpCost,
  hasPendingLevelUp,
  simulateLevelUp,
} from '../src/engine/character/leveling';
import {
  canOffHandWeapon,
  equipItem,
  equipItemToSlot,
  equippedInventoryIndices,
  slotForItem,
} from '../src/engine/character/equip';
import { characterAffixMods } from '../src/engine/items/affixMods';
import { potionsOnSale } from '../src/engine/items/potionsOnSale';
import { rollGearStock, rollLegendaryOffer, rollSetPieceStock } from '../src/components/delve/shopStock';
import { isFeatureUnlocked } from '../src/engine/progression/unlocks';
import { useCharacterStore } from '../src/stores/characterStore';
import { useCombatStore } from '../src/stores/combatStore';
import { useDelveStore } from '../src/stores/delveStore';
import { useMetaStore } from '../src/stores/metaStore';
import { useScreenStore } from '../src/stores/screenStore';
import type { Character } from '../src/types/character';
import type { EventChoice } from '../src/schemas/event';
import type { AbilityName } from '../src/types/abilities';
import type { CombatState, MonsterCombatant } from '../src/types/combat';
import type { DelveState, RoomSpec } from '../src/types/delve';
import type { ItemRef } from '../src/schemas/item';
import type { ClassId } from '../src/schemas/ids';

export const CLASSES: ClassId[] = ['fighter', 'rogue', 'wizard', 'barbarian', 'ranger', 'druid', 'monk', 'bard', 'paladin'];
export type Player = 'bot' | 'careless' | ((state: CombatState, character: Character) => { state: CombatState; character: Character });

export interface FightRecord {
  chapter: number;
  kind: 'combat' | 'elite' | 'boss' | 'ambush';
  /** Rooms entered so far this life, this one included. */
  room: number;
  foes: string;
  rounds: number;
  /** HP fractions of the hero's maximum. */
  hpIn: number;
  hpOut: number;
  won: boolean;
}

export interface LifeRecord {
  fights: FightRecord[];
  cleared: boolean;
  rooms: number;
  /** Chapter the life ended in. */
  chapter: number;
  bosses: number;
  level: number;
  renown: number;
  goldEarned: number;
}

/** Everything that differs between two souls the sims compare. */
export interface SoulSpec {
  classId: ClassId;
  subclassId?: string;
  upgrades?: Record<string, number>;
  relics?: string[];
  sets?: string[];
  /** Chapters this soul has cleared in earlier lives (opens intel, relics, sets). */
  chaptersCleared?: number;
}

export interface LifeOptions {
  /** What the soul is like at events. Unset picks at random. */
  manners?: 'kind' | 'greedy';
  seed: number;
  player?: Player;
  archetype?: Archetype;
  fullChain?: boolean;
  ascension?: number;
  /** The soul's very first descent, with its gentler opening room. */
  firstLife?: boolean;
  /** Stop once this many rooms have been entered and resolved. */
  maxRooms?: number;
  /** Overrides the default campfire choice. */
  camp?: (character: Character, room: RoomSpec) => CampDeed | 'nothing';
  /** Overrides the blessing taken at a shrine. */
  blessing?: (offer: BlessingId[], character: Character) => BlessingId | undefined;
  /** Overrides the gift the life starts with. */
  gift?: (offer: GiftId[]) => GiftId;
  /** Runs once, right after the descent. */
  onStart?: () => void;
  /** Sees every fight before it starts. */
  onFight?: (setup: FightSetup) => void;
  /** Sees every monster turn: who acts, before and after. */
  onMonsterTurn?: (turn: MonsterTurn) => void;
}

export interface FightSetup {
  hero: Character;
  monsters: { defId: string; count: number; statMult?: number }[];
  at: Parameters<typeof fight>[1];
}

export interface MonsterTurn {
  actor: MonsterCombatant;
  chapter: number;
  before: { state: CombatState; character: Character };
  after: { state: CombatState; character: Character };
}

const PRIMARY: Partial<Record<ClassId, AbilityName>> = {
  fighter: 'str',
  barbarian: 'str',
  paladin: 'str',
  rogue: 'dex',
  ranger: 'dex',
  monk: 'dex',
  wizard: 'int',
  druid: 'wis',
  bard: 'cha',
};

const hero = (): Character => {
  const c = useCharacterStore.getState().character;
  if (!c) throw new Error('no character');
  return c;
};
export const setHero = (c: Character) => useCharacterStore.getState().setCharacter(c);
const hpPct = (c: Character) => c.hp.current / c.hp.max;

// ─── The soul ────────────────────────────────────────────────────────────────

/** Grove nodes this class can buy at Ascension 0, the two speed settings left out. */
export function groveNodes(classId: ClassId): Upgrade[] {
  return listUpgrades().filter(
    (u) => (!u.classId || u.classId === classId) && !u.unlock?.ascension && !u.id.startsWith('wheel-'),
  );
}

/** Shared nodes that only a weapon swing can use: money burnt in a casting hand. */
const WEAPON_NODES = new Set(['first-cut', 'bleed-out', 'fellfast-strike', 'whetstone-resolve', 'heirloom-blade']);

/** Spend a budget cheapest rank first: no opinion about which node is good, except that a caster skips weapon nodes. */
export function buyCheapestFirst(c: Pick<SoulSpec, 'classId' | 'subclassId'>, budget: number): Record<string, number> {
  const ranks: Record<string, number> = {};
  const caster = combatLean({ classId: c.classId, subclassId: c.subclassId ?? null }) === 'caster';
  const nodes = groveNodes(c.classId).filter((u) => !(caster && WEAPON_NODES.has(u.id)));
  let left = budget;
  for (;;) {
    const next = nodes
      .filter((u) => (ranks[u.id] ?? 0) < u.maxRank)
      .map((u) => ({ u, cost: u.costForRank((ranks[u.id] ?? 0) + 1) }))
      .sort((a, b) => a.cost - b.cost)[0];
    if (!next || next.cost > left) return ranks;
    ranks[next.u.id] = (ranks[next.u.id] ?? 0) + 1;
    left -= next.cost;
  }
}

/** One relic per open slot, drawn from what the class can wear below Ascension 3. */
export function relicsForSlots(classId: ClassId, slots: number, seed: number): string[] {
  const roller = setActiveRoller(`relics-${seed}`);
  return RELIC_SLOTS.slice(0, slots).flatMap((slot) => {
    const pool = LEGENDARIES.filter((l) => l.slot === slot && !l.ascendant && canEquipLegendary(l.id, classId));
    return pool.length > 0 ? [pool[(roller.roll('1d100').total - 1) % pool.length].id] : [];
  });
}

/** Install a soul in the stores as if it had just been made (no upgrades) or developed. */
export function installSoul(spec: SoulSpec) {
  const meta = useMetaStore.getState();
  meta.resetMeta();
  useDelveStore.setState({ delve: null, lastLoot: null, pendingSpoilsRoom: null, purchasedShopKeys: {} });
  useScreenStore.setState({ taunt: null, tauntQueue: [], tutorialQueue: [], hubUnlockQueue: [], pendingDescent: false, achievementToasts: [] });
  const upgrades = spec.upgrades ?? {};
  setHero({ ...buildPlayerCharacter(presetCreationInput(spec.classId)), renown: 1e9 });
  for (const [id, rank] of Object.entries(upgrades)) {
    for (let r = 0; r < rank; r++) {
      const res = useMetaStore.getState().purchaseUpgrade(id);
      if (!res.ok) throw new Error(`could not buy ${id}: ${res.reason}`);
    }
  }
  const developed = Object.keys(upgrades).length > 0 || (spec.relics?.length ?? 0) > 0;
  useMetaStore.setState({
    originClass: spec.classId,
    hasReincarnated: developed,
    chaptersCleared: spec.chaptersCleared ?? 0,
    unlockedSets: spec.sets ?? [],
    ownedLegendaries: spec.relics ?? [],
  });
  const spent = useMetaStore.getState().renownSpent;
  if (spec.relics?.length) {
    useMetaStore.setState({ renownSpent: Math.max(spent, 1500) });
    for (const id of spec.relics) useMetaStore.getState().equipRelic(id);
    useMetaStore.setState({ renownSpent: spent });
  }
  setHero({ ...hero(), renown: 0 });
}

// ─── Gear ────────────────────────────────────────────────────────────────────

function avgDice(expr: string): number {
  const { count, die, modifier } = parseDiceExpression(expr);
  return (count * (die + 1)) / 2 + modifier;
}

/** Orders loadouts, nothing more: the weights only need to rank before against after. */
function loadoutScore(c: Character): number {
  // A shield takes the bow out of the archer's hands: never trade the only weapon away.
  let score = c.equipped.mainHand || c.classId === 'monk' ? 0 : -1000;
  const mh = c.equipped.mainHand && getItem(c.equipped.mainHand.itemId);
  if (mh?.kind === 'weapon') {
    const enh = c.equipped.mainHand?.rolled?.enhancement ?? 0;
    score += avgDice(weaponDamageDice(mh, !c.equipped.offHand)) * 1.6 + enh * 4;
  }
  const oh = c.equipped.offHand && getItem(c.equipped.offHand.itemId);
  if (oh?.kind === 'weapon') score += avgDice(oh.damage) * 0.8;
  score += computeAC(c) * 2.5;
  const m = characterAffixMods(c);
  score += m.attackBonus * 2.5 + m.damageBonus * 1.6 + m.bleedDamage * 1.3 + (m.lifestealPct + m.spellLifestealPct) * 0.06;
  score += m.tempHpPerCombat * 0.35 + m.critRangeBonus * 1.8 + m.resists.length;
  score += (m.rageDamageBonus + m.markDamageBonus + m.sneakDamageBonus + m.followupDamageBonus) * 0.6;
  score += m.spellDcBonus * 2.6 + m.spellDamageBonus * 1.6 + m.spellAttackBonus * 2.6 + m.bonusSpellSlotsL1 * 3;
  return score;
}

/** A blade that isn't a monk's own turns the Ki kit off, so it never goes in a monk's hand. */
const spoilsMonk = (c: Character, itemId: string) =>
  c.classId === 'monk' && slotForItem(itemId) === 'mainHand' && !isMonkWeaponId(itemId);

function bestWith(c: Character, idx: number): Character {
  const itemId = c.inventory[idx].itemId;
  if (getItem(itemId).kind === 'consumable' || spoilsMonk(c, itemId)) return c;
  const tries = [equipItem(c, idx)];
  if (canOffHandWeapon(c, itemId)) tries.push(equipItemToSlot(c, idx, 'offHand'));
  return tries.reduce((best, t) => (t !== c && loadoutScore(t) > loadoutScore(best) + 0.01 ? t : best), c);
}

function wearBest() {
  let c = hero();
  for (let i = 0; i < c.inventory.length; i++) c = bestWith(c, i);
  setHero(c);
}

function shop(room: RoomSpec) {
  const store = useDelveStore.getState();
  const chapter = room.chapter ?? 1;
  const classId = hero().classId;
  const sell = () => {
    for (let i = hero().inventory.length - 1; i >= 0; i--) {
      if (equippedInventoryIndices(hero()).has(i) || getItem(hero().inventory[i].itemId).kind === 'consumable') continue;
      store.sellItem(i);
    }
  };
  if (room.kind === 'shop') sell();
  // Two potions before a new blade: nobody walks past the merchant empty-handed. Each one is sold once.
  const thirsty = hero().inventory.filter((r) => getItem(r.itemId).kind === 'consumable').length < 2;
  const drinks = () => setHero(buyShopConsumables(hero(), chapter, potionsOnSale(`${useDelveStore.getState().delve!.seed ?? ''}${room.id}`)));
  if (thirsty) drinks();
  const owned = useMetaStore.getState().ownedLegendaries;
  const offer = rollLegendaryOffer(room.id, chapter, classId, [], 0, owned.length);
  if (offer && !owned.includes(offer.legendaryId)) store.purchaseLegendary(offer.legendaryId, offer.cost);
  const stock: { ref: ItemRef; cost: number }[] = [
    ...rollGearStock(room.id, chapter, classId, room.layer ?? 0),
    ...(room.kind === 'shop' ? rollSetPieceStock(room.id, chapter, classId, useMetaStore.getState().unlockedSets) : []),
  ].sort((a, b) => b.cost - a.cost);
  for (const { ref, cost } of stock) {
    const c = hero();
    if (cost > c.goldInPocket) continue;
    const trial = { ...c, inventory: [...c.inventory, ref] };
    if (bestWith(trial, trial.inventory.length - 1) === trial) continue;
    store.purchaseRolledGear(ref, cost);
    wearBest();
  }
  if (!thirsty) drinks();
  if (room.kind === 'shop') sell();
}

// ─── Fights ──────────────────────────────────────────────────────────────────

const MAX_ROUNDS = 80;

/** One plain attack, then end turn. The engine doesn't refuse a second action (the UI and the
 *  policy do), so this must never loop. Extra Attack is already inside the one action. */
function carelessTurn(state: CombatState, character: Character) {
  const live = liveMonstersOf(state);
  // Held, or nothing left to hit: the turn is lost.
  if (live.length === 0 || character.actionEconomy.actionUsed) return { state, character };
  const targetId = live[Math.floor(Math.random() * live.length)].id;
  const action: PlannedAction =
    character.classId === 'wizard' ? { kind: 'cast', spellId: 'fire-bolt', targetId } : { kind: 'attack', targetId };
  return applyPlannedAction({ roller: getActiveRoller(), state, character }, action);
}

/** Resolve one fight for the hero in the store. Returns the record; the hero is left as the fight left it. */
export function fight(
  monsters: { defId: string; count: number; statMult?: number }[],
  at: { chapter: number; kind: FightRecord['kind']; room: number; ascension?: number; twistId?: string },
  opts: Pick<LifeOptions, 'player' | 'archetype' | 'onMonsterTurn'> = {},
): FightRecord {
  _resetMonsterInstanceCounter();
  const roller = getActiveRoller();
  const before = hero();
  const init = createCombat({
    roller,
    character: withResetActionEconomy(before),
    monsters: monsters.flatMap((m) => Array.from({ length: m.count }, () => ({ def: getMonster(m.defId), statMult: m.statMult }))),
    ascension: at.ascension ?? 0,
    chapter: at.chapter,
    isBoss: at.kind === 'boss',
    isElite: at.kind === 'elite',
    twistId: at.twistId as never,
    favours: readyFavours(useDelveStore.getState().delve),
  });
  let { state, character } = init;
  while (state.status === 'active' && state.round <= MAX_ROUNDS) {
    const r = isPlayerTurn(state)
      ? typeof opts.player === 'function'
        ? opts.player(state, character)
        : opts.player === 'careless'
        ? carelessTurn(state, character)
        : runAutoTurn(roller, state, character, opts.archetype)
      : monsterAttack({ roller, character, state }, state.turnOrder[state.currentTurnIndex]);
    if (opts.onMonsterTurn && !isPlayerTurn(state)) {
      const actor = state.combatants.find((c): c is MonsterCombatant => c.id === state.turnOrder[state.currentTurnIndex] && c.kind === 'monster');
      if (actor && actor.instance.hp.current > 0) opts.onMonsterTurn({ actor, chapter: at.chapter, before: { state, character }, after: r });
    }
    ({ state, character } = r);
    if (state.status !== 'active') break;
    ({ state, character } = endTurn(state, character));
  }
  setHero(character);
  useCombatStore.setState({ combat: state });
  return {
    chapter: at.chapter,
    kind: at.kind,
    room: at.room,
    foes: monsters.map((m) => (m.count > 1 ? `${m.defId}x${m.count}` : m.defId)).join('+'),
    rounds: state.round,
    hpIn: hpPct(before),
    hpOut: Math.max(0, hpPct(character)),
    won: state.status === 'player-victory',
  };
}

// ─── Rooms ───────────────────────────────────────────────────────────────────

/** Spend an ability score improvement: the class's main score to 20, then Constitution. */
function withAsi(c: Character): Character {
  const next = c.level + 1;
  const cls = getClass(c.classId);
  const sub = cls.subclasses.find((s) => s.id === c.subclassId);
  const gained = [...(cls.featuresByLevel[next] ?? []), ...(sub?.featuresByLevel[next] ?? [])];
  if (!gained.some((f) => f.mechanicKey === 'asi')) return c;
  const gains = { ...c.runAsiGains };
  let left = ASI_POINT_BUDGET;
  const main = c.subclassId === 'valor' ? 'dex' : (PRIMARY[c.classId] ?? 'str');
  for (const ab of [main, 'con', 'dex'] as AbilityName[]) {
    for (;;) {
      const score = effectiveAbilityScores({ ...c, runAsiGains: gains })[ab];
      const cost = asiBumpCost(score, 1);
      if (score >= ABILITY_SCORE_CAP || cost > left) break;
      gains[ab] = (gains[ab] ?? 0) + 1;
      left -= cost;
    }
  }
  return { ...c, runAsiGains: gains };
}

export function levelUp(spec: SoulSpec) {
  let c = hero();
  while (hasPendingLevelUp(c)) {
    if (spec.subclassId && !c.subclassId && c.level + 1 >= getClass(c.classId).subclassLevel) c = { ...c, subclassId: spec.subclassId };
    c = simulateLevelUp(withAsi(c));
  }
  setHero(c);
}

function camp(room: RoomSpec, opts: LifeOptions) {
  const store = useDelveStore.getState();
  const c = hero(), deed = opts.player === 'careless' ? 'rest' : opts.camp ? opts.camp(c, room) : campDeed(c, room.chapter ?? 1);
  if (deed === 'rest') store.restAtCamp();
  if (deed === 'smith') store.visitSmith(slotsToRaise(c, room.chapter ?? 1)[0]);
  if (deed === 'gamble') {
    store.stakeAtCamp(slotsToStake(c)[0]);
    store.takeStake(0);
  }
}

/** The gift, and the item or the blessing that comes with some of them. */
function wakeUp(spec: SoulSpec, opts: LifeOptions) {
  const store = useDelveStore.getState(), offer = hero().giftOffer!;
  store.chooseGift(opts.gift ? opts.gift(offer) : opts.player === 'careless' ? offer[0] : chooseGift(offer));
  const first = useDelveStore.getState().delve!.firstPick;
  if (first && 'blessings' in first) store.takeFirstPick(chooseBlessing(first.blessings, hero())!);
  if (first && 'items' in first) store.takeFirstPick(first.items[0]);
  levelUp(spec);
}

function pickRoad(next: RoomSpec[], player: Player): RoomSpec {
  const open = next.filter((r) => !r.locked);
  if (player === 'bot') {
    const c = hero();
    const by = (k: RoomSpec['kind']) => open.find((r) => r.kind === k);
    if (hpPct(c) < 0.5 && by('rest')) return by('rest')!;
    if (by('shrine')) return by('shrine')!;
    const notElite = open.filter((r) => r.kind !== 'elite');
    if (hpPct(c) < 0.8 && notElite.length > 0) return notElite[Math.floor(Math.random() * notElite.length)];
  }
  return open[Math.floor(Math.random() * open.length)];
}

/** Play one life of an installed soul to its end. */
export function liveLife(spec: SoulSpec, opts: LifeOptions): LifeRecord {
  const player = opts.player ?? 'bot';
  seedMath(opts.seed);
  setActiveRoller(`life-${opts.seed}`);
  const ascension = opts.ascension ?? 0;
  const delve = createGodwakeDelve({ seed: opts.seed >>> 0, ascension, fullChain: opts.fullChain, firstLife: opts.firstLife });
  const store = useDelveStore.getState();
  store.startDelve(delve);
  useScreenStore.setState({ hubUnlockQueue: [], tutorialQueue: [] });
  wakeUp(spec, opts);
  opts.onStart?.();

  const fights: FightRecord[] = [];
  const byId = new Map(delve.rooms.map((r) => [r.id, r]));
  let rooms = 0;
  let bosses = 0;
  let dead = false;
  let stopped = false;

  const live = (): DelveState => useDelveStore.getState().delve!;
  const advance = () => store.advanceRoom();
  const battle = (monsters: { defId: string; count: number; statMult?: number }[], room: RoomSpec, kind: FightRecord['kind']) => {
    const at = { chapter: room.chapter ?? 1, kind, room: rooms, ascension, twistId: room.twistId };
    opts.onFight?.({ hero: hero(), monsters, at });
    const rec = fight(monsters, at, { player, archetype: opts.archetype, onMonsterTurn: opts.onMonsterTurn });
    fights.push(rec);
    if (!rec.won) dead = true;
    return rec.won;
  };

  while (!dead && !stopped && live().phase !== 'completed') {
    if (live().phase === 'between-rooms') {
      const cur = live().rooms[live().currentRoomIdx];
      store.chooseRoom(pickRoad((cur.next ?? []).map((id) => byId.get(id)!), player).id);
    }
    const room = live().rooms[live().currentRoomIdx];
    rooms += 1;
    switch (room.kind) {
      case 'combat':
      case 'elite':
      case 'boss': {
        if (room.kind === 'elite') store.pickEliteChoice('fight');
        const grudge = grudgeIn(live(), room);
        if (grudge) store.answerGrudge(player === 'bot' && hpPct(hero()) < 0.5 && hero().goldInPocket >= grudge.debt ? 'pay' : 'fight');
        if (!battle(roomFoes(live(), room), room, room.kind)) break;
        if (room.kind === 'boss') bosses += 1;
        store.resolveRoomVictory(room);
        store.answerSurvivor(opts.manners === 'kind' ? 'spare' : opts.manners === 'greedy' ? 'rob' : (['spare', 'rob', 'finish'] as const)[Math.floor(Math.random() * 3)]);
        store.acceptSpoils();
        levelUp(spec);
        if (player === 'bot') wearBest();
        break;
      }
      case 'rest':
      case 'camp':
        if (room.kind === 'camp' && player === 'bot') shop(room);
        camp(room, opts);
        advance();
        break;
      case 'shrine': {
        store.openAltar();
        const c = hero(), offer = live().altar!.options;
        const pick = opts.blessing ? opts.blessing(offer, c) : player === 'bot' ? chooseBlessing(offer, c) : offer[0];
        if (pick) store.takeBlessing(pick);
        advance();
        break;
      }
      case 'shop':
        if (player === 'bot') shop(room);
        advance();
        break;
      case 'event':
        if (event(room, player, battle, opts.manners)) {
          if (dead) break;
          store.resolveRoomVictory(room);
          store.acceptSpoils();
          if (player === 'bot') wearBest();
        } else {
          advance();
        }
        levelUp(spec);
        break;
      default:
        advance();
    }
    if (opts.maxRooms && rooms >= opts.maxRooms) stopped = true;
  }

  const last = live().rooms[live().currentRoomIdx];
  const level = hero().level;
  const goldEarned = live().goldEarned;
  const cleared = live().phase === 'completed';
  const before = hero().renown;
  if (dead) store.failDelve();
  store.finishDelve();
  if (useScreenStore.getState().screen === 'ending') store.finishDelve();
  return { fights, cleared, rooms, chapter: last.chapter ?? 1, bosses, level, renown: hero().renown - before, goldEarned };
}

/** Plays the event. True when it ended in a fight. */
function event(
  room: RoomSpec,
  player: Player,
  battle: (m: { defId: string; count: number }[], room: RoomSpec, kind: FightRecord['kind']) => boolean,
  manners?: LifeOptions['manners'],
): boolean {
  if (!room.eventTemplateId) return false;
  const intel = room.eventTemplateId.startsWith('boss-intel-');
  const meta = useMetaStore.getState();
  if (intel && !isFeatureUnlocked('boss-intel', meta)) return false;
  const template = getEvent(room.eventTemplateId);
  const c = hero();
  const goldScale = intel ? 1 : eventGoldScale(room.chapter ?? 1, template.minChapter ?? 1);
  const hpScale = intel ? 1 : eventHpScale(room.chapter ?? 1, template.minChapter ?? 1);
  const open = template.choices.filter((ch) => canTakeChoice(c, ch, goldScale, hpScale).ok);
  if (open.length === 0) return false;
  const study = open.find((ch) => ch.id === 'study-the-approach');
  const makes = (ch: EventChoice, good: boolean) =>
    ch.outcome.effects.some((e) => (e.kind === 'bond' && (e.as === 'friend') === good) || (e.kind === 'shop_prices' && e.percent < 0 === good));
  const mannered = manners && open.find((ch) => makes(ch, manners === 'kind'));
  const choice = intel && player === 'bot' && study ? study : (mannered ?? open[Math.floor(Math.random() * open.length)]);
  const roller = getActiveRoller();
  const checked = rollChoiceCheck(choice, roller, c);
  const result = applyEventOutcome(c, checked.outcome, roller, goldScale, hpScale, room.chapter ?? 1);
  setHero(result.character);
  if (player === 'bot') wearBest();
  useDelveStore.setState((s) => ({
    delve: {
      ...rememberOutcome(s.delve!, checked.outcome.effects, room.chapter ?? 1),
      eventPick: {
        roomId: room.id,
        choiceId: choice.id,
        succeeded: checked.succeeded,
        resolution: checked.outcome.resolution,
        effectsApplied: result.effectsApplied,
        goldGained: result.goldGained,
        ambush: result.ambush,
      },
      goldEarned: s.delve!.goldEarned + result.goldGained,
    },
  }));
  if (!result.ambush) return false;
  battle(result.ambush.monsterDefIds.map((defId) => ({ defId, count: 1 })), room, 'ambush');
  return true;
}

// ─── Numbers ─────────────────────────────────────────────────────────────────

/** The engine takes its dice from the seeded roller; the bots' own whims use Math.random, seeded here. */
export function seedMath(seed: number) {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A share in percent with its 95% margin (Wilson), e.g. "12.4 ±1.3". */
export function share(k: number, n: number): string {
  if (n === 0) return 'n/a';
  const z = 1.96;
  const p = k / n;
  const margin = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n);
  return `${(100 * p).toFixed(1)} ±${(100 * margin).toFixed(1)}`;
}

/** A mean with its 95% margin. */
export function mean(xs: number[]): string {
  if (xs.length === 0) return 'n/a';
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1));
  return `${m.toFixed(2)} ±${((1.96 * sd) / Math.sqrt(xs.length)).toFixed(2)}`;
}

export const avg = (xs: number[]) => (xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length);

export function table(head: string[], rows: (string | number)[][]): string {
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
}
