import { useState } from 'react';
import { useAudioStore } from '../../stores/audioStore';
import { useT } from '../../i18n/useT';
import { useFeedbackUi } from '../../feedback/feedbackUi';
import { feedbackEnabled } from '../../feedback/feedback';
import { Icon } from './Icon';
import { SettingsModal } from './SettingsModal';

/** The three buttons pinned to the top-right corner of every screen. */
export function SettingsButton() {
  const { t } = useT();
  const muted = useAudioStore((s) => s.muted);
  const toggleMuted = useAudioStore((s) => s.toggleMuted);
  const openFeedback = useFeedbackUi((s) => s.openFeedback);
  const [open, setOpen] = useState(false);
  const sound = muted ? t('ui.settings.unmute') : t('ui.settings.mute');

  return (
    <>
      <div className="corner">
        <button type="button" onClick={toggleMuted} title={sound} aria-label={sound}>
          <Icon name={muted ? 'muted' : 'sound'} />
        </button>
        <button type="button" onClick={() => setOpen(true)} title={t('ui.settings.title')} aria-label={t('ui.settings.title')}>
          <Icon name="settings" />
        </button>
        {feedbackEnabled() && (
          <button type="button" onClick={openFeedback} title={t('ui.feedback.title')} aria-label={t('ui.feedback.title')}>
            <Icon name="feedback" />
          </button>
        )}
      </div>
      {open && <SettingsModal onClose={() => setOpen(false)} />}
    </>
  );
}
