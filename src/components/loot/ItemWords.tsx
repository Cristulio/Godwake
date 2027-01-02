import { useMemo } from 'react';
import { replacedBy, wear } from '../../engine/character/equip';
import { goldBack } from '../../engine/items/price';
import { setPiecesWorn } from '../../engine/items/worn';
import { useT } from '../../i18n/useT';
import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { BONUS, changesBetween, factsOf, type Change } from './outlook';
import { useItemWords } from './useItemWords';
import './loot.css';

/** Each number that changes, before and after, in green or red. */
export function Changes({ changes }: { changes: Change[] }) {
  const { t } = useT();
  const say = ([a, b]: [number, number], fact: Change['fact']) => (a === b ? `${BONUS.includes(fact) ? '+' : ''}${a}` : t('gear.range', { a, b }));
  return (
    <span className="item-changes">
      {changes.map(({ fact, from, to, worse }) => (
        <span key={fact}>
          {t(`gear.fact.${fact}`)} <i>{say(from, fact)}</i> <em className={worse ? 'item-worse' : ''}>{say(to, fact)}</em>
        </span>
      ))}
    </span>
  );
}

/** What an item does, apart from its numbers. */
export function Rules({ id, character }: { id: string; character?: Character }) {
  const { t } = useT();
  const { rulesOf, setOf, nameOf } = useItemWords();
  const set = setOf(id);
  return (
    <>
      {set && <span className="item-set">{t('gear.setOf', { name: t(`powers.${set}.name`), n: character ? setPiecesWorn(character, set) : 0 })}</span>}
      {rulesOf(id, character).map(({ text, label, on }) => (
        <span key={text} className={`item-rule ${on === false ? 'item-asleep' : ''}`} data-name={nameOf(id)}>
          {label && <b>{label}</b>}
          {text}
        </span>
      ))}
    </>
  );
}

/** Everything there is to know before taking an item: its numbers on this hero, its power, and what goes away for it. */
export function ItemWords({ itemRef, character }: { itemRef: ItemRef; character: Character }) {
  const { t } = useT();
  const { nameOf, placeOf } = useItemWords();
  const changes = useMemo(() => changesBetween(factsOf(character), factsOf(wear(character, itemRef))), [character, itemRef]);
  const gone = replacedBy(character, itemRef.itemId).map(({ itemId }) => nameOf(itemId));
  const gold = goldBack(character, itemRef.itemId);
  return (
    <>
      <span className="item-place">{placeOf(itemRef.itemId)}</span>
      <Changes changes={changes} />
      <Rules id={itemRef.itemId} character={character} />
      {gone.length > 0 && <span className="item-gone">{t(gone.length > 1 ? 'gear.loseTwo' : 'gear.lose', { name: gone[0], other: gone[1], gold })}</span>}
    </>
  );
}
