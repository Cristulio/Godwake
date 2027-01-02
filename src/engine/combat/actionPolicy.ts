import { hasPower, wearsPowers } from '../items/worn';
import { clawsFollow } from './powers/claws';
import { callFavour, favourWorthCalling } from './favour';
import { marksLeft } from './huntersMark';
import { canRingBell, intentsHidden, preparing, ringBell } from './powers/choices';
import { isMarked } from './powers/damage';
import { isSpent, recall } from './powers/memory';
import { mayCastTwice } from './powers/spells';
import { swingsFromPowers } from './powers/swing';
import { isDagger } from './sneakAttack';
import { attackTarget, liveMonstersOf, lowestHpTarget, monsterThreat } from './targets';
import type { DiceRoller } from '../dice';
import type { BardSongId, Character, SpellSlotLevel } from '../../types/character';
import type { CombatState, MonsterCombatant } from '../../types/combat';
import { abilityModifier } from '../../types/abilities';
import { getSpell } from '../../content/spells';
import {
  effectiveAbilityScores,
  characterHasMechanic,
  isRaging,
  isWildShaped,
  spellcastingMod,
} from '../character/derived';
import { isRageUnlimited } from '../character/actions';
import { canHeal, healOf } from '../character/heal';
import { hasSlots, pointsOf } from '../character/purse';
import { playerAttack, attackWeaponId } from './attack';
import { losesItsTurn } from './attack/monsterIntent';
import { hasSwingLeft, maxAttacksPerAction } from './attack/playerAttack';
import { damageTrait } from './attack/damage';
import { castSpell, slotsAt } from './spells';
import { spellDamageMultiplier } from './spells/scaling';
import { canDrink, firstPotionIsDouble, potionHeals, potionIsFree, useConsumable } from './useItem';
import { canGuard, guard, guardIsFree } from './guard';
import { useSecondWind } from './secondWind';
import { useActionSurge } from './actionSurge';
import {
  useMartialOffense,
  useMartialDefense,
  useMartialDisrupt,
  isMartialClass,
  martialPointsLeft,
  martialPoolMax,
  martialOffenseCost,
  martialDisruptCost,
  MARTIAL_DEFENSE_COST,
} from './martialResource';
import { useCunningAction, type CunningActionChoice } from './cunningAction';
import { isPlayerParalyzed } from './holdPerson';
import { playerConditionMods } from './playerConditions';
import { useRage } from './rage';
import { useHuntersMark } from './huntersMark';
import { useWildShape } from './wildShape';
import { isDragonForm } from './shapeChange';
import { isBearForm } from './bearForm';
import { useElementalBurst } from './fourElements';
import {
  useFlurryOfBlows,
  usePatientDefense,
  useStunningStrike,
} from './monk';
import {
  bardChosenSongs,
  bardInspirationDieSize,
  bardInspirationLeft,
  bardKnownSongs,
  bardMaxActiveSongs,
  bardSongPlaying,
  bardViciousMockeryDice,
  startBardSong,
} from './bard';
import { layOnHandsIsFree, useLayOnHands } from './layOnHands';
import { useDivineSmite, isPaladin, layOnHandsChunk, layOnHandsLeft, paladinHasSmiteSlot } from './paladin';

/**
 * A single structured combat decision. Callers map it onto the real engine
 * entry points via {@link applyPlannedAction}. The policy returns ONE action
 * per call; callers loop (re-calling {@link chooseCombatAction} after each
 * dispatch) so the bonus action + action + reaction economy is spent across
 * successive calls until `end-turn` is returned.
 */
export type PlannedAction =
  | { kind: 'attack'; targetId: string }
  | { kind: 'guard' }
  | { kind: 'cast'; spellId: string; targetId?: string }
  | { kind: 'item'; inventoryIndex: number }
  | { kind: 'second-wind' }
  | { kind: 'action-surge' }
  | { kind: 'cunning-action'; choice: CunningActionChoice }
  | { kind: 'rage' }
  | { kind: 'martial-offense' }
  | { kind: 'martial-defense' }
  | { kind: 'martial-disrupt' }
  | { kind: 'hunters-mark'; targetId: string }
  | { kind: 'wild-shape' }
  | { kind: 'flurry-of-blows' }
  | { kind: 'elemental-burst' }
  | { kind: 'patient-defense' }
  | { kind: 'stunning-strike' }
  | { kind: 'bard-song'; songId: BardSongId }
  | { kind: 'lay-on-hands' }
  | { kind: 'divine-smite' }
  | { kind: 'favour'; who: string }
  | { kind: 'ring-bell' }
  | { kind: 'end-turn' };

// ---- Tunables --------------------------------------------------------------
//
// Two kinds of constant live here. The block below is MECHANICAL: damage
// breakpoints and slot-tiering keyed to the actual numbers of the kit (a Magic
// Missile's floor, how beefy "boss" is). Those don't vary by how a player feels
// about risk. The risk/aggression dials — the HP% at which the bot heals,
// retreats, goes reckless, or trades control for burst — live in
// {@link ArchetypeProfile} instead, so a suite can sweep them.

/** Magic Missile guaranteed minimum (3 darts × min 1d4+1 = 6). A target at or
 *  below this dies for certain — no attack roll, no save. */
const MAGIC_MISSILE_MIN = 6;
/** Scorching Ray is worth a 2nd-level slot only on a target too beefy to fall
 *  to a cantrip / single Magic Missile. ~3 rays × 2d6 ≈ 21 average. */
const SCORCHING_RAY_WORTH_HP = 22;
/** Hold Person only on a target too tanky to simply burst this turn. */
const HOLD_PERSON_MIN_HP = 25;
/** A single target this beefy (a boss / heavy elite) is worth dropping the
 *  biggest slot on — Fireball/Lightning single-target CLOSES the fight instead
 *  of plinking it down with a cantrip (the "deep but never finishes" gap). */
const BOSS_NUKE_HP = 40;
/** A single target this beefy is a TRUE boss — worth an 8th/9th-level capstone
 *  slot. Below it a beefy elite gets a mid-tier focused nuke, so the capstone is
 *  saved for the fight that actually needs it. */
const CAPSTONE_NUKE_HP = 90;
/** A boss at/above this HP is worth a 7th-level hard lock (Soul Snare's 3-round
 *  paralyze) over the cheaper Hold Person. */
const SOUL_SNARE_HP = 70;
/** Power Word: Kill is worth the lone 9th-level slot only on a target this
 *  beefy — below it, a damage nuke removes the foe just as surely without
 *  spending the save-or-die. PROVISIONAL — the end-of-campaign sim batch owns
 *  the final value. */
const POWER_WORD_KILL_WORTH_HP = 90;

// ---- Playstyle archetypes --------------------------------------------------

/**
 * Real players don't all play one way, so a single policy line under-represents
 * the spread of outcomes. An archetype is a set of risk/aggression DIALS on the
 * same heuristics — not a different bot. `balanced` is the baseline (the
 * behaviour the in-game Auto runs and the existing tests pin); `cautious` and
 * `aggressive` move every dial in one coherent direction.
 */
export type Archetype = 'cautious' | 'balanced' | 'aggressive';

export const ARCHETYPES: readonly Archetype[] = ['cautious', 'balanced', 'aggressive'] as const;

export interface ArchetypeProfile {
  /** HP fraction at/below which we reach for a (finite) potion. */
  emergencyHp: number;
  /** HP fraction at/below which a Fighter spends Second Wind (renewable). */
  secondWindHp: number;
  /** Fighter Action Surge fires when still hurt at/below this (or outnumbered).
   *  Higher = spend the charge more freely. */
  surgeHp: number;
  /** HP fraction at/below which the wizard smears itself defensively
   *  (Blur / Mirror Image). */
  wizardDefensiveHp: number;
  /** HP fraction at/below which the wizard prefers a life-drain over a bare
   *  nuke, trading slots into staying power. */
  wizardDrainHp: number;
  /** Per-attack average damage at/above which a foe is worth a control slot
   *  (Hold Person) instead of pure burst. Higher = trade less for control. */
  holdPersonThreat: number;
}

/** `balanced` reproduces the pre-archetype constants verbatim — the contract is
 *  that an unparameterised call behaves exactly as before. */
const BALANCED: ArchetypeProfile = {
  emergencyHp: 0.35,
  secondWindHp: 0.5,
  surgeHp: 0.7,
  wizardDefensiveHp: 0.5,
  wizardDrainHp: 0.6,
  holdPersonThreat: 8,
};

export const PROFILES: Record<Archetype, ArchetypeProfile> = {
  cautious: {
    emergencyHp: 0.5,
    secondWindHp: 0.7,
    surgeHp: 0.5,
    wizardDefensiveHp: 0.65,
    wizardDrainHp: 0.75,
    holdPersonThreat: 6,
  },
  balanced: BALANCED,
  aggressive: {
    emergencyHp: 0.2,
    secondWindHp: 0.35,
    surgeHp: 1,
    wizardDefensiveHp: 0.35,
    wizardDrainHp: 0.45,
    holdPersonThreat: 12,
  },
};

// ---- Battlefield reads -----------------------------------------------------

function isMonsterParalyzed(m: MonsterCombatant): boolean {
  return m.instance.conditions.some((c) => c.name === 'paralyzed');
}

/** True when the Ranger's Hunter's Mark is set and still riding a living enemy. */
function markIsOnLiveTarget(state: CombatState, live: MonsterCombatant[]): boolean {
  return live.some((m) => isMarked(state, m.id));
}

