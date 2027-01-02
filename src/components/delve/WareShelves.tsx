import { useMemo, type ReactNode } from 'react';
import type { RoomSpec } from '../../types/delve';
import { useGameStore } from '../../stores/gameStore';
import { offerSeed, relicOffer, stallOf } from '../../stores/delveStore';
import { playSfx } from '../../engine/audio';
import { potionRoom } from '../../engine/character/potions';
import { potionsOnSale } from '../../engine/items/potionsOnSale';
import { priceFactor } from '../../engine/delve';
import { potionPrice } from '../../engine/delve/eventGoldScale';
import { buyPrice, canSteal, merchantPrice } from '../../engine/items';
import { ItemIcon } from '../inventory/ItemIcon';
import { ItemWords, Rules } from '../loot/ItemWords';
import { useItemWords } from '../loot/useItemWords';
import { Button } from '../ui/Button';
import { useT } from '../../i18n/useT';

function Shelf({ title, children, className }: { title: string; children: ReactNode; className: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="section-title">{title}</h2>
      <div className={className}>{children}</div>
    </section>
  );
}

/** What it costs, or that it is gone, or why not (`refused`), or how much is missing. */
function BuyButton({ cost, gold, sold, refused, onBuy, className }: { cost: number; gold: number; sold: boolean; refused?: string; onBuy: () => void; className?: string }) {
  const { t } = useT();
  const short = cost - gold, no = sold || refused !== undefined;
  return (
    <Button size="sm" className={className} variant={no || short > 0 ? 'secondary' : 'primary'} disabled={no || short > 0} icon={no ? undefined : 'gold'} onClick={onBuy}>
      {sold ? t('gear.sold') : refused ?? t(short > 0 ? 'gear.short' : 'gear.buyFor', { n: cost, short })}
    </Button>
  );
}

/**
 * What a merchant has out. `full`: the merchant on the road, with three items and sometimes a
 * relic. The camp only has the potions.
 */
export function WareShelves({ room, full }: { room: RoomSpec; full?: boolean }) {
  const { t, tc } = useT();
  const { nameOf } = useItemWords();
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const sold = useGameStore((s) => s.purchasedShopKeys[room.id]);
  const purchaseFromMerchant = useGameStore((s) => s.purchaseFromMerchant);
  const recordShopPurchase = useGameStore((s) => s.recordShopPurchase);
  const takeFromMerchant = useGameStore((s) => s.takeFromMerchant);
  const buyRelic = useGameStore((s) => s.buyRelic);
  const chapter = room.chapter ?? 1;
  const seed = delve && offerSeed(delve, room.id);
  const potions = useMemo(() => (seed ? potionsOnSale(seed).map((potion) => ({ ...potion, cost: potionPrice(potion, chapter) })) : []), [seed, chapter]);

  if (!character || !delve) return null;
  const factor = priceFactor(delve, room.id);
  const gold = character.goldInPocket;
  const isSold = (key: string) => sold?.includes(key) ?? false;
  const items = full ? stallOf(delve, character, room) : [];
  const relic = full && !isSold('relic') ? relicOffer(delve, character, room) : null;
  const coin = (ok: boolean) => ok && playSfx('coin');

  return (
    <>
      {items.length > 0 && (
        <Shelf title={t('gear.items')} className="wares">
          {items.map((ref, i) => {
            const gone = isSold(`item-${i}`);
            return (
              <article key={ref.itemId} className={`card ware ${gone ? 'card-off' : ''}`}>
                <div className="ware-words">
                  <div className="ware-head">
                    <ItemIcon id={ref.itemId} size={64} />
                    <h3 className="card-title">{nameOf(ref.itemId)}</h3>
                  </div>
                  {gone ? <Rules id={ref.itemId} /> : <ItemWords itemRef={ref} character={character} />}
                </div>
                <div className="ware-foot">
                  <BuyButton cost={buyPrice(character, ref, factor)} gold={gold} sold={gone} onBuy={() => coin(takeFromMerchant(i))} />
                  {!gone && canSteal(character) && (
                    <Button size="sm" variant="danger" onClick={() => coin(takeFromMerchant(i, true))}>
                      {t('gear.steal')}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </Shelf>
      )}
      {full && canSteal(character) && <p className="card-note">{t('gear.stealNote')}</p>}
      {relic && (
        <Shelf title={t('gear.relic')} className="grid">
          <article className="card items-center">
            <ItemIcon id={relic.id} size={80} />
            <div className="ware-words">
              <h3 className="card-title">{nameOf(relic.id)}</h3>
              <Rules id={relic.id} />
              <span className="item-gone">{t('gear.relicStays')}</span>
            </div>
            <div className="card-side">
              <BuyButton cost={relic.cost} gold={gold} sold={false} onBuy={() => coin(buyRelic())} />
            </div>
          </article>
        </Shelf>
      )}
      {potions.length > 0 && (
        <Shelf title={t('gear.potions')} className="wares wares-pair">
          {potions.map((item) => (
            <article key={item.id} className={`card ${isSold(item.id) ? 'card-off' : ''}`}>
              <ItemIcon id={item.id} />
              <div className="ware-words">
                <h3 className="card-title">{nameOf(item.id)}</h3>
                <span>{tc('items', item.id, 'description', item.description ?? '')}</span>
                <BuyButton
                  className="self-start"
                  cost={merchantPrice(character, Math.round(item.cost * factor))}
                  gold={gold}
                  sold={isSold(item.id)}
                  refused={potionRoom(character) < 1 ? t('ui.shop.noRoomForPotion') : undefined}
                  onBuy={() => {
                    if (!purchaseFromMerchant(item.id).ok) return;
                    recordShopPurchase(room.id, item.id);
                    playSfx('coin');
                  }}
                />
              </div>
            </article>
          ))}
        </Shelf>
      )}
    </>
  );
}
