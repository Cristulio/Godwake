import { useEffect, useState } from 'react';
import { getClass } from '../../content/classes';
import { NAMED_GEAR } from '../../content/items/named';
import { getMonster } from '../../content/monsters';
import { useCombatAudio } from '../../hooks/useCombatAudio';
import { useT } from '../../i18n/useT';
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
import { Gear } from './Gear';
import { Loot } from './Loot';
import { FIGHTS, HEROES, openTrialFight, trialHero, type TrialFight } from './trialFights';
import { heroOutfit } from './wardrobe';
import './fight.css';

const GOLD = 60;
/** The items made so far are all for the fighter. */
const NOTHING: typeof NAMED_GEAR[number][] = [];

type Step = { at: 'who' } | { at: 'fight'; n: TrialFight } | { at: 'take' } | { at: 'gear'; fresh: string } | { at: 'end'; won: boolean };

/** One finished fight, as the whole game would be: choose who goes, fight, take one of three, meet Karzok. */
export function Trial() {
  const { t, tc } = useT();
  const [step, setStep] = useState<Step>({ at: 'who' });
  /** Only the fight against many, to see how it looks. */
  const [many, setMany] = useState(false);
  const [lit, setLit] = useState<string | null>(null);
  const character = useGameStore((s) => s.character), combat = useGameStore((s) => s.combat);
  const locale = useSettingsStore((s) => s.locale);
  useCombatAudio();
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  // Seen the lesson, and every speed is open.
  useEffect(() => { useMetaStore.getState().markTutorialSeen(COMBAT_INTRO_TUTORIAL_ID); useMetaStore.setState({ unlockedUpgrades: { 'wheel-quickened': 1, 'wheel-unbound': 1 } }); }, []);

  const [heroes] = useState(() => HEROES.map((id) => ({ id, body: trialHero(id) })));

  function begin(c: Character, n: TrialFight) {
    const opened = openTrialFight(c, n, `trial-${Date.now()}`, (id) => tc('monsters', id, 'name', getMonster(id).name));
    useGameStore.getState().setCharacter(opened.character);
    useGameStore.getState().setCombat(opened.state);
    setStep({ at: 'fight', n });
  }
  function stop(next: Step) {
    useGameStore.getState().setCombat(null);
    setStep(next);
  }
  const choose = (i: number) => heroes[i] && press(() => begin(heroes[i].body, many ? 2 : 0));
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
          if (step.n > 0) return stop({ at: 'end', won: true });
          stop({ at: 'take' });
        }} />
    );
  } else if (step.at === 'take' && character) page = <Loot character={character} items={character.classId === 'fighter' ? NAMED_GEAR : NOTHING} gold={GOLD} note={t('fight.trial.onlyGold')} onTake={(c, fresh) => { useGameStore.getState().setCharacter(c); setStep({ at: 'gear', fresh }); }} onLeave={() => begin(character, 1)} />;
  else if (step.at === 'gear' && character) page = <Gear character={character} fresh={step.fresh} onChange={(c) => useGameStore.getState().setCharacter(c)} onNext={() => begin(character, 1)} />;
  else if (step.at === 'end') {
    page = (
      <div className="take trial-end">
        <header>
          <h1>{t(step.won ? 'fight.trial.won' : 'fight.trial.lost')}</h1>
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
          <p>{t(many ? 'fight.trial.manyLine' : 'fight.trial.whoLine')}</p>
        </header>
        <div className="take-cards">
          {heroes.map(({ id, body }, i) => (
            <button key={id} type="button" className="take-card" onClick={() => choose(i)} onPointerEnter={() => setLit(id)} onPointerLeave={() => setLit(null)} onFocus={() => setLit(id)} onBlur={() => setLit(null)}>
              <kbd>{i + 1}</kbd>
              <FigureView outfit={heroOutfit(body)!} width={124} height={Math.min(134, Math.floor((pageSize().height - 372) / 3))} lit={lit === id} />
              <span className="take-words">
                <b>{tc('classes', id, 'name', getClass(id).name)}</b>
                <span>{t(`fight.trial.${id}`)}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <Button size="lg" aria-pressed={many} variant={many ? 'primary' : 'secondary'} onClick={() => setMany(!many)}>{t('fight.trial.many')}</Button>
          <Button size="lg" onClick={leaveTrial}>{t('fight.trial.leave')}</Button>
        </div>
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