/** The single most dangerous living enemy. */
function highestThreatTarget(live: MonsterCombatant[]): MonsterCombatant | undefined {
  if (live.length === 0) return undefined;
  return [...live].sort((a, b) => monsterThreat(b) - monsterThreat(a))[0];
}

/** The toughest living enemy by current HP — the one a fight stalls on. */
function highestHpTarget(live: MonsterCombatant[]): MonsterCombatant | undefined {
  if (live.length === 0) return undefined;
  return [...live].sort((a, b) => b.instance.hp.current - a.instance.hp.current)[0];
}

/**
 * Power Word: Kill quarry — the foe worth speaking the word at. Only non-boss
 * targets qualify (a boss never dies to it, so aiming there is a waste while
 * anything else stands) and only ones beefy enough that the save-or-die beats
 * a damage nuke. Elites first — deleting the leader is the word's whole point —
 * then the beefiest normal (the kill saves the most incoming turns).
 */
function bestPowerWordKillTarget(live: MonsterCombatant[]): MonsterCombatant | undefined {
  const candidates = live.filter(
    (m) =>
      m.instance.rank !== 'boss' &&
      m.instance.hp.current >= POWER_WORD_KILL_WORTH_HP,
  );
  if (candidates.length === 0) return undefined;
  return [...candidates].sort((a, b) => {
    const eliteRank = (m: MonsterCombatant): number => (m.instance.rank === 'elite' ? 1 : 0);
    if (eliteRank(a) !== eliteRank(b)) return eliteRank(b) - eliteRank(a);
    return b.instance.hp.current - a.instance.hp.current;
  })[0];
}

/** An ordinary fight one hit from over doesn't need the 3rd to 5th level slots an elite or a boss will. */
function worthSlots(live: readonly MonsterCombatant[], character: Character): boolean {
  return (
    live.some((m) => m.instance.rank !== undefined) ||
    live.length >= 3 ||
    character.hp.current < 0.5 * character.hp.max
  );
}

/** The 6th to 8th level slots only come back at a rest: keep them for elites and bosses. */
function deservesDeepSlots(m: MonsterCombatant): boolean {
  return m.instance.rank !== undefined && m.instance.hp.current >= CAPSTONE_NUKE_HP;
}

/** True when no target takes full damage from the spell. */
function isBlunted(targets: readonly MonsterCombatant[], spellId: string): boolean {
  const type = getSpell(spellId).damageType;
  if (!type) return false;
  return targets.every((m) => {
    const trait = damageTrait(m.instance.defId, type);
    return trait === 'resisted' || trait === 'immune';
  });
}

/** True when the spell would do nothing at all to any target. */
function isShutOut(targets: readonly MonsterCombatant[], spellId: string): boolean {
  const type = getSpell(spellId).damageType;
  if (!type) return false;
  return targets.every((m) => damageTrait(m.instance.defId, type) === 'immune');
}

function knows(character: Character, spellId: string): boolean {
  return (character.resources.knownSpells ?? []).includes(spellId);
}

/**
 * First spell in the ranked list the wizard both knows and can pay for right now
 * (a free slot at its tier). Used to reach for the biggest affordable working —
 * the highest AoE for a crowd, the heaviest nuke for a boss — before falling
 * back to the cap-8 kit. A working the targets resist waits behind one they
 * don't; one they are all immune to is never picked.
 */
function bestAffordable(
  character: Character,
  ids: readonly string[],
  targets: readonly MonsterCombatant[],
): string | null {
  const affordable = ids.filter((id) => {
    if (!knows(character, id) || isShutOut(targets, id)) return false;
    const lvl = getSpell(id).level;
    return lvl === 0 || slotsAt(character, lvl as SpellSlotLevel) > 0;
  });
  return affordable.find((id) => !isBlunted(targets, id)) ?? affordable[0] ?? null;
}

/** AoE blasts that hit EVERY enemy, biggest dice first — the crowd-clear pool.
 *  Lightning Bolt is deliberately absent: it only forks to one extra foe, so it
 *  is a focused nuke, not a pack-clear. */
const HIGH_AOE_PRIORITY = [
  'cataclysm',
  'stormcrash',
  'sunfire-burst',
  'glacial-cone',
  'rime-blast',
] as const;

/** What a deep slot (6th to 8th) buys against one big target, biggest first. A
 *  blast that would hit a whole pack still beats a cantrip on a lone boss. */
const CAPSTONE_NUKE_PRIORITY = ['wither', 'dissolution', 'cataclysm', 'stormcrash', 'sunfire-burst'] as const;

/** Mid-tier focused nukes (≤5th), biggest first — the right slot for a beefy
 *  elite that doesn't merit a capstone. Lightning Bolt (full + one half-fork)
 *  belongs here, not with the AoE. */
const MID_NUKE_PRIORITY = [
  'void-ray',
  'glacial-cone',
  'force-lance',
  'lightning-bolt',
  'fireball',
  'rime-blast',
] as const;

/** Life-drains, CHEAPEST first — when hurt, the lowest slot that still heals
 *  banks the deeper slots for damage. */
const DRAIN_PRIORITY = ['vampiric-touch', 'exsanguinate'] as const;

/** Druid AoE blasts that hit EVERY enemy, biggest dice first — the crowd-clear
 *  pool. Call Lightning is absent (it forks to just one extra foe — a focused
 *  nuke, not a pack-clear), as is Spirit Beast (now a single-target companion). */
const DRUID_AOE_PRIORITY = [
  'wrath-of-silvanus',
  'fire-storm',
  'avalanche',
  'ice-storm',
  'wildfire',
] as const;

/** The druid's book against one or two big targets, biggest first: the deep slots
 *  for an elite or a boss, the rest for anything beefy. */
const DRUID_CAPSTONE_PRIORITY = ['wrath-of-silvanus', 'fire-storm'] as const;
const DRUID_NUKE_PRIORITY = ['avalanche', 'call-lightning', 'wildfire', 'ice-storm'] as const;

/** Bard single-target focused nukes — the burst to close a beefy fight (the bard
 *  has no true pack-clear AoE; Shatter's fork is handled separately for an exact
 *  pair). Feeblemind first because it softens every blow after it, then by damage. */
const BARD_NUKE_PRIORITY = [
  'feeblemind',
  'resounding-force',
  'sphere-of-discord',
  'shatter',
  'dirge-of-despair',
] as const;

/** Where a potion of this kind is in the pack, when drinking it now would do something. */
function potionAt(state: CombatState, character: Character, id: string): number {
  const index = character.inventory.findIndex((ref) => ref.itemId === id);
  return index >= 0 && canDrink(state, character, id) ? index : -1;
}

/**
 * The special potions, for fights that earn them: an elite or a boss on the
 * field. Strength while there is a lot left to hit, stone before a turn that
 * would take a third of the hero, clarity once the purse is empty.
 */
function specialPotion(state: CombatState, character: Character, live: MonsterCombatant[]): number {
  const big = live.filter((m) => m.instance.rank);
  if (big.length === 0) return -1;
  const tries: [string, boolean][] = [
    ['potion-of-stone', !character.drunk?.['potion-of-stone'] && live.reduce((sum, m) => sum + telegraphedDamage(m), 0) >= character.hp.current / 3],
    ['potion-of-strength', !character.drunk?.['potion-of-strength'] && !character.actionEconomy.actionUsed && big.some((m) => m.instance.hp.current > m.instance.hp.max / 3)],
    ['potion-of-clarity', hasSlots(character) ? !(Object.values(character.resources.spellSlots ?? {}).reduce((a, b) => a + b, 0) > 1) : pointsOf(character)?.left === 0],
  ];
  return tries.filter(([, now]) => now).map(([id]) => potionAt(state, character, id)).find((index) => index >= 0) ?? -1;
}

function fireBoltFullAvg(character: Character): number {
  const intMod = abilityModifier(effectiveAbilityScores(character).int);
  // Track Fire Bolt's parametric scaling so the bot keeps choosing cantrip vs
  // slot accurately as the cantrip grows. Ignores the half-on-save downside (an upper estimate).
  return 5.5 * spellDamageMultiplier(character, 0) + intMod;
}

// ---- Martial resource reads ------------------------------------------------

/**
 * How much damage a foe is TELEGRAPHING this turn (the value the bot reads off
 * the intent badge — the same telegraph the player sees). A multiattack's
 * per-hit range is multiplied by the hit count; control intents carry no damage
 * (their danger is handled by {@link telegraphsControl}). Falls back to the
 * def-derived threat when no intent is seeded (a freshly summoned add).
 */
function telegraphedDamage(m: MonsterCombatant): number {
  const it = m.instance.intent;
  if (!it) return monsterThreat(m);
  if (it.kind === 'attack' || it.kind === 'drain') return it.damageMax ?? monsterThreat(m);
  if (it.kind === 'windup' && it.imminent) return it.damageMax ?? 0;
  if (it.kind === 'multiattack') return (it.damageMax ?? monsterThreat(m)) * (it.hits ?? 1);
  return 0;
}

/** True when a foe is telegraphing a non-damage but dangerous action worth
 *  denying outright — a paralyze, a summon, or an inflicted debuff. */
function telegraphsControl(m: MonsterCombatant): boolean {
  const it = m.instance.intent;
  if (!it) return false;
  const kind = it.kind === 'windup' && it.imminent ? it.actionKind : it.kind;
  return kind === 'paralyze' || kind === 'summon' || kind === 'debuff';
}

