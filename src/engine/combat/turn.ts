import type { Character } from '../../types/character';
import type { Combatant, CombatState, MonsterCombatant, MonsterInstance } from '../../types/combat';
import { getActiveRoller } from '../dice';
import {
  combatResult,
  patchActionEconomy,
  patchResources,
  patchHp,
  type CombatActionResult,
} from './types';
import { appendLog } from './log';
import {
  decrementParalyzeDuration,
  getPlayerParalyzed,
  isPlayerParalyzed,
  lockOutActionEconomy,
  removeParalyze,
  rollPlayerSave,
} from './holdPerson';
import { tickPlayerConditions } from './playerConditions';
import { refreshMonsterIntents } from './attack/monsterIntent';
import type { ConditionName } from '../../types/conditions';
import { getSpell } from '../../content/spells';
import { characterAffixMods } from '../items/affixMods';
import { applyDamage, evaluateCombatEnd, logTraitNote } from './attack/damage';
import {
  bardActiveSongs,
  bardReelActive,
  bardSpitePulseDamage,
  bardWarSongTempHp,
} from './bard';
import { canGuard, guardIsFree } from './guard';
import { marksLeft } from './huntersMark';
import { secondBreath } from './namedGear';
import { canRingBell } from './powers/choices';
import { healedSelf } from './powers/healing';
import { isMarked } from './powers/damage';
import { livingFoes, recall, remember } from './powers/memory';
import { canPay } from './powers/pay';
import { mayCastTwice, slotOf } from './powers/spells';
import { swingsFromPowers } from './powers/swing';
import { powersEndTurn, powersStartTurn } from './powers/turns';
import { hasPower } from '../items/worn';
import { attachCombatVfx } from './vfx';
import { characterHasMechanic, ragedHealAmount } from '../character/derived';
import { rageBrokenByArmor } from '../character/equip';
import { isRageUnlimited } from '../character/actions';
import { isMartialClass, martialFlavor, regenMartialPoolForRound } from './martialResource';
import { regenCunningActionForRound } from './cunningAction';
import { monkHasPendingTurnAction } from './monk';
import { isPaladin, layOnHandsLeft } from './paladin';
import { applyDread } from './whispers';
import { t } from '../../i18n';

function resetActionEconomyForCurrent(
  state: CombatState,
  character: Readonly<Character>,
): { state: CombatState; character: Character } {
  const currentId = state.turnOrder[state.currentTurnIndex];
  if (currentId === 'player') {
    const nextCharacter = {
      ...patchActionEconomy(character, {
        actionUsed: false,
        bonusActionUsed: false,
        reactionUsed: false,
      }),
      // Rogue Opportunist: the once-per-round riposte refreshes with the turn.
      opportunistUsedThisRound: false,
    };
    return { state, character: nextCharacter };
  }
  return {
    state: {
      ...state,
      combatants: state.combatants.map((c) => {
        if (c.id !== currentId || c.kind !== 'monster') return c;
        return {
          ...c,
          instance: {
            ...c.instance,
            actionEconomy: {
              actionUsed: false,
              bonusActionUsed: false,
              reactionUsed: false,
            },
          },
        };
      }),
    },
    character,
  };
}

function patchMonster(
  state: CombatState,
  id: string,
  patch: Partial<MonsterInstance>,
): CombatState {
  return {
    ...state,
    combatants: state.combatants.map((c) =>
      c.kind === 'monster' && c.id === id ? { ...c, instance: { ...c.instance, ...patch } } : c,
    ),
  };
}

/**
 * Compute the next live turn-holder. Skips dead combatants. Wraps from the
 * last index back to 0 and bumps the round counter.
 *
 * Time Stop short-circuits this entirely: when the player holds banked extra
 * turns the caller ({@link endTurn}) keeps the turn on the player instead of
 * advancing, so this only ever runs once the freeze is spent.
 */
function advanceTurn(
  state: CombatState,
  character: Readonly<Character>,
): { nextIndex: number; round: number } {
  let nextIndex = state.currentTurnIndex;
  let round = state.round;
  const order = state.turnOrder;

  for (let i = 0; i < order.length; i++) {
    nextIndex = (nextIndex + 1) % order.length;
    if (nextIndex === 0) round += 1;

    const id = order[nextIndex];
    if (id === 'player') {
      if (character.hp.current > 0) break;
    } else {
      const combatant = state.combatants.find((c) => c.id === id);
      if (combatant?.kind === 'monster' && combatant.instance.hp.current > 0) break;
    }
  }

  return { nextIndex, round };
}

/**
 * Advance to the next combatant in turn order. Skip dead combatants.
 * Increment round when wrapping. Reset action economy for the new turn-holder.
 */
export function endTurn(state: CombatState, character: Readonly<Character>): CombatActionResult {
  if (state.status !== 'active') return combatResult(state, character);
  return secondBreath(character, passTurn(isPlayerTurn(state) ? powersEndTurn(state, character) : state, character));
}

