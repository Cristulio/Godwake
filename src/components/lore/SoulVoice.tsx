import { useMemo } from 'react';
import { Button } from '../ui/Button';
import { StoryText } from '../ui/StoryText';
import { Scene } from '../ui/Scene';
import { useEscape } from '../ui/useEscape';
import { useTypewriter } from '../ui/useTypewriter';
import { Bust } from './Bust';
import { roomScene } from '../delve/roomScene';
import type { Heard } from '../../stores/screenStore';
import { useMetaStore } from '../../stores/metaStore';
import { useT } from '../../i18n/useT';
import { LORE_BEATS } from '../../content/loreBeats';
import { REAL_NAME, selectSoulVoiceLine, type SoulVoiceSpeaker, type TauntContext } from '../../content/soulVoice';

const LORE_ID_BY_TEXT = new Map(LORE_BEATS.map((b) => [b.text, b.id]));

interface SoulVoiceProps {
  speaker: SoulVoiceSpeaker;
  context: TauntContext;
  onDismiss: () => void;
  seed?: number;
  /** Chapter just cleared, for the 'chapter-clear' context only. */
  chapter?: number;
  /** A story beat, shown word for word instead of a line picked from the pools. */
  line?: string;
  at?: Heard;
}

/** Someone speaking straight into the hero's head, in the place where it happens. A click finishes the line, the next one goes on. */
export function SoulVoice({ speaker, context, onDismiss, seed = 0, chapter, line, at }: SoulVoiceProps) {
  const { t, tc, locale } = useT();
  const chaptersCleared = useMetaStore((s) => s.chaptersCleared);
  const isKnown = useMetaStore((s) => s.knownNpcs.includes(speaker));

  const quote = useMemo(() => {
    if (line) {
      const beat = LORE_ID_BY_TEXT.get(line);
      return beat ? tc('lore', beat, 'text', line) : line;
    }
    const picked = selectSoulVoiceLine(speaker, context, { chaptersCleared, clearedChapter: chapter, seed });
    return tc('soulVoice', picked.id, picked.field, picked.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line, speaker, context, chaptersCleared, chapter, seed, locale]);

  const typed = useTypewriter(quote);
  // Maevra never hides who she is; the other two are only voices until they're named.
  const name = speaker === 'melissan' || isKnown ? REAL_NAME[speaker] : t(speaker === 'irenicus' ? 'scenes.soulVoice.voice' : 'scenes.soulVoice.whisper');

  const advance = () => (typed.done ? onDismiss() : typed.finish());
  useEscape(advance);

  return (
    <div role="dialog" aria-label={name} className={`story voice voice-${speaker} cursor-pointer`} onClick={advance}>
      <Scene id={context === 'death' ? 'fallen' : roomScene(at)} />
      <div className="voice-row">
        <Bust speaker={speaker} label={name} />
        <div className="voice-box">
          <h2>{name}</h2>
          <StoryText line={typed} className="voice-text" />
          <Button variant="primary" autoFocus>
            {t('ui.common.continue')}
          </Button>
        </div>
      </div>
    </div>
  );
}