/** Is a charged blow about to land that would likely kill the hero, from a foe too healthy to finish first? */
function chargeWorthGuarding(character: Character, live: MonsterCombatant[]): boolean {
  const chargers = live.filter((m) => m.instance.intent?.imminent);
  // A foe already off balance is the moment to strike, not to guard again.
  if (chargers.length === 0 || live.some((m) => m.instance.offBalance)) return false;
  if (chargers.length === 1 && chargers[0].instance.hp.current <= oneTurn(character)) return false;
  const incoming = live.reduce((sum, m) => sum + telegraphedDamage(m), 0);
  return incoming >= character.hp.current;
}

/** A telegraphed hit of at least this much is "big" — worth spending a martial
 *  DEFENSE (or denying with DISRUPT) over taking it on the chin. */
const MARTIAL_THREAT_MIN = 12;

/** Minimum target HP before the bot spends OFFENSE: the spike shouldn't be
 *  wasted as overkill on a near-dead foe. Cautious hoards for real threats,
 *  aggressive spends freely. */
const OFFENSE_MIN_TARGET_HP: Record<Archetype, number> = {
  cautious: 30,
  balanced: 22,
  aggressive: 12,
};

/** A DISRUPT only pays off on a foe meaty enough to still be standing to act —
 *  staggering something we'd kill outright wastes the point. */
const DISRUPT_MIN_TARGET_HP = 15;

// ---- The policy ------------------------------------------------------------

/**
 * Pick the single best combat action right now. PURE — reads state/character,
 * rolls no dice, mutates nothing. Designed to be called repeatedly within a
 * turn: each call commits the next slice of the action economy (a bonus-action
 * setup, then the main action, then a post-action surge) until it returns
 * `end-turn`.
 *
 * Used by both the player-facing Auto-Battle loop and the sim bots, so the AI a
 * player watches is exactly the AI the balance sims run.
 */
export function chooseCombatAction(
  state: CombatState,
  character: Character,
  archetype: Archetype = 'balanced',
): PlannedAction {
  if (!wearsPowers(character)) return chooseMove(state, character, archetype);
  const seen = intentsHidden(character) ? withoutIntents(state) : state;
  return choosePowerMove(seen, character) ?? chooseMove(seen, character, archetype);
}

/** Auto plays with what the player can see. */
const withoutIntents = (state: CombatState): CombatState => ({
  ...state,
  combatants: state.combatants.map((c) => (c.kind === 'monster' && c.instance.intent ? { ...c, instance: { ...c.instance, intent: undefined } } : c)),
});

/** Enemies that will attack a raised guard on their turn. */
const attackers = (live: MonsterCombatant[]): MonsterCombatant[] => live.filter((m) => !losesItsTurn(m.instance) && telegraphedDamage(m) > 0);

/** Whether what the hero wears makes this turn worth more as a Guard than as an attack. */
function guardPays(state: CombatState, character: Character, live: MonsterCombatant[]): boolean {
  if (!canGuard(state, character) || live.some((m) => m.instance.offBalance)) return false;
  if (guardIsFree(state, character)) return true;
  const charged = live.some((m) => m.instance.intent?.imminent);
  if (charged && (hasPower(character, 'tollgate') || (hasPower(character, 'ironheart-brooch') && !isSpent(state, 'ironheart-brooch')))) return true;
  // Every other turn at most: a hero who only guards never ends a fight.
  if (state.round % 2 === 0) return false;
  if (hasPower(character, 'the-patient-man') && !recall(state).afterGuard && maxAttacksPerAction(character) === 1) {
    return Math.max(...live.map((m) => m.instance.hp.current)) > oneTurn(character);
  }
  const crowd = attackers(live).length;
  return (hasPower(character, 'briar-coat') && crowd >= 3) || (hasPower(character, 'hedge') && crowd >= 3) || (hasPower(character, 'low-door') && crowd >= 2);
}

const canRage = (character: Character): boolean =>
  character.classId === 'barbarian' &&
  !character.actionEconomy.bonusActionUsed &&
  !isRaging(character) &&
  characterHasMechanic(character, 'rage') &&
  (isRageUnlimited(character) || (character.resources.rageChargesRemaining ?? 0) > 0);

/** About what an attack of this hero takes from an enemy. */
const oneTurn = (character: Character): number => 5 + 3 * character.level;

/**
 * When everything they have announced could bring the hero down if it all hits: the quick move that keeps them standing.
 * The ones that come back go first. If none is enough, the one that leaves them closest, unless it would heal next to nothing.
 */
function stayAlive(state: CombatState, character: Character, live: MonsterCombatant[]): PlannedAction | null {
  // A Rage halves most of what is coming, so it goes before any of this.
  if (isPlayerParalyzed(character) || canRage(character) || (hasSwingLeft(state, character) && live.length === 1 && live[0].instance.hp.current <= oneTurn(character))) return null;
  const halves = (character.guarding ? 0.5 : 1) * (isRaging(character) ? 0.5 : 1);
  const coming = attackers(live).reduce((sum, m) => sum + telegraphedDamage(m), 0) * halves, has = character.hp.current + character.hp.temp;
  if (coming < has) return null;

  const ways: { action: PlannedAction; left: number; wasted?: boolean }[] = [];
  const bonusFree = !character.actionEconomy.bonusActionUsed;
  const healing = (action: PlannedAction, gives: number, whole: number) => ways.push({ action, left: has + gives - coming, wasted: gives < whole * 0.75 });
  if (bonusFree && character.classId === 'fighter' && canHeal(character) && (character.resources.secondWindAvailable === true || (character.resources.secondWindBonusRemaining ?? 0) > 0)) {
    const roll = 11 + character.level;
    healing({ kind: 'second-wind' }, healOf(character, roll), roll);
  }
  if ((bonusFree || layOnHandsIsFree(character)) && isPaladin(character) && characterHasMechanic(character, 'lay-on-hands') && layOnHandsLeft(character) > 0 && canHeal(character)) {
    const chunk = layOnHandsChunk(character);
    healing({ kind: 'lay-on-hands' }, healOf(character, Math.min(chunk, layOnHandsLeft(character))), chunk);
  }
  const stone = character.drunk?.['potion-of-stone'] ? -1 : potionAt(state, character, 'potion-of-stone');
  if (stone >= 0) ways.push({ action: { kind: 'item', inventoryIndex: stone }, left: has - coming / 2 });
  const potion = potionAt(state, character, 'potion-of-healing');
  if (potion >= 0) {
    const { gives, whole } = potionHeals(state, character);
    healing({ kind: 'item', inventoryIndex: potion }, gives, whole);
  }
  const enough = ways.find((way) => way.left > 0);
  return (enough ?? ways.filter((way) => !way.wasted).sort((a, b) => b.left - a.left)[0])?.action ?? null;
}

/** A free swing, a bell and the like: moves that only what is worn makes good. */
function choosePowerMove(state: CombatState, character: Character): PlannedAction | null {
  const live = liveMonstersOf(state);
  if (state.status !== 'active' || live.length === 0) return null;
  const incoming = live.reduce((sum, m) => sum + telegraphedDamage(m), 0);
  const landsNow = preparing(state).filter((foe) => foe.intent?.imminent);
  if (canRingBell(state, character) && landsNow.length > 0 && (landsNow.some((foe) => foe.rank) || incoming >= character.hp.current / 2)) {
    return { kind: 'ring-bell' };
  }
  const help = stayAlive(state, character, live);
  if (help) return help;
  if (potionIsFree(state, character)) {
    const heals = character.hp.max * 0.35 * (firstPotionIsDouble(state, character) ? 2 : 1);
    const index = character.hp.max - character.hp.current >= heals * 0.75 ? potionAt(state, character, 'potion-of-healing') : specialPotion(state, character, live);
    if (index >= 0) return { kind: 'item', inventoryIndex: index };
  }
  if (hasPower(character, 'oathbound-regalia-2') && layOnHandsLeft(character) > 0 && !isPlayerParalyzed(character) && canHeal(character) && character.hp.current <= character.hp.max / 2) return { kind: 'lay-on-hands' };
  if (marksLeft(state, character) > 0 && !character.actionEconomy.bonusActionUsed) {
    return { kind: 'hunters-mark', targetId: lowestHpTarget(live.filter((m) => !isMarked(state, m.id)))!.id };
  }
  if (mayCastTwice(state, character) && worthSlots(live, character)) {
    const again = chooseMove(state, { ...character, actionEconomy: { ...character.actionEconomy, actionUsed: false } }, 'balanced');
    if (again.kind === 'cast') return again;
  }
  return guardPays(state, character, live) ? { kind: 'guard' } : null;
}

