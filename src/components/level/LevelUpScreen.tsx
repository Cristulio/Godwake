import { useEffect, useState } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { SceneActor } from '../ui/Scene';
import { Stage } from '../ui/Stage';
import { playSfx } from '../../engine/audio';
import { currentRoom } from '../../engine/delve';
import { getClass } from '../../content/classes';
import { hpGainForLevelUp, availableWizardSpellsForLearn, wizardSpellLearnTierForLevel, asiPlanCost, ASI_POINT_BUDGET, ABILITY_SCORE_CAP } from '../../engine/character/leveling';
import { effectiveAbilityScores } from '../../engine/character/derived';
import { combatLean } from '../../engine/character/combatLean';
import { ABILITY_NAMES, abilityModifier, formatModifier, type AbilityName } from '../../types/abilities';
import type { Character } from '../../types/character';
import { roomScene, sceneSpot } from '../delve/roomScene';
import { localizedDamageType } from '../inventory/itemDisplay';
import { archetypeAccent, Numbers } from './archetypes';
import { useT } from '../../i18n/useT';

type AsiPlan = Partial<Record<AbilityName, number>>;

/** What a path only gives at a later level. */
const LATER = /^Level \d+/;

export function LevelUpScreen() {
  const character = useGameStore((s) => s.character);
  // Several levels can be owed at once: each gets its own fresh page.
  return character ? <LevelUp key={character.level} character={character} /> : null;
}

