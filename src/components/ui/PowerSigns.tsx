import { getBlessing, isBlessing, type God } from '../../content/blessings';
import type { GiftId } from '../../content/gifts';
import { toldTo } from '../../engine/character/blessings';
import { giftNumbers } from '../../engine/character/gifts';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { Icon } from './Icon';
import { GIFT_ICON, GOD_ICON, TELL_SPELLS } from './powerIcons';
import { Tip } from './Tip';

/** The gift and the blessings of a hero in a fight, as small pictures that say what they do. */
export function PowerSigns({ character, chapter }: { character: Character; chapter: number }) {
  const { t } = useT();
  const sign = (id: string, icon: string, name: string, lines: string[], off = false) => (
    <Tip key={id} className={`power-sign ${off ? 'power-sign-off' : ''}`} label={name} content={<><b className="tip-title">{name}</b>{lines.map((line) => <span key={line}>{line}</span>)}</>}>
      <Icon name={icon} />
    </Tip>
  );
  const gift = character.gift as GiftId | undefined, blessings = character.blessings.filter(isBlessing);
  if (!gift && blessings.length === 0) return null;
  const sealed = character.blessingsSealed === true;
  return (
    <div className="power-signs">
      {gift && sign(gift, GIFT_ICON[gift], t(`gifts.${gift}.name`), [t(`gifts.${gift}.get`, giftNumbers(character)), t(gift === 'glassbone' ? 'gifts.glassbone.paid' : `gifts.${gift}.pay`)])}
      {blessings.map((id) => {
        const { effect, spells, n } = toldTo(id, character, chapter), say = `blessings.${id}`;
        return sign(id, GOD_ICON[getBlessing(id).gods[0] as God], t(`${say}.name`), [
          ...(sealed ? [t('blessings.sealed')] : []),
          t(`${say}.${effect}`, n),
          ...(spells && TELL_SPELLS.has(id) ? [t(`${say}.spells`, n)] : []),
        ], sealed);
      })}
    </div>
  );
}
