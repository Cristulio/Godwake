import { useState } from 'react';
import { BlessingCard } from '../ui/BlessingCard';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Tip } from '../ui/Tip';
import { QuirkCard } from '../ui/QuirkCard';
import { baneQuirkCount } from '../../engine/character/quirks';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';

/** The button that opens every quirk and blessing on this life, from any room. */
export function SoulLedger({ className = 'chip' }: { className?: string }) {
  const { t } = useT();
  const character = useGameStore((s) => s.character);
  const [open, setOpen] = useState(false);
  if (!character) return null;
  const { quirks, blessings } = character;
  if (quirks.length + blessings.length === 0) return null;

  return (
    <>
      <Tip mode="wrap" content={t('delve.header.soulLedgerTitle')}>
        <button type="button" className={className} aria-label={t('delve.header.soulLedger')} onClick={() => setOpen(true)}>
          <Icon name="ledger" />
          {quirks.length + blessings.length}
        </button>
      </Tip>
      {open && (
        <Modal title={t('delve.header.soulLedger')} icon="ledger" size="lg" onClose={() => setOpen(false)}>
          {quirks.length > 0 && (
            <section className="flex flex-col gap-3">
              <h3 className="section-title">{t('delve.header.quirks')}</h3>
              <p className="card-note -mt-2">{t('delve.header.quirksNote')}</p>
              <div className="grid md:grid-cols-2 gap-3">
                {quirks.map((id) => (
                  <QuirkCard key={id} quirkId={id} />
                ))}
              </div>
            </section>
          )}
          {blessings.length > 0 && (
            <section className="flex flex-col gap-3 mt-2">
              <h3 className="section-title">{t('delve.header.blessings')}</h3>
              <p className="card-note -mt-2">{t('delve.header.blessingsNote')}</p>
              <div className="grid md:grid-cols-2 gap-3">
                {blessings.map((id) => (
                  <BlessingCard key={id} blessingId={id} baneCount={baneQuirkCount(character)} delveLevel={character.level} />
                ))}
              </div>
            </section>
          )}
        </Modal>
      )}
    </>
  );
}