function passTurn(state: CombatState, character: Readonly<Character>): CombatActionResult {
  let nextCharacter: Character = character;

  // Time Stop: while the player holds banked free turns the world is frozen —
  // the turn never leaves the player. Spend one banked turn, hand the player a
  // fresh action economy, and return without advancing to any enemy. No buff
  // duration ticks (dragon/rage/ascendant/blur) and no start-of-turn upkeep
  // runs: a held instant shouldn't burn the caster's own spells or DOT clocks.
  if (
    currentCombatantId(state) === 'player' &&
    nextCharacter.hp.current > 0 &&
    (nextCharacter.resources.extraTurnsRemaining ?? 0) > 0
  ) {
    const remaining = (nextCharacter.resources.extraTurnsRemaining ?? 0) - 1;
    nextCharacter = patchResources(nextCharacter, { extraTurnsRemaining: remaining });
    nextCharacter = {
      ...patchActionEconomy(nextCharacter, {
        actionUsed: false,
        bonusActionUsed: false,
        reactionUsed: false,
      }),
      opportunistUsedThisRound: false,
      bonusAttackAvailable: false,
      flurryStrikesRemaining: 0,
    };
    // What a turn allows once, it allows again.
    if (nextCharacter.martialSpentThisTurn) nextCharacter = { ...nextCharacter, martialSpentThisTurn: false };
    if (nextCharacter.martialOffenseActive) nextCharacter = { ...nextCharacter, martialOffenseActive: false };
    const given = recall(state).extraTurn;
    const frozen: CombatState = appendLog(
      {
        ...(given?.waiting ? remember(state, { extraTurn: { ...given, waiting: false } }) : state),
        playerAttacksThisTurn: 0,
        sneakAttackUsedThisTurn: false,
        colossusSlayerUsedThisTurn: false,
      },
      {
        id: state.log.length + 1,
        kind: 'system',
        text: t(given?.waiting ? 'combat.log.goesAgain' : 'combat.log.timeStopTurn', { name: nextCharacter.name, n: remaining }),
      },
    );
    // Widow's Plate can give the turn to a hero who is held, and he has to break free first.
    const held = resolvePlayerParalyzedTurn(frozen, nextCharacter);
    return powersStartTurn(held.state, held.character, true);
  }

  const { nextIndex, round } = advanceTurn(state, nextCharacter);
  const order = state.turnOrder;
  const combatants = isPlayerTurn(state) ? state.combatants.map(regainBalance) : state.combatants;

  // Cunning Action: Dash is "burst" — burn it or lose it. If the rogue
  // queued a bonus swing and didn't fire it before End Turn, drop the flag
  // so it can't be banked into next round.
  if (nextCharacter.bonusAttackAvailable) {
    nextCharacter = { ...nextCharacter, bonusAttackAvailable: false };
  }

  // Monk Flurry of Blows: queued flurry strikes are "burst" — fire them this
  // turn or lose them. Drop any unspent strikes so they can't bank into next
  // round.
  if ((nextCharacter.flurryStrikesRemaining ?? 0) > 0) {
    nextCharacter = { ...nextCharacter, flurryStrikesRemaining: 0 };
  }

  let nextState: CombatState = appendLog(
    {
      ...state,
      combatants,
      currentTurnIndex: nextIndex,
      round,
      playerAttacksThisTurn: 0,
      sneakAttackUsedThisTurn: false,
      colossusSlayerUsedThisTurn: false,
    },
    {
      id: state.log.length + 1,
      kind: 'system',
      text:
        order[nextIndex] === 'player'
          ? t('combat.log.yourTurn', { round })
          : t('combat.log.enemyTurn', {
              name: combatantDisplayName(state, order[nextIndex]),
              round,
            }),
    },
  );

  const reset = resetActionEconomyForCurrent(nextState, nextCharacter);
  nextState = reset.state;
  nextCharacter = reset.character;

  // Wizard: Shield expires at the start of the player's next turn.
  if (order[nextIndex] === 'player' && nextCharacter.resources.shieldActive) {
    nextCharacter = patchResources(nextCharacter, { shieldActive: false });
  }
  // Wizard: Misty Step's displacement bonus expires at the start of the player's next turn.
  if (order[nextIndex] === 'player' && nextCharacter.resources.mistyStepActive) {
    nextCharacter = patchResources(nextCharacter, { mistyStepActive: false });
  }
  // Wizard: Blur ticks down one round each time the player's turn comes around.
  if (
    order[nextIndex] === 'player' &&
    (nextCharacter.resources.blurRoundsRemaining ?? 0) > 0
  ) {
    nextCharacter = patchResources(nextCharacter, {
      blurRoundsRemaining: (nextCharacter.resources.blurRoundsRemaining ?? 0) - 1,
    });
  }
  // Wizard: the Apotheosis transformation burns down one round per player turn.
  if (
    order[nextIndex] === 'player' &&
    (nextCharacter.resources.ascendantRoundsRemaining ?? 0) > 0
  ) {
    nextCharacter = patchResources(nextCharacter, {
      ascendantRoundsRemaining: (nextCharacter.resources.ascendantRoundsRemaining ?? 0) - 1,
    });
  }
  // Per-turn martial stances clear at the start of the hero's next turn: the
  // OFFENSE spike and the armed DISRUPT are single-turn declarations (DISRUPT's
  // point is spent on declaration but the stagger lands on the hit — see
  // playerAttack). The one-spend-per-turn gate also resets here.
  if (order[nextIndex] === 'player') {
    if (nextCharacter.guarding) {
      nextCharacter = { ...nextCharacter, guarding: false };
    }
    if (nextCharacter.martialOffenseActive) {
      nextCharacter = { ...nextCharacter, martialOffenseActive: false };
    }
    if (nextCharacter.martialDisruptActive) {
      nextCharacter = { ...nextCharacter, martialDisruptActive: false };
    }
    if (nextCharacter.martialSpentThisTurn) {
      nextCharacter = { ...nextCharacter, martialSpentThisTurn: false };
    }
    // Martial pool regen: top the well back up mid-fight (every other round for
    // all three martial classes), capped at the class max — so a lever stays
    // live across the whole fight, not just the opening. Reads `round`, which
    // has already advanced to this turn's value above.
    if (isMartialClass(nextCharacter)) {
      const regened = regenMartialPoolForRound(nextCharacter, round);
      if (regened !== nextCharacter) {
        nextCharacter = regened;
        const flavor = martialFlavor(nextCharacter);
        if (flavor) {
          nextState = appendLog(nextState, {
            id: nextState.log.length + 1,
            kind: 'narration',
            text: t('combat.log.martialRegen', { name: nextCharacter.name, pool: flavor.pool }),
          });
        }
      }
    }
    // Monk: the Patient Defense guard (and the disadvantage it imposes) holds
    // through the enemy phase and lifts at the start of the monk's next turn;
    // an armed-but-unspent Stunning Strike also clears here.
    if (nextCharacter.patientDefenseActive) {
      nextCharacter = { ...nextCharacter, patientDefenseActive: false };
    }
    if (nextCharacter.stunningStrikeActive) {
      nextCharacter = { ...nextCharacter, stunningStrikeActive: false };
    }
  }

  // Rogue: claw one Cunning Action use back every couple of turns so the kit
  // stays live across the whole fight, not just the opening — the pool refreshed
  // full at the start of combat (createCombat); this paces the mid-fight top-up,
  // capped at the class max. Reads `round`, already advanced to this turn's value.
  if (order[nextIndex] === 'player') {
    const regened = regenCunningActionForRound(nextCharacter, round);
    if (regened !== nextCharacter) {
      nextCharacter = regened;
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'narration',
        text: t('combat.log.cunningRegen', { name: nextCharacter.name }),
      });
    }
  }

  // Barbarian: Rage burns down one round each time the barbarian's turn comes
  // around. Reckless rides Rage 1:1 — raging means fighting recklessly for the
  // whole fury (advantage both ways), so the stance lifts the moment the fury
  // fades, not every turn.
  if (
    order[nextIndex] === 'player' &&
    (nextCharacter.resources.rageRoundsRemaining ?? 0) > 0 &&
    !hasPower(nextCharacter, 'bloodrage-wrath-2')
  ) {
    const remaining = (nextCharacter.resources.rageRoundsRemaining ?? 0) - 1;
    nextCharacter = patchResources(nextCharacter, { rageRoundsRemaining: remaining });
    if (remaining <= 0 && nextCharacter.recklessActive) {
      nextCharacter = { ...nextCharacter, recklessActive: false };
    }
  }

  // Druid: the Wild Shape burns down one round each time the druid's turn comes
  // around, and reverts the moment the form runs out — either the duration ends
  // or the beast's vitality (temp HP) has been spent through.
  if (order[nextIndex] === 'player' && (nextCharacter.resources.wildShapeRoundsRemaining ?? 0) > 0) {
    const remaining = (nextCharacter.resources.wildShapeRoundsRemaining ?? 0) - 1;
    const vitalitySpent = nextCharacter.hp.temp <= 0;
    if (remaining <= 0 || vitalitySpent) {
      nextCharacter = patchResources(nextCharacter, { wildShapeRoundsRemaining: 0 });
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'narration',
        text: t('combat.log.wildShapeFade', { name: nextCharacter.name }),
      });
    } else {
      nextCharacter = patchResources(nextCharacter, { wildShapeRoundsRemaining: remaining });
    }
  }

  // Wizard: the Shape Change (dragon) form burns down one round each time the
  // player's turn comes around, reverting when it runs out. The temp HP may
  // persist past the form (like Apotheosis) — only the form flag clears.
  if (order[nextIndex] === 'player' && (nextCharacter.resources.dragonFormRoundsRemaining ?? 0) > 0) {
    const remaining = (nextCharacter.resources.dragonFormRoundsRemaining ?? 0) - 1;
    if (remaining <= 0) {
      nextCharacter = patchResources(nextCharacter, { dragonFormRoundsRemaining: 0 });
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'narration',
        text: t('combat.log.shapeChangeFade', { name: nextCharacter.name }),
      });
    } else {
      nextCharacter = patchResources(nextCharacter, { dragonFormRoundsRemaining: remaining });
    }
  }

  // Druid: the Avatar of the Wilds (Great Bear) form burns down one round each
  // time the player's turn comes around, reverting when it runs out. The temp HP
  // may persist past the form (like the dragon) — only the form flag clears.
  if (order[nextIndex] === 'player' && (nextCharacter.resources.bearFormRoundsRemaining ?? 0) > 0) {
    const remaining = (nextCharacter.resources.bearFormRoundsRemaining ?? 0) - 1;
    if (remaining <= 0) {
      nextCharacter = patchResources(nextCharacter, { bearFormRoundsRemaining: 0 });
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'narration',
        text: t('combat.log.greatBearFade', { name: nextCharacter.name }),
      });
    } else {
      nextCharacter = patchResources(nextCharacter, { bearFormRoundsRemaining: remaining });
    }
  }

  // Tick down monster-debuff conditions (poisoned/frightened/blinded/restrained/
  // weakened) at the start of the player's turn, dropping any that expire.
  // Paralyzed is skipped here — its save-each-turn resolver below owns it.
  if (order[nextIndex] === 'player') {
    const ticked = tickPlayerConditions(nextCharacter);
    nextCharacter = ticked.character;
    for (const name of ticked.expired) {
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'system',
        text: t('combat.log.conditionEnd', { name: nextCharacter.name, effect: conditionEndText(name) }),
      });
    }
  }

  if (order[nextIndex] === 'player' && isPlayerParalyzed(nextCharacter)) {
    const resolved = resolvePlayerParalyzedTurn(nextState, nextCharacter);
    nextState = resolved.state;
    nextCharacter = resolved.character;
  }

  // Cursed Ground twist: the hero takes a flat chip at the start of each of
  // their turns. Damage at turn-start lands regardless of paralysis (5e), so it
  // sits after the save resolution above and can itself end the fight.
  if (order[nextIndex] === 'player') {
    const cursed = applyCursedGroundChip(nextState, nextCharacter);
    nextState = cursed.state;
    nextCharacter = cursed.character;
  }

  // Regen (of Mending affix): tick one stack at the start of the player's
  // turn. Rage halves the tick (rounded up), it no longer suppresses it.
  if (
    order[nextIndex] === 'player' &&
    (nextState.playerRegenStacks ?? 0) > 0
  ) {
    const regenAmount = ragedHealAmount(
      nextCharacter,
      characterAffixMods(nextCharacter).regenPerTurn,
    );
    if (regenAmount > 0 && nextCharacter.hp.current < nextCharacter.hp.max) {
      const before = nextCharacter.hp.current;
      const after = Math.min(nextCharacter.hp.max, before + regenAmount);
      nextCharacter = patchHp(nextCharacter, { current: after });
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'system',
        text: t('combat.log.regenMend', {
          name: nextCharacter.name,
          amount: after - before,
          turns: (nextState.playerRegenStacks ?? 1) - 1,
        }),
      });
    }
    nextState = { ...nextState, playerRegenStacks: (nextState.playerRegenStacks ?? 1) - 1 };
  }

  // Regrowth (Druid HOT): knit a fixed amount at the start of the player's turn
  // for the ticks the cast banked, then expire. The cast already healed once;
  // these are the follow-on turns. Decrement even at full HP so the effect runs
  // down on schedule.
  if (
    order[nextIndex] === 'player' &&
    (nextCharacter.resources.regrowthTurnsRemaining ?? 0) > 0
  ) {
    const heal = nextCharacter.resources.regrowthHealPerTurn ?? 0;
    const remaining = (nextCharacter.resources.regrowthTurnsRemaining ?? 0) - 1;
    if (heal > 0 && nextCharacter.hp.current > 0 && nextCharacter.hp.current < nextCharacter.hp.max) {
      const before = nextCharacter.hp.current;
      const after = Math.min(nextCharacter.hp.max, before + heal);
      nextCharacter = patchHp(nextCharacter, { current: after });
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'system',
        text: t('combat.log.regrowthTick', {
          amount: after - before,
          name: nextCharacter.name,
          suffix: remaining > 0 ? t('combat.f.turnsLeft', { n: remaining }) : '',
        }),
      });
      ({ state: nextState, character: nextCharacter } = healedSelf(nextState, nextCharacter, after - before));
    }
    nextCharacter = patchResources(nextCharacter, { regrowthTurnsRemaining: remaining });
  }

  // Potion of Vitality (regen draught): knit the banked amount at the start of
  // the player's turn for as many ticks as the drink granted, then expire. Runs
  // alongside Mending and Regrowth without touching their counters. Rage halves
  // each tick (rounded up) rather than suppressing it. A tick at full HP still
  // counts down (runs on schedule).
  if (
    order[nextIndex] === 'player' &&
    (nextCharacter.resources.vitalityRegenTurnsRemaining ?? 0) > 0
  ) {
    const heal = ragedHealAmount(nextCharacter, nextCharacter.resources.vitalityRegenHealPerTurn ?? 0);
    const remaining = (nextCharacter.resources.vitalityRegenTurnsRemaining ?? 0) - 1;
    if (heal > 0 && nextCharacter.hp.current > 0 && nextCharacter.hp.current < nextCharacter.hp.max) {
      const before = nextCharacter.hp.current;
      const after = Math.min(nextCharacter.hp.max, before + heal);
      nextCharacter = patchHp(nextCharacter, { current: after });
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'system',
        text: t('combat.log.vitalityTick', {
          amount: after - before,
          name: nextCharacter.name,
          suffix: remaining > 0 ? t('combat.f.turnsLeft', { n: remaining }) : '',
        }),
      });
      ({ state: nextState, character: nextCharacter } = healedSelf(nextState, nextCharacter, after - before));
    }
    nextCharacter = patchResources(nextCharacter, { vitalityRegenTurnsRemaining: remaining });
  }

  if (order[nextIndex] === 'player' && nextState.status === 'active') {
    ({ state: nextState, character: nextCharacter } = powersStartTurn(nextState, nextCharacter, false));
  }

  // Bleed DOT: tick each bleeding monster at the start of the player's turn.
  if (order[nextIndex] === 'player') {
    for (const combatant of nextState.combatants) {
      if (combatant.kind !== 'monster') continue;
      const mc = combatant as MonsterCombatant;
      if (
        mc.instance.hp.current <= 0 ||
        !mc.instance.bleedTurnsRemaining ||
        mc.instance.bleedTurnsRemaining <= 0
      ) continue;

      const bleedDmg = mc.instance.bleedDamagePerTurn ?? 0;
      if (bleedDmg <= 0) continue;

      const newTurns = mc.instance.bleedTurnsRemaining - 1;
      const bitten = applyDamage(nextState, mc.id, [{ amount: bleedDmg, type: 'slashing' }], nextCharacter);
      nextState = patchMonster(bitten.state, mc.id, { bleedTurnsRemaining: newTurns });
      nextCharacter = bitten.character;
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'damage',
        text: t('combat.log.bleed', {
          name: mc.instance.displayName,
          dmg: bitten.landed,
          suffix: newTurns > 0 ? t('combat.f.turnsLeft', { n: newTurns }) : '',
        }) + bitten.note,
      });
    }
    // Evaluate if any monster died from bleed.
    const ended = evaluateCombatEnd(nextState, nextCharacter);
    nextState = ended.state;
    nextCharacter = ended.character;
  }

  // Burn DOT (Fireball ignite): tick at the start of the player's turn.
  if (order[nextIndex] === 'player' && nextState.status === 'active') {
    for (const combatant of nextState.combatants) {
      if (combatant.kind !== 'monster') continue;
      const mc = combatant as MonsterCombatant;
      if (
        mc.instance.hp.current <= 0 ||
        !mc.instance.burnTurnsRemaining ||
        mc.instance.burnTurnsRemaining <= 0
      ) continue;
      const burnDmg = mc.instance.burnDamagePerTurn ?? 0;
      if (burnDmg <= 0) continue;
      const bitten = applyDamage(nextState, mc.id, [{ amount: burnDmg, type: 'fire' }], nextCharacter);
      nextState = patchMonster(bitten.state, mc.id, {
        burnTurnsRemaining: mc.instance.burnTurnsRemaining - 1,
      });
      nextCharacter = bitten.character;
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'damage',
        text: t('combat.log.burn', { name: mc.instance.displayName, dmg: bitten.landed }) + bitten.note,
      });
    }
    const burnEnded = evaluateCombatEnd(nextState, nextCharacter);
    nextState = burnEnded.state;
    nextCharacter = burnEnded.character;
  }

  // Spirit Beast (Druid summon): the persistent companion mauls a foe at the
  // start of the player's turn for the ticks the cast banked. Re-targets the
  // lowest-HP living enemy each turn (focus-fire — finish the wounded), applies
  // the spell's force damage, then expires.
  if (
    order[nextIndex] === 'player' &&
    nextState.status === 'active' &&
    (nextCharacter.resources.spiritBeastTurnsRemaining ?? 0) > 0
  ) {
    const dmg = nextCharacter.resources.spiritBeastDamagePerTurn ?? 0;
    const remaining = (nextCharacter.resources.spiritBeastTurnsRemaining ?? 0) - 1;
    const prey = nextState.combatants
      .filter((c): c is MonsterCombatant => c.kind === 'monster' && c.instance.hp.current > 0)
      .sort((a, b) => a.instance.hp.current - b.instance.hp.current)[0];
    if (dmg > 0 && prey) {
      const mauled = applyDamage(nextState, prey.id, [{ amount: dmg, type: 'force' }], nextCharacter);
      nextState = mauled.state;
      nextCharacter = mauled.character;
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'damage',
        text: t('combat.log.spiritBeastTick', {
          name: prey.instance.displayName,
          dmg: mauled.landed,
          suffix: remaining > 0 ? t('combat.f.turnsLeft', { n: remaining }) : '',
        }) + mauled.note,
      });
    }
    nextCharacter = patchResources(nextCharacter, { spiritBeastTurnsRemaining: remaining });
    const beastEnded = evaluateCombatEnd(nextState, nextCharacter);
    nextState = beastEnded.state;
    nextCharacter = beastEnded.character;
  }

  // Bard: the playing Song pulses at the start of the player's turn — Spite
  // gnaws every foe, the Valor war-song girds with temp HP, the Reel quickens
  // the next strike. Sits with the other turn-start ticks so the music keeps
  // the same clock as rage, regen and the DOTs.
  if (order[nextIndex] === 'player' && nextState.status === 'active') {
    const pulsed = applyBardSongPulse(nextState, nextCharacter);
    nextState = pulsed.state;
    nextCharacter = pulsed.character;
  }

  // enemy-telegraph: re-select every monster's intent at the top of the
  // player's turn, against the post-housekeeping state, so the badge reflects
  // exactly what the player is now deciding against.
  if (order[nextIndex] === 'player' && nextState.status === 'active') {
    nextState = refreshMonsterIntents(nextState, nextCharacter);
  }

  return combatResult(nextState, nextCharacter);
}