function chooseMove(state: CombatState, character: Character, archetype: Archetype): PlannedAction {
  const profile = PROFILES[archetype];
  if (state.status !== 'active') return { kind: 'end-turn' };
  const live = liveMonstersOf(state);
  if (live.length === 0) return { kind: 'end-turn' };
  const who = favourWorthCalling(state, character);
  if (who) return { kind: 'favour', who };
  const help = stayAlive(state, character, live);
  if (help) return help;

  const actionFree = !character.actionEconomy.actionUsed;
  const bonusFree = !character.actionEconomy.bonusActionUsed;
  const hpPct = character.hp.current / character.hp.max;
  const isFighter = character.classId === 'fighter';
  const isRogue = character.classId === 'rogue';
  const isWizard = character.classId === 'wizard';
  const isRanger = character.classId === 'ranger';
  const isDruid = character.classId === 'druid';
  const isMonk = character.classId === 'monk';
  const isBard = character.classId === 'bard';
  const isPal = isPaladin(character);
  // The monk's Ki kit (Flurry / Patient Defense / Stunning Strike) fires
  // bare-handed or with a themed monk weapon in hand; an ordinary weapon
  // turns it dark.

  const primary = attackTarget(state, character);
  const threat = highestThreatTarget(live);

  // === Bonus action: survival + rogue setup ===============================
  if (bonusFree) {
    // Fighter Second Wind first — it refreshes every combat, so spend it before
    // burning a finite potion.
    const secondWindCharge =
      character.resources.secondWindAvailable === true ||
      (character.resources.secondWindBonusRemaining ?? 0) > 0;
    if (
      isFighter &&
      secondWindCharge &&
      canHeal(character) &&
      hpPct <= profile.secondWindHp
    ) {
      return { kind: 'second-wind' };
    }

    // Barbarian Rage: a rationed 5-round fury. The pool refills only at a rest,
    // so the level-scaled charge count and the map's rest cadence are what ration
    // it — not a per-fight hold-back. A charge kept in reserve is just damage and
    // damage-resistance left unspent, so enter the fury whenever a charge is in
    // hand (including the last one). The L20 capstone rages without limit.
    if (canRage(character)) return { kind: 'rage' };

    // Ranger Hunter's Mark: brand the focus target so every swing bites deeper;
    // re-brand once the quarry falls (the mark no longer rides a live enemy).
    if (
      isRanger &&
      characterHasMechanic(character, 'hunters-mark') &&
      primary &&
      !markIsOnLiveTarget(state, live)
    ) {
      return { kind: 'hunters-mark', targetId: primary.id };
    }

    // Druid Wild Shape: shed into a beast form for a temp-HP cushion + claws.
    // Commit to it either as a survival button (hurt) or when the offensive
    // book is spent down to cantrips (the claw out-damages plinking, and the
    // vitality buys turns). When every spell brings the claws along, the form
    // comes first of all. Skip if already shaped or out of changes.
    if (
      isDruid &&
      characterHasMechanic(character, 'wild-shape') &&
      !isWildShaped(character) &&
      (character.resources.wildShapeUsesRemaining ?? 0) > 0 &&
      (hpPct <= profile.wizardDefensiveHp || !druidHasOffensiveSlot(character) || clawsFollow(character))
    ) {
      return { kind: 'wild-shape' };
    }

    // A healing potion for anyone genuinely low. Rage only halves it.
    if (hpPct <= profile.emergencyHp) {
      const index = potionAt(state, character, 'potion-of-healing');
      if (index >= 0) return { kind: 'item', inventoryIndex: index };
    }
    const special = specialPotion(state, character, live);
    if (special >= 0) return { kind: 'item', inventoryIndex: special };

    // Druid Entangling Roots — the signature AoE soft-control, now a BONUS
    // action: grasping roots sweep the floor and everything that fails its save
    // loses its next turn, AND the druid still takes its main-action attack/cast
    // the same turn (the tempo win the cast-cost rework unlocks). Reach for it
    // when the room is crowded (2+ foes) and something meaty still stands, and
    // nothing is rooted yet (don't waste the slot re-rooting a held pack or on
    // near-dead trash). Out of beast form only, because a wild-shaped druid is a pure
    // clawer (see the main block), unless the claws come with it. Slot-bounded,
    // so it can't become a free every-turn room-wide lock.
    if (
      isDruid &&
      (!isWildShaped(character) || clawsFollow(character)) &&
      knows(character, 'entangling-roots') &&
      slotsAt(character, 2) > 0 &&
      live.length >= 2 &&
      threat &&
      threat.instance.hp.current > HOLD_PERSON_MIN_HP &&
      !live.some((m) => m.instance.conditions.some((c) => c.name === 'restrained'))
    ) {
      return { kind: 'cast', spellId: 'entangling-roots', targetId: threat.id };
    }

    // Monk: spend the bonus action and a Ki point on tempo. Patient Defense only
    // when hurt AND a wound-up blow is about to land; otherwise pour a Flurry of
    // Blows into the strikes to come — ending the fight sooner saves more blood.
    if (isMonk && (character.resources.kiPointsRemaining ?? 0) > 0) {
      if (
        characterHasMechanic(character, 'patient-defense') &&
        character.patientDefenseActive !== true &&
        hpPct <= profile.wizardDefensiveHp &&
        live.some((m) => m.instance.intent?.kind === 'windup' && m.instance.intent.imminent)
      ) {
        return { kind: 'patient-defense' };
      }
      // Way of the Four Elements: the room-wide Elemental Burst out-values
      // Flurry's single-target deluge only once a real crowd is on the field —
      // against one or two foes, concentrating Flurry on the priority target
      // clears faster (the bot focus-fires, so spread AoE just softens). Gate the
      // bot on 3+ living foes; the player keeps the button free at any count.
      if (characterHasMechanic(character, 'elemental-burst') && live.length >= 3) {
        return { kind: 'elemental-burst' };
      }
      if (
        characterHasMechanic(character, 'flurry-of-blows') &&
        (character.flurryStrikesRemaining ?? 0) === 0 &&
        primary
      ) {
        return { kind: 'flurry-of-blows' };
      }
    }

    // Bard: spend the bonus action on tempo. A sung Healing Word knits wounds
    // over the next turns when hurt (the bard's own sustain) and still leaves the
    // main action for a working or a swing. Otherwise keep the RIGHT Song up:
    // Steel when crowded or hurt (the blows need dulling), Spite otherwise (the
    // always-on chip). A Lore bard holds its last die for Cutting Words — the
    // music already playing is never worth going mute on the guard for.
    if (isBard) {
      if (
        hpPct <= profile.wizardDrainHp &&
        knows(character, 'healing-word') &&
        slotsAt(character, 2) > 0 &&
        (character.resources.regrowthTurnsRemaining ?? 0) === 0
      ) {
        return { kind: 'cast', spellId: 'healing-word' };
      }
      const songSwap = chooseBardSongSwap(character, live, hpPct, profile);
      if (songSwap) return songSwap;
    }

    // Paladin: Lay on Hands — pour the renewable per-fight pool into our own
    // wounds when hurt (a free heal that beats burning a slot or a potion). Once
    // the pool is spent, a Cure Wounds HoT picks up the slack on a 2nd-level slot.
    if (isPal) {
      if (
        characterHasMechanic(character, 'lay-on-hands') &&
        hpPct <= profile.secondWindHp &&
        layOnHandsLeft(character) > 0 &&
        canHeal(character)
      ) {
        return { kind: 'lay-on-hands' };
      }
      if (
        hpPct <= profile.wizardDrainHp &&
        knows(character, 'cure-wounds') &&
        slotsAt(character, 2) > 0 &&
        layOnHandsLeft(character) <= 0 &&
        (character.resources.regrowthTurnsRemaining ?? 0) === 0
      ) {
        return { kind: 'cast', spellId: 'cure-wounds' };
      }
    }

    // Rogue Cunning Action (bonus action, one per turn): raise the per-turn
    // ceiling. If Sneak Attack will land on the coming main strike WITHOUT setup
    // — the opener, a bloodied mark, or a dagger in hand — spend the bonus action
    // on a Quick Strike (a second swing) rather than a now-redundant Hide. Else
    // set up the gap: Hide for advantage (which also enables Sneak), or Feint
    // when disadvantage would cancel the Hide (a guaranteed Sneak through the
    // tilt). Skip if the setup is already armed.
    if (
      isRogue &&
      actionFree &&
      (character.resources.cunningActionUsesRemaining ?? 0) > 0 &&
      character.nextAttackAdvantage !== true &&
      character.nextAttackForceSneak !== true &&
      primary &&
      character.equipped.mainHand
    ) {
      const targetBloodied =
        primary.instance.hp.current <= primary.instance.hp.max / 2;
      const wieldsDagger = isDagger(character.equipped.mainHand.itemId);
      const sneakAlreadyOnline = !state.playerHasAttacked || targetBloodied || wieldsDagger;
      if (sneakAlreadyOnline) {
        return { kind: 'cunning-action', choice: 'quick-strike' };
      }
      if (playerConditionMods(character).attackDisadvantage) {
        return { kind: 'cunning-action', choice: 'feint' };
      }
      return { kind: 'cunning-action', choice: 'hide' };
    }

    // Wizard panic button: about to die, no potion left, Misty Step for +2 AC
    // and save advantage is better than nothing.
    if (
      isWizard &&
      hpPct <= profile.emergencyHp &&
      knows(character, 'misty-step') &&
      slotsAt(character, 2) > 0 &&
      potionAt(state, character, 'potion-of-healing') < 0
    ) {
      return { kind: 'cast', spellId: 'misty-step' };
    }
  }

  // === Main action ========================================================
  // The monk keeps swinging while a flurry is queued, even after the Attack
  // action is spent (each swing burns one queued strike in playerAttack).
  const canAct =
    actionFree ||
    (isRogue && character.bonusAttackAvailable === true) ||
    (isMonk && (character.flurryStrikesRemaining ?? 0) > 0);
  if (!canAct && swingsFromPowers(state, character) > 0 && primary && attackWeaponId(character)) {
    return { kind: 'attack', targetId: primary.id };
  }
  if (canAct) {
    if (canGuard(state, character) && chargeWorthGuarding(character, live)) {
      const martial = chooseMartialAction(character, live, primary, threat, profile, archetype);
      if (martial?.kind === 'martial-disrupt') return martial;
      if (character.martialDisruptActive !== true) {
        return martial?.kind === 'martial-defense' ? martial : { kind: 'guard' };
      }
    }
    if (isWizard) {
      const wizardAction = chooseWizardAction(state, character, live, primary, threat, profile);
      if (wizardAction) return wizardAction;
    }
    if (isDruid) {
      // A beast can still cast: the book beats the claws while it has slots. Only
      // the Moon's claws beat the cantrip, unless it brings as many of them.
      const druidAction = chooseDruidAction(character, live, primary, threat, profile);
      const clawsFirst =
        isWildShaped(character) &&
        characterHasMechanic(character, 'circle-of-the-moon') &&
        !(clawsFollow(character) && maxAttacksPerAction(character) === 1) &&
        druidAction?.kind === 'cast' &&
        getSpell(druidAction.spellId).level === 0;
      if (druidAction && !clawsFirst) return druidAction;
      if (isWildShaped(character) && primary) return { kind: 'attack', targetId: primary.id };
    }
    if (isBard) {
      const bardAction = chooseBardAction(character, live, primary, threat, profile);
      if (bardAction) return bardAction;
      // Out of workings (or a Valor bard leaning martial): swing — the War Lute
      // (CHA-scaled) for the caster build, a finesse/martial arm for Valor.
    }
    if (isPal) {
      const paladinAction = choosePaladinAction(character, live, primary, threat, profile);
      if (paladinAction) return paladinAction;
      // Otherwise: fall through to the weapon swing (the smite, if armed above,
      // rides the hit).
    }
    // Martial resource (Fighter / Barbarian / Ranger): read the enemy telegraph
    // and spend the pool WELL — deny a dangerous wind-up, brace a big incoming
    // hit, or spike a worthwhile target. Declared free before the swing, so the
    // same turn proceeds to the attack.
    if (isMartialClass(character)) {
      const martial = chooseMartialAction(character, live, primary, threat, profile, archetype);
      if (martial) return martial;
    }
    // Monk Stunning Strike: arm a staggering blow against the most dangerous foe
    // when Ki is flush enough to still afford a flurry. A free stance, so the
    // same turn proceeds to the swing that carries it.
    if (
      isMonk &&
      actionFree &&
      character.stunningStrikeActive !== true &&
      characterHasMechanic(character, 'stunning-strike') &&
      (character.resources.kiPointsRemaining ?? 0) >= 3 &&
      primary &&
      threat &&
      primary.id === threat.id &&
      monsterThreat(threat) >= profile.holdPersonThreat
    ) {
      return { kind: 'stunning-strike' };
    }
    // Weapon classes (and a wizard with no castable option) swing at the
    // focus-fire target. A monk's empty main-hand IS a weapon — the unarmed
    // strike needs no held item.
    if (primary && (character.equipped.mainHand || isMonk)) {
      return { kind: 'attack', targetId: primary.id };
    }
  }

  // === Post-action bonus: Fighter Action Surge ============================
  // Only after the action is spent and a target survived — and only when it
  // actually matters (outnumbered or still hurt). Saves the charge otherwise.
  if (
    isFighter &&
    character.actionEconomy.actionUsed &&
    (character.resources.actionSurgeRemaining ?? 0) > 0 &&
    !isPlayerParalyzed(character) &&
    (live.length >= 2 || hpPct <= profile.surgeHp)
  ) {
    return { kind: 'action-surge' };
  }

  return { kind: 'end-turn' };
}

