import type { Monster, MonsterAction } from '../../schemas/monster';
import { getMonster } from '../../content/monsters';
import { abilityModifier, formatModifier, ABILITY_NAMES } from '../../types/abilities';
import { localizedDamageType } from '../inventory/itemDisplay';
import { Icon, hasIcon } from '../ui/Icon';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';
import { getLocalizedMonsterActionName } from '../../i18n';


const WEAPON_ICON: Record<string, string> = { bludgeoning: 'warhammer', piercing: 'dagger', slashing: 'longsword' };

function attackIcon({ name, damageType }: { name: string; damageType: string }): string {
  if (hasIcon(damageType)) return damageType;
  return /\b(bite|claws?|maw|talons?)\b/i.test(name) ? 'claws' : WEAPON_ICON[damageType];
}

export function MonsterEntry({ monster }: { monster: Monster }) {
  const { t, tc } = useT();
  const met = useGameStore((s) => s.monsterEncounters[monster.id] ?? 0);
  const slain = useGameStore((s) => s.monsterDefeats[monster.id] ?? 0);
  const killedYou = useGameStore((s) => s.monsterKilledBy[monster.id] ?? 0);
  const killingAbilities = useGameStore((s) => s.monsterKillingAbilities[monster.id]);
  const affinities = [
    ...(monster.vulnerabilities ?? []).map((d) => ({ d, key: 'vuln' })),
    ...(monster.resistances ?? []).map((d) => ({ d, key: 'resist' })),
    ...(monster.immunities ?? []).map((d) => ({ d, key: 'immune' })),
  ];

  function describe(a: MonsterAction): { icon: string; text: string } {
    const save = 'saveDC' in a ? t('screens.monsterDetail.save', { ability: t(`ui.level.ability.${a.saveAbility}`), dc: a.saveDC }) : '';
    const hurts = (text: string) =>
      (a.kind === 'paralyze' || a.kind === 'debuff') && a.damage && a.damageType
        ? `${text}. ${t('screens.monsterDetail.saveDamage', { damage: a.damage, type: localizedDamageType(a.damageType) })}`
        : text;
    switch (a.kind) {
      case 'attack':
        return {
          icon: attackIcon(a),
          text: t('screens.monsterDetail.attack', { bonus: formatModifier(a.attackBonus), damage: a.damage, type: localizedDamageType(a.damageType) }),
        };
      case 'paralyze':
        return { icon: 'paralyze', text: hurts(t('screens.monsterDetail.paralyze', { save, n: a.durationRounds })) };
      case 'debuff':
        return { icon: 'debuff', text: hurts(t('screens.monsterDetail.debuff', { save, n: a.durationRounds, condition: t(`combat.cond.name.${a.condition}`) })) };
      case 'summon': {
        const def = getMonster(a.summonDefId);
        return { icon: 'summon', text: t('screens.monsterDetail.summons', { n: a.count ?? 1, name: tc('monsters', def.id, 'name', def.name) }) };
      }
      case 'sustain':
        return {
          icon: a.heal ? 'heal' : 'ward',
          text: [a.heal && t('screens.monsterDetail.heals', { x: a.heal }), a.wardTempHp !== undefined && t('screens.monsterDetail.wards', { n: a.wardTempHp })].filter(Boolean).join(', '),
        };
      case 'multiattack':
        return { icon: 'multiattack', text: t('screens.monsterDetail.multi', { n: a.attacks }) };
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <span className="chip">
          <Icon name="hp" />
          {monster.maxHp}
        </span>
        <span className="chip">
          <Icon name="ac" />
          {monster.ac}
        </span>
        <span className="chip">{t('screens.monsterDetail.met', { n: met })}</span>
        <span className="chip">{t('screens.monsterDetail.slain', { n: slain })}</span>
        {killedYou > 0 && (
          <span className="chip text-[#ff9a86]">
            <Icon name="death" />
            {t('screens.monsterDetail.killedYou', { n: killedYou })}
          </span>
        )}
      </div>
      <div className="abilities">
        {ABILITY_NAMES.map((a) => (
          <span key={a}>
            <small>{t(`ui.level.ability.${a}`)}</small>
            <b>{formatModifier(abilityModifier(monster.abilityScores[a] ?? 10))}</b>
          </span>
        ))}
      </div>
      {affinities.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {affinities.map(({ d, key }) => (
            <span key={key + d} className={`chip affinity-${key}`}>
              {hasIcon(d) && <Icon name={d} />}
              {t(`screens.monsterDetail.${key}`, { d: localizedDamageType(d) })}
            </span>
          ))}
        </div>
      )}
      <h2 className="section-title">{t('screens.monsterDetail.actions')}</h2>
      {monster.actions.map((a, i) => {
        const { icon, text } = describe(a);
        const kills = killingAbilities?.[a.name] ?? 0;
        return (
          <div key={`${a.name}-${i}`} className="card">
            <Icon name={icon} size={48} />
            <span className="flex flex-col gap-1 min-w-0">
              <span className="card-title">{getLocalizedMonsterActionName(monster.id, a.name)}</span>
              <span className="card-text">{text}</span>
            </span>
            {kills > 0 && <span className="card-side card-note text-[#ff9a86]">{t('screens.monsterDetail.killedYou', { n: kills })}</span>}
          </div>
        );
      })}
      {monster.bossMechanic && (
        <div className="card">
          <Icon name="rage" size={48} />
          <span className="card-text">{t(`screens.monsterDetail.bossMechanic.${monster.bossMechanic}`)}</span>
        </div>
      )}
    </>
  );
}
