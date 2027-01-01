import { sneakAngle } from '../../engine/combat/sneakAttack';
import { type ReactNode } from 'react';
import type { Character, SpellSlotLevel } from '../../types/character';
import { formatModifier } from '../../types/abilities';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import type { CombatState } from '../../types/combat';
import type { ConditionName } from '../../types/conditions';
import { computeAC, critRange, characterHasMechanic } from '../../engine/character/derived';
import { effectiveAC, AC_SOFTCAP } from '../../engine/character/effectiveAC';
import { casterSpellSlots, rogueCunningActionMax } from '../../engine/character/actions';
import {
  martialFlavor,
  martialPointsLeft,
  martialPoolMax,
} from '../../engine/combat/martialResource';
import { turnsUntilCunningRegen } from '../../engine/combat/cunningAction';
import { spellAttackBonus, spellSaveDC } from '../../engine/combat/spells';
import { monkKiMax } from '../../engine/combat/monk';
import { bardInspirationMax, bardInspirationLeft, bardInspirationDieSize } from '../../engine/combat/bard';
import { getBlessing } from '../../content/blessings';
import { bossIntelBuffFor } from '../../content/bossIntel';
import { baneQuirkCount } from '../../engine/character/quirks';
import {
  BLESSING_GOD_GLYPH,
  type BlessingModifiers,
} from '../../schemas/blessing';
import { ItemIcon } from '../inventory/ItemIcon';
import { powersWorn } from '../loot/powersWorn';
import { PlayerPortrait } from './PlayerPortrait';
import { SlotPips } from './SlotPips';
import { t } from '../../i18n';
import { useT } from '../../i18n/useT';

const UNCANNY_DODGE_LEVEL = 5;

interface CombatHUDProps {
  character: Character;
  state: CombatState;
  onToggleShieldAutoFire?: () => void;
}

// A status pip's hover/tap tooltip should say what the condition DOES to the
// hero, not just its name — the player-facing effect, verified against the
// condition handlers (playerConditions.ts / holdPerson.ts). The `default`
// covers 'weakened' and any future ConditionName.
function conditionEffect(name: ConditionName): string {
  switch (name) {
    case 'paralyzed':
    case 'frightened':
    case 'poisoned':
    case 'blinded':
    case 'restrained':
    case 'weakened':
      return t(`combat.cond.effect.${name}`);
    default:
      return t('combat.cond.effect.default');
  }
}

/**
 * Resolve a blessing's run-scaling levers into the concrete totals for THIS
 * run, so the HUD shows "+4 temp HP" instead of the "+2 per soul-mark" formula.
 * Mirrors how createCombat/derived fold these same fields (N × bane count, N ×
 * delve level). Returns null for blessings with no run-scaling lever — their
 * `effect` line already reads as a fixed number.
 */
export function resolveBlessingRunValue(
  modifiers: BlessingModifiers,
  character: Character,
): string | null {
  const banes = baneQuirkCount(character);
  const s = banes === 1 ? '' : t('combat.hud.soulMarkPlural');
  const parts: string[] = [];
  const tempHpPerBane = modifiers.tempHpPerBaneQuirk ?? 0;
  if (tempHpPerBane > 0) {
    parts.push(t('combat.hud.tempHpBane', { n: tempHpPerBane * banes, banes, s }));
  }
  const tempHpPerLevel = modifiers.tempHpPerDelveLevel ?? 0;
  if (tempHpPerLevel > 0) {
    parts.push(t('combat.hud.tempHpLevel', { n: tempHpPerLevel * character.level, level: character.level }));
  }
  const acPerBane = modifiers.acBonusPerBaneQuirk ?? 0;
  if (acPerBane > 0) {
    parts.push(t('combat.hud.acBane', { n: acPerBane * banes, banes, s }));
  }
  return parts.length > 0 ? parts.join(', ') : null;
}

