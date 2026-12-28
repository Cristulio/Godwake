import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { playSfx } from '../../engine/audio';
import { attackWeaponId, weaponDamageDice } from '../../engine/combat/attack/playerAttack';
import type { BardSongId, Character } from '../../types/character';
import type { CombatState } from '../../types/combat';
import { canCallFavour, isPlayerTurn } from '../../engine/combat';
import { maxAttacksPerAction } from '../../engine/combat/attack/playerAttack';
import { characterHasMechanic, isFullCaster, isWildShaped } from '../../engine/character/derived';
import { isRageUnlimited, rageRoundsFor } from '../../engine/character/actions';
import { rageBrokenByArmor } from '../../engine/character/equip';
import {
  martialFlavor,
  martialPointsLeft,
  martialOffenseDamage,
  martialOffenseAttackBonus,
  martialDefenseReduction,
  martialOffenseCost,
  martialDisruptCost,
  MARTIAL_DEFENSE_COST,
} from '../../engine/combat/martialResource';
import { getItem } from '../../content/items';
import { canGuard } from '../../engine/combat/guard';
import { stunningStrikeKiCost, monkKitActive, ELEMENTAL_BURST_KI_COST } from '../../engine/combat/monk';
import { bardActiveSongs, bardInspirationLeft, bardKnownSongs } from '../../engine/combat/bard';
import { isPaladin, layOnHandsLeft, paladinHasSmiteSlot } from '../../engine/combat/paladin';
import { canCastSpell } from '../../engine/combat/spells';
import { useT } from '../../i18n/useT';

type Cost = 'action' | 'bonus' | 'free';