/**
 * The Bard's song pulse — the automatic per-round beat of whatever music is
 * playing. Song of Spite bites every living enemy for a flat psychic chip
 * (through boss wards via applyDamage, like any other damage); the Valor
 * war-song girds the bard with temp HP (larger-pool rule, never stacks); the
 * Quickstep Reel hands the bard advantage on its next strike. Steel and the
 * Dirge are passives read at the point of impact, so they pulse nothing here.
 * Shared by endTurn (every player turn start) and createCombat (the hero's
 * turn-0, which never travels through endTurn) — the cursed-ground pattern.
 * No-op for a silent bard or a non-bard.
 */
export function applyBardSongPulse(
  state: CombatState,
  character: Readonly<Character>,
): { state: CombatState; character: Character } {
  let nextCharacter = character as Character;
  if (state.status !== 'active' || nextCharacter.hp.current <= 0) {
    return { state, character: nextCharacter };
  }
  const songs = bardActiveSongs(nextCharacter);
  if (songs.length === 0) return { state, character: nextCharacter };

  let nextState: CombatState = attachCombatVfx(state, 'song-pulse', 'player');

  const spite = bardSpitePulseDamage(nextCharacter);
  if (spite > 0) {
    let bitten = 0;
    for (const combatant of nextState.combatants) {
      if (combatant.kind !== 'monster' || combatant.instance.hp.current <= 0) continue;
      const damaged = applyDamage(nextState, combatant.id, [{ amount: spite, type: 'psychic' }], nextCharacter);
      nextState = logTraitNote(damaged.state, combatant.instance.displayName, 'psychic', damaged);
      nextCharacter = damaged.character;
      bitten += 1;
    }
    if (bitten > 0) {
      nextState = appendLog(nextState, {
        id: nextState.log.length + 1,
        kind: 'damage',
        text: t('combat.log.songSpitePulse', { n: spite }),
      });
    }
    const ended = evaluateCombatEnd(nextState, nextCharacter);
    nextState = ended.state;
    nextCharacter = ended.character;
  }

  const tempGrant = bardWarSongTempHp(nextCharacter);
  if (tempGrant > nextCharacter.hp.temp && nextCharacter.hp.current > 0) {
    nextCharacter = patchHp(nextCharacter, { temp: tempGrant });
    nextState = appendLog(nextState, {
      id: nextState.log.length + 1,
      kind: 'system',
      text: t('combat.log.songWarTempHp', { name: nextCharacter.name, n: tempGrant }),
    });
  }

  if (bardReelActive(nextCharacter) && nextCharacter.nextAttackAdvantage !== true) {
    nextCharacter = { ...nextCharacter, nextAttackAdvantage: true };
  }

  // College of Whispers — the dread rides the playing Song: each round it
  // frightens the deadliest foe (every foe at L10), so frightened things throw
  // their blows wild. No-op for any non-Whispers bard.
  nextState = applyDread(nextState, nextCharacter);

  return { state: nextState, character: nextCharacter };
}

