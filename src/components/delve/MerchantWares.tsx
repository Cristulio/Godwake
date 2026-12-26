import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Item, ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { getItem } from '../../content/items';
import { getLegendary } from '../../content/legendaries';
import { getSetPiece, setForPiece } from '../../content/sets';
import { itemEquipNote, equipDenialReason, equippedRefsForItemSlot } from '../../engine/character/equip';
import { rolledItemCost } from '../../engine/items';
import { GEAR_RARITY_COLOR } from '../inventory/rarity';
import { ItemIcon } from '../inventory/ItemIcon';
import { ItemTooltip } from '../inventory/ItemTooltip';
import { baseStatLine, itemTypeLabel, localizedItemName, gearRarityLabel } from '../inventory/itemDisplay';
import { ItemLines } from '../inventory/ItemLines';
import type { GearStock, LegendaryOffer, SetPieceStock } from './shopStock';
import { useT } from '../../i18n/useT';

type TFn = (key: string, params?: Record<string, string | number>) => string;
type TcFn = (namespace: string, id: string, field: string, fallbackEnglish: string) => string;

/** Most wares carry their own flavour; the rest say what they do. */
export function consumableBlurb(item: Item, t: TFn, tc: TcFn): string {
  if (item.description) return tc('items', item.id, 'description', item.description);
  if (item.kind === 'consumable') {
    return item.healDice ? t('delve.wares.restores', { dice: item.healDice }) : item.effect;
  }
  return '';
}

interface WareCardProps {
  picture: ReactNode;
  name: string;
  color?: string;
  kind?: string;
  children?: ReactNode;
  warning?: string | null;
  denial?: string | null;
  price: string;
  action: string;
  disabled?: boolean;
  /** Already sold: the card stays, greyed. */
  gone?: boolean;
  onAct: () => void;
}

/** Every row at a merchant, bought or sold: picture, name, what it does, price and one button. */
function WareCard({ picture, name, color, kind, children, warning, denial, price, action, disabled, gone, onAct }: WareCardProps) {
  return (
    <div className={`card ${gone ? 'card-off' : ''}`} style={{ borderColor: gone ? undefined : color }}>
      {picture}
      <div className="min-w-0 flex-1">
        <div className="card-title" style={{ color }}>{name}</div>
        {kind && <div className="card-note">{kind}</div>}
        {children && <div className="card-text">{children}</div>}
        {warning && <p className="card-note text-[var(--color-accent-amber)]">{warning}</p>}
        {denial && <p className="card-note text-[#ff8a74]">{denial}</p>}
      </div>
      <div className="card-side">
        <span className="ware-price">
          <Icon name="gold" />
          {price}
        </span>
        <Button size="sm" variant={disabled ? 'secondary' : 'primary'} disabled={disabled} onClick={onAct}>
          {action}
        </Button>
      </div>
    </div>
  );
}

interface BuyProps {
  bought: boolean;
  gold: number;
  onBuy: () => void;
}

function buyProps(t: TFn, { bought, gold, onBuy }: BuyProps, cost: number, done = 'delve.wares.sold') {
  const short = gold < cost;
  return {
    price: String(cost),
    disabled: bought || short,
    gone: bought,
    onAct: onBuy,
    action: bought ? t(done) : short ? t('delve.wares.needMore', { n: cost - gold }) : t('delve.wares.buy'),
  };
}

/** Width of the ItemTooltip, used to place the floating comparison. */
const COMPARE_TIP_WIDTH = 288;

