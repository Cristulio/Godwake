import { useEffect, useState } from 'react';
import { getClass } from '../../content/classes';
import { getMonster } from '../../content/monsters';
import { withResetActionEconomy, longRest } from '../../engine/character/actions';
import { buildPlayerCharacter, presetCreationInput } from '../../engine/character/defaultCharacter';
import { applyLevelUp } from '../../engine/character/leveling';
import { createCombat } from '../../engine/combat';
import { setActiveRoller } from '../../engine/dice';
import { useCombatAudio } from '../../hooks/useCombatAudio';
import { useT } from '../../i18n/useT';
import type { ClassId } from '../../schemas/ids';
import { useGameStore } from '../../stores/gameStore';
import { useMetaStore } from '../../stores/metaStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { COMBAT_INTRO_TUTORIAL_ID } from '../../content/tutorials';
import { leaveTrial } from '../../trial';
import type { Character } from '../../types/character';
import { press } from '../combat/ActionBar';
import { Button } from '../ui/Button';
import { SettingsButton } from '../ui/SettingsButton';
import { pageSize } from '../ui/pixels';
import { FightScreen } from './FightScreen';
import { FigureView } from './FigureView';
import { TakeOne } from './TakeOne';
import { heroOutfit } from './wardrobe';
import './fight.css';

const LEVEL = 3, GOLD = 60;
/** Rested heroes of level 3 beat the usual Karzok every time. This one lasts 8 to 11 rounds and wins about one in ten on Auto. */
const BOSS = { health: 64, strength: 1.5 };
const HEROES: ClassId[] = ['fighter', 'ranger', 'wizard'];
const FIGHTS = [
  { foes: ['goblin', 'skeleton', 'plaguebound-cur'], scene: 'combat' as const, title: 'fight.trial.first' },
  { foes: ['duergar-ilyich'], scene: 'boss' as const, title: 'fight.trial.second' },
];

function hero(classId: ClassId): Character {
  let c = buildPlayerCharacter(presetCreationInput(classId));
  while (c.level < LEVEL) c = applyLevelUp(c.level + 1 >= getClass(classId).subclassLevel ? { ...c, subclassId: getClass(classId).subclasses[0].id } : c);
  return longRest(c);
}

type Step = { at: 'who' } | { at: 'fight'; n: 0 | 1 } | { at: 'take' } | { at: 'end'; won: boolean };

/** One finished fight, as the whole game would be: choose who goes, fight, take one of three, meet Karzok. */
export function Trial() {
  const { t, tc } = useT();
  const [step, setStep] = useState<Step>({ at: 'who' });
  const character = useGameStore((s) => s.character), combat = useGameStore((s) => s.combat);
  const locale = useSettingsStore((s) => s.locale);
  useCombatAudio();
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  // Seen the lesson, and every speed is open.
  useEffect(() => { useMetaStore.getState().markTutorialSeen(COMBAT_INTRO_TUTORIAL_ID); useMetaStore.setState({ unlockedUpgrades: { 'wheel-quickened': 1, 'wheel-unbound': 1 } }); }, []);

  const [heroes] = useState(() => HEROES.map((id) => ({ id, body: hero(id) })));

  function begin(c: Character, n: 0 | 1) {
    const rested = withResetActionEconomy(longRest(c));
    const { foes, scene } = FIGHTS[n];
    const opened = createCombat({ roller: setActiveRoller(`trial-${Date.now()}`), character: rested, monsters: foes.map((id) => ({ def: getMonster(id), displayName: tc('monsters', id, 'name', getMonster(id).name) })), chapter: 1, isBoss: scene === 'boss' });
    const combatants = scene !== 'boss' ? opened.state.combatants : opened.state.combatants.map((q) => (q.kind === 'monster' ? { ...q, instance: { ...q.instance, hp: { max: BOSS.health, current: BOSS.health, temp: 0 }, damageMult: BOSS.strength } } : q));
    useGameStore.getState().setCharacter(opened.character);
    useGameStore.getState().setCombat({ ...opened.state, combatants });
    setStep({ at: 'fight', n });
  }
  function stop(next: Step) {
    useGameStore.getState().setCombat(null);
    setStep(next);
  }
  const choose = (i: number) => heroes[i] && press(() => begin(heroes[i].body, 0));
  useEffect(() => {
    if (step.at !== 'who') return;
    const down = (e: KeyboardEvent) => !document.querySelector('.modal') && choose(Number(e.key) - 1);
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  });

  let page;
  if (step.at === 'fight' && character && combat) {
    const { scene, title } = FIGHTS[step.n];
    page = (
      <FightScreen key={step.n} character={character} state={combat} scene={scene} chapter={1} roomTitle={t(title)} caption={t(`${title}Line`)} onAbandon={() => stop({ at: 'who' })}
        onCombatResolved={(outcome) => {
          if (outcome === 'defeat') return stop({ at: 'end', won: false });
          if (step.n === 1) return stop({ at: 'end', won: true });
          if (character.classId === 'fighter') return stop({ at: 'take' });
          begin(character, 1);
        }} />
    );
  } else if (step.at === 'take' && character) page = <TakeOne character={character} gold={GOLD} onTake={(c) => begin(c, 1)} onLeave={() => begin(character, 1)} />;
  else if (step.at === 'end') {
    page = (
      <div className="take">
        <header>
          <h1>{t(step.won ? 'fight.trial.won' : 'fight.trial.lost')}</h1>
          <p>{t('fight.trial.ask')}</p>
        </header>
        <div className="flex gap-3">
          <Button variant="primary" size="lg" onClick={() => setStep({ at: 'who' })}>{t('fight.trial.again')}</Button>
          <Button size="lg" onClick={leaveTrial}>{t('fight.trial.leave')}</Button>
        </div>
      </div>
    );
  } else {
    page = (
      <div className="take">
        <header>
          <h1>{t('fight.trial.who')}</h1>
          <p>{t('fight.trial.whoLine')}</p>
        </header>
        <div className="take-cards">
          {heroes.map(({ id, body }, i) => (
            <button key={id} type="button" className="take-card" onClick={() => choose(i)}>
              <kbd>{i + 1}</kbd>
              <FigureView outfit={heroOutfit(body)!} width={124} height={pageSize().height < 780 ? 92 : 124} gain={id === 'wizard' ? 2.3 : 1.6} />
              <span className="take-words">
                <b>{tc('classes', id, 'name', getClass(id).name)}</b>
                <span>{t(`fight.trial.${id}`)}</span>
              </span>
            </button>
          ))}
        </div>
        <Button size="lg" onClick={leaveTrial}>{t('fight.trial.leave')}</Button>
        <p className="take-credit">{t('fight.trial.credit')}</p>
      </div>
    );
  }
  return (
    <div className="app">
      {page}
      <SettingsButton />
    </div>
  );
}