/**
 * Cursed Ground twist (Ascension >= 4): bleed the current turn's chip from the
 * player, draining temp HP first, then real HP, then step the chip down by its
 * decay so the curse spends itself over the opening few turns. Front-loaded and
 * bounded on purpose — the old flat per-turn chip COMPOUNDED with fight length,
 * so tanky/defensive/slow builds and long elite/boss fights bled far more and
 * got ground to 1 HP (the lone twist that dropped the win rate, four sim passes
 * running). A front-loaded spike that decays to nothing keeps the tension — a
 * race to stabilize off the cursed stone — without taxing fights that run long.
 *
 * Non-lethal by design — the curse can drain a hero to 1 HP but never delivers
 * the killing blow itself (an enemy has to finish them). No-op when the curse is
 * absent or spent (state.cursedGroundChip falsy), the fight is over, or the
 * player is already down. Shared by createCombat (the hero's turn-0, which never
 * travels through endTurn) and the start-of-player-turn block above.
 */
export function applyCursedGroundChip(
  state: CombatState,
  character: Readonly<Character>,
): { state: CombatState; character: Character } {
  const chip = state.cursedGroundChip ?? 0;
  if (chip <= 0 || state.status !== 'active' || character.hp.current <= 0) {
    return { state, character: character as Character };
  }
  const fromTemp = Math.min(character.hp.temp, chip);
  const overflow = chip - fromTemp;
  const nextCharacter = patchHp(character, {
    temp: character.hp.temp - fromTemp,
    current: Math.max(1, character.hp.current - overflow),
  });
  const logged = appendLog(
    { ...state, cursedGroundChip: Math.max(0, chip - (state.cursedGroundChipDecay ?? chip)) },
    {
      id: state.log.length + 1,
      kind: 'damage',
      text: t('combat.log.cursedGround', { name: nextCharacter.name, chip }),
    },
  );
  return { state: logged, character: nextCharacter };
}