/**
 * Spend the martial resource pool strategically (Fighter Resolve / Barbarian
 * Fury / Ranger Focus). Reads the enemy telegraph the same way the player does
 * and picks at most ONE spend per turn:
 *
 *  - DISRUPT the focus foe when IT is the scariest threat and is telegraphing
 *    something nasty (a heavy hit or a control) — staggering denies the whole
 *    turn — provided it is meaty enough to survive the blow (else a clean kill
 *    is the better use of the swing).
 *  - DEFENSE when a big hit is telegraphed and we aren't denying it outright.
 *  - OFFENSE when nothing needs defending and a worthwhile target stands (meaty,
 *    or an elite/boss) — so the points aren't hoarded into oblivion.
 *  - Otherwise conserve (return null → a plain swing).
 *
 * Returns null on a non-spend so the caller falls through to the attack.
 */
function chooseMartialAction(
  character: Character,
  live: MonsterCombatant[],
  primary: MonsterCombatant | undefined,
  threat: MonsterCombatant | undefined,
  profile: ArchetypeProfile,
  archetype: Archetype,
): PlannedAction | null {
  if (character.martialSpentThisTurn === true) return null;
  if (character.actionEconomy.actionUsed) return null;
  if (!primary || !character.equipped.mainHand) return null;
  const points = martialPointsLeft(character);
  if (points <= 0) return null;

  // Fighter Power Attack / Brace also spend the bonus action; once it's gone (a
  // bonus-action heal earlier this turn) the bot can't reach for them — only
  // DISRUPT (Shield Bash) stays free. Barbarian/Ranger spends are unaffected.
  const canSpendBonusLever =
    character.classId !== 'fighter' || !character.actionEconomy.bonusActionUsed;

  const hasOffense = characterHasMechanic(character, 'martial-offense') && canSpendBonusLever;
  const hasDefense = characterHasMechanic(character, 'martial-defense') && canSpendBonusLever;
  const hasDisrupt = characterHasMechanic(character, 'martial-disrupt');
  const offenseCost = martialOffenseCost(character);
  const disruptCost = martialDisruptCost(character);

  const poolFull = points >= martialPoolMax(character);
  const controlTelegraphed = live.some(telegraphsControl);
  // A worthwhile OFFENSE target: meaty enough that the spike isn't overkill, or a
  // legendary-resisting elite/boss (a long fight where the burst really tells).
  const targetWorthSpike =
    primary.instance.hp.current >= OFFENSE_MIN_TARGET_HP[archetype] ||
    (primary.instance.legendaryResistances ?? 0) > 0 ||
    (threat ? (threat.instance.legendaryResistances ?? 0) > 0 : false);

  // DISRUPT — deny the focus foe its telegraphed turn. Only when the foe we are
  // about to hit IS the scariest one (so the stagger lands where it matters) and
  // it is meaty enough to survive the blow (staggering a corpse wastes the point).
  if (
    hasDisrupt &&
    points >= disruptCost &&
    character.martialDisruptActive !== true &&
    threat &&
    primary.id === threat.id &&
    primary.instance.hp.current >= DISRUPT_MIN_TARGET_HP &&
    (telegraphedDamage(primary) >= MARTIAL_THREAT_MIN || telegraphsControl(primary))
  ) {
    return { kind: 'martial-disrupt' };
  }

  // OFFENSE (don't hoard) — when the well is at the cap, its regen is wasted if
  // the points just sit there. With a worthwhile target standing and nothing
  // telegraphing a deny-worthy control, commit the heavy spike NOW instead of
  // banking points that can't grow. This is what makes the 2-point OFFENSE a real
  // recurring choice (with the mid-fight regen the pool brims often) rather than
  // a near-inert button the bot never reaches.
  if (
    hasOffense &&
    poolFull &&
    points >= offenseCost &&
    character.martialOffenseActive !== true &&
    targetWorthSpike &&
    !controlTelegraphed
  ) {
    return { kind: 'martial-offense' };
  }

  // DEFENSE — a big hit is telegraphed somewhere on the field and we didn't deny
  // it; brace before it lands. Skip if we're so low the bonus-action heal/potion
  // is the real answer (handled earlier in the turn).
  const incomingHeavy = live.reduce((mx, m) => Math.max(mx, telegraphedDamage(m)), 0);
  const hpPct = character.hp.current / character.hp.max;
  if (
    hasDefense &&
    points >= MARTIAL_DEFENSE_COST &&
    hpPct > profile.emergencyHp &&
    incomingHeavy >= MARTIAL_THREAT_MIN
  ) {
    return { kind: 'martial-defense' };
  }

  // OFFENSE (fallback) — nothing pressing to defend and the pool isn't full;
  // still spike a worthwhile target rather than hoard the points into oblivion.
  if (
    hasOffense &&
    points >= offenseCost &&
    character.martialOffenseActive !== true &&
    targetWorthSpike
  ) {
    return { kind: 'martial-offense' };
  }

  return null;
}

/**
 * Wizard spell selection: smear-to-survive when hurt, AoE for groups, control to
 * deny the scariest foe a turn, then ASSEMBLE BURST to actually close the fight —
 * a beefy boss eats the biggest slot instead of being plinked with a cantrip.
 * A level-1 slot is kept in reserve so the Shield reaction can still fire.
 */
