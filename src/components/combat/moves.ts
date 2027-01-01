import { attackWeaponId, hasSwingLeft, weaponDamageDice } from '../../engine/combat/attack/playerAttack';
import type { BardSongId, Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { canCallFavour, canChoosePrey, canRingBell, isPlayerTurn } from '../../engine/combat';
import { firstPotionIsDouble } from '../../engine/combat/useItem';
import { layOnHandsIsFree } from '../../engine/combat/layOnHands';
import { isSpent } from '../../engine/combat/powers/memory';
import { canPay, priceNow, type Price } from '../../engine/combat/powers/pay';
import { hasPower } from '../../engine/items/worn';
import { maxAttacksPerAction } from '../../engine/combat/attack/playerAttack';
import { characterHasMechanic, isFullCaster, isWildShaped } from '../../engine/character/derived';
import { isRageUnlimited, rageRoundsFor } from '../../engine/character/actions';
import { martialFlavor, martialOffenseDamage, martialOffenseAttackBonus, martialDefenseReduction, martialOffenseCost, martialDisruptCost, MARTIAL_DEFENSE_COST } from '../../engine/combat/martialResource';
import { getItem } from '../../content/items';
import { canGuard } from '../../engine/combat/guard';
import { stunningStrikeKiCost, ELEMENTAL_BURST_KI_COST } from '../../engine/combat/monk';
import { bardActiveSongs, bardKnownSongs } from '../../engine/combat/bard';
import { isPaladin, layOnHandsLeft, paladinHasSmiteSlot } from '../../engine/combat/paladin';
import { canCastSpell } from '../../engine/combat/spells';
import { useT } from '../../i18n/useT';

export type Cost = 'action' | 'bonus' | 'free';

export interface Move {
  id: string;
  icon: string;
  label: string;
  cost: Cost;
  /** What it spends besides the turn: "1 Resolve", "2 Ki". */
  price?: string;
  /** Uses left, shown in the corner. */
  left?: number | string;
  /** Already running or readied. */
  on?: boolean;
  can: boolean;
  run: () => void;
  tip: string;
  tutorial?: string;
}

export interface MoveProps {
  character: Character;
  state: CombatState;
  onAttack: () => void;
  onGuard: () => void;
  onSecondWind: () => void;
  onActionSurge: () => void;
  onMartialOffense: () => void;
  onMartialDefense: () => void;
  onMartialDisrupt: () => void;
  onCunningAction: () => void;
  onRage: () => void;
  onFlurry: () => void;
  onPatientDefense: () => void;
  onStunningStrike: () => void;
  onElementalBurst: () => void;
  onBardSong: (songId: BardSongId) => void;
  onLayOnHands: () => void;
  onDivineSmite: () => void;
  onHuntersMark: () => void;
  onWildShape: () => void;
  onSpells: () => void;
  onUseItem: () => void;
  onFavour: () => void;
  /** The two powers that are used by hand: Small Bell and Hunter's Eye. */
  onRingBell: () => void;
  onChoosePrey: () => void;
  onEndTurn: () => void;
}

/** Everything the hero can do now, and whether they can afford it. */
export function useMoves({
  character,
  state,
  onAttack,
  onGuard,
  onSecondWind,
  onActionSurge,
  onMartialOffense,
  onMartialDefense,
  onMartialDisrupt,
  onCunningAction,
  onRage,
  onFlurry,
  onPatientDefense,
  onStunningStrike,
  onElementalBurst,
  onBardSong,
  onLayOnHands,
  onDivineSmite,
  onHuntersMark,
  onWildShape,
  onSpells,
  onUseItem,
  onFavour,
  onRingBell,
  onChoosePrey,
  onEndTurn,
}: MoveProps) {
  const { t, tc } = useT();
  const playersTurn = isPlayerTurn(state);
  const active = state.status === 'active';
  // Cunning Action: Quick Strike queues a second swing the player can fire even
  // after the Action is spent.
  const hasBonusAttack = character.bonusAttackAvailable === true;
  // Monk: a queued Flurry of Blows lets the monk keep striking after the Attack
  // action is spent.
  const hasFlurryStrike = (character.flurryStrikesRemaining ?? 0) > 0;
  const canAttack = playersTurn && active && hasSwingLeft(state, character);
  const affords = (price: Price) => canPay(state, character, price);
  /** The usual price in words, or what a power makes of it today. */
  const priced = (price: Price, usual: string) => {
    const now = priceNow(state, character, price);
    return now === 'free' ? t('combat.move.free') : now ? t('combat.move.paysHp', { n: now.hp }) : usual;
  };

  const isFighter = character.classId === 'fighter';
  const isRogue = character.classId === 'rogue';
  // Manual spell UI is surfaced for every full caster (Wizard + Druid), not the
  // Wizard alone — the engine (canCastSpell/castSpell, WIS- or INT-based DC, the
  // shared slot ladder) already drives both; this is purely the UI gate.
  const isFullCasterClass = isFullCaster(character.classId);
  const isBarbarian = character.classId === 'barbarian';
  const isRanger = character.classId === 'ranger';
  const isMonk = character.classId === 'monk';
  const isDruid = character.classId === 'druid';

  // Multiattack commitment: once a character with Extra Attack has begun their
  // Attack action (a swing down, the action not yet fully spent), every OTHER
  // action is locked until the remaining swing(s) land — no interleaving.
  const hasExtraAttack = characterHasMechanic(character, 'extra-attack');
  const attacksThisTurn = state.playerAttacksThisTurn ?? 0;
  const midMultiattack =
    hasExtraAttack && !character.actionEconomy.actionUsed && attacksThisTurn > 0;

  const secondWindBonus = character.resources.secondWindBonusRemaining ?? 0;
  const secondWindHasCharge =
    character.resources.secondWindAvailable === true || secondWindBonus > 0;
  const secondWindUsable =
    isFighter &&
    secondWindHasCharge &&
    !character.actionEconomy.bonusActionUsed &&
    character.hp.current < character.hp.max;
  const canSecondWind = playersTurn && active && secondWindUsable && !midMultiattack;
  const secondWindCount =
    (character.resources.secondWindAvailable === true ? 1 : 0) + secondWindBonus;

  // Action Surge: free Action this turn — only useful AFTER you've spent
  // your action. Fighter L2+.
  const surgeRemaining = character.resources.actionSurgeRemaining ?? 0;
  const canActionSurge =
    playersTurn &&
    active &&
    isFighter &&
    surgeRemaining > 0 &&
    character.actionEconomy.actionUsed;

  // Martial resource pool (Fighter Resolve / Barbarian Fury / Ranger Focus):
  // the shared OFFENSE / DEFENSE / DISRUPT spends. At most one point's-worth a
  // turn (martialSpentThisTurn). The flavor strings drive the in-world labels.
  const martial = martialFlavor(character);
  const offensePrice: Price = { move: 'martial-offense', purse: 'martial', cost: martialOffenseCost(character) };
  const defensePrice: Price = { move: 'martial-defense', purse: 'martial', cost: MARTIAL_DEFENSE_COST };
  const disruptPrice: Price = { move: 'martial-disrupt', purse: 'martial', cost: martialDisruptCost(character) };
  const martialSpent = character.martialSpentThisTurn === true;
  const offenseUp = character.martialOffenseActive === true;
  const disruptArmed = character.martialDisruptActive === true;
  const hasMartialOffense = martial != null && characterHasMechanic(character, 'martial-offense');
  const hasMartialDefense = martial != null && characterHasMechanic(character, 'martial-defense');
  const hasMartialDisrupt = martial != null && characterHasMechanic(character, 'martial-disrupt');
  // Fighter Power Attack / Brace also spend the turn's bonus action; the
  // Barbarian/Ranger spends stay free of the action economy.
  const martialLeverCostsBonus = character.classId === 'fighter';
  const martialBonusFree = !martialLeverCostsBonus || !character.actionEconomy.bonusActionUsed;
  // OFFENSE / DISRUPT are declared before the swing (gate on the action);
  // DEFENSE only needs to land before the enemy turn, so it stays open until the
  // multiattack chain is done.
  const canMartialOffense =
    playersTurn &&
    active &&
    hasMartialOffense &&
    !martialSpent &&
    !offenseUp &&
    martialBonusFree &&
    affords(offensePrice) &&
    !character.actionEconomy.actionUsed;
  const canMartialDefense =
    playersTurn &&
    active &&
    hasMartialDefense &&
    !martialSpent &&
    martialBonusFree &&
    affords(defensePrice) &&
    !midMultiattack;
  const canMartialDisrupt =
    playersTurn &&
    active &&
    hasMartialDisrupt &&
    !martialSpent &&
    !disruptArmed &&
    affords(disruptPrice) &&
    !character.actionEconomy.actionUsed;

  const cunningRemaining = character.resources.cunningActionUsesRemaining ?? 0;
  const canCunningAction =
    playersTurn &&
    active &&
    isRogue &&
    affords({ move: 'cunning-action', purse: 'cunning', cost: 1 }) &&
    !character.actionEconomy.bonusActionUsed;

  // Barbarian Rage (bonus action) — a rationed charge now: disabled while raging,
  // while the bonus is spent, and when no charges remain (until a rest refills).
  const rageRounds = character.resources.rageRoundsRemaining ?? 0;
  const raging = rageRounds > 0;
  const rageUnlimited = isRageUnlimited(character);
  const rageCharges = character.resources.rageChargesRemaining ?? 0;
  const hasRageCharge = rageUnlimited || rageCharges > 0;
  const canRage =
    playersTurn &&
    active &&
    isBarbarian &&
    !raging &&
    hasRageCharge &&
    !character.actionEconomy.bonusActionUsed;

  // Ranger Hunter's Mark (bonus action) — brand or re-brand a quarry.
  const isMarkLive =
    state.huntersMarkTargetId != null &&
    state.combatants.some(
      (c) =>
        c.kind === 'monster' &&
        c.id === state.huntersMarkTargetId &&
        c.instance.hp.current > 0,
    );
  // Re-marking is a no-op when the mark already rides the only living foe —
  // there's nowhere to move it. Mirror the AUTO bot's markOnLiveTarget check
  // (CombatScreen:253) so the button is disabled in that case.
  const hasOtherMarkableTarget = state.combatants.some(
    (c) =>
      c.kind === 'monster' &&
      c.instance.hp.current > 0 &&
      c.id !== state.huntersMarkTargetId,
  );
  const canHuntersMark =
    playersTurn &&
    active &&
    isRanger &&
    characterHasMechanic(character, 'hunters-mark') &&
    !character.actionEconomy.bonusActionUsed &&
    (!isMarkLive || hasOtherMarkableTarget);

  // Monk Ki actions. Flurry of Blows / Patient Defense are bonus-action Ki
  // spends; Stunning Strike is a free stance armed before the swing.
  const flurryPrice: Price = { move: 'flurry-of-blows', purse: 'ki', cost: 1 };
  const patientPrice: Price = { move: 'patient-defense', purse: 'ki', cost: 1 };
  const stunningPrice: Price = { move: 'stunning-strike', purse: 'ki', cost: stunningStrikeKiCost(character) };
  const burstPrice: Price = { move: 'elemental-burst', purse: 'ki', cost: ELEMENTAL_BURST_KI_COST };
  const hasFlurry = isMonk && characterHasMechanic(character, 'flurry-of-blows');
  const flurryQueued = hasFlurryStrike;
  const canFlurry =
    playersTurn &&
    active &&
    hasFlurry &&
    affords(flurryPrice) &&
    !flurryQueued &&
    !character.actionEconomy.bonusActionUsed &&
    !midMultiattack;
  const hasPatientDefense = isMonk && characterHasMechanic(character, 'patient-defense');
  const patientActive = character.patientDefenseActive === true;
  const canPatientDefense =
    playersTurn &&
    active &&
    hasPatientDefense &&
    affords(patientPrice) &&
    !patientActive &&
    !character.actionEconomy.bonusActionUsed &&
    !midMultiattack;
  const hasStunningStrike = isMonk && characterHasMechanic(character, 'stunning-strike');
  const stunningArmed = character.stunningStrikeActive === true;
  const canStunningStrike =
    playersTurn &&
    active &&
    hasStunningStrike &&
    affords(stunningPrice) &&
    !stunningArmed &&
    !character.actionEconomy.actionUsed;
  const hasElementalBurst = isMonk && characterHasMechanic(character, 'elemental-burst');
  const canElementalBurst =
    playersTurn &&
    active &&
    hasElementalBurst &&
    affords(burstPrice) &&
    !character.actionEconomy.bonusActionUsed &&
    !midMultiattack;

  // Bard Battle Songs: one is always playing — the whole known book renders as
  // buttons, the playing tune lit, the rest a switch away (bonus action + one
  // inspiration die).
  const isBard = character.classId === 'bard';
  const songBook = isBard ? bardKnownSongs(character) : [];
  const activeSongs = bardActiveSongs(character);
  const songPrice: Price = { move: 'bard-song', purse: 'inspiration', cost: 1 };
  const canSwitchSong =
    playersTurn &&
    active &&
    affords(songPrice) &&
    !character.actionEconomy.bonusActionUsed &&
    !midMultiattack;

  // Paladin Lay on Hands: a bonus-action spend that pours a chunk of the renewable
  // pool into the Paladin's own wounds. Disabled at full HP, out of pool, or once
  // the bonus action is spent.
  const isPal = isPaladin(character);
  const hasLayOnHands = isPal && characterHasMechanic(character, 'lay-on-hands');
  const layPool = layOnHandsLeft(character);
  const canLayOnHands =
    playersTurn &&
    active &&
    hasLayOnHands &&
    layPool > 0 &&
    character.hp.current < character.hp.max &&
    (!character.actionEconomy.bonusActionUsed || layOnHandsIsFree(character)) &&
    !midMultiattack;

  // Paladin Divine Smite: a free declaration that arms the next weapon hit to
  // spend the cheapest slot for radiant damage. One at a time — disabled while
  // already armed, out of slots, or the Attack action is spent.
  const hasDivineSmite = isPal && characterHasMechanic(character, 'divine-smite');
  const smiteArmed = character.smiteArmed === true;
  const smitePrice: Price = { move: 'divine-smite', purse: 1, cost: 1 };
  const canDivineSmite =
    playersTurn &&
    active &&
    hasDivineSmite &&
    !smiteArmed &&
    (paladinHasSmiteSlot(character) || affords(smitePrice)) &&
    !character.actionEconomy.actionUsed &&
    !midMultiattack;

  const knownSpells = character.resources.knownSpells ?? [];

  // Druid Wild Shape: a dedicated bonus-action button (the bot already shifts
  // automatically; this gives a human druid the same lever). Mirrors the engine
  // gates in useWildShape — druid + the mechanic, a change still in the well, not
  // already shaped, and a free bonus action.
  const hasWildShape = isDruid && characterHasMechanic(character, 'wild-shape');
  const wildShapeUses = character.resources.wildShapeUsesRemaining ?? 0;
  const isShaped = isWildShaped(character);
  const canWildShape =
    playersTurn &&
    active &&
    hasWildShape &&
    !isShaped &&
    wildShapeUses > 0 &&
    !character.actionEconomy.bonusActionUsed;

  // The Paladin is a half-caster — surface the spell menu for it too (the engine
  // already drives its CHA-based casting through the shared slot ladder).
  const isCasterClass = isFullCasterClass || isPal;
  const totalSlots = Object.values(character.resources.spellSlots ?? {}).reduce((sum, n) => sum + n, 0);
  // Button stays open as long as at least one known spell (action, bonus, or
  // reaction) can be cast right now — SpellPicker greys out individual entries.
  // The Druid's Entangling Roots is one of those spells (a bonus-action cast),
  // surfaced through this menu like any other once its 2nd-level slot opens.
  const canSpells =
    playersTurn &&
    active &&
    isCasterClass &&
    knownSpells.some((id) => canCastSpell(character, id, state).ok);

  const consumableCount = character.inventory.filter((ref) => {
    try {
      return getItem(ref.itemId).kind === 'consumable';
    } catch {
      return false;
    }
  }).length;
  // Gate on action economy by the consumable's own cost. Draughts/charms are
  // bonus-action items, so once the bonus action is spent (e.g. after Hunter's
  // Mark) the button must grey out — useConsumable silently no-ops otherwise.
  const hasUsableConsumable = character.inventory.some((ref) => {
    let item;
    try {
      item = getItem(ref.itemId);
    } catch {
      return false;
    }
    if (item.kind !== 'consumable') return false;
    if (firstPotionIsDouble(state, character)) return true;
    return item.actionCost === 'bonus'
      ? !character.actionEconomy.bonusActionUsed
      : !character.actionEconomy.actionUsed;
  });
  const canUseItem = playersTurn && active && hasUsableConsumable && !midMultiattack;

  const canEndTurn = playersTurn && active;

  const quickStrikePending = hasBonusAttack && character.actionEconomy.actionUsed;
  const flurrySwingPending = hasFlurryStrike && character.actionEconomy.actionUsed;
  const maxAttacks = maxAttacksPerAction(character);
  const attackLabel = flurrySwingPending
    ? t('combat.move.flurryStrike')
    : quickStrikePending
      ? t('combat.move.quickStrike')
      : t('combat.move.attack');
  // Extra Attack climbs past two at high level and a loading weapon caps it at
  // one, so the count comes from the engine.
  const swingsLeft = flurrySwingPending
    ? (character.flurryStrikesRemaining ?? 0)
    : quickStrikePending || maxAttacks <= 1
      ? undefined
      : t('combat.move.swing', { n: Math.min(attacksThisTurn + 1, maxAttacks), max: maxAttacks });
  const pool = martial?.pool ?? '';

  const favours = state.favours?.length ?? 0;
  const moves: Move[] = [];
  if (isFighter && characterHasMechanic(character, 'second-wind')) {
    moves.push({
      id: 'second-wind', icon: 'second-wind', label: t('combat.move.secondWind'), cost: 'bonus',
      left: secondWindCount, can: canSecondWind, run: onSecondWind, tutorial: 'abilities',
      tip: t('combat.bar.secondWind', { n: character.level }),
    });
  }
  if (isFighter && characterHasMechanic(character, 'action-surge')) {
    moves.push({
      id: 'surge', icon: 'surge', label: t('combat.move.actionSurge'), cost: 'free',
      left: surgeRemaining, can: canActionSurge, run: onActionSurge, tip: t('combat.bar.actionSurge'),
    });
  }
  if (martial && hasMartialOffense) {
    moves.push({
      id: 'offense', icon: isRanger ? 'precision' : 'power-attack', label: martial.offense,
      cost: martialLeverCostsBonus ? 'bonus' : 'free', price: priced(offensePrice, `${offensePrice.cost} ${pool}`),
      on: offenseUp, can: canMartialOffense, run: onMartialOffense,
      tip: isFighter
        ? t('combat.bar.offenseFighter', { hit: martialOffenseAttackBonus(character), dmg: martialOffenseDamage(character) })
        : t(isBarbarian ? 'combat.bar.offenseCleave' : 'combat.bar.offenseOther', { dmg: martialOffenseDamage(character) }),
    });
  }
  if (martial && hasMartialDefense) {
    moves.push({
      id: 'defense', icon: 'brace', label: martial.defense, cost: martialLeverCostsBonus ? 'bonus' : 'free',
      price: priced(defensePrice, `${MARTIAL_DEFENSE_COST} ${pool}`), can: canMartialDefense, run: onMartialDefense,
      tip: t('combat.bar.defense', { reduction: martialDefenseReduction(character) }),
    });
  }
  if (martial && hasMartialDisrupt) {
    moves.push({
      id: 'disrupt', icon: 'disrupt', label: martial.disrupt, cost: 'free', price: priced(disruptPrice, `${disruptPrice.cost} ${pool}`),
      on: disruptArmed, can: canMartialDisrupt, run: onMartialDisrupt, tip: t('combat.bar.disrupt'),
    });
  }
  if (isRogue && characterHasMechanic(character, 'cunning-action')) {
    moves.push({
      id: 'cunning', icon: 'cunning', label: t('combat.move.cunning'), cost: 'bonus', left: cunningRemaining,
      can: canCunningAction, run: onCunningAction, tip: t('combat.bar.cunningAction'), tutorial: 'abilities',
    });
  }
  if (isBarbarian && characterHasMechanic(character, 'rage')) {
    moves.push({
      id: 'rage', icon: 'rage', label: t('combat.move.rage'), cost: 'bonus',
      left: raging ? undefined : rageUnlimited ? '∞' : rageCharges, on: raging, can: canRage, run: onRage, tutorial: 'abilities',
      tip: !raging && !hasRageCharge ? t('combat.bar.rageEmpty') : t('combat.bar.rage', { rounds: rageRoundsFor(character) }),
    });
  }
  if (isRanger && characterHasMechanic(character, 'hunters-mark')) {
    moves.push({
      id: 'mark', icon: 'hunters-mark', label: isMarkLive ? t('combat.move.remark') : t('combat.move.huntersMark'),
      cost: 'bonus', can: canHuntersMark, run: onHuntersMark, tip: t('combat.bar.huntersMark'), tutorial: 'abilities',
    });
  }
  if (hasFlurry) {
    moves.push({
      id: 'flurry', icon: 'flurry', label: t('combat.move.flurry'), cost: 'bonus', price: priced(flurryPrice, '1 Ki'), on: flurryQueued,
      can: canFlurry, run: onFlurry, tip: t('combat.bar.flurry'), tutorial: 'abilities',
    });
  }
  if (hasPatientDefense) {
    moves.push({
      id: 'patient', icon: 'patient', label: t('combat.move.patientDefense'), cost: 'bonus', price: priced(patientPrice, '1 Ki'), on: patientActive,
      can: canPatientDefense, run: onPatientDefense, tip: t('combat.bar.patientDefense'),
    });
  }
  if (hasStunningStrike) {
    moves.push({
      id: 'stunning', icon: 'stunning-strike', label: t('combat.move.stunningStrike'), cost: 'free',
      price: priced(stunningPrice, `${stunningPrice.cost} Ki`), on: stunningArmed, can: canStunningStrike, run: onStunningStrike,
      tip: t('combat.bar.stunningStrike'),
    });
  }
  if (hasElementalBurst) {
    moves.push({
      id: 'burst', icon: 'elemental-burst', label: t('combat.move.elementalBurst'), cost: 'bonus',
      price: priced(burstPrice, `${ELEMENTAL_BURST_KI_COST} Ki`), can: canElementalBurst, run: onElementalBurst,
      tip: t('combat.bar.elementalBurst'),
    });
  }
  songBook.forEach((songId, i) => {
    const playing = activeSongs.includes(songId);
    moves.push({
      id: songId, icon: 'song', label: t(`combat.songs.${songId}.short`), cost: 'bonus', price: priced(songPrice, t('combat.move.inspiration')),
      on: playing, can: !playing && canSwitchSong, run: () => onBardSong(songId), tutorial: i === 0 ? 'abilities' : undefined,
      tip: t(`combat.songs.${songId}.desc`),
    });
  });
  if (hasWildShape) {
    moves.push({
      id: 'wild-shape', icon: 'wild-shape', label: t('combat.move.wildShape'), cost: 'bonus', left: wildShapeUses,
      on: isShaped, can: canWildShape, run: onWildShape,
      tip: isShaped ? t('combat.bar.wildShapeOn') : wildShapeUses <= 0 ? t('combat.bar.wildShapeEmpty') : t('combat.bar.wildShape'),
    });
  }
  if (hasLayOnHands) {
    moves.push({
      id: 'lay-on-hands', icon: 'lay-on-hands', label: t('combat.move.layOnHands'), cost: 'bonus', left: layPool,
      can: canLayOnHands, run: onLayOnHands, tip: t('combat.bar.layOnHands', { n: layPool }), tutorial: 'abilities',
    });
  }
  if (hasDivineSmite) {
    moves.push({
      id: 'smite', icon: 'divine-smite', label: t('combat.move.divineSmite'), cost: 'free', price: priced(smitePrice, t('combat.move.slot')),
      on: smiteArmed, can: canDivineSmite, run: onDivineSmite, tip: t('combat.bar.divineSmite'),
    });
  }
  if (isCasterClass && characterHasMechanic(character, 'spellcasting')) {
    moves.push({
      id: 'spells', icon: 'spells', label: t('combat.move.spells'), cost: 'action', left: totalSlots,
      can: canSpells, run: onSpells, tip: t('combat.bar.spells'), tutorial: 'spells',
    });
  }

  if (hasPower(character, 'small-bell') && !isSpent(state, 'small-bell')) {
    moves.push({ id: 'small-bell', icon: 'song', label: t('powers.small-bell.name'), cost: 'free', can: canRingBell(state, character), run: onRingBell, tip: t('powers.small-bell.power') });
  }
  if (canChoosePrey(state, character)) {
    moves.push({ id: 'hunters-eye', icon: 'mark', label: t('powers.hunters-eye.name'), cost: 'free', can: true, run: onChoosePrey, tip: t('powers.hunters-eye.power') });
  }

  return {
    attack: { id: 'attack', icon: 'attack', label: attackLabel, cost: 'action', left: swingsLeft, can: canAttack, run: onAttack, tip: weaponLine(character, t, tc), tutorial: 'attack' } as Move,
    guard: { id: 'guard', icon: 'shield', label: t('combat.move.guard'), cost: 'action', on: character.guarding === true, can: playersTurn && canGuard(state, character), run: onGuard, tip: t('combat.bar.guard'), tutorial: 'guard' } as Move,
    moves,
    favour: favours > 0 ? ({ id: 'favour', icon: 'favour', label: t('combat.move.favour'), cost: 'free', left: favours, can: canCallFavour(state, character), run: onFavour, tip: '' } as Move) : null,
    item: { id: 'item', icon: 'use-item', label: t('combat.move.item'), cost: 'bonus', left: consumableCount || undefined, can: canUseItem, run: onUseItem, tip: '' } as Move,
    /** `on`: nothing else is left to do. */
    end: { id: 'end', icon: 'end-turn', label: t('combat.move.endTurn'), cost: 'free', on: canEndTurn && moves.every((m) => !m.can) && !canAttack, can: canEndTurn, run: onEndTurn, tip: '' } as Move,
  };
}

function weaponLine(
  character: Character,
  t: ReturnType<typeof useT>['t'],
  tc: ReturnType<typeof useT>['tc'],
): string {
  const id = attackWeaponId(character);
  const weapon = id ? getItem(id) : null;
  if (weapon?.kind !== 'weapon') return t('combat.bar.bareHands');
  return t('combat.bar.attack', {
    weapon: tc('items', weapon.id, 'name', weapon.name),
    dice: weaponDamageDice(weapon, !character.equipped.offHand),
    type: t(`combat.dmgOf.${weapon.damageType}`),
  });
}
