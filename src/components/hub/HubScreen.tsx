import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Scene, SceneActor } from '../ui/Scene';
import { Likeness } from '../fight/Likeness';
import { sceneSpot } from '../delve/roomScene';
import { useGameStore } from '../../stores/gameStore';
import { useMetaStore } from '../../stores/metaStore';
import { getRace } from '../../content/races';
import { getClass } from '../../content/classes';
import { RELICS } from '../../content/relics';
import { playMusic, stopMusic } from '../../engine/audio';
import { RelicsScreen } from './RelicsScreen';
import { QuirkRow } from '../ui/QuirkBadge';
import { isFeatureUnlocked } from '../../engine/progression/unlocks';
import { loadDelveFactory } from '../../engine/delve/loadDelveFactory';
import { runAchievementCheck } from '../../engine/achievements/check';
import { useT } from '../../i18n/useT';

interface Place {
  id: 'cells' | 'inn' | 'tower' | 'reliquary' | 'grove';
  icon: string;
  /** Percent of the painting: left, top, width, height. */
  box: [number, number, number, number];
  note: string;
  locked?: boolean;
  go: () => void;
}

export function HubScreen() {
  const { t, tc } = useT();
  const character = useGameStore((s) => s.character);
  const goToTitle = useGameStore((s) => s.goToTitle);
  const startDelve = useGameStore((s) => s.startDelve);
  const goToDruidGrove = useGameStore((s) => s.goToDruidGrove);
  const goToCharacterSelect = useGameStore((s) => s.goToCharacterSelect);
  const goToInventory = useGameStore((s) => s.goToInventory);
  const goToCodex = useGameStore((s) => s.goToCodex);
  const hasReincarnated = useGameStore((s) => s.hasReincarnated);
  const druidGroveUnlocked = useGameStore((s) => s.druidGroveUnlocked);
  const selectedAscension = useGameStore((s) => s.selectedAscension);
  const ascensionUnlocked = useGameStore((s) => s.ascensionUnlocked);
  const newGamePlusActive = useGameStore((s) => s.newGamePlusActive);
  const ownedRelics = useGameStore((s) => s.ownedRelics);
  const delveCount = useGameStore((s) => s.delveCount);
  const deathCount = useGameStore((s) => s.deathCount);
  const chaptersCleared = useGameStore((s) => s.chaptersCleared);
  const renownSpent = useGameStore((s) => s.renownSpent);
  const meta = { delveCount, chaptersCleared, renownSpent, druidGroveUnlocked, hasReincarnated };
  const [relicsOpen, setRelicsOpen] = useState(false);

  useEffect(() => {
    playMusic('hub_theme');
    // Coming home is the catch-all moment for deeds the last run earned.
    runAchievementCheck();
    return () => {
      stopMusic();
    };
  }, []);

  if (!character) {
    return (
      <div className="p-8 flex flex-col items-start gap-4">
        {t('hub.noCharacter')}
        <Button onClick={goToTitle}>{t('hub.backTitle')}</Button>
      </div>
    );
  }

  async function descend() {
    // The factory pulls the whole bestiary, so it loads on demand; null means the
    // chunk failed and a recovery reload is already on its way.
    const createGodwakeDelve = await loadDelveFactory();
    if (!createGodwakeDelve) return;
    startDelve(createGodwakeDelve({ ascension: selectedAscension, elitesEnabled: true, fullChain: newGamePlusActive, firstLife: !hasReincarnated }));
  }

  // Before the first death there is no town: this only shows if they reload
  // during the first run and lose it.
  if (!hasReincarnated) {
    return (
      <div className="story">
        <Scene id="intro-4" />
        <div className="story-words">
          <h1 className="story-title">{t('hub.firstLife.wake', { name: character.name })}</h1>
          <p className="story-text">{t('hub.firstLife.body')}</p>
          <div className="story-nav">
            <Button variant="ghost" onClick={goToTitle}>
              {t('hub.backTitle')}
            </Button>
            <Button variant="primary" size="lg" onClick={descend}>
              {t('hub.descend')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (relicsOpen) return <RelicsScreen onBack={() => setRelicsOpen(false)} />;

  const groveOpen = isFeatureUnlocked('grove', meta);
  const relicsAwake = ownedRelics.length > 0 || isFeatureUnlocked('relics', meta);
  const race = getRace(character.raceId);
  const cls = getClass(character.classId);
  const setAscension = useMetaStore.getState().setSelectedAscension;

  const places: Place[] = [
    { id: 'cells', icon: 'descend', box: [4, 40, 15, 36], note: t('hub.place.cellsNote'), go: descend },
    { id: 'inn', icon: 'souls', box: [20.5, 31, 17, 38], note: t('hub.place.innNote'), go: goToCharacterSelect },
    { id: 'tower', icon: 'codex', box: [39.5, 6, 10, 60], note: t('hub.place.towerNote'), go: goToCodex },
    {
      id: 'reliquary',
      icon: 'relics',
      box: [51.5, 33, 11.5, 33],
      note: relicsAwake ? t('hub.place.reliquaryNote', { n: ownedRelics.length, total: RELICS.length }) : t('hub.place.reliquaryLocked'),
      locked: !relicsAwake,
      go: () => setRelicsOpen(true),
    },
    {
      id: 'grove',
      icon: 'grove',
      box: [63, 12, 16, 54],
      note: groveOpen ? t('hub.place.groveNote', { n: character.renown }) : t('hub.place.groveLocked'),
      locked: !groveOpen,
      go: goToDruidGrove,
    },
  ];

  return (
    <div className="hub scene-enter">
      <div className="hub-view">
        <Scene id="hub" focus={0.2}>
          <SceneActor id={`hero-${character.classId}`} label={tc('classes', cls.id, 'name', cls.name)} {...sceneSpot('hub')} />
          {places.map((p) => (
            <button
              key={p.id}
              type="button"
              className="place"
              style={{ left: `${p.box[0]}%`, top: `${p.box[1]}%`, width: `${p.box[2]}%`, height: `${p.box[3]}%` }}
              disabled={p.locked}
              onClick={p.go}
            >
              <span className="place-sign">
                <b>{t(`hub.place.${p.id}`)}</b>
                <small>{p.note}</small>
              </span>
            </button>
          ))}
        </Scene>
        <div className="split-title">
          <h1>Wakeford</h1>
          <p className="split-kicker">{t('hub.livesLived', { n: deathCount + 1 })}</p>
        </div>
      </div>

      <div className="hub-deck">
        <div className="hub-hero">
          <Likeness id={`hero-${character.classId}`} label="" face={92} className="hub-face" />
          <div className="min-w-0">
            <h2 className="card-title">{character.name}</h2>
            <p className="card-note">
              {t('hub.who', { n: character.level, race: tc('races', race.id, 'name', race.name), cls: tc('classes', cls.id, 'name', cls.name) })}
            </p>
            <QuirkRow quirkIds={character.quirks} />
          </div>
        </div>
        <nav className="hub-list">
          {places.slice(1).map((p) => (
            <button key={p.id} type="button" className="card" disabled={p.locked} onClick={p.go}>
              <Icon name={p.locked ? 'locked' : p.icon} size={48} />
              <span className="flex flex-col">
                <span className="card-title">{t(`hub.place.${p.id}`)}</span>
                <span className="card-note">{p.note}</span>
              </span>
            </button>
          ))}
        </nav>
        <div className="hub-tools">
          <Button variant="ghost" onClick={goToTitle}>
            {t('hub.backTitle')}
          </Button>
          <Button icon="pack" onClick={goToInventory}>
            {t('gear.title')}
          </Button>
        </div>
        <div className="hub-go">
          {ascensionUnlocked > 0 && (
            <div className="hub-ascension">
              <button type="button" aria-label={t('hub.ascensionDown')} disabled={selectedAscension <= 0} onClick={() => setAscension(selectedAscension - 1)}>
                −
              </button>
              <span>{t('screens.ascension.label', { n: selectedAscension })}</span>
              <button
                type="button"
                aria-label={t('hub.ascensionUp')}
                disabled={selectedAscension >= ascensionUnlocked}
                onClick={() => setAscension(selectedAscension + 1)}
              >
                +
              </button>
            </div>
          )}
          <Button variant="primary" size="lg" icon="descend" onClick={descend}>
            {t('hub.descend')}
          </Button>
        </div>
      </div>
    </div>
  );
}
