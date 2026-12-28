import { useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { SceneActor } from '../ui/Scene';
import { Stage } from '../ui/Stage';
import { useEscape } from '../ui/useEscape';
import { CastSprite } from '../combat/CastSprite';
import { useGameStore } from '../../stores/gameStore';
import { getRace } from '../../content/races';
import { getClass } from '../../content/classes';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import type { ClassId } from '../../schemas/ids';
import { ABILITY_NAMES, abilityModifier, formatModifier } from '../../types/abilities';
import { isClassUnlocked, classUnlockRenown, relativeClassOrder, STARTER_CLASSES } from '../../engine/progression/unlocks';
import { useT } from '../../i18n/useT';

/** Who you'll be next: the first hero of a new game, a change of body between runs, or the start of a New Game+ run. */
export function CharacterCreationScreen() {
  const { t, tc } = useT();
  const commit = useGameStore((s) => s.commitCharacterCreation);
  const selectCharacter = useGameStore((s) => s.selectCharacter);
  const selectCharacterAndDescend = useGameStore((s) => s.selectCharacterAndDescend);
  const goToTitle = useGameStore((s) => s.goToTitle);
  const goToHub = useGameStore((s) => s.goToHub);
  const goToAscensionSelect = useGameStore((s) => s.goToAscensionSelect);
  const newGamePlusFlow = useGameStore((s) => s.newGamePlusFlow);
  const existing = useGameStore((s) => s.character);
  const renownSpent = useGameStore((s) => s.renownSpent);
  const originClass = useGameStore((s) => s.originClass);
  // The unlock ladder is relative to the first hero this save ever had.
  const origin = originClass ?? existing?.classId ?? 'fighter';

  const order = useMemo(() => relativeClassOrder(origin).filter((id) => getClass(id).preset), [origin]);
  const isOpen = (id: ClassId) => (existing ? id === existing.classId || isClassUnlocked(id, renownSpent, origin) : STARTER_CLASSES.includes(id));
  const open = order.filter(isOpen);
  const sealed = order.filter((id) => !isOpen(id));
  const [picked, setPicked] = useState<ClassId>(existing?.classId ?? open[0]);
  const nextIn = sealed.length > 0 ? classUnlockRenown(sealed[0], existing ? origin : picked) - renownSpent : 0;

  const cls = getClass(picked);
  const preset = cls.preset!;
  const race = getRace(preset.recommendedRaceId);
  const heroName = tc('classes', picked, 'characterName', preset.characterName);
  const className = (id: ClassId) => tc('classes', id, 'name', getClass(id).name);
  const back = newGamePlusFlow ? goToAscensionSelect : existing ? goToHub : goToTitle;
  useEscape(back);

  function confirm() {
    if (newGamePlusFlow) selectCharacterAndDescend(picked);
    else if (existing) selectCharacter(picked);
    else commit(presetCreationInput(picked));
  }

  return (
    <Stage
      wide
      scene="souls"
      look={190}
      cast={<SceneActor key={picked} id={`hero-${picked}`} label={className(picked)} x={182} y={196} className="scene-enter" />}
      title={t('screens.charCreation.heading')}
      caption={tc('classes', picked, 'flavorBlurb', preset.flavorBlurb)}
      actions={
        <>
          <Button onClick={back}>{t('ui.common.back')}</Button>
          <Button variant="primary" size="lg" onClick={confirm}>
            {t(newGamePlusFlow ? 'screens.charCreation.descendAs' : existing ? 'screens.charCreation.becomeAs' : 'screens.charCreation.beginAs', { name: heroName })}
          </Button>
        </>
      }
    >
      <div className="heroes">
        {open.map((id) => (
          <button key={id} type="button" className="hero-tile" aria-pressed={id === picked} onClick={() => setPicked(id)}>
            <CastSprite id={`hero-${id}`} label="" fit={[112, 112]} zoom={2} />
            <b>{className(id)}</b>
          </button>
        ))}
        {sealed.map((id, i) => (
          <div key={id} className="hero-tile hero-sealed" role="img" aria-label={i === 0 ? className(id) : t('screens.charCreation.sealed')}>
            <CastSprite id={`hero-${id}`} label="" fit={[112, 112]} zoom={2} />
            {i === 0 && <b>{className(id)}</b>}
          </div>
        ))}
      </div>
      {sealed.length > 0 && (
        <p className="card-note flex items-center gap-2">
          <Icon name="renown" />
          {t(nextIn > 1 ? 'screens.charCreation.nextAt' : 'screens.charCreation.nextFirst', { name: className(sealed[0]), n: nextIn })}
        </p>
      )}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="section-title">{heroName}</h2>
          <p className="card-note">{t('screens.charCreation.who', { race: tc('races', race.id, 'name', race.name), cls: className(picked) })}</p>
        </div>
        <p className="card-text">{t(`screens.charCreation.how.${picked}`)}</p>
        <div className="abilities">
          {ABILITY_NAMES.map((a) => (
            <span key={a}>
              <small>{t(`ui.level.ability.${a}`)}</small>
              <b>{formatModifier(abilityModifier(preset.abilityScores[a] + (race.abilityScoreBonuses[a] ?? 0)))}</b>
            </span>
          ))}
        </div>
        <p className="card-text">{t('screens.charCreation.kitLine', { kit: t(`screens.charCreation.kit.${picked}`) })}</p>
      </section>
    </Stage>
  );
}
