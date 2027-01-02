import { useState } from 'react';
import { Button } from '../ui/Button';
import { Scene } from '../ui/Scene';
import { StoryText } from '../ui/StoryText';
import { useEscape } from '../ui/useEscape';
import { useTypewriter } from '../ui/useTypewriter';
import { useT } from '../../i18n/useT';

const SCENE_COUNT = 8;
/** The scenes the man with the unblinking eyes speaks himself. */
const VOICE_SCENES = new Set([3, 5]);

export function IntroScreen({ onComplete }: { onComplete: () => void }) {
  const { t } = useT();
  const [idx, setIdx] = useState(0);
  const line = useTypewriter(t(`screens.intro.s${idx}`));

  function advance() {
    if (!line.done) return line.finish();
    if (idx === SCENE_COUNT - 1) return onComplete();
    setIdx(idx + 1);
  }

  useEscape(onComplete);

  return (
    <div className="story story-told cursor-pointer select-none" onClick={advance}>
      <div key={idx} className="absolute inset-0 scene-enter">
        <Scene id={`intro-${idx}`} />
      </div>
      <div className="story-words">
        {VOICE_SCENES.has(idx) && <p className="story-speaker">{t('screens.intro.voiceSpeaker')}</p>}
        <StoryText line={line} />
        <div className="story-nav" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" onClick={onComplete}>
            {t('screens.intro.skip')}
          </Button>
          <Button variant="primary" autoFocus onClick={advance}>
            {t('screens.intro.next')}
          </Button>
        </div>
      </div>
    </div>
  );
}
