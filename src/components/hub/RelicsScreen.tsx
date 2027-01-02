import { useGameStore } from '../../stores/gameStore';
import { getClass } from '../../content/classes';
import { RELIC_KINDS, RELICS, type RelicKind } from '../../content/relics';
import { ItemIcon } from '../inventory/ItemIcon';
import { Rules } from '../loot/ItemWords';
import { useItemWords } from '../loot/useItemWords';
import { FAR_RIGHT } from '../delve/roomScene';
import { Button } from '../ui/Button';
import { OpenStage } from '../ui/OpenStage';
import { SceneActor } from '../ui/Scene';
import { useEscape } from '../ui/useEscape';
import { useT } from '../../i18n/useT';

/** The Reliquary: the 18 relics in their three kinds. One of each kind is worn. */
export function RelicsScreen({ onBack }: { onBack: () => void }) {
  const { t, tc } = useT();
  const { nameOf } = useItemWords();
  const owned = useGameStore((s) => s.ownedRelics);
  const worn = useGameStore((s) => s.equippedRelics);
  const equip = useGameStore((s) => s.equipRelic);
  const takeOff = useGameStore((s) => s.unequipRelic);
  const classId = useGameStore((s) => s.character?.classId);
  useEscape(onBack);

  return (
    <OpenStage
      className="open-level open-relics"
      scene="souls"
      look={FAR_RIGHT}
      cast={classId && <SceneActor id={`hero-${classId}`} label={tc('classes', classId, 'name', getClass(classId).name)} x={FAR_RIGHT} />}
      title={t('hub.relicsScreen.title')}
      kicker={t('hub.relicsScreen.found', { n: owned.length, total: RELICS.length })}
      caption={t('hub.relicsScreen.intro')}
      actions={<Button size="lg" onClick={onBack}>{t('hub.backWakeford')}</Button>}
    >
      <div className="relic-kinds">
        {(Object.keys(RELIC_KINDS) as RelicKind[]).map((kind) => (
          <section key={kind}>
            <h2 className="section-title">{t(`gear.kind.${kind}`)}</h2>
            <p className="card-note">{t(`gear.kindLine.${kind}`)}</p>
            {RELIC_KINDS[kind].map((id) => {
              const have = owned.includes(id), on = worn[kind] === id;
              return (
                <button key={id} type="button" className={`card ${on ? 'card-gold' : ''} ${have ? '' : 'card-off'}`} disabled={!have} aria-pressed={on} onClick={() => (on ? takeOff(kind) : equip(id))}>
                  <ItemIcon id={id} size={56} />
                  <span className="ware-words">
                    <span className="card-title">{nameOf(id)}</span>
                    {have ? <Rules id={id} /> : <span className="card-note">{t('hub.relicsScreen.unknown')}</span>}
                    {on && <b className="relic-on">{t('hub.relicsScreen.wearing')}</b>}
                  </span>
                </button>
              );
            })}
          </section>
        ))}
      </div>
    </OpenStage>
  );
}