function chooseWizardAction(
  state: CombatState,
  character: Character,
  live: MonsterCombatant[],
  primary: MonsterCombatant | undefined,
  threat: MonsterCombatant | undefined,
  profile: ArchetypeProfile,
): PlannedAction | null {
  const enemyCount = live.length;
  const anchor = threat?.id ?? primary?.id;
  const hpPct = character.hp.current / character.hp.max;
  const actionFree = !character.actionEconomy.actionUsed;
  const beefy = highestHpTarget(live);

  // Shape Change (dragon) / Avatar of the Wilds (Great Bear): the caster is a
  // melee bruiser — maul with the claws rather than spend the one action casting.
  // (Attack and cast share the action; the form's whole point is the multi-claw.)
  if ((isDragonForm(character) || isBearForm(character)) && primary) {
    return { kind: 'attack', targetId: primary.id };
  }

  // Life-drain when hurt: a necrotic drain removes a foe AND knits the caster's
  // own wounds — strictly better than a bare nuke or a one-off smear when we're
  // bleeding. Hit the beefiest target (the heal is half the damage ROLLED, so
  // overkill wastes nothing, and a healthy target wastes no damage) with the
  // CHEAPEST affordable drain, banking deeper slots. A real pack is better
  // thinned by AoE, so only drain when not facing a crowd.
  if (actionFree && hpPct <= profile.wizardDrainHp && enemyCount <= 2) {
    const drain = beefy && bestAffordable(character, DRAIN_PRIORITY, [beefy]);
    if (drain) return { kind: 'cast', spellId: drain, targetId: beefy.id };
  }

  // Defensive smear when genuinely hurt: Blur (sustained) or Mirror Image, once,
  // if nothing already shields us. Surviving to keep casting beats one cantrip.
  if (
    actionFree &&
    hpPct <= profile.wizardDefensiveHp &&
    (character.resources.blurRoundsRemaining ?? 0) === 0 &&
    (character.resources.mirrorImages ?? 0) === 0 &&
    slotsAt(character, 2) > 0
  ) {
    if (knows(character, 'blur')) return { kind: 'cast', spellId: 'blur' };
    if (knows(character, 'mirror-image')) return { kind: 'cast', spellId: 'mirror-image' };
  }

  // Power Word: Kill — the save-or-die, spoken FIRST. A qualifying quarry
  // (elite over normal, never a boss, beefy enough to beat any nuke) is worth
  // the lone 9th-level slot more than anything else the book can buy: a failed
  // save deletes the foe outright. The boss-nuke fallback lives in the capstone
  // block below, behind the proper nukes.
  if (knows(character, 'power-word-kill') && slotsAt(character, 9) > 0) {
    const quarry = bestPowerWordKillTarget(live);
    if (quarry) {
      return { kind: 'cast', spellId: 'power-word-kill', targetId: quarry.id };
    }
  }

  // Boss finisher: against a genuinely beefy single threat, reach for the
  // deepest working — but MATCH the slot tier to how big the target really is. A
  // true boss (huge HP) merits the 9th/8th-level capstones (transform, unmake,
  // or the biggest single-target nuke); a mere elite gets a mid-tier focused
  // nuke, keeping the capstone for the fight that needs it. This both closes
  // fights (the "deep but never finishes" gap) and stops the bot dumping a
  // 9th-level slot on trash.
  if (beefy && beefy.instance.hp.current >= BOSS_NUKE_HP) {
    if (beefy.instance.hp.current >= CAPSTONE_NUKE_HP) {
      // Time Stop opens the burst — but only with a 9th slot to spare beyond the
      // nuke that follows (don't steal the lone 9th slot from the kill), and
      // never while the freeze is still banked.
      if (
        actionFree &&
        knows(character, 'time-stop') &&
        slotsAt(character, 9) >= 2 &&
        (character.resources.extraTurnsRemaining ?? 0) === 0
      ) {
        return { kind: 'cast', spellId: 'time-stop' };
      }
      // Shape Change — become a dragon: a wall of temp HP that mauls with three
      // claws. A power/survival button when not already transformed (dragon or
      // ascendant).
      if (
        actionFree &&
        knows(character, 'shape-change') &&
        slotsAt(character, 9) > 0 &&
        !isDragonForm(character) &&
        (character.resources.ascendantRoundsRemaining ?? 0) === 0
      ) {
        return { kind: 'cast', spellId: 'shape-change' };
      }
      if (
        actionFree &&
        knows(character, 'apotheosis') &&
        slotsAt(character, 9) > 0 &&
        (character.resources.ascendantRoundsRemaining ?? 0) === 0
      ) {
        return { kind: 'cast', spellId: 'apotheosis' };
      }
      if (knows(character, 'unmake') && slotsAt(character, 9) > 0) {
        return { kind: 'cast', spellId: 'unmake', targetId: beefy.id };
      }
      const capstone = deservesDeepSlots(beefy) ? bestAffordable(character, CAPSTONE_NUKE_PRIORITY, [beefy]) : null;
      if (capstone) return { kind: 'cast', spellId: capstone, targetId: beefy.id };
      // Power Word: Kill as a boss nuke — only here, when nothing better
      // remains at the deep tiers. A boss never dies to the word, so the
      // proper capstone nukes above always outrank it; but with those spent
      // the big boss-roll still beats plinking with a mid-tier slot.
      if (knows(character, 'power-word-kill') && slotsAt(character, 9) > 0) {
        return { kind: 'cast', spellId: 'power-word-kill', targetId: beefy.id };
      }
    }
    const nuke = worthSlots(live, character) ? bestAffordable(character, MID_NUKE_PRIORITY, [beefy]) : null;
    if (nuke) return { kind: 'cast', spellId: nuke, targetId: beefy.id };
  }

  // AoE when the room is crowded — Fireball, then a higher-tier blast once the
  // 3rd-level slots are spent. Every spell here hits the whole pack.
  if (enemyCount >= 3) {
    if (knows(character, 'fireball') && slotsAt(character, 3) > 0 && !isBlunted(live, 'fireball')) {
      return { kind: 'cast', spellId: 'fireball', targetId: anchor };
    }
    const aoe = bestAffordable(character, HIGH_AOE_PRIORITY, live);
    if (aoe) return { kind: 'cast', spellId: aoe, targetId: anchor };
  }

  // A beefy PAIR: Lightning Bolt strikes the tougher in full and forks to the
  // other for half — more total damage than Fireball on exactly two, and it
  // concentrates the kill. Only when the pair is tanky enough to merit the slot.
  if (
    enemyCount === 2 &&
    worthSlots(live, character) &&
    knows(character, 'lightning-bolt') &&
    slotsAt(character, 3) > 0 &&
    !isBlunted(live, 'lightning-bolt') &&
    beefy &&
    beefy.instance.hp.current >= SCORCHING_RAY_WORTH_HP
  ) {
    return { kind: 'cast', spellId: 'lightning-bolt', targetId: beefy.id };
  }

  if (
    enemyCount >= 2 &&
    knows(character, 'burning-hands') &&
    slotsAt(character, 1) > 0 &&
    !isBlunted(live, 'burning-hands')
  ) {
    return { kind: 'cast', spellId: 'burning-hands', targetId: anchor };
  }

  // Control: deny the scariest live foe its turn — worth it on a lone boss too
  // (its whole turn vanishes while we assemble the kill), not just a crowd. A
  // true boss is worth a 7th-level hard lock (Soul Snare's 3-round paralyze);
  // a lesser dangerous foe gets the cheaper Hold Person.
  if (
    threat &&
    !isMonsterParalyzed(threat) &&
    monsterThreat(threat) >= profile.holdPersonThreat &&
    threat.instance.hp.current > HOLD_PERSON_MIN_HP
  ) {
    if (
      knows(character, 'soul-snare') &&
      slotsAt(character, 7) > 0 &&
      threat.instance.hp.current >= SOUL_SNARE_HP
    ) {
      return { kind: 'cast', spellId: 'soul-snare', targetId: threat.id };
    }
    // Hold Person only when the field is down to ONE foe (owner directive
    // 2026-06-11): paralyzing one of a crowd wastes the action's tempo — the
    // pack still mauls you. The boss-grade Soul Snare above keeps its gate.
    if (knows(character, 'hold-person') && slotsAt(character, 2) > 0 && enemyCount === 1) {
      return { kind: 'cast', spellId: 'hold-person', targetId: threat.id };
    }
  }

  // Guaranteed finish: Magic Missile auto-hits, so a low target dies for sure —
  // worth even the last slot, since removing a foe is also defense.
  if (
    knows(character, 'magic-missile') &&
    slotsAt(character, 1) > 0 &&
    primary &&
    primary.instance.hp.current <= MAGIC_MISSILE_MIN
  ) {
    return { kind: 'cast', spellId: 'magic-missile', targetId: primary.id };
  }

  // Burst a beefy single threat with Scorching Ray.
  if (
    enemyCount <= 2 &&
    knows(character, 'scorching-ray') &&
    slotsAt(character, 2) > 0 &&
    threat &&
    threat.instance.hp.current >= SCORCHING_RAY_WORTH_HP
  ) {
    return { kind: 'cast', spellId: 'scorching-ray', targetId: threat.id };
  }

  // Mage Armor opener: a squishy (unarmored) wizard pre-buffs +4 AC for the rest
  // of the fight — but only on the opening turn of a sustained fight (a real
  // boss present) and only when nothing more urgent fired above. At low levels,
  // with no big nuke yet, this durable AC is exactly what carries the early-game
  // caster past the fights it currently dies in. Keep a slot back for Shield.
  const reserveForShield = knows(character, 'shield') ? 1 : 0;
  if (
    actionFree &&
    state.round === 1 &&
    knows(character, 'mage-armor') &&
    character.resources.mageArmorActive !== true &&
    !character.equipped.armor &&
    beefy &&
    beefy.instance.hp.current >= BOSS_NUKE_HP &&
    enemyCount <= 2 &&
    slotsAt(character, 1) > reserveForShield
  ) {
    return { kind: 'cast', spellId: 'mage-armor' };
  }

  // Spend a level-1 slot (Magic Missile) when a cantrip is too weak to matter —
  // but keep one slot back for the Shield reaction (it negates a killing blow).
  if (
    knows(character, 'magic-missile') &&
    slotsAt(character, 1) > reserveForShield &&
    primary &&
    primary.instance.hp.current > fireBoltFullAvg(character)
  ) {
    return { kind: 'cast', spellId: 'magic-missile', targetId: primary.id };
  }

  // Cantrip — trivial target, or out of slots.
  if (knows(character, 'fire-bolt') && primary) {
    return { kind: 'cast', spellId: 'fire-bolt', targetId: primary.id };
  }

  return null;
}

/** True while the druid still holds any spell slot — i.e. has a real working to
 *  spend rather than only the at-will cantrip. Drives the "beast-form when the
 *  book is empty" read. */
