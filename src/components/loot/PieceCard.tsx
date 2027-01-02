import type { ReactNode } from 'react';
import type { ItemRef } from '../../schemas/item';
import { ItemIcon } from '../inventory/ItemIcon';
import { useItemWords } from './useItemWords';

/** A piece of gear as one of several choices. What is said about it goes inside. */
export function PieceCard({ piece, size = 80, onPick, children }: { piece: ItemRef; size?: number; onPick: () => void; children?: ReactNode }) {
  const { nameOf } = useItemWords();
  return (
    <button type="button" className="card piece-card" onClick={onPick}>
      <ItemIcon id={piece.itemId} size={size} />
      <span className="flex flex-col gap-1 min-w-0">
        <span className="card-title">{nameOf(piece.itemId)}</span>
        {children}
      </span>
    </button>
  );
}
