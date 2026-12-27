import { useEffect } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';
import { QuirkCard } from '../ui/QuirkCard';
import { Scene } from '../ui/Scene';
import { StoryText } from '../ui/StoryText';
import { useTypewriter } from '../ui/useTypewriter';
import { playSfx } from '../../engine/audio';
import { useT } from '../../i18n/useT';

/** Skies the grove cycles through, one per death. */
const SKIES = 5;

export function ReincarnationReveal() {
  const { t } = useT();
  const character = useGameStore((s) => s.character);
  const deathCount = useGameStore((s) => s.deathCount);
  const finishDelve = useGameStore((s) => s.finishDelve);
  const speaking = useGameStore((s) => s.taunt !== null);
  const line = useTypewriter(speaking ? '' : t('scenes.reincarnation.headline'));

  useEffect(() => {
    playSfx('reincarnation_sting');
  }, []);

  if (!character) return null;

  return (
    <div className="story story-tall scene-enter" onClick={line.finish}>
      <Scene id={`rebirth-${deathCount % SKIES}`} />
      {/* The Voice gets the last word on the old life before the new one starts. */}
      {!speaking && (
        <div className="story-words">
          <p className="story-speaker">{t('scenes.reincarnation.life', { n: deathCount + 1 })}</p>
          <StoryText line={line} />
          {line.done && (
            <div className="flex flex-col gap-3 animate-fade-in">
              <p className="story-note">{t(character.quirks.length > 0 ? 'scenes.reincarnation.carries' : 'scenes.reincarnation.noQuirks')}</p>
              <div className="grid md:grid-cols-2 gap-3 text-left">
                {character.quirks.map((id) => (
                  <QuirkCard key={id} quirkId={id} />
                ))}
              </div>
              <Button variant="primary" size="lg" className="self-center mt-1" onClick={finishDelve}>
                {t('scenes.reincarnation.walkBack')}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
