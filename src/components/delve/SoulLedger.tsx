import { useState } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';
import { BlessingCard } from '../ui/BlessingCard';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Tip } from '../ui/Tip';
import { GiftCard } from './GiftCard';

/** The button that opens the gift and the blessings of this life, from any room. */
export function SoulLedger({ className = 'chip' }: { className?: string }) {
  const { t } = useT();
  const character = useGameStore((s) => s.character);
  const [open, setOpen] = useState(false);
  if (!character) return null;
  const { gift, blessings } = character;
  const count = blessings.length + (gift ? 1 : 0);
  if (count === 0) return null;

  return (
    <>
      <Tip mode="wrap" content={t('delve.header.soulLedgerTitle')}>
        <button type="button" className={className} aria-label={t('delve.header.soulLedger')} onClick={() => setOpen(true)}>
          <Icon name="ledger" />
          {count}
        </button>
      </Tip>
      {open && (
        <Modal title={t('delve.header.soulLedger')} icon="ledger" size="lg" onClose={() => setOpen(false)}>
          {gift && (
            <section className="flex flex-col gap-3">
              <h3 className="section-title">{t('gifts.ledger')}</h3>
              <GiftCard gift={gift} character={character} />
            </section>
          )}
          {blessings.length > 0 && (
            <section className="flex flex-col gap-3 mt-2">
              <h3 className="section-title">{t('delve.header.blessings')}</h3>
              <p className="card-note -mt-2">{t('delve.header.blessingsNote')}</p>
              <div className="grid md:grid-cols-2 gap-3">
                {blessings.map((id) => (
                  <BlessingCard key={id} blessingId={id} />
                ))}
              </div>
            </section>
          )}
        </Modal>
      )}
    </>
  );
}