function conditionEndText(name: ConditionName): string {
  switch (name) {
    case 'poisoned':
    case 'frightened':
    case 'blinded':
    case 'restrained':
    case 'weakened':
      return t(`combat.cond.end.${name}`);
    default:
      return t('combat.cond.end.default', { name });
  }
}

/**
 * Player wakes a turn already paralyzed: roll a save against the active
 * condition's DC at turn start. Success removes the condition; the player
 * gets a normal turn. Failure ticks the duration; if it hits zero the
 * condition expires anyway, otherwise the player loses the turn.
 *
 * Exported so `createCombat` can run the same resolution on round-1 turn-0
 * (player goes first, so the "first player turn" never travels through
 * `endTurn`).
 */
export function resolvePlayerParalyzedTurn(
  state: CombatState,
  character: Readonly<Character>,
): { state: CombatState; character: Character } {
  let nextCharacter: Character = character;
  const cond = getPlayerParalyzed(nextCharacter);
  if (!cond || !cond.saveDC || !cond.saveAbility) return { state, character: nextCharacter };
  const roller = getActiveRoller();
  const save = rollPlayerSave(roller, nextCharacter, cond.saveAbility, cond.saveDC);
  nextCharacter = save.character;
  const logEntries = [];

  logEntries.push({
    id: state.log.length + 1,
    kind: 'roll' as const,
    text: t('combat.log.paralyzeStruggle', {
      name: nextCharacter.name,
      abil: t(`combat.abil.${cond.saveAbility}`),
      adv: save.advantage ? t('combat.f.advParen') : '',
      mod: `${save.mod >= 0 ? '+' : ''}${save.mod}`,
      total: save.total,
      dc: cond.saveDC,
      result: save.success ? t('combat.f.success') : t('combat.f.fail'),
    }),
  });

  if (save.success) {
    nextCharacter = removeParalyze(nextCharacter);
    logEntries.push({
      id: state.log.length + 2,
      kind: 'system' as const,
      text: t('combat.log.paralyzeBreakFree', { name: nextCharacter.name }),
    });
    return { state: appendLog(state, ...logEntries), character: nextCharacter };
  }

  const dec = decrementParalyzeDuration(nextCharacter);
  nextCharacter = dec.character;
  if (dec.expired) {
    logEntries.push({
      id: state.log.length + 2,
      kind: 'system' as const,
      text: t('combat.log.paralyzeWearsThin', { name: nextCharacter.name }),
    });
    return { state: appendLog(state, ...logEntries), character: nextCharacter };
  }

  nextCharacter = lockOutActionEconomy(nextCharacter);
  logEntries.push({
    id: state.log.length + 2,
    kind: 'system' as const,
    text: t('combat.log.paralyzeCannotMove', { name: nextCharacter.name }),
  });
  return { state: appendLog(state, ...logEntries), character: nextCharacter };
}