function druidHasOffensiveSlot(character: Character): boolean {
  for (let lvl = 1 as SpellSlotLevel; lvl <= 9; lvl = (lvl + 1) as SpellSlotLevel) {
    if (slotsAt(character, lvl) > 0) return true;
  }
  return false;
}

function produceFlameFullAvg(character: Character): number {
  return 5.5 * spellDamageMultiplier(character, 0) + spellcastingMod(character);
}

/**
 * Druid spell selection — the Wisdom-caster mirror of {@link chooseWizardAction}.
 * The defensive lever is Wild Shape (handled in the bonus-action block), so this
 * is pure offense: a self-buff capstone for a true boss, AoE for a crowd, a
 * focused fork for a pair, control to deny the scariest foe, then assemble burst
 * down to the at-will cantrip.
 */
function chooseDruidAction(
  character: Character,
  live: MonsterCombatant[],
  primary: MonsterCombatant | undefined,
  threat: MonsterCombatant | undefined,
  profile: ArchetypeProfile,
): PlannedAction | null {
  const enemyCount = live.length;
  const anchor = threat?.id ?? primary?.id;
  const beefy = highestHpTarget(live);
  const hpPct = character.hp.current / character.hp.max;

  // Regrowth: the Druid's one true sustain. When bloodied and the renewal isn't
  // already running, knit wounds with a 2nd-level slot — the heal-over-time pays
  // back across the next turns, which beats plinking a cantrip while bleeding.
  if (
    hpPct <= profile.wizardDrainHp &&
    (character.resources.regrowthTurnsRemaining ?? 0) === 0 &&
    knows(character, 'regrowth') &&
    slotsAt(character, 2) > 0
  ) {
    return { kind: 'cast', spellId: 'regrowth' };
  }

  // Boss finisher: against a true boss, rise into the Avatar of the Wilds (the
  // Great Bear) — a wall of temp HP, +AC, and twin maul-strikes for the assembled
  // kill. Only when not already transformed.
  if (
    beefy &&
    beefy.instance.hp.current >= CAPSTONE_NUKE_HP &&
    knows(character, 'avatar-of-the-wilds') &&
    slotsAt(character, 9) > 0 &&
    !isBearForm(character)
  ) {
    return { kind: 'cast', spellId: 'avatar-of-the-wilds' };
  }

  // Spirit Beast: bind a primal companion to a real, sustained threat. Call it
  // EARLY (the moment a beefy boss/elite stands) so its per-turn maulings stack
  // across the fight, and only when one isn't already at your side. The 7th-level
  // slot pays off over the duration, not in one burst.
  if (
    beefy &&
    beefy.instance.hp.current >= BOSS_NUKE_HP &&
    knows(character, 'spirit-beast') &&
    slotsAt(character, 7) > 0 &&
    (character.resources.spiritBeastTurnsRemaining ?? 0) === 0
  ) {
    return { kind: 'cast', spellId: 'spirit-beast', targetId: beefy.id };
  }

  // AoE when the room is crowded — biggest affordable blast that hits the pack.
  if (enemyCount >= 3) {
    const aoe = bestAffordable(character, DRUID_AOE_PRIORITY, live);
    if (aoe) return { kind: 'cast', spellId: aoe, targetId: anchor };
  }

  // One or two foes: the deep slots go to an elite or a boss, the rest to anything beefy.
  if (beefy && beefy.instance.hp.current >= BOSS_NUKE_HP && worthSlots(live, character)) {
    const nuke =
      (deservesDeepSlots(beefy) ? bestAffordable(character, DRUID_CAPSTONE_PRIORITY, [beefy]) : null) ??
      bestAffordable(character, DRUID_NUKE_PRIORITY, [beefy]);
    if (nuke) return { kind: 'cast', spellId: nuke, targetId: beefy.id };
  }

  // (Entangling Roots is no longer a main-action cast — it's a BONUS action now,
  // chosen in the bonus-action block of chooseCombatAction so the druid roots the
  // room AND still spends its main action here.)

  // Guaranteed finish: Thornlash auto-hits, so a low target dies for sure.
  if (
    knows(character, 'thornlash') &&
    slotsAt(character, 1) > 0 &&
    primary &&
    primary.instance.hp.current <= MAGIC_MISSILE_MIN
  ) {
    return { kind: 'cast', spellId: 'thornlash', targetId: primary.id };
  }

  // Spend a level-1 slot (Thornlash) when the cantrip is too weak to matter.
  if (
    knows(character, 'thornlash') &&
    slotsAt(character, 1) > 0 &&
    primary &&
    primary.instance.hp.current > produceFlameFullAvg(character)
  ) {
    return { kind: 'cast', spellId: 'thornlash', targetId: primary.id };
  }

  // Cantrip — trivial target, or out of slots.
  if (knows(character, 'produce-flame') && primary) {
    return { kind: 'cast', spellId: 'produce-flame', targetId: primary.id };
  }

  return null;
}

function viciousMockeryFullAvg(character: Character): number {
  // Breakpoint dice (Nd4 avg 2.5 each) + the song-die sharpen (a song is always
  // playing) + the CHA rider — mirrors castViciousMockery's formula.
  const songAvg = bardSongPlaying(character) ? (bardInspirationDieSize(character) + 1) / 2 : 0;
  return 2.5 * bardViciousMockeryDice(character.level) + songAvg + spellcastingMod(character);
}

/**
 * Bard song upkeep (bonus action): keep the RIGHT Song playing. Steel when the
 * room is crowded (3+) or the bard is genuinely hurt — the dulling march is the
 * "mobs destroy me" answer — Spite otherwise (the always-on chip). Under the
 * Lore Duet the swap fills the free second slot with the complementary tune
 * instead of dropping one. A Lore bard with Cutting Words keeps its LAST die
 * for the guard reaction (the music already playing beats going broke), and
 * createCombat's free opening song means silence never actually happens.
 */
function chooseBardSongSwap(
  character: Character,
  live: MonsterCombatant[],
  hpPct: number,
  profile: ArchetypeProfile,
): PlannedAction | null {
  const known = bardKnownSongs(character);
  if (known.length === 0) return null;
  const dice = bardInspirationLeft(character);
  if (dice <= 0) return null;
  if (characterHasMechanic(character, 'cutting-words') && dice <= 1) return null;

  const wantsSteel = live.length >= 3 || hpPct <= profile.wizardDefensiveHp;
  const desired: BardSongId = wantsSteel ? 'song-of-steel' : 'song-of-spite';
  const active = bardChosenSongs(character);
  if (!active.includes(desired)) return { kind: 'bard-song', songId: desired };

  // The moment's song already rings. Under the Duet, layer the complement so
  // both auras play (steel under spite, spite under steel).
  if (active.length < bardMaxActiveSongs(character)) {
    const complement: BardSongId =
      desired === 'song-of-steel' ? 'song-of-spite' : 'song-of-steel';
    if (!active.includes(complement)) return { kind: 'bard-song', songId: complement };
  }
  return null;
}

/**
 * Bard spell selection — the Charisma support's main-action picker. Both colleges
 * deny a dangerous foe a turn (Power Word: Bind / Hold Person) and reach for the
 * self-buff capstone on a true boss. A VALOR bard then returns null to swing
 * (Extra Attack + the automatic War-Song die is its damage); a LORE / core bard assembles
 * burst from the book — a focused nuke on a beefy single, Shatter's fork on a
 * pair, the auto-hit Dissonant Whispers to finish a low target — down to the
 * at-will Vicious Mockery (chip + a rattling debuff). Returns null to fall through
 * to a War Lute / weapon swing (out of slots, or Valor's martial lean).
 */
