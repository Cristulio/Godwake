import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { getAffix, getItem } from '../../content/items';
import { getClass } from '../../content/classes';
import { getSetPiece } from '../../content/sets';
import { affixScaleForRef } from '../../engine/items/twoHandedPremium';
import { dimReason, type DimReason } from './affixRelevance';
import { enhancementLine, localizedAffixEffect } from './itemDisplay';
import { useT } from '../../i18n/useT';

interface Line {
  text: string;
  dim?: DimReason | null;
}

/** Everything a piece of gear adds, one bonus per line, dimmed when this hero gets nothing from it. */
export function ItemLines({ itemRef, character }: { itemRef: ItemRef; character?: Character | null }) {
  const { t, tc } = useT();
  const { rolled } = itemRef;
  const base = getItem(itemRef.itemId);
  const lines: Line[] = [];
  const piece = rolled?.rarity === 'set' ? getSetPiece(itemRef.itemId) : undefined;
  if (piece) {
    lines.push({
      text: tc('setGear', piece.id, 'effect', piece.effectLine),
      dim: dimReason(piece.effects, character, itemRef),
    });
  }
  // Plain AC from the +N and from an affix is one number to the player.
  const plainAc = new Map(
    base.kind === 'armor' && rolled?.enhancement
      ? rolled.affixes.flatMap((id) => {
          const { acBonus, ...rest } = getAffix(id).modifiers;
          return acBonus && Object.keys(rest).length === 0 ? [[id, acBonus] as const] : [];
        })
      : [],
  );
  const plus = (rolled?.enhancement ?? 0) + [...plainAc.values()].reduce((a, b) => a + b, 0);
  const enhancement = enhancementLine(base, plus, character?.classId);
  if (enhancement) lines.push({ text: enhancement });
  if (base.kind === 'weapon' && character && base.affinity === character.classId) {
    const name = tc('classes', character.classId, 'name', getClass(character.classId).name);
    lines.push({ text: t('equip.affinity', { class: name }) });
  }
  const scale = affixScaleForRef(itemRef);
  for (const id of rolled?.affixes ?? []) {
    if (enhancement && plainAc.has(id)) continue;
    lines.push({
      text: localizedAffixEffect(id, scale),
      dim: dimReason(getAffix(id).modifiers, character, itemRef),
    });
  }
  if (lines.length === 0) return null;
  const notes = new Set<string>(lines.flatMap((l) => (l.dim ? [l.dim] : [])));
  if (base.kind === 'weapon' && character?.equipped.offHand === itemRef) notes.add('offHandHalf');
  return (
    <>
      <ul className="card-text ware-bonuses">
        {lines.map((l) => (
          <li key={l.text} className={l.dim ? 'opacity-50' : undefined}>
            {l.text}
          </li>
        ))}
      </ul>
      {[...notes].map((key) => (
        <p key={key} className="card-note">{t(`equip.${key}`)}</p>
      ))}
    </>
  );
}