function LevelUp({ character: c }: { character: Character }) {
  const { t, tc } = useT();
  const applyPendingLevelUp = useGameStore((s) => s.applyPendingLevelUp);
  const delve = useGameStore((s) => s.delve);
  const [plan, setPlan] = useState<AsiPlan>({});
  const [spellId, setSpellId] = useState<string | null>(null);
  const [pathId, setPathId] = useState<string | null>(null);

  useEffect(() => {
    playSfx('level_up_sting');
  }, []);

  const level = c.level + 1;
  const cls = getClass(c.classId);
  // With a single path on offer it's taken without asking, so its first features show too.
  const subclassId = c.subclassId ?? (level >= cls.subclassLevel && cls.subclasses.length === 1 ? cls.subclasses[0].id : null);
  const subclass = cls.subclasses.find((s) => s.id === subclassId);
  const gained = [
    ...(cls.featuresByLevel[level] ?? []).map((f) => ({ f, key: `${cls.id}.${f.id}` })),
    ...(subclass?.featuresByLevel[level] ?? []).map((f) => ({ f, key: `${cls.id}.${subclassId}.${f.id}` })),
  ];
  const isAsi = gained.some(({ f }) => f.mechanicKey === 'asi');
  // The spell and score choices have their own sections below.
  const features = gained.filter(({ f }) => f.mechanicKey !== 'asi' && !f.id.startsWith('learn-'));

  const scores = effectiveAbilityScores(c);
  const left = ASI_POINT_BUDGET - asiPlanCost(scores, plan);
  const spellTier = c.classId === 'wizard' ? wizardSpellLearnTierForLevel(level) : null;
  const spells = spellTier === null ? [] : availableWizardSpellsForLearn(c, spellTier);
  const paths = level >= cls.subclassLevel && !c.subclassId && cls.subclasses.length > 1 ? cls.subclasses : [];
  const mixedPaths = new Set(paths.map((s) => combatLean({ classId: cls.id, subclassId: s.id }))).size > 1;

  const todo =
    paths.length > 0 && !pathId
      ? t('ui.level.pickPath')
      : isAsi && left > 0
        ? t(left === 1 ? 'ui.level.placePoint' : 'ui.level.placePoints', { n: left })
        : spells.length > 0 && !spellId
          ? t('ui.level.pickSpell')
          : null;

  const raised = (ab: AbilityName, by: number): AsiPlan => ({ ...plan, [ab]: (plan[ab] ?? 0) + by });
  const canRaise = (ab: AbilityName) => (plan[ab] ?? 0) < 2 && scores[ab] + (plan[ab] ?? 0) < ABILITY_SCORE_CAP && asiPlanCost(scores, raised(ab, 1)) <= ASI_POINT_BUDGET;

  function confirm() {
    const overrides: Partial<Character> = {};
    if (pathId) overrides.subclassId = pathId;
    if (isAsi) {
      const gains = { ...c.runAsiGains };
      for (const ab of ABILITY_NAMES) if (plan[ab]) gains[ab] = (gains[ab] ?? 0) + plan[ab];
      overrides.runAsiGains = gains;
    }
    if (spellId) overrides.resources = { ...c.resources, knownSpells: [...(c.resources.knownSpells ?? []), spellId] };
    applyPendingLevelUp(Object.keys(overrides).length > 0 ? overrides : undefined);
  }

  const scene = roomScene((delve && currentRoom(delve)) ?? undefined);
  const spot = sceneSpot(scene);
  const gain = hpGainForLevelUp(c);
  return (
    <Stage
      wide
      scene={scene}
      look={spot.x + (spot.flip ? -10 : 10)}
      cast={<SceneActor id={`hero-${c.classId}`} label={tc('classes', cls.id, 'name', cls.name)} x={spot.x} y={spot.y} flip={spot.flip} className="level-glow" />}
      title={t('ui.level.title', { n: level })}
      kicker={c.name}
      bar={
        <Tip className="chip" content={t('ui.map.hpTitle')}>
          <Icon name="hp" />
          {c.hp.max} → {c.hp.max + gain}
        </Tip>
      }
      actions={
        <Button variant="primary" size="lg" onClick={confirm} disabled={todo !== null}>
          {todo ?? t('ui.common.continue')}
        </Button>
      }
    >
      {paths.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="section-title">{t('ui.level.pathTitle')}</h2>
          <p className="card-note">{t(mixedPaths ? 'ui.level.pathMixed' : 'ui.level.pathHint')}</p>
          <div className="paths">
            {paths.map((sub) => {
              const key = `${cls.id}.${sub.id}`;
              const color = archetypeAccent(sub.bottomLine.archetype);
              const on = pathId === sub.id;
              return (
                <Tip key={sub.id} mode="wrap" className="contents" content={tc('classes', key, 'description', sub.description)}>
                  <button type="button" className="card card-pick" aria-pressed={on} onClick={() => setPathId(sub.id)}>
                    <span className="card-title">{tc('classes', key, 'name', sub.name)}</span>
                    <span className="path-tag" style={{ color }}>{tc('classes', key, 'archetype', sub.bottomLine.archetype)}</span>
                    {sub.bottomLine.levers.map((lever, i) => (
                      <span key={i} className={`card-text ${LATER.test(lever) ? 'path-later' : ''}`}>
                        <Numbers text={tc('classes', key, `lever${i}`, lever)} color={color} />
                      </span>
                    ))}
                  </button>
                </Tip>
              );
            })}
          </div>
        </section>
      )}

      {isAsi && (
        <section className="flex flex-col gap-2.5">
          <h2 className="section-title">{t('ui.level.asiTitle')}</h2>
          <p className="card-note">{t('ui.level.asiHint')}</p>
          <div className="shelf">
            {ABILITY_NAMES.map((ab) => {
              const planned = plan[ab] ?? 0;
              const next = scores[ab] + planned;
              const mod = abilityModifier(next);
              const better = mod > abilityModifier(scores[ab]);
              const name = t(`ui.level.ability.${ab}`);
              return (
                <div key={ab} role="group" aria-label={name} className={`card items-center ${planned ? 'card-gold' : ''}`}>
                  <div className="flex-1">
                    <div className="card-title">{name}</div>
                    <div className="card-text tabular-nums">
                      {planned ? `${scores[ab]} → ${next}` : next}
                      <span className={better ? 'quirk-boon font-bold' : 'text-[var(--color-text-secondary)]'}> ({formatModifier(mod)})</span>
                    </div>
                  </div>
                  <Button size="sm" aria-label={t('ui.level.lower', { name })} onClick={() => setPlan(raised(ab, -1))} disabled={planned === 0}>
                    −
                  </Button>
                  <Button size="sm" variant="primary" aria-label={t('ui.level.raise', { name })} onClick={() => setPlan(raised(ab, 1))} disabled={!canRaise(ab)}>
                    +
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {spells.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="section-title">{t('ui.level.spellTitle', { n: spellTier! })}</h2>
          <div className="shelf">
            {spells.map((sp) => (
              <button key={sp.id} type="button" className="card card-pick" aria-pressed={spellId === sp.id} onClick={() => setSpellId(sp.id)}>
                <Icon name={sp.damageType ?? 'spells'} size={48} />
                <span className="flex flex-col gap-1">
                  <span className="card-title">{tc('spells', sp.id, 'name', sp.name)}</span>
                  <span className="card-note">
                    {t(sp.target === 'area' ? 'ui.combat.hitsAll' : sp.target === 'single' ? 'ui.combat.hitsOne' : 'ui.combat.selfOnly')}
                    {sp.damageType && `, ${localizedDamageType(sp.damageType)}`}
                  </span>
                  <span className="card-text">{tc('spells', sp.id, 'description', sp.description)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2.5">
        <h2 className="section-title">{t('ui.level.newFeatures')}</h2>
        <div className="card items-center">
          <Icon name="hp" size={48} />
          <div className="card-title">{t('ui.level.hpGain', { n: gain })}</div>
        </div>
        {features.map(({ f, key }) => (
          <div key={f.id} className="card">
            <Icon name="level" size={48} />
            <div>
              <div className="card-title">{tc('classes', key, 'name', f.name)}</div>
              <p className="card-text">{tc('classes', key, 'description', f.description)}</p>
            </div>
          </div>
        ))}
      </section>
    </Stage>
  );
}
