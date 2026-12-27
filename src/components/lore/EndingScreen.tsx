import { useEffect, useState } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { useDelveStore } from '../../stores/delveStore';
import { TOTAL_CHAPTERS } from '../../engine/delve/constants';
import { Button } from '../ui/Button';
import { Scene } from '../ui/Scene';
import { StoryText } from '../ui/StoryText';
import { useTypewriter } from '../ui/useTypewriter';
import { playMusic, stopMusic } from '../../engine/audio';
import { useT } from '../../i18n/useT';

interface Page {
  scene: string;
  key: string;
}

const pages = (scene: string, name: string, count: number): Page[] =>
  Array.from({ length: count }, (_, i) => ({ scene, key: `scenes.ending.${name}${i}` }));

const PIT = [...pages('end-pit', 'pit', 3), ...pages('end-road', 'road', 2)];
const THRONE = pages('end-throne', 'throne', 3);
const FINALES = {
  ascend: pages('end-ascend', 'ascend', 2),
  mortal: pages('end-mortal', 'mortal', 2),
};

/** The x between the throne and the angel, so a phone frames both. */
const THRONE_AND_ANGEL = 268;

export function EndingScreen() {
  const { t } = useT();
  const finishDelve = useGameStore((s) => s.finishDelve);
  const goToTitle = useGameStore((s) => s.goToTitle);
  // The run is still held as 'completed' here, so its own length says which ending this is.
  const [throne] = useState(() => (useDelveStore.getState().delve?.chapterCount ?? TOTAL_CHAPTERS) >= TOTAL_CHAPTERS);
  const [chosen, setChosen] = useState<keyof typeof FINALES | null>(null);
  const [idx, setIdx] = useState(0);
  const story = chosen ? FINALES[chosen] : throne ? THRONE : PIT;
  const page = story[idx];
  const line = useTypewriter(t(page.key));
  const last = idx === story.length - 1;
  const choosing = throne && !chosen && last;

  // Walking away is the one place where the score's theme comes home. Taking the seat starts the wheel again.
  const music = chosen === 'mortal' ? 'ending_theme' : chosen === 'ascend' ? 'title_theme' : 'victory_theme';
  useEffect(() => {
    playMusic(music);
    return () => {
      stopMusic();
    };
  }, [music]);

  function choose(id: keyof typeof FINALES) {
    setChosen(id);
    setIdx(0);
  }

  function advance() {
    if (!line.done) line.finish();
    else if (!last) setIdx(idx + 1);
  }

  return (
    <div className="story story-ending select-none" onClick={advance}>
      <div key={page.scene} className="absolute inset-0 scene-enter">
        <Scene id={page.scene} look={page.scene === 'end-throne' ? THRONE_AND_ANGEL : undefined} />
      </div>
      <div className="story-words">
        {idx === 0 && !chosen && <p className="story-speaker">{t(throne ? 'scenes.ending.throneTitle' : 'scenes.ending.pitTitle')}</p>}
        <StoryText line={line} />
        <div className="story-nav" onClick={(e) => e.stopPropagation()}>
          {choosing && line.done ? (
            <>
              <Button variant="danger" size="lg" onClick={() => choose('ascend')}>
                {t('scenes.ending.sit')}
              </Button>
              <Button variant="primary" size="lg" onClick={() => choose('mortal')}>
                {t('scenes.ending.walkAway')}
              </Button>
            </>
          ) : last && line.done ? (
            <div className="flex flex-col items-center gap-3 animate-fade-in">
              <p className="story-note">{t(throne ? 'scenes.ending.motto' : 'scenes.ending.newGamePlus')}</p>
              <Button
                variant="primary"
                size="lg"
                onClick={() => {
                  // Completion and renown were banked at the win; this settles the soul and leaves.
                  finishDelve();
                  goToTitle();
                }}
              >
                {t('scenes.ending.finish')}
              </Button>
            </div>
          ) : (
            <Button variant="primary" onClick={advance}>
              {t('screens.intro.next')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