function HpBar({
  current,
  max,
  temp,
}: {
  current: number;
  max: number;
  temp: number;
}) {
  const healthPct = max > 0 ? current / max : 0;
  const bloodied = healthPct <= 0.25;
  const hurt = healthPct <= 0.5;
  // Temp HP extends the visible pool so it reads as a real (gold) overshield
  // sitting past full health rather than overwriting it.
  const denom = max + temp;
  const fillW = denom > 0 ? (current / denom) * 100 : 0;
  const tempW = denom > 0 ? (temp / denom) * 100 : 0;
  const fillClass = bloodied
    ? 'from-[var(--color-accent-blood)] to-[var(--color-accent-deep-blood)]'
    : hurt
      ? 'from-[var(--color-accent-torch)] to-[var(--color-accent-amber)]'
      : 'from-[var(--color-dmg-heal)] to-[#3f9e30]';
  return (
    <div
      aria-hidden="true"
      className="hud-hp"
    >
      <div
        className={`absolute inset-y-0 left-0 bg-gradient-to-r ${fillClass} transition-[width] duration-500 ease-out ${bloodied ? 'animate-bloodied-throb' : ''}`}
        style={{ width: `${fillW}%` }}
      />
      {temp > 0 && (
        <div
          className="absolute inset-y-0 bg-[var(--color-accent-gold)]/75 border-l border-[var(--color-bg-base)] transition-[left,width] duration-500 ease-out"
          style={{ left: `${fillW}%`, width: `${tempW}%` }}
        />
      )}
    </div>
  );
}

export const CONDITION_ICON: Partial<Record<ConditionName, string>> = {
  paralyzed: 'paralyze',
  blinded: 'blind',
  poisoned: 'poison',
  frightened: 'taunt',
  restrained: 'restrain',
  weakened: 'debuff',
};

/** One resource or state: a picture, its name, and how much is left. The note explains it. */
function Row({ icon, name, note, tone, children }: { icon: string; name: string; note: ReactNode; tone?: 'on' | 'off' | 'blood'; children?: ReactNode }) {
  return (
    <Tip
      className={`hud-row ${tone ? `hud-row-${tone}` : ''}`}
      content={
        <>
          <b className="tip-title">{name}</b>
          <span>{note}</span>
        </>
      }
    >
      <Icon name={icon} />
      <span className="hud-label">{name}</span>
      {children}
    </Tip>
  );
}

