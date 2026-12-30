import { useState } from 'react';
import { useAudioStore } from '../../stores/audioStore';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';
import { useFeedbackUi } from '../../feedback/feedbackUi';
import { feedbackEnabled } from '../../feedback/feedback';
import { Icon } from './Icon';
import { SettingsModal } from './SettingsModal';
import { Tip } from './Tip';

/** The buttons pinned to the top-right corner of every screen. */
export function SettingsButton() {
  const { t } = useT();
  const muted = useAudioStore((s) => s.muted);
  const toggleMuted = useAudioStore((s) => s.toggleMuted);
  const openFeedback = useFeedbackUi((s) => s.openFeedback);
  // The title has its quill at the foot, beside the line that asks for it.
  const onTitle = useGameStore((s) => s.screen === 'title');
  const [open, setOpen] = useState(false);
  const sound = muted ? t('ui.settings.unmute') : t('ui.settings.mute');

  return (
    <>
      <div className="corner">
        <Tip mode="wrap" content={sound}>
          <button type="button" onClick={toggleMuted} aria-label={sound}>
            <Icon name={muted ? 'muted' : 'sound'} />
          </button>
        </Tip>
        <Tip mode="wrap" content={t('ui.settings.title')}>
          <button type="button" onClick={() => setOpen(true)} aria-label={t('ui.settings.title')}>
            <Icon name="settings" />
          </button>
        </Tip>
        {feedbackEnabled() && !onTitle && (
          <Tip mode="wrap" content={t('ui.feedback.title')}>
            <button type="button" onClick={openFeedback} aria-label={t('ui.feedback.title')}>
              <Icon name="feedback" />
            </button>
          </Tip>
        )}
      </div>
      {open && <SettingsModal onClose={() => setOpen(false)} />}
    </>
  );
}