/** The opening a guarded charge leaves lasts one hero turn. */
function regainBalance(c: Combatant): Combatant {
  return c.kind === 'monster' && c.instance.offBalance
    ? { ...c, instance: { ...c.instance, offBalance: undefined } }
    : c;
}

function combatantDisplayName(state: CombatState, id: string): string {
  const c = state.combatants.find((x) => x.id === id);
  if (!c) return id;
  if (c.kind === 'player') return 'Player';
  return c.instance.displayName;
}

export function currentCombatantId(state: CombatState): string {
  return state.turnOrder[state.currentTurnIndex];
}

export function isPlayerTurn(state: CombatState): boolean {
  return currentCombatantId(state) === 'player';
}

/**
 * Does the player still have a turn play worth holding the turn open for — an
 * unused action, or a class bonus/resource they'd want to spend this turn
 * (Fighter Second Wind / Action Surge, Rogue Cunning Action, Barbarian Rage,
 * Ranger Hunter's Mark, a Monk's queued Flurry / usable Ki, a Druid's change of
 * shape, a bonus-action heal while hurt)? When this is false
 * the player has nothing left to spend, so the turn should auto-end.
 *
 * Pure so every class's "nothing left → auto-end" path is unit-testable, the way
 * {@link monkHasPendingTurnAction} is. The mid-spell-pick/cast flow and the
 * first-combat coach are UI-only holds CombatScreen layers on top — deliberately
 * NOT considered here.
 */