export function CombatHUD({ character, state, onToggleShieldAutoFire }: CombatHUDProps) {
  const { tc } = useT();
  const { classId, resources } = character;
  const ac = computeAC(character);
  const critBand = critRange(character);
  const isRogue = classId === 'rogue';

  const martial = martialFlavor(character);
  const slotsMax = casterSpellSlots(character) ?? {};
  const slotLevels = (Object.keys(slotsMax).map(Number) as SpellSlotLevel[]).filter((l) => (slotsMax[l] ?? 0) > 0);
  const casts = characterHasMechanic(character, 'spellcasting');
  const knowsShield = resources.knownSpells?.includes('shield') === true;
  const shieldAuto = resources.shieldAutoFire !== false;
  const buffs = [
    resources.mageArmorActive && 'mageArmor',
    resources.shieldActive && 'shield',
    resources.mistyStepActive && 'mistyStep',
  ].filter((b): b is 'mageArmor' | 'shield' | 'mistyStep' => Boolean(b));

  const rageRounds = resources.rageRoundsRemaining ?? 0;
  const quarry = state.combatants.find(
    (c) => c.kind === 'monster' && c.id === state.huntersMarkTargetId && c.instance.hp.current > 0,
  );
  const quarryName = quarry?.kind === 'monster' ? quarry.instance.displayName : null;

  const cunningMissing =
    isRogue && state.status === 'active' && (resources.cunningActionUsesRemaining ?? 0) < rogueCunningActionMax(character);
  const cunningIn = turnsUntilCunningRegen(state.round);
  const sneakUsed = state.sneakAttackUsedThisTurn === true;
  const weaponId = character.equipped.mainHand?.itemId;
  const angle = sneakUsed
    ? null
    : (state.combatants
        .flatMap((c) => (c.kind === 'monster' && c.instance.hp.current > 0 ? [sneakAngle(character, state, c, weaponId)] : []))
        .find(Boolean) ?? null);
  const dodge = isRogue ? (character.level >= UNCANNY_DODGE_LEVEL ? 'ud' : 'nimble') : null;
  const dodgeReady = !character.actionEconomy.reactionUsed;

  const blessings = character.blessings.flatMap((id) => {
    try {
      return [getBlessing(id)];
    } catch {
      return [];
    }
  });

  // The edge readied before a boss shows only while that boss is on the field.
  const bossEdge = (() => {
    for (const c of state.combatants) {
      if (c.kind !== 'monster') continue;
      const tier = character.bossIntel?.[c.instance.defId];
      const buff = tier && bossIntelBuffFor(c.instance.defId, tier, character);
      if (!buff) continue;
      const live =
        (buff.firstStrikeAdvantage && character.nextAttackAdvantage === true) ||
        (buff.bracedSave && character.nextSaveAdvantage === true);
      return { buff, bossName: c.instance.displayName, live };
    }
    return null;
  })();

  const { hp } = character;
  const powers = powersWorn(character);
  return (
    <div className="combat-hud" aria-label={t('combat.hud.label')}>
      <div className="flex items-center gap-3 w-full">
        <div className="hud-face">
          <PlayerPortrait classId={classId} face={50} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <span className={`hud-name ${character.name.length > 14 ? 'hud-name-long' : ''}`}>{character.name}</span>
            <Tip className="whitespace-nowrap" content={ac > AC_SOFTCAP ? t('combat.hud.acTitleSeam', { eff: effectiveAC(ac) }) : t('combat.hud.acTitle')}>
              <span className="text-[var(--color-text-secondary)]">{t('combat.hud.ac')} </span>
              <b className="text-xl">{ac}</b>
            </Tip>
          </div>
          <Tip className="block" content={hp.temp > 0 ? t('combat.hud.hpTitleTemp', { n: hp.temp }) : t('combat.hud.hpTitle')}>
            <HpBar current={hp.current} max={hp.max} temp={hp.temp} />
            <span className="hud-hp-text">
              {t('combat.hud.hp')} {hp.current}/{hp.max}
              {hp.temp > 0 && <span className="ml-1 text-[var(--color-accent-gold)]">+{hp.temp}</span>}
            </span>
          </Tip>
        </div>
      </div>

      {character.conditions.map((c, i) => (
        <Row key={`${c.name}-${i}`} icon={CONDITION_ICON[c.name] ?? 'debuff'} name={t(`combat.cond.name.${c.name}`)} note={conditionEffect(c.name)} tone="blood" />
      ))}

      {bossEdge && (
        <Row
          icon="intel"
          name={t(`combat.edge.${bossEdge.buff.tier}`)}
          note={t('combat.hud.bossEdgeTitle', { desc: t(`combat.edge.${bossEdge.buff.tier === 'battle-plan' ? 'both' : bossEdge.buff.bracedSave ? 'save' : 'strike'}`), boss: bossEdge.bossName })}
          tone={bossEdge.live ? 'on' : 'off'}
        >
          <b>{bossEdge.live ? t('combat.hud.set') : t('combat.hud.spent')}</b>
        </Row>
      )}

      {rageRounds > 0 && (
        <Row icon="rage" name={t('combat.hud.rage')} note={t('combat.hud.ragingTitleMany')} tone="blood">
          <b>{t('combat.hud.furyPill', { n: rageRounds })}</b>
        </Row>
      )}
      {character.recklessActive === true && (
        <Row icon="taunt" name={t('combat.hud.reckless')} note={t('combat.hud.recklessTitle')} tone="blood" />
      )}

      {martial && (
        <Row
          icon="surge"
          name={martial.pool}
          note={t('combat.hud.poolReady', { offense: martial.offense, defense: martial.defense, disrupt: martial.disrupt })}
        >
          <SlotPips left={martialPointsLeft(character)} max={martialPoolMax(character)} />
        </Row>
      )}

      {monkKiMax(character) > 0 && (
        <Row icon="fists" name={t('combat.hud.ki')} note={t('combat.hud.kiReady')}>
          <b>
            {resources.kiPointsRemaining ?? 0}/{monkKiMax(character)}
          </b>
        </Row>
      )}

      {bardInspirationMax(character) > 0 && (
        <Row icon="song" name={t('combat.hud.songWell', { die: bardInspirationDieSize(character) })} note={t('combat.hud.songWellReady')}>
          <SlotPips left={bardInspirationLeft(character)} max={bardInspirationMax(character)} />
        </Row>
      )}

      {classId === 'ranger' && characterHasMechanic(character, 'hunters-mark') && (
        <Row
          icon="hunters-mark"
          name={t('combat.hud.quarry')}
          note={quarryName ? t('combat.hud.quarryTitle', { name: quarryName }) : t('combat.hud.quarryNoneTitle')}
          tone={quarryName ? 'on' : 'off'}
        >
          <b className="truncate">{quarryName ?? t('combat.hud.unmarked')}</b>
        </Row>
      )}

      {isRogue && (
        <Row
          icon="dagger"
          name={t('combat.hud.sneak')}
          note={t(sneakUsed ? 'combat.hud.sneakUsedTitle' : angle ? `combat.hud.sneakWhy.${angle}` : 'combat.hud.sneakNeedTitle')}
          tone={angle ? 'on' : 'off'}
        >
          <b>{t(angle ? 'combat.hud.sneakArmed' : sneakUsed ? 'combat.hud.sneakSpent' : 'combat.hud.sneakIdle')}</b>
        </Row>
      )}
      {dodge && (
        <Row
          icon="dodge"
          name={t(`combat.hud.${dodge}Ready`)}
          note={t(dodgeReady ? `combat.hud.${dodge}ReadyTitle` : `combat.hud.${dodge}UsedTitle`)}
          tone={dodgeReady ? 'on' : 'off'}
        >
          <b>{dodgeReady ? t('combat.hud.set') : t(`combat.hud.${dodge}Used`)}</b>
        </Row>
      )}
      {cunningMissing && (
        <Row
          icon="cunning"
          name={t('combat.hud.cunningBack')}
          note={t(cunningIn === 1 ? 'combat.hud.cunningRegenOne' : 'combat.hud.cunningRegenMany', { n: cunningIn })}
          tone="off"
        >
          <b>{t('combat.hud.cunningRegenPill', { n: cunningIn })}</b>
        </Row>
      )}

      {critBand.length > 1 && (
        <Row icon="precision" name={t('combat.hud.crit')} note={t('combat.hud.critTitle', { range: `${critBand[0]}-20` })} tone="on">
          <b>{t('combat.hud.critPill', { range: `${critBand[0]}-20` })}</b>
        </Row>
      )}

      {casts && slotLevels.length > 0 && (
        <div className="hud-slots">
          <Icon name="spells" />
          {slotLevels.map((lvl) => {
            const left = resources.spellSlots?.[lvl] ?? 0;
            const max = slotsMax[lvl] ?? 0;
            return (
              <Tip
                key={lvl}
                className="hud-slot"
                label={t('combat.hud.slot', { lvl })}
                content={
                  <>
                    <b className="tip-title">{t('combat.hud.slot', { lvl })}</b>
                    <span>{t('combat.hud.slotAvailable', { lvl, n: left, max })}</span>
                  </>
                }
              >
                <span className="hud-label">{lvl}</span>
                <SlotPips left={left} max={max} />
              </Tip>
            );
          })}
        </div>
      )}
      {casts && slotLevels.length > 0 && (
        <Row icon="spellpower" name={t('combat.hud.cast')} note={`${t('combat.hud.spellDcTitle')} ${t('combat.hud.spellAtkTitle')}`}>
          <b>
            {t('combat.hud.dc')} {spellSaveDC(character)}, {formatModifier(spellAttackBonus(character))} {t('combat.hud.atk')}
          </b>
        </Row>
      )}
      {knowsShield && (
        <Tip
          mode="wrap"
          className="hud-row"
          content={shieldAuto ? t('combat.hud.shieldOnTitle') : t('combat.hud.shieldOffTitle')}
        >
          <button type="button" className="hud-toggle" aria-pressed={shieldAuto} onClick={onToggleShieldAutoFire} disabled={!onToggleShieldAutoFire}>
            <Icon name="shield" />
            {t('combat.hud.shield')} <b>{shieldAuto ? t('combat.hud.shieldAuto') : t('combat.hud.shieldOff')}</b>
          </button>
        </Tip>
      )}
      {buffs.map((b) => (
        <Row key={b} icon={b === 'mistyStep' ? 'misty-step' : 'ward'} name={t(`combat.hud.${b}Name`)} note={t(`combat.hud.${b}Desc`)} tone="on" />
      ))}

      {powers.length > 0 && (
        <div className="hud-blessings">
          {powers.map(({ id, picture, name, rules }) => (
            <Tip
              key={id}
              className={state.powerEvent?.itemId === id ? 'hud-power-on' : ''}
              label={name}
              content={
                <>
                  <b className="tip-title">{name}</b>
                  {rules.map((rule) => <span key={rule}>{rule}</span>)}
                </>
              }
            >
              <ItemIcon id={picture} size={34} />
            </Tip>
          ))}
        </div>
      )}

      {blessings.length > 0 && (
        <div className="hud-blessings">
          <span className="hud-label">{t('combat.hud.blessings')}</span>
          {blessings.map((b) => {
            const name = tc('blessings', b.id, 'name', b.name);
            const effect = tc('blessings', b.id, 'effect', b.effect);
            const now = resolveBlessingRunValue(b.modifiers, character);
            return (
              <Tip
                key={b.id}
                className="hud-blessing"
                label={`${name}: ${now ?? effect}`}
                content={
                  <>
                    <b className="tip-title">{name}</b>
                    {now && <b className="tip-now">{t('combat.hud.thisRun', { value: now })}</b>}
                    <span>{effect}</span>
                  </>
                }
              >
                <span aria-hidden="true">{BLESSING_GOD_GLYPH[b.god]}</span>
              </Tip>
            );
          })}
        </div>
      )}
    </div>
  );
}
