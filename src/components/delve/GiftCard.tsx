import type { GiftId } from '../../content/gifts';
import { giftNumbers } from '../../engine/character/gifts';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { Icon } from '../ui/Icon';
import { GIFT_ICON } from '../ui/powerIcons';

/** What a gift gives, and what it costs. */
export function GiftCard({ gift, character, onPick }: { gift: GiftId; character: Character; onPick?: () => void }) {
  const { t } = useT();
  const n = giftNumbers(character);
  const inner = (
    <>
      <Icon name={GIFT_ICON[gift]} size={48} />
      <span className="flex flex-col gap-1 min-w-0">
        <span className="card-title">{t(`gifts.${gift}.name`)}</span>
        <span className="gift-line"><b className="choice-good">{t('gifts.choose.get')}</b>{t(`gifts.${gift}.get`, n)}</span>
        {/* Once taken, its max HP is already the smaller one. */}
        <span className="gift-line"><b className="choice-bad">{t('gifts.choose.pay')}</b>{t(onPick || gift !== 'glassbone' ? `gifts.${gift}.pay` : 'gifts.glassbone.paid', n)}</span>
      </span>
    </>
  );
  return onPick ? <button type="button" className="card" onClick={onPick}>{inner}</button> : <div className="card">{inner}</div>;
}
