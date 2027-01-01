import { useMemo, useState, type ReactNode } from 'react';
import type { RoomSpec } from '../../types/delve';
import type { ItemRef } from '../../schemas/item';
import { useGameStore } from '../../stores/gameStore';
import { getItem } from '../../content/items';
import { playSfx } from '../../engine/audio';
import { equippedInventoryIndices } from '../../engine/character/equip';
import { potionsOnSale } from '../../engine/items/potionsOnSale';
import { priceFactor } from '../../engine/delve';
import { potionPrice } from '../../engine/delve/eventGoldScale';
import { isSetPieceRef } from '../../engine/items';
import { rollGearStock, rollSetPieceStock, rollLegendaryOffer, sellValue } from './shopStock';
import { GearWareRow, SetPieceWareRow, ConsumableWareRow, LegendaryWareRow, SellWareRow } from './MerchantWares';
import { useT } from '../../i18n/useT';

function Shelf({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-title">{title}</h2>
      <div className="shelf">{children}</div>
    </section>
  );
}

/**
 * What a merchant has out, and what they'll take off your hands. The town-road
 * merchant and the camp caravan are the same shelves; only the merchant (`full`)
 * stocks set pieces and buys from your pack.
 *
 * Stock is rolled from the run and the room, so leaving and coming back shows the same
 * goods, and sold goods stay sold (the keys live on the delve store).
 */
export function WareShelves({ room, full }: { room: RoomSpec; full?: boolean }) {
  const { t } = useT();
  const character = useGameStore((s) => s.character);
  const purchaseFromMerchant = useGameStore((s) => s.purchaseFromMerchant);
  const purchaseRolledGear = useGameStore((s) => s.purchaseRolledGear);
  const purchaseLegendary = useGameStore((s) => s.purchaseLegendary);
  const sellItem = useGameStore((s) => s.sellItem);
  const buyBackItem = useGameStore((s) => s.buyBackItem);
  // The raw reference: a `?? []` inside the selector would be a new array every render.
  const recentlySold = useGameStore((s) => s.delve?.recentlySold);
  const ownedLegendaries = useGameStore((s) => s.ownedLegendaries);
  const unlockedSets = useGameStore((s) => s.unlockedSets);
  const ascension = useGameStore((s) => s.delve?.ascensionLevel ?? 0);
  const recordShopPurchase = useGameStore((s) => s.recordShopPurchase);
  const purchasedKeys = useGameStore((s) => s.purchasedShopKeys[room.id]);
  const stockKey = useGameStore((s) => `${s.delve?.seed ?? ''}${room.id}`);
  const factor = useGameStore((s) => priceFactor(s.delve, room.id));
  const [problem, setProblem] = useState<string | null>(null);

  const classId = character?.classId;
  const chapter = room.chapter ?? 1;
  const consumables = useMemo(() => potionsOnSale(stockKey).map((potion) => ({ ...potion, cost: potionPrice(potion, chapter) })), [stockKey, chapter]);
  const gear = useMemo(() => (classId ? rollGearStock(stockKey, chapter, classId, room.layer ?? 0) : []), [stockKey, chapter, classId, room.layer]);
  // Rolled without looking at what's owned, then hidden once owned: buying it
  // must not roll another one into view.
  const legendary = useMemo(
    () => (classId ? rollLegendaryOffer(stockKey, chapter, classId, [], ascension, ownedLegendaries.length) : null),
    [stockKey, chapter, classId, ascension, ownedLegendaries.length],
  );
  const setStock = useMemo(() => (full && classId ? rollSetPieceStock(stockKey, chapter, classId, unlockedSets) : []), [full, stockKey, chapter, classId, unlockedSets]);

  if (!character) return null;
  const priced = <T extends { cost: number }>(ware: T): T => (factor === 1 ? ware : { ...ware, cost: Math.round(ware.cost * factor) });
  const gold = character.goldInPocket;
  const isBought = (key: string) => purchasedKeys?.includes(key) ?? false;
  const equipped = equippedInventoryIndices(character);
  const sellable = full
    ? character.inventory.map((ref, idx) => ({ ref, idx })).filter(({ ref, idx }) => !equipped.has(idx) && getItem(ref.itemId).kind !== 'consumable')
    : [];
  const carriedPieces = new Set(character.inventory.filter(isSetPieceRef).map((r) => r.itemId));
  const setPieces = setStock.filter((s) => !carriedPieces.has(s.pieceId) && !isBought(`set-${s.pieceId}`));
  const showLegendary = legendary != null && !isBought('legendary') && !ownedLegendaries.includes(legendary.legendaryId);

  function settle(r: { ok: boolean; reason?: string }, key?: string) {
    setProblem(r.ok ? null : (r.reason ?? t('ui.shop.cannotPurchase')));
    if (!r.ok) return;
    if (key) recordShopPurchase(room.id, key);
    playSfx('coin');
  }
  const buyGear = (ref: ItemRef, cost: number, key: string) => settle(purchaseRolledGear(ref, cost), key);

  return (
    <>
      {problem && <p className="card-text text-[#ff8a74]">{problem}</p>}
      {gear.length > 0 && (
        <Shelf title={t('ui.shop.arms')}>
          {gear.map(priced).map((stock, i) => (
            <GearWareRow key={i} stock={stock} bought={isBought(`gear-${i}`)} gold={gold} character={character} onBuy={() => buyGear(stock.ref, stock.cost, `gear-${i}`)} />
          ))}
        </Shelf>
      )}
      {setPieces.length > 0 && (
        <Shelf title={t('ui.shop.setGear')}>
          {setPieces.map(priced).map((stock) => (
            <SetPieceWareRow key={stock.pieceId} stock={stock} bought={false} gold={gold} character={character} onBuy={() => buyGear(stock.ref, stock.cost, `set-${stock.pieceId}`)} />
          ))}
        </Shelf>
      )}
      {showLegendary && legendary && (
        <Shelf title={t('ui.shop.reliquary')}>
          <LegendaryWareRow offer={priced(legendary)} bought={false} gold={gold} onBuy={() => settle(purchaseLegendary(legendary.legendaryId, priced(legendary).cost), 'legendary')} />
        </Shelf>
      )}
      {consumables.length > 0 && (
        <Shelf title={t('ui.shop.draughts')}>
          {consumables.map(priced).map((item) => (
            <ConsumableWareRow key={item.id} item={item} bought={isBought(item.id)} gold={gold} onBuy={() => settle(purchaseFromMerchant(item.id), item.id)} />
          ))}
        </Shelf>
      )}
      {recentlySold && recentlySold.length > 0 && (
        <Shelf title={t('ui.shop.buyBackHeader')}>
          {recentlySold.map((ref, i) => (
            <SellWareRow key={i} itemRef={ref} price={sellValue(ref)} onSell={() => settle(buyBackItem(i))} buyBack />
          ))}
        </Shelf>
      )}
      {sellable.length > 0 && (
        <Shelf title={t('ui.shop.sellFromPack')}>
          {sellable.map(({ ref, idx }) => (
            <SellWareRow key={idx} itemRef={ref} price={sellValue(ref)} onSell={() => settle(sellItem(idx))} />
          ))}
        </Shelf>
      )}
    </>
  );
}