/** One rolled piece on the arms rack; hovering shows what you're wearing in that slot. */
export function GearWareRow({ stock, character, ...buy }: BuyProps & { stock: GearStock; character?: Character }) {
  const { t } = useT();
  const rowRef = useRef<HTMLDivElement>(null);
  // In viewport coordinates and portalled to the body, so the scrolling shelf can't clip it.
  const [tipPos, setTipPos] = useState<{ top: number; left: number; anchorBottom: boolean } | null>(null);
  const rolled = stock.ref.rolled;
  const base = getItem(stock.ref.itemId);
  const rarity = rolled?.rarity ?? 'white';
  const color = GEAR_RARITY_COLOR[rarity];
  // Rings come in pairs: both worn rings are shown.
  const equippedRefs: ItemRef[] = character ? equippedRefsForItemSlot(character, stock.ref.itemId) : [];

  function showCompare() {
    const el = rowRef.current;
    if (!el || equippedRefs.length === 0) return;
    const r = el.getBoundingClientRect();
    const margin = 8;
    let left = r.left - COMPARE_TIP_WIDTH - margin;
    if (left < margin) left = Math.min(r.right + margin, window.innerWidth - COMPARE_TIP_WIDTH - margin);
    // Low rows grow their comparison upward so it never spills past the floor.
    const anchorBottom = r.top > window.innerHeight / 2;
    setTipPos({ top: anchorBottom ? r.bottom : r.top, left, anchorBottom });
  }

  return (
    <div ref={rowRef} onMouseEnter={showCompare} onMouseLeave={() => setTipPos(null)}>
      {tipPos &&
        equippedRefs.length > 0 &&
        createPortal(
          <div
            className="fixed z-50 hidden md:block pointer-events-none overflow-y-auto space-y-1"
            style={{ top: tipPos.top, left: tipPos.left, maxHeight: 'calc(100vh - 16px)', transform: tipPos.anchorBottom ? 'translateY(-100%)' : undefined }}
          >
            {equippedRefs.map((ref, i) => (
              <ItemTooltip key={`${ref.itemId}-${i}`} item={getItem(ref.itemId)} rolled={ref.rolled} rolledCost={rolledItemCost(ref)} hint={t('delve.wares.currentlyEquipped')} />
            ))}
          </div>,
          document.body,
        )}
      <WareCard
        picture={<ItemIcon item={base} gearRarity={rarity} />}
        name={localizedItemName(stock.ref)}
        color={color}
        kind={`${gearRarityLabel(rarity)} · ${base.kind === 'accessory' ? itemTypeLabel(base) : baseStatLine(base)}`}
        warning={character ? itemEquipNote(character, base) : null}
        denial={character ? equipDenialReason(character, stock.ref.itemId) : null}
        {...buyProps(t, buy, stock.cost)}
      >
        <ItemLines itemRef={stock.ref} character={character} />
      </WareCard>
    </div>
  );
}

/** The rare relic offer. Buying banks it for every life to come; it never enters the pack. */
export function LegendaryWareRow({ offer, ...buy }: BuyProps & { offer: LegendaryOffer }) {
  const { t, tc } = useT();
  return (
    <WareCard
      picture={<Icon name="relics" size={48} />}
      name={tc('legendaries', offer.legendaryId, 'name', offer.name)}
      color="var(--color-accent-gold)"
      kind={t('delve.wares.legendaryBanks')}
      {...buyProps(t, buy, offer.cost, 'delve.wares.bound')}
    >
      {tc('legendaries', offer.legendaryId, 'effect', getLegendary(offer.legendaryId)?.effect ?? '')}
    </WareCard>
  );
}

/** A piece of a set this soul has unlocked. It belongs to the run, like rolled gear. */
export function SetPieceWareRow({ stock, character, ...buy }: BuyProps & { stock: SetPieceStock; character?: Character }) {
  const { t, tc } = useT();
  const piece = getSetPiece(stock.pieceId);
  const set = setForPiece(stock.pieceId);
  const base = getItem(stock.ref.itemId);
  return (
    <WareCard
      picture={<ItemIcon item={base} gearRarity="set" />}
      name={tc('setGear', stock.pieceId, 'name', piece?.name ?? localizedItemName(stock.ref))}
      color={GEAR_RARITY_COLOR.set}
      kind={[set && tc('setGear', set.id, 'name', set.name), base.kind === 'accessory' ? itemTypeLabel(base) : baseStatLine(base)].filter(Boolean).join(' · ')}
      warning={character ? itemEquipNote(character, base) : null}
      denial={character ? equipDenialReason(character, stock.ref.itemId) : null}
      {...buyProps(t, buy, stock.cost)}
    >
      <ItemLines itemRef={stock.ref} character={character} />
    </WareCard>
  );
}

export function ConsumableWareRow({ item, ...buy }: BuyProps & { item: Item }) {
  const { t, tc } = useT();
  return (
    <WareCard picture={<ItemIcon item={item} />} name={tc('items', item.id, 'name', item.name)} {...buyProps(t, buy, item.cost)}>
      {consumableBlurb(item, t, tc)}
    </WareCard>
  );
}

interface SellWareRowProps {
  itemRef: ItemRef;
  price: number;
  onSell: () => void;
  /** The item was just sold and can be taken back for the same coin. */
  buyBack?: boolean;
}

export function SellWareRow({ itemRef, price, onSell, buyBack }: SellWareRowProps) {
  const { t } = useT();
  const base = getItem(itemRef.itemId);
  const rarity = itemRef.rolled?.rarity ?? 'white';
  return (
    <WareCard
      picture={<ItemIcon item={base} gearRarity={rarity} />}
      name={localizedItemName(itemRef)}
      color={GEAR_RARITY_COLOR[rarity]}
      kind={base.kind === 'accessory' ? itemTypeLabel(base) : baseStatLine(base)}
      price={`${buyBack ? '−' : '+'}${price}`}
      action={buyBack ? t('ui.shop.buyBack') : t('delve.wares.sell')}
      onAct={onSell}
    />
  );
}
