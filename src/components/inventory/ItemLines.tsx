import type { ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { getItem } from '../../content/items';
import { getSetPiece } from '../../content/sets';
import { affixRelevanceById, enhancementRelevanceFor } from './affixRelevance';
import { enhancementLine, localizedAffixEffect, twoHandedPremiumLine, twoHandedScaledTag } from './itemDisplay';
import { useT } from '../../i18n/useT';

interface Line {
  text: string;
  relevant?: boolean;
  tag?: string | null;
  scaled?: string | null;
}

/** Everything a piece of gear adds, one bonus per line, dimmed when this hero gets nothing from it. */
export function ItemLines({ itemRef, character }: { itemRef: ItemRef; character?: Character | null }) {
  const { tc } = useT();
  const rolled = itemRef.rolled;
  if (!rolled) return null;
  const base = getItem(itemRef.itemId);
  const lines: Line[] = [];
  const piece = rolled.rarity === 'set' ? getSetPiece(itemRef.itemId) : undefined;
  if (piece) lines.push({ text: tc('setGear', itemRef.itemId, 'effect', piece.effectLine) });
  const enhancement = enhancementLine(base, rolled.enhancement ?? 0);
  if (enhancement) lines.push({ text: enhancement, ...enhancementRelevanceFor(base.kind, character) });
  for (const id of rolled.affixes) lines.push({ text: localizedAffixEffect(id), scaled: twoHandedScaledTag(id, base), ...affixRelevanceById(id, character) });
  const premium = twoHandedPremiumLine(base, rolled);
  if (premium) lines.push({ text: premium });
  if (lines.length === 0) return null;
  const dimmed = lines.find((l) => l.tag)?.tag;
  return (
    <>
      <ul className="card-text ware-bonuses">
        {lines.map((l) => (
          <li key={l.text} className={l.relevant === false ? 'opacity-50' : undefined}>
            {l.text}
            {l.scaled && <b className="text-[var(--color-accent-amber)]"> → {l.scaled}</b>}
          </li>
        ))}
      </ul>
      {dimmed && <p className="card-note">{dimmed}</p>}
    </>
  );
}
