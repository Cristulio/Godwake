import { useMemo } from 'react';
import { Button } from '../ui/Button';
import { StoryText } from '../ui/StoryText';
import { useInputBlock } from '../ui/useInputBlock';
import { useTypewriter } from '../ui/useTypewriter';
import { Bust } from './Bust';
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
}

/** Someone speaking straight into the hero's head: their face, their name, one line. */
export function SoulVoice({ speaker, context, onDismiss, seed = 0, chapter, line }: SoulVoiceProps) {
  const { t, tc, locale } = useT();
  const chaptersCleared = useMetaStore((s) => s.chaptersCleared);
  const isKnown = useMetaStore((s) => s.knownNpcs.includes(speaker));
  const overlay = useInputBlock<HTMLDivElement>();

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

  return (
    <div ref={overlay} tabIndex={-1} role="dialog" aria-modal="true" aria-label={name} className={`voice voice-${speaker} animate-fade-in`} onClick={typed.finish}>
      <div className="voice-row">
        <Bust speaker={speaker} label={name} />
        <div className={`voice-box frame ${speaker === 'irenicus' ? 'frame-blood' : ''}`}>
          <h2>{name}</h2>
          <StoryText line={typed} className="voice-text" />
          <Button
            variant={speaker === 'irenicus' ? 'danger' : 'primary'}
            onClick={(e) => {
              e.stopPropagation();
              if (typed.done) onDismiss();
              else typed.finish();
            }}
          >
            {t(typed.done ? 'scenes.soulVoice.continue' : 'scenes.soulVoice.skip')}
          </Button>
        </div>
      </div>
    </div>
  );
}
