import { useSettingsStore } from '../../stores/settingsStore';
import { feedbackEnabled } from '../../feedback/feedback';
import { LOCALES } from '../../i18n';
import { useT } from '../../i18n/useT';
import { Button } from './Button';
import { Modal } from './Modal';

/** The very first thing a new player sees: pick a language, and know the game is unfinished. */
export function FirstRunModal() {
  const { t, locale } = useT();
  const setLocale = useSettingsStore((s) => s.setLocale);
  const markFirstRunSeen = useSettingsStore((s) => s.markFirstRunSeen);
  return (
    <Modal
      title={t('ui.firstRun.welcome')}
      icon="soul"
      size="sm"
      footer={
        <Button variant="primary" size="lg" onClick={markFirstRunSeen}>
          {t('ui.firstRun.begin')}
        </Button>
      }
    >
      <div className="flex gap-3" role="group" aria-label={t('ui.firstRun.languageLabel')}>
        {LOCALES.map((l) => (
          <Button key={l} className="flex-1" variant={l === locale ? 'primary' : 'secondary'} aria-pressed={l === locale} onClick={() => setLocale(l)}>
            {t(l === 'en' ? 'ui.settings.langEnglish' : 'ui.settings.langSpanish')}
          </Button>
        ))}
      </div>
      <div>
        <h3 className="card-title">{t('ui.firstRun.alphaTitle')}</h3>
        <p>{t(feedbackEnabled() ? 'ui.firstRun.alphaBody' : 'ui.firstRun.alphaBodyNoFeedback')}</p>
      </div>
    </Modal>
  );
}
