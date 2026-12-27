import { useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { useT } from '../../i18n/useT';
import { useFeedbackUi } from '../../feedback/feedbackUi';
import { submitFeedback, type FeedbackCategory } from '../../feedback/feedback';

const MAX_LEN = 4000;

type Status = 'idle' | 'sending' | 'sent' | 'error';

/** The player only writes the message; what was going on is gathered when it's sent. */
export function FeedbackModal() {
  const open = useFeedbackUi((s) => s.open);
  return open ? <FeedbackForm /> : null;
}

function FeedbackForm() {
  const { t } = useT();
  const close = useFeedbackUi((s) => s.closeFeedback);
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<FeedbackCategory>('bug');
  const [status, setStatus] = useState<Status>('idle');
  const busy = status === 'sending' || status === 'sent';

  async function send() {
    if (!message.trim() || busy) return;
    setStatus('sending');
    const { ok } = await submitFeedback(message.trim(), category);
    setStatus(ok ? 'sent' : 'error');
    if (ok) setTimeout(close, 1400);
  }

  return (
    <Modal
      title={t('ui.feedback.title')}
      icon="feedback"
      onClose={close}
      footer={
        <>
          <Button onClick={close}>{t('ui.common.cancel')}</Button>
          <Button variant="primary" onClick={send} disabled={!message.trim() || busy}>
            {status === 'sending' ? t('ui.feedback.sending') : t('ui.feedback.submit')}
          </Button>
        </>
      }
    >
      <p>{t('ui.feedback.intro')}</p>
      <div className="flex gap-2">
        {(['bug', 'suggestion'] as const).map((c) => (
          <Button key={c} variant={category === c ? 'primary' : 'secondary'} aria-pressed={category === c} onClick={() => setCategory(c)}>
            {t(`ui.feedback.${c}`)}
          </Button>
        ))}
      </div>
      <textarea
        className="field"
        rows={6}
        autoFocus
        maxLength={MAX_LEN}
        value={message}
        disabled={busy}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={t('ui.feedback.placeholder')}
      />
      {(status === 'sent' || status === 'error') && (
        <p role="status" className={status === 'sent' ? 'text-[var(--color-accent-amber)]' : 'text-[#ff9c86]'}>
          {t(`ui.feedback.${status}`)}
        </p>
      )}
    </Modal>
  );
}
