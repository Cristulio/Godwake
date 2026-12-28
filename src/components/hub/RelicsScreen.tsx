import { useState } from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { SceneActor } from '../ui/Scene';
import { Stage } from '../ui/Stage';
import { Tip } from '../ui/Tip';
import { useEscape } from '../ui/useEscape';
import { useGameStore } from '../../stores/gameStore';
import { LEGENDARIES, RELIC_SLOTS, RELIC_SLOT_META, relicsInSlot, getLegendary, canEquipLegendary, type RelicSlot } from '../../content/legendaries';
import { unlockedRelicSlots, relicSlotUnlockRenown } from '../../engine/progression/unlocks';
import { getClass } from '../../content/classes';
import { useT } from '../../i18n/useT';

/** The reliquary: nine places to bind a relic, each opening the ones that fit it. */
export function RelicsScreen({ onBack }: { onBack: () => void }) {
  const { t, tc } = useT();
  const owned = useGameStore((s) => s.ownedLegendaries);
  const equipped = useGameStore((s) => s.equippedRelics);
  const equipRelic = useGameStore((s) => s.equipRelic);
  const unequip = useGameStore((s) => s.unequipRelicSlot);
  const classId = useGameStore((s) => s.character?.classId);
  const renownSpent = useGameStore((s) => s.renownSpent);
  const [open, setOpen] = useState<RelicSlot | null>(null);
  const openSlots = unlockedRelicSlots(renownSpent);

  useEscape(() => (open ? setOpen(null) : onBack()));

  return (
    <Stage
      wide
      scene="souls"
      look={190}
      cast={classId && <SceneActor id={`hero-${classId}`} label={tc('classes', classId, 'name', getClass(classId).name)} x={182} y={196} />}
      title={t('hub.relicsScreen.title')}
      kicker={t('hub.relicsScreen.found', { n: owned.length, total: LEGENDARIES.length })}
      caption={t('hub.relicsScreen.intro')}
      actions={<Button onClick={onBack}>{t('hub.backWakeford')}</Button>}
    >
      <div className="shelf">
        {RELIC_SLOTS.map((slot, i) => {
          const name = tc('relicSlots', slot, 'name', RELIC_SLOT_META[slot].name);
          if (i >= openSlots) {
            return (
              <div key={slot} className="card card-off">
                <Icon name="locked" size={48} />
                <span className="flex flex-col gap-1">
                  <span className="card-title">{name}</span>
                  <span className="card-note">{t('hub.relicsScreen.wakesWhen', { n: relicSlotUnlockRenown(i) })}</span>
                </span>
              </div>
            );
          }
          const bound = equipped[slot] ? getLegendary(equipped[slot]) : undefined;
          const found = relicsInSlot(slot).filter((r) => owned.includes(r.id));
          return (
            <div key={slot} className={open === slot ? 'fork-open' : undefined}>
              <button type="button" className={`card ${bound ? 'card-gold' : ''}`} aria-expanded={open === slot} disabled={found.length === 0} onClick={() => setOpen(open === slot ? null : slot)}>
                <Icon name={slot} size={48} />
                <span className="flex flex-col gap-1 min-w-0">
                  <span className="card-title">{bound ? tc('legendaries', bound.id, 'name', bound.name) : name}</span>
                  <span className={bound ? 'card-text' : 'card-note'}>
                    {bound
                      ? tc('legendaries', bound.id, 'effect', bound.effect)
                      : found.length > 0
                        ? t('hub.relicsScreen.empty', { n: found.length })
                        : t('hub.relicsScreen.noGift')}
                  </span>
                </span>
              </button>
              {open === slot && (
                <div className="fork-more">
                  {found.map((r) => {
                    const on = bound?.id === r.id;
                    const fits = !classId || canEquipLegendary(r.id, classId);
                    return (
                      <Tip key={r.id} mode="wrap" className="contents" content={tc('legendaries', r.id, 'flavor', r.flavor)}>
                        <button
                          type="button"
                          className={`card ${on ? 'card-gold' : ''}`}
                          aria-pressed={on}
                          disabled={!fits}
                          onClick={() => (on ? unequip(slot) : equipRelic(r.id))}
                        >
                          <span className="flex flex-col gap-1 min-w-0">
                            <span className="card-title">{tc('legendaries', r.id, 'name', r.name)}</span>
                            <span className="card-text">{tc('legendaries', r.id, 'effect', r.effect)}</span>
                            {r.classGate && <span className="card-note">{t('hub.relicsScreen.onlyFor', { name: tc('classes', r.classGate, 'name', getClass(r.classGate).name) })}</span>}
                          </span>
                          <span className="card-side card-note">{on ? t('hub.relicsScreen.unbind') : fits ? t('hub.relicsScreen.bind') : ''}</span>
                        </button>
                      </Tip>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Stage>
  );
}