export function hasRemainingTurnPlay(
  character: Readonly<Character>,
  state: CombatState,
): boolean {
  if (!character.actionEconomy.actionUsed) return true;

  const hasUsableSecondWind =
    character.classId === 'fighter' &&
    (character.resources.secondWindAvailable === true ||
      (character.resources.secondWindBonusRemaining ?? 0) > 0) &&
    !character.actionEconomy.bonusActionUsed &&
    character.hp.current < character.hp.max;
  const hasUsableActionSurge =
    character.classId === 'fighter' &&
    (character.resources.actionSurgeRemaining ?? 0) > 0 &&
    !isPlayerParalyzed(character);
  const hasUsableCunningAction =
    character.classId === 'rogue' &&
    canPay(state, character, { move: 'cunning-action', purse: 'cunning', cost: 1 }) &&
    !character.actionEconomy.bonusActionUsed;
  const hasUsableRage =
    character.classId === 'barbarian' &&
    (character.resources.rageRoundsRemaining ?? 0) <= 0 &&
    !rageBrokenByArmor(character) &&
    (isRageUnlimited(character) || (character.resources.rageChargesRemaining ?? 0) > 0) &&
    !character.actionEconomy.bonusActionUsed;
  // Worth waiting on only if the mark isn't already riding a live quarry —
  // otherwise re-marking is pointless and the turn should auto-end.
  const markOnLiveTarget = livingFoes(state).some((foe) => isMarked(state, foe.id));
  const hasUsableHuntersMark =
    character.classId === 'ranger' &&
    !character.actionEconomy.bonusActionUsed &&
    (!markOnLiveTarget || marksLeft(state, character) > 0);
  // Druid Entangling Roots is a bonus-action cast (cast from the Spells menu like
  // any other 2nd-circle working), so a druid sitting on a free bonus action and a
  // 2nd-level slot still has a play worth holding the turn open for — mirror the
  // monk Ki / fighter Second Wind holds rather than auto-ending before Roots can
  // go off.
  const hasUsableEntangle =
    character.classId === 'druid' &&
    !character.actionEconomy.bonusActionUsed &&
    (character.resources.knownSpells ?? []).includes('entangling-roots') &&
    canPay(state, character, slotOf(getSpell('entangling-roots')));

  const hurt = character.hp.current < character.hp.max;
  const hasUsableLayOnHands =
    isPaladin(character) &&
    characterHasMechanic(character, 'lay-on-hands') &&
    hurt &&
    layOnHandsLeft(character) > 0 &&
    (!character.actionEconomy.bonusActionUsed || (hasPower(character, 'oathbound-regalia-2') && !isPlayerParalyzed(character)));
  // The bard's Healing Word and the paladin's Cure Wounds: a heal on the bonus
  // action, worth waiting for like Second Wind.
  const hasUsableBonusHeal =
    hurt &&
    !character.actionEconomy.bonusActionUsed &&
    (character.resources.knownSpells ?? []).some((id) => {
      const spell = getSpell(id);
      return (
        spell.effectKey === 'regrowth' &&
        spell.castTime === 'bonus' &&
        canPay(state, character, slotOf(spell))
      );
    });
  const hasUsableWildShape =
    characterHasMechanic(character, 'wild-shape') &&
    (character.resources.wildShapeUsesRemaining ?? 0) > 0 &&
    (character.resources.wildShapeRoundsRemaining ?? 0) <= 0 &&
    !character.actionEconomy.bonusActionUsed;

  // A queued follow-up swing the Attack action already spawned: the Rogue's
  // Quick-Strike (`bonusAttackAvailable`, set AFTER actionUsed) or a Monk's
  // half-thrown Flurry. The strike is free to fire but the action is gone — so
  // without this the turn auto-ends and the player loses the swing for not
  // clicking fast enough. (Monk flurry is also covered by
  // monkHasPendingTurnAction; spelled out here so the hold doesn't depend on
  // classId.)
  const hasPendingFollowupAttack =
    character.bonusAttackAvailable === true ||
    (character.flurryStrikesRemaining ?? 0) > 0 ||
    swingsFromPowers(state, character) > 0;

  return (
    hasUsableSecondWind ||
    hasUsableActionSurge ||
    hasUsableCunningAction ||
    hasUsableRage ||
    hasUsableHuntersMark ||
    hasUsableEntangle ||
    hasUsableLayOnHands ||
    hasUsableBonusHeal ||
    hasUsableWildShape ||
    hasPendingFollowupAttack ||
    monkHasPendingTurnAction(character, state) ||
    (guardIsFree(state, character) && canGuard(state, character)) ||
    mayCastTwice(state, character) ||
    canRingBell(state, character)
  );
}