function chooseBardAction(
  character: Character,
  live: MonsterCombatant[],
  primary: MonsterCombatant | undefined,
  threat: MonsterCombatant | undefined,
  profile: ArchetypeProfile,
): PlannedAction | null {
  const enemyCount = live.length;
  const beefy = highestHpTarget(live);
  const isValor = characterHasMechanic(character, 'war-song');

  // Control: deny the scariest live foe its turn — a true boss eats the 7th-level
  // hard lock (Power Word: Bind), a lesser dangerous foe the cheaper Hold Person.
  if (
    threat &&
    !isMonsterParalyzed(threat) &&
    monsterThreat(threat) >= profile.holdPersonThreat &&
    threat.instance.hp.current > HOLD_PERSON_MIN_HP
  ) {
    if (
      knows(character, 'power-word-bind') &&
      slotsAt(character, 7) > 0 &&
      threat.instance.hp.current >= SOUL_SNARE_HP
    ) {
      return { kind: 'cast', spellId: 'power-word-bind', targetId: threat.id };
    }
    // Hold Person only when the field is down to ONE foe — the same owner
    // directive the wizard's copy carries (#574): paralyzing one of a crowd
    // wastes the action's tempo. The boss-grade Bind above keeps its HP gate.
    if (knows(character, 'bard-hold-person') && slotsAt(character, 2) > 0 && enemyCount === 1) {
      return { kind: 'cast', spellId: 'bard-hold-person', targetId: threat.id };
    }
  }

  // Final Crescendo: the self-buff capstone on a genuine boss — temp HP, +AC, and
  // far harder strikes (blade, lute, or working) for the assembled kill.
  if (
    beefy &&
    beefy.instance.hp.current >= CAPSTONE_NUKE_HP &&
    knows(character, 'final-crescendo') &&
    slotsAt(character, 9) > 0 &&
    (character.resources.ascendantRoundsRemaining ?? 0) === 0
  ) {
    return { kind: 'cast', spellId: 'final-crescendo' };
  }

  // Valor swings: two strikes with the War-Song die beat everything but its deeper
  // slots, and those go to a beefy foe like any other bard's.
  if (isValor) {
    if (!beefy || beefy.instance.hp.current < BOSS_NUKE_HP || !worthSlots(live, character)) return null;
    const nuke = bestAffordable(character, BARD_NUKE_PRIORITY, [beefy]);
    return nuke ? { kind: 'cast', spellId: nuke, targetId: beefy.id } : null;
  }

  // AoE when the room is crowded — Thunderwave is the bard's one pack-clear, the
  // answer to a multi-mob room its single-target book can't thin fast enough.
  if (
    enemyCount >= 3 &&
    knows(character, 'thunderwave') &&
    slotsAt(character, 2) > 0
  ) {
    return { kind: 'cast', spellId: 'thunderwave', targetId: primary?.id };
  }

  // Beefy single threat: drop the deepest focused nuke that matches it.
  if (beefy && beefy.instance.hp.current >= BOSS_NUKE_HP && worthSlots(live, character)) {
    const nuke = bestAffordable(character, BARD_NUKE_PRIORITY, [beefy]);
    if (nuke) return { kind: 'cast', spellId: nuke, targetId: beefy.id };
  }

  // A beefy pair: Shatter hammers the tougher in full and forks to the other.
  if (
    enemyCount === 2 &&
    worthSlots(live, character) &&
    knows(character, 'shatter') &&
    slotsAt(character, 3) > 0 &&
    beefy &&
    beefy.instance.hp.current >= SCORCHING_RAY_WORTH_HP
  ) {
    return { kind: 'cast', spellId: 'shatter', targetId: beefy.id };
  }

  // Whispers and mockery are both psychic: a foe that shrugs them off takes more from the weapon.
  const heard = !!primary && !isBlunted([primary], 'vicious-mockery');

  // Guaranteed finish: Dissonant Whispers auto-hits, so a low target dies for sure.
  if (
    heard &&
    knows(character, 'dissonant-whispers') &&
    slotsAt(character, 1) > 0 &&
    primary &&
    primary.instance.hp.current <= MAGIC_MISSILE_MIN
  ) {
    return { kind: 'cast', spellId: 'dissonant-whispers', targetId: primary.id };
  }

  // Spend a level-1 slot (Dissonant Whispers) when the cantrip is too weak to matter.
  if (
    heard &&
    knows(character, 'dissonant-whispers') &&
    slotsAt(character, 1) > 0 &&
    primary &&
    primary.instance.hp.current > viciousMockeryFullAvg(character)
  ) {
    return { kind: 'cast', spellId: 'dissonant-whispers', targetId: primary.id };
  }

  // Cantrip — Vicious Mockery (chip + a rattling debuff), or out of slots → fall
  // through to a War Lute swing.
  if (heard && knows(character, 'vicious-mockery') && primary) {
    return { kind: 'cast', spellId: 'vicious-mockery', targetId: primary.id };
  }

  return null;
}

/**
 * Paladin spell + smite selection — the Charisma half-caster's main-action picker.
 * It denies a dangerous foe its turn with a binding word (Compelled Duel), bursts a
 * beefy single threat with a radiant lance (Searing Light, the Radiant oath's
 * caster beat), finishes a near-dead foe with the auto-hit Castigate, and otherwise
 * ARMS a Divine Smite onto the coming weapon swing. Returns null to fall through to
 * the swing (out of useful workings, or the smite is already armed).
 */
function choosePaladinAction(
  character: Character,
  live: MonsterCombatant[],
  primary: MonsterCombatant | undefined,
  threat: MonsterCombatant | undefined,
  profile: ArchetypeProfile,
): PlannedAction | null {
  const beefy = highestHpTarget(live);

  // Control: a binding word on the scariest foe — but ONLY when the field is
  // down to ONE (the owner's Hold-Person directive, #574/#586: locking one of
  // a crowd wastes the action while the pack mauls on). A lone boss still
  // qualifies — that's the fight it shines in.
  if (
    threat &&
    !isMonsterParalyzed(threat) &&
    knows(character, 'compel') &&
    slotsAt(character, 2) > 0 &&
    monsterThreat(threat) >= profile.holdPersonThreat &&
    threat.instance.hp.current > HOLD_PERSON_MIN_HP &&
    live.length === 1
  ) {
    return { kind: 'cast', spellId: 'compel', targetId: threat.id };
  }

  // Searing Light: a radiant lance to burst a genuinely beefy single threat (the
  // Radiant oath's caster finish) when a 4th-level slot is in hand.
  if (
    beefy &&
    beefy.instance.hp.current >= BOSS_NUKE_HP &&
    knows(character, 'searing-light') &&
    slotsAt(character, 4) > 0
  ) {
    return { kind: 'cast', spellId: 'searing-light', targetId: beefy.id };
  }

  // Guaranteed finish: Castigate auto-hits, so a low target dies for sure — worth
  // even the last 1st-level slot, since removing a foe is also defense.
  if (
    knows(character, 'castigate') &&
    slotsAt(character, 1) > 0 &&
    primary &&
    primary.instance.hp.current <= MAGIC_MISSILE_MIN
  ) {
    return { kind: 'cast', spellId: 'castigate', targetId: primary.id };
  }

  // Arm a Divine Smite before the swing — spend the cheapest slot to sear a foe
  // worth the burst (meaty, or an elite/boss). Free to declare, so the same turn
  // proceeds to the attack that carries it. Skip overkill on near-dead trash.
  if (
    character.smiteArmed !== true &&
    characterHasMechanic(character, 'divine-smite') &&
    paladinHasSmiteSlot(character) &&
    primary &&
    character.equipped.mainHand &&
    (primary.instance.hp.current >= DISRUPT_MIN_TARGET_HP ||
      (primary.instance.legendaryResistances ?? 0) > 0)
  ) {
    return { kind: 'divine-smite' };
  }

  return null;
}

// ---- Dispatch --------------------------------------------------------------

export interface ApplyActionContext {
  roller: DiceRoller;
  state: CombatState;
  character: Character;
}

/**
 * Execute a {@link PlannedAction} through the real combat engine entry points.
 * Returns the fresh `{ state, character }`. On an invalid/no-op action the
 * underlying engine returns the same references unchanged, which callers use
 * to detect "nothing happened" and stop looping.
 */
export function applyPlannedAction(
  ctx: ApplyActionContext,
  action: PlannedAction,
): { state: CombatState; character: Character } {
  const { roller, state, character } = ctx;
  switch (action.kind) {
    case 'attack': {
      // The shared dispatch pick: a transformed body (dragon / beast form)
      // strikes with its natural arms, a bare-handed monk with its Martial Arts
      // die, anyone else with the equipped main-hand. The bot must always be
      // able to act, so a truly bare hand falls back to a plain dagger.
      const weaponId = attackWeaponId(character) ?? 'dagger';
      const r = playerAttack({ roller, character, state }, action.targetId, weaponId);
      return { state: r.state, character: r.character };
    }
    case 'cast': {
      const r = castSpell({
        roller,
        character,
        state,
        spellId: action.spellId,
        targetId: action.targetId,
      });
      return { state: r.state, character: r.character };
    }
    case 'item': {
      const r = useConsumable({ roller, character, state }, action.inventoryIndex);
      return { state: r.state, character: r.character };
    }
    case 'guard': {
      const r = guard({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'second-wind': {
      const r = useSecondWind({ roller, character, state });
      return { state: r.state, character: r.character };
    }
    case 'action-surge': {
      const r = useActionSurge({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'martial-offense': {
      const r = useMartialOffense({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'martial-defense': {
      const r = useMartialDefense({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'martial-disrupt': {
      const r = useMartialDisrupt({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'cunning-action': {
      const r = useCunningAction({ character, state, choice: action.choice });
      return { state: r.state, character: r.character };
    }
    case 'rage': {
      const r = useRage({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'hunters-mark': {
      const r = useHuntersMark({ character, state, targetId: action.targetId });
      return { state: r.state, character: r.character };
    }
    case 'wild-shape': {
      const r = useWildShape({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'flurry-of-blows': {
      const r = useFlurryOfBlows({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'elemental-burst': {
      const r = useElementalBurst({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'patient-defense': {
      const r = usePatientDefense({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'stunning-strike': {
      const r = useStunningStrike({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'bard-song': {
      const r = startBardSong({ character, state }, action.songId);
      return { state: r.state, character: r.character };
    }
    case 'lay-on-hands': {
      const r = useLayOnHands({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'divine-smite': {
      const r = useDivineSmite({ character, state });
      return { state: r.state, character: r.character };
    }
    case 'favour':
      return callFavour({ character, state }, action.who);
    case 'ring-bell':
      return ringBell({ character, state });
    case 'end-turn':
      return { state, character };
  }
}

/**
 * Drive a full player turn with the policy: repeatedly pick + dispatch actions
 * until the turn is spent, combat ends, or no progress is made. Does NOT call
 * `endTurn` — the caller advances the turn. Used by the sim bots; the UI runs
 * the same loop one timed step at a time so the player can watch (and bail).
 */
export function runAutoTurn(
  roller: DiceRoller,
  state: CombatState,
  character: Character,
  archetype: Archetype = 'balanced',
): { state: CombatState; character: Character } {
  let s = state;
  let ch = character;
  for (let i = 0; i < 16; i++) {
    if (s.status !== 'active') break;
    const action = chooseCombatAction(s, ch, archetype);
    if (action.kind === 'end-turn') break;
    const r = applyPlannedAction({ roller, state: s, character: ch }, action);
    if (r.state === s && r.character === ch) break; // engine refused — stop
    s = r.state;
    ch = r.character;
  }
  return { state: s, character: ch };
}