interface Move {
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

interface ActionBarProps {
  character: Character;
  state: CombatState;
  onAttack: () => void;
  /** Pointing at Attack: who would take it, when there's no doubt. */
  onAimAttack: (on: boolean, byKey?: boolean) => void;
  /** The enemy panel is already telling what the attack would do. */
  aiming: boolean;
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
  onEndTurn: () => void;
}

export function ActionBar({
  character,
  state,
  onAttack,
  onAimAttack,
  aiming,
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
  onEndTurn,
}: ActionBarProps) {
  const { t, tc } = useT();
  const playersTurn = isPlayerTurn(state);
  const active = state.status === 'active';
  // Cunning Action: Quick Strike queues a second swing the player can fire even
  // after the Action is spent.
  const hasBonusAttack = character.bonusAttackAvailable === true;
  // Monk: a queued Flurry of Blows lets the monk keep striking after the Attack
  // action is spent.
  const hasFlurryStrike = (character.flurryStrikesRemaining ?? 0) > 0;
  const canAttack =
    playersTurn &&
    active &&
    (!character.actionEconomy.actionUsed || hasBonusAttack || hasFlurryStrike);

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
  const martialPoints = martialPointsLeft(character);
  const offenseCost = martialOffenseCost(character);
  const disruptCost = martialDisruptCost(character);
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
    martialPoints >= offenseCost &&
    !character.actionEconomy.actionUsed;
  const canMartialDefense =
    playersTurn &&
    active &&
    hasMartialDefense &&
    !martialSpent &&
    martialBonusFree &&
    martialPoints >= MARTIAL_DEFENSE_COST &&
    !midMultiattack;
  const canMartialDisrupt =
    playersTurn &&
    active &&
    hasMartialDisrupt &&
    !martialSpent &&
    !disruptArmed &&
    martialPoints >= disruptCost &&
    !character.actionEconomy.actionUsed;

  const cunningRemaining = character.resources.cunningActionUsesRemaining ?? 0;
  const canCunningAction =
    playersTurn &&
    active &&
    isRogue &&
    cunningRemaining > 0 &&
    !character.actionEconomy.bonusActionUsed;

  // Barbarian Rage (bonus action) — a rationed charge now: disabled while raging,
  // while the bonus is spent, and when no charges remain (until a rest refills).
  const rageRounds = character.resources.rageRoundsRemaining ?? 0;
  const raging = rageRounds > 0;
  const rageUnlimited = isRageUnlimited(character);
  const rageCharges = character.resources.rageChargesRemaining ?? 0;
  const hasRageCharge = rageUnlimited || rageCharges > 0;
  // Heavy plate smothers the fury — Rage can't take hold while it's worn.
  const rageBlockedByArmor = rageBrokenByArmor(character);
  const canRage =
    playersTurn &&
    active &&
    isBarbarian &&
    !raging &&
    !rageBlockedByArmor &&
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
  // spends; Stunning Strike is a free stance armed before the swing. All gate on
  // a Ki point in the well AND the kit being live — bare hands or a themed monk
  // weapon. With an ordinary weapon in hand the buttons stay visible but dark,
  // so the cost of the held steel is legible at a glance.
  const ki = character.resources.kiPointsRemaining ?? 0;
  const monkKitOn = isMonk && monkKitActive(character);
  const kitDarkTitle = isMonk && !monkKitOn ? t('combat.bar.kitDark') : null;
  const hasFlurry = isMonk && characterHasMechanic(character, 'flurry-of-blows');
  const flurryQueued = hasFlurryStrike;
  const canFlurry =
    playersTurn &&
    active &&
    hasFlurry &&
    monkKitOn &&
    ki > 0 &&
    !flurryQueued &&
    !character.actionEconomy.bonusActionUsed &&
    !midMultiattack;
  const hasPatientDefense = isMonk && characterHasMechanic(character, 'patient-defense');
  const patientActive = character.patientDefenseActive === true;
  const canPatientDefense =
    playersTurn &&
    active &&
    hasPatientDefense &&
    monkKitOn &&
    ki > 0 &&
    !patientActive &&
    !character.actionEconomy.bonusActionUsed &&
    !midMultiattack;
  const hasStunningStrike = isMonk && characterHasMechanic(character, 'stunning-strike');
  const stunningArmed = character.stunningStrikeActive === true;
  const canStunningStrike =
    playersTurn &&
    active &&
    hasStunningStrike &&
    monkKitOn &&
    ki >= stunningStrikeKiCost(character) &&
    !stunningArmed &&
    !character.actionEconomy.actionUsed;
  const hasElementalBurst = isMonk && characterHasMechanic(character, 'elemental-burst');
  const canElementalBurst =
    playersTurn &&
    active &&
    hasElementalBurst &&
    monkKitOn &&
    ki >= ELEMENTAL_BURST_KI_COST &&
    !character.actionEconomy.bonusActionUsed &&
    !midMultiattack;

  // Bard Battle Songs: one is always playing — the whole known book renders as
  // buttons, the playing tune lit, the rest a switch away (bonus action + one
  // inspiration die).
  const isBard = character.classId === 'bard';
  const songBook = isBard ? bardKnownSongs(character) : [];
  const activeSongs = bardActiveSongs(character);
  const inspirationDice = bardInspirationLeft(character);
  const canSwitchSong =
    playersTurn &&
    active &&
    inspirationDice > 0 &&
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
    !character.actionEconomy.bonusActionUsed &&
    !midMultiattack;

  // Paladin Divine Smite: a free declaration that arms the next weapon hit to
  // spend the cheapest slot for radiant damage. One at a time — disabled while
  // already armed, out of slots, or the Attack action is spent.
  const hasDivineSmite = isPal && characterHasMechanic(character, 'divine-smite');
  const smiteArmed = character.smiteArmed === true;
  const canDivineSmite =
    playersTurn &&
    active &&
    hasDivineSmite &&
    !smiteArmed &&
    paladinHasSmiteSlot(character) &&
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
    knownSpells.some((id) => canCastSpell(character, id).ok);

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
    return item.actionCost === 'bonus'
      ? !character.actionEconomy.bonusActionUsed
      : !character.actionEconomy.actionUsed;
  });
  const canUseItem = playersTurn && active && hasUsableConsumable && !midMultiattack;

  const canEndTurn = playersTurn && active && !midMultiattack;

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
      cost: martialLeverCostsBonus ? 'bonus' : 'free', price: `${offenseCost} ${pool}`,
      on: offenseUp, can: canMartialOffense, run: onMartialOffense,
      tip: isFighter
        ? t('combat.bar.offenseFighter', { hit: martialOffenseAttackBonus(character), dmg: martialOffenseDamage(character) })
        : t(isBarbarian ? 'combat.bar.offenseCleave' : 'combat.bar.offenseOther', { dmg: martialOffenseDamage(character) }),
    });
  }
  if (martial && hasMartialDefense) {
    moves.push({
      id: 'defense', icon: 'brace', label: martial.defense, cost: martialLeverCostsBonus ? 'bonus' : 'free',
      price: `${MARTIAL_DEFENSE_COST} ${pool}`, can: canMartialDefense, run: onMartialDefense,
      tip: t('combat.bar.defense', { reduction: martialDefenseReduction(character) }),
    });
  }
  if (martial && hasMartialDisrupt) {
    moves.push({
      id: 'disrupt', icon: 'disrupt', label: martial.disrupt, cost: 'free', price: `${disruptCost} ${pool}`,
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
      tip: rageBlockedByArmor
        ? t('combat.bar.rageArmor')
        : !raging && !hasRageCharge
          ? t('combat.bar.rageEmpty')
          : t('combat.bar.rage', { rounds: rageRoundsFor(character) }),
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
      id: 'flurry', icon: 'flurry', label: t('combat.move.flurry'), cost: 'bonus', price: '1 Ki', on: flurryQueued,
      can: canFlurry, run: onFlurry, tip: kitDarkTitle ?? t('combat.bar.flurry'), tutorial: 'abilities',
    });
  }
  if (hasPatientDefense) {
    moves.push({
      id: 'patient', icon: 'patient', label: t('combat.move.patientDefense'), cost: 'bonus', price: '1 Ki', on: patientActive,
      can: canPatientDefense, run: onPatientDefense, tip: kitDarkTitle ?? t('combat.bar.patientDefense'),
    });
  }
  if (hasStunningStrike) {
    moves.push({
      id: 'stunning', icon: 'stunning-strike', label: t('combat.move.stunningStrike'), cost: 'free',
      price: `${stunningStrikeKiCost(character)} Ki`, on: stunningArmed, can: canStunningStrike, run: onStunningStrike,
      tip: kitDarkTitle ?? t('combat.bar.stunningStrike'),
    });
  }
  if (hasElementalBurst) {
    moves.push({
      id: 'burst', icon: 'elemental-burst', label: t('combat.move.elementalBurst'), cost: 'bonus',
      price: `${ELEMENTAL_BURST_KI_COST} Ki`, can: canElementalBurst, run: onElementalBurst,
      tip: kitDarkTitle ?? t('combat.bar.elementalBurst'),
    });
  }
  songBook.forEach((songId, i) => {
    const playing = activeSongs.includes(songId);
    moves.push({
      id: songId, icon: 'song', label: t(`combat.songs.${songId}.short`), cost: 'bonus', price: t('combat.move.inspiration'),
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
      id: 'smite', icon: 'divine-smite', label: t('combat.move.divineSmite'), cost: 'free', price: t('combat.move.slot'),
      on: smiteArmed, can: canDivineSmite, run: onDivineSmite, tip: t('combat.bar.divineSmite'),
    });
  }
  if (isCasterClass && characterHasMechanic(character, 'spellcasting')) {
    moves.push({
      id: 'spells', icon: 'spells', label: t('combat.move.spells'), cost: 'action', left: totalSlots,
      can: canSpells, run: onSpells, tip: t('combat.bar.spells'), tutorial: 'spells',
    });
  }

  return (
    <div className="actions">
      <div className="move-lead">
        <span className="contents" onPointerEnter={(e) => e.pointerType !== 'touch' && onAimAttack(true)} onPointerLeave={() => onAimAttack(false)} onFocus={(e) => e.target.matches(':focus-visible') && onAimAttack(true, true)} onBlur={() => onAimAttack(false)}>
          <Tip mode="wrap" content={!aiming && <MoveNote label={attackLabel} cost="action" text={weaponLine(character, t, tc)} />}>
            <button type="button" data-tutorial="attack" className="move move-attack" disabled={!canAttack} onClick={() => press(onAttack)}>
              <Icon name="attack" size={48} />
              <span>{attackLabel}</span>
              {swingsLeft !== undefined && <b className="move-left">{swingsLeft}</b>}
            </button>
          </Tip>
        </span>
        <Tip
          mode="wrap"
          content={
            <MoveNote label={t('combat.move.guard')} cost="action" text={t('combat.bar.guard')} />
          }
        >
          <button
            type="button"
            data-tutorial="guard"
            className={`move ${character.guarding ? 'move-on' : ''}`}
            disabled={!playersTurn || !canGuard(state, character)}
            aria-pressed={character.guarding === true}
            onClick={() => press(onGuard)}
          >
            <Icon name="shield" />
            <span>{t('combat.move.guard')}</span>
          </button>
        </Tip>
      </div>
      <div className="move-grid">
        {moves.map((m) => (
          <Tip key={m.id} mode="wrap" content={<MoveNote label={m.label} cost={m.cost} price={m.price} text={m.tip} />}>
            <button
              type="button"
              data-tutorial={m.tutorial}
              className={`move move-${m.cost} ${m.on ? 'move-on' : ''}`}
              disabled={!m.can}
              aria-pressed={m.on}
              onClick={() => press(m.run)}
            >
              <Icon name={m.icon} />
              <span>
                {m.label}
                <small>{[t(`combat.cost.${m.cost}`), m.price].filter(Boolean).join(' · ')}</small>
              </span>
              {m.left !== undefined && <b className="move-left">{m.left}</b>}
            </button>
          </Tip>
        ))}
      </div>
      <div className={`move-foot ${favours > 0 ? 'move-foot-3' : ''}`}>
        {favours > 0 && (
          <button type="button" className="move" disabled={!canCallFavour(state, character)} onClick={() => press(onFavour)}>
            <Icon name="favour" />
            <span>{t('combat.move.favour')}</span>
            <b className="move-left">{favours}</b>
          </button>
        )}
        <button type="button" className="move" disabled={!canUseItem} onClick={() => press(onUseItem)}>
          <Icon name="use-item" />
          <span>{t('combat.move.item')}</span>
          {consumableCount > 0 && <b className="move-left">{consumableCount}</b>}
        </button>
        <button type="button" className={`move ${canEndTurn && moves.every((m) => !m.can) && !canAttack ? 'move-next' : ''}`} disabled={!canEndTurn} onClick={() => press(onEndTurn)}>
          <Icon name="end-turn" />
          <span>{t('combat.move.endTurn')}</span>
        </button>
      </div>
    </div>
  );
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

function press(run: () => void) {
  playSfx('ui_click');
  run();
}

function MoveNote({ label, cost, price, text }: { label: string; cost: Cost; price?: string; text: string }) {
  const { t } = useT();
  return (
    <>
      <b className="tip-title">{label}</b>
      <span className={`tip-cost tip-cost-${cost}`}>
        {[t(`combat.costLong.${cost}`), price].filter(Boolean).join(' · ')}
      </span>
      <span>{text}</span>
    </>
  );
}
