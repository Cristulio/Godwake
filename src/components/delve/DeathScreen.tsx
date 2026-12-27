import type { Postmortem } from '../../types/postmortem';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Scene, SceneActor } from '../ui/Scene';
import { useGameStore } from '../../stores/gameStore';
import { localizedDamageType } from '../inventory/itemDisplay';
import { getLocalizedMonsterActionName } from '../../i18n';
import { useT } from '../../i18n/useT';

interface DeathScreenProps {
  postmortem: Postmortem;
  onWake: () => void;
  /** Settles the death first (see DelveScreen), so the detour can't strand a failed run. */
  onViewBestiary: () => void;
}

/** What killed you, what you still had, and what you kept. */
export function DeathScreen({ postmortem: p, onWake, onViewBestiary }: DeathScreenProps) {
  const { t } = useT();
  const kept = useGameStore((s) => s.delve?.renownSettledBreakdown?.total ?? 0);
  const blow = p.attackName
    ? t(p.damageDealt ? 'ui.death.blow' : 'ui.death.blowPlain', { attack: p.killerDefId ? getLocalizedMonsterActionName(p.killerDefId, p.attackName) : p.attackName, n: p.damageDealt ?? 0, type: p.damageType ? localizedDamageType(p.damageType) : '' })
    : t('ui.death.unseen');
  return (
    <div className="story death">
      <Scene id="fallen" look={286}>{p.killerDefId && <SceneActor id={p.killerDefId} label={p.killerName} x={286} y={188} />}</Scene>
      <div className="story-words">
        <h1 className="story-title">{t('ui.death.title', { name: p.killerName })}</h1>
        <p className="story-text">
          {blow}
          {p.crit && ` ${t('ui.death.crit')}`}
        </p>
        {p.failedSave && (
          <p className="story-note">
            {t('ui.death.save', {
              ability: t(`ui.level.ability.${p.failedSave.ability}`),
              source: p.failedSave.sourceName,
              rolled: p.failedSave.rolled + p.failedSave.mod,
              dc: p.failedSave.dc,
            })}
          </p>
        )}
        {p.unspent.length > 0 && (
          <p className="story-note">
            {t('ui.death.unspent', { list: p.unspent.map(({ id, n }) => (n > 1 ? `${t(`ui.death.left.${id}`)} ×${n}` : t(`ui.death.left.${id}`))).join(', ') })}
          </p>
        )}
        {kept > 0 && (
          <p className="story-note flex items-center gap-2">
            <Icon name="renown" />
            {t('ui.death.kept', { n: kept })}
          </p>
        )}
        <div className="story-nav">
          {p.killerDefId && (
            <Button icon="codex" onClick={onViewBestiary}>
              {t('ui.death.bestiary')}
            </Button>
          )}
          <Button variant="primary" size="lg" onClick={onWake}>
            {t('ui.death.wake')}
          </Button>
        </div>
      </div>
    </div>
  );
}
