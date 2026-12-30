import { useEffect, useState } from 'react';
import logoUrl from '../../assets/ui/logo.webp';
import vistaUrl from '../../assets/ui/title.webp';
import { feedbackEnabled } from '../../feedback/feedback';
import { useFeedbackUi } from '../../feedback/feedbackUi';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { AirLayer } from '../ui/Scene';
import { Vista } from '../ui/Vista';
import { useGameStore, hasAnySave, hasAutosave, getSlotMetadata } from '../../stores/gameStore';
import { playMusic, stopMusic } from '../../engine/audio';
import { useT } from '../../i18n/useT';
import { IN_WINDOW, quitGame } from '../../desktop';
import { openTrial } from '../../trial';
import { Credits } from './Credits';
import { saveLine } from './saveLine';

export function TitleScreen() {
  const { t } = useT();
  const startNewGame = useGameStore((s) => s.startNewGame);
  const loadFromSlot = useGameStore((s) => s.loadFromSlot);
  const goToAscensionSelect = useGameStore((s) => s.goToAscensionSelect);
  const gameCompleted = useGameStore((s) => s.gameCompleted);
  const openFeedback = useFeedbackUi((s) => s.openFeedback);
  const [confirming, setConfirming] = useState(false);
  const [credits, setCredits] = useState(false);
  const canContinue = hasAutosave();
  const save = canContinue ? getSlotMetadata(0) : null;
  const line = save ? saveLine(save, t) : t('ui.title.confirmNewSoulFallback');

  useEffect(() => {
    playMusic('title_theme');
    return () => {
      stopMusic();
    };
  }, []);

  function beginNewGame() {
    startNewGame(`godwake-${Date.now()}-${Math.floor(Math.random() * 1e9).toString(36)}`);
  }

  return (
    <div className="title scene-enter">
      <Vista picture={vistaUrl} width={1246} height={540} focus={[0.74, 0.7]}>
        <b className="title-sun" />
        <AirLayer air="embers" />
      </Vista>
      <div className="title-menu">
        <h1>
          <img src={logoUrl} alt="Godwake" className="title-logo" draggable={false} />
        </h1>
        <nav>
          {canContinue && (
            <>
              <Button variant="primary" size="lg" onClick={() => loadFromSlot(0)}>
                {t('ui.title.continue')}
              </Button>
              <p className="title-save">{line}</p>
            </>
          )}
          {canContinue && gameCompleted && (
            <Button size="lg" onClick={goToAscensionSelect}>
              {t('ui.title.newGamePlus')}
            </Button>
          )}
          <Button
            variant={canContinue ? 'secondary' : 'primary'}
            size="lg"
            onClick={() => (hasAnySave() ? setConfirming(true) : beginNewGame())}
          >
            {t('ui.title.newGame')}
          </Button>
          {IN_WINDOW && (
            <Button size="lg" onClick={openTrial}>
              {t('fight.trial.open')}
            </Button>
          )}
          {IN_WINDOW && (
            <Button size="lg" onClick={quitGame}>
              {t('ui.title.exit')}
            </Button>
          )}
        </nav>
      </div>
      <div className="title-foot title-unfinished">
        <p>{t('ui.title.unfinished')}</p>
        {feedbackEnabled() && (
          <button type="button" onClick={openFeedback}>
            <Icon name="feedback" />
            {t('ui.title.report')}
          </button>
        )}
      </div>
      <div className="title-foot">
        <button type="button" onClick={() => setCredits(true)}>{t('ui.credits.title')}</button>
        <p className="title-version">{import.meta.env.VITE_APP_VERSION}</p>
      </div>
      {credits && <Credits onClose={() => setCredits(false)} />}

      {confirming && (
        <Modal
          title={t('ui.title.confirmNewTitle')}
          icon="soul"
          size="sm"
          tone="blood"
          onClose={() => setConfirming(false)}
          footer={
            <>
              <Button onClick={() => setConfirming(false)}>{t('ui.common.cancel')}</Button>
              <Button variant="danger" onClick={beginNewGame}>
                {t('ui.title.begin')}
              </Button>
            </>
          }
        >
          <p>{t('ui.title.confirmNewBody')}</p>
          <p className="card-title">{line}</p>
        </Modal>
      )}
    </div>
  );
}
