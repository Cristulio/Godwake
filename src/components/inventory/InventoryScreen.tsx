import { useRef, useState, type DragEvent } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { SceneActor } from '../ui/Scene';
import { Stage } from '../ui/Stage';
import { useEscape } from '../ui/useEscape';
import { chapterScene } from '../../assets/scenes';
import { getItem } from '../../content/items';
import { getClass } from '../../content/classes';
import { GEAR_SETS, setSize, setProgress } from '../../content/sets';
import { computeAC, critRange } from '../../engine/character/derived';
import { slotForItem, canDualWield, equipDenialReason, equippedInventoryIndices, itemEquipNote, type EquipSlot } from '../../engine/character/equip';
import { martialArtsWeaponId, monkUnarmedDamageEdge } from '../../engine/combat/monk';
import { currentRoom } from '../../engine/delve';
import { equippedSetIds } from '../../engine/items';
import { swingAffixMods } from '../../engine/items/affixMods';
import type { Item, ItemRef } from '../../schemas/item';
import type { Character } from '../../types/character';
import { sceneSpot } from '../delve/roomScene';
import { consumableBlurb } from '../delve/MerchantWares';
import { ItemIcon } from './ItemIcon';
import { ItemLines } from './ItemLines';
import { GEAR_RARITY_COLOR, refRarity } from './rarity';
import { baseStatLine, localizedItemName } from './itemDisplay';
import { useT } from '../../i18n/useT';

const DND_ITEM = 'application/x-godwake-inv-idx';
const DND_SLOT = 'application/x-godwake-slot';

const SLOT_ICON: Record<EquipSlot, string> = {
  mainHand: 'attack',
  offHand: 'shield',
  armor: 'medium',
  helm: 'helm',
  amulet: 'amulet',
  belt: 'belt',
  ring1: 'ring',
  ring2: 'ring',
  boots: 'boots',
};
const SLOTS = Object.keys(SLOT_ICON) as EquipSlot[];

const GROUPS: [string, Item['kind']][] = [
  ['weapons', 'weapon'],
  ['armor', 'armor'],
  ['accessories', 'accessory'],
  ['consumables', 'consumable'],
];

/** The places an item could go: a ring fits either hand. */
function slotsFor(itemId: string | undefined): EquipSlot[] {
  const slot = itemId ? slotForItem(itemId) : null;
  if (!slot) return [];
  return slot === 'ring1' || slot === 'ring2' ? ['ring1', 'ring2'] : [slot];
}

export function InventoryScreen() {
  const { t, tc } = useT();
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const goToHub = useGameStore((s) => s.goToHub);
  const goToDelve = useGameStore((s) => s.goToDelve);
  const equip = useGameStore((s) => s.equipFromInventory);
  const equipToSlot = useGameStore((s) => s.equipToSlot);
  const unequip = useGameStore((s) => s.unequipSlot);
  const [pointedAt, setPointedAt] = useState<string>();
  const wornRef = useRef<HTMLElement>(null);
  const back = delve ? goToDelve : goToHub;
  useEscape(back);

  if (!character) return null;

  const scene = delve ? chapterScene(currentRoom(delve)?.chapter ?? 1, 'vista') : 'souls';
  const spot = delve ? sceneSpot(scene) : { x: 182, y: 196 };
  const crit = critRange(character, swingAffixMods(character, 'mainHand'))[0] ?? 20;
  const worn = equippedInventoryIndices(character);
  const pack = character.inventory.map((ref, idx) => ({ ref, idx, item: getItem(ref.itemId) })).filter(({ idx }) => !worn.has(idx));
  const hot = slotsFor(pointedAt);

  function point(itemId: string) {
    setPointedAt(itemId);
    wornRef.current?.querySelector(`[data-slot="${slotsFor(itemId)[0]}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }

  const drop = (type: string, act: (data: string) => void) => ({
    onDragOver: (e: DragEvent) => e.dataTransfer.types.includes(type) && e.preventDefault(),
    onDrop: (e: DragEvent) => {
      const data = e.dataTransfer.getData(type);
      if (!data) return;
      e.preventDefault();
      act(data);
    },
  });

  return (
    <Stage
      wide
      scene={scene}
      look={spot.x + 10}
      cast={<SceneActor id={`hero-${character.classId}`} label={tc('classes', character.classId, 'name', getClass(character.classId).name)} x={spot.x} y={spot.y} />}
      title={t('ui.map.pack')}
      kicker={character.name}
      bar={
        <>
          <Tip className="chip" content={t('ui.map.hpTitle')}>
            <Icon name="hp" />
            {character.hp.current}/{character.hp.max}
          </Tip>
          <Tip className="chip" content={t('screens.inventory.acTitle')}>
            <Icon name="ac" />
            {computeAC(character)}
          </Tip>
          <Tip className="chip" content={t('screens.inventory.critTitle')}>
            <Icon name="precision" />
            {crit < 20 ? `${crit}-20` : 20}
          </Tip>
          <Tip className="chip" content={t('ui.map.goldTitle')}>
            <Icon name="gold" />
            {character.goldInPocket}
          </Tip>
        </>
      }
      actions={
        <Button variant="primary" onClick={back}>
          {t(delve ? 'screens.inventory.backToDelve' : 'hub.backWakeford')}
        </Button>
      }
    >
      <div className="pack-cols">
        <section ref={wornRef} className="pack-col">
          <h2 className="section-title">{t('screens.inventory.equipped')}</h2>
          {SLOTS.map((slot) => (
            <div key={slot} data-slot={slot} className={hot.includes(slot) ? 'slot-hot' : undefined} {...drop(DND_ITEM, (idx) => equipToSlot(Number(idx), slot))}>
              <WornCard slot={slot} character={character} onTakeOff={() => unequip(slot)} />
            </div>
          ))}
          <SetCards character={character} />
        </section>
        <section className="pack-col" {...drop(DND_SLOT, (slot) => unequip(slot as EquipSlot))}>
          {pack.length === 0 && (
            <>
              <h2 className="section-title">{t('ui.map.pack')}</h2>
              <p className="card-note">{t('screens.inventory.empty')}</p>
            </>
          )}
          {GROUPS.map(([key, kind]) => {
            const entries = pack.filter(({ item }) => item.kind === kind);
            if (entries.length === 0) return null;
            const shown = kind === 'consumable' ? entries.filter((e, i) => entries.findIndex((o) => o.item.id === e.item.id) === i) : entries;
            return (
              <div key={key} className="flex flex-col gap-2.5">
                <h2 className="section-title">{t(`screens.inventory.group.${key}`)}</h2>
                {shown.map(({ ref, idx, item }) => (
                  <PackCard
                    key={idx}
                    itemRef={ref}
                    idx={idx}
                    character={character}
                    count={kind === 'consumable' ? entries.filter((e) => e.item.id === item.id).length : 1}
                    onPoint={() => point(ref.itemId)}
                    onLeave={() => setPointedAt(undefined)}
                    onWear={() => equip(idx)}
                  />
                ))}
              </div>
            );
          })}
        </section>
      </div>
    </Stage>
  );
}

function WornCard({ slot, character, onTakeOff }: { slot: EquipSlot; character: Character; onTakeOff: () => void }) {
  const { t } = useT();
  const ref = character.equipped[slot];
  const slotName = t(slot === 'offHand' && canDualWield(character) ? 'screens.inventory.slot.offHandDual' : `screens.inventory.slot.${slot}`);
  if (!ref) {
    const fists = slot === 'mainHand' && character.classId === 'monk' ? getItem(martialArtsWeaponId(character)) : null;
    return (
      <div className={`card items-center ${fists ? '' : 'card-off'}`}>
        <Icon name={fists ? 'fists' : SLOT_ICON[slot]} size={48} />
        <div>
          <div className="card-title">{fists ? t('screens.inventory.unarmedName') : slotName}</div>
          <div className="card-note">
            {fists?.kind === 'weapon' ? t('screens.inventory.unarmedLine', { die: fists.damage, edge: monkUnarmedDamageEdge(character) }) : t('screens.inventory.slotEmpty')}
          </div>
        </div>
      </div>
    );
  }
  const item = getItem(ref.itemId);
  const rarity = refRarity(ref);
  const color = rarity === 'white' ? undefined : GEAR_RARITY_COLOR[rarity];
  const warning = itemEquipNote(character, item);
  return (
    <div className="card" style={{ borderColor: color }} draggable onDragStart={(e) => e.dataTransfer.setData(DND_SLOT, slot)} onDoubleClick={onTakeOff}>
      <ItemIcon item={item} gearRarity={rarity} />
      <div className="min-w-0 flex-1">
        <div className="card-title" style={{ color }}>{localizedItemName(ref)}</div>
        <div className="card-note">{item.kind === 'accessory' ? slotName : `${slotName} · ${baseStatLine(item)}`}</div>
        <ItemLines itemRef={ref} character={character} />
        {warning && <p className="card-note text-[var(--color-accent-amber)]">{warning}</p>}
      </div>
      <Button size="sm" onClick={onTakeOff}>{t('screens.inventory.takeOff')}</Button>
    </div>
  );
}

interface PackCardProps {
  itemRef: ItemRef;
  idx: number;
  character: Character;
  count: number;
  onPoint: () => void;
  onLeave: () => void;
  onWear: () => void;
}

function PackCard({ itemRef, idx, character, count, onPoint, onLeave, onWear }: PackCardProps) {
  const { t, tc } = useT();
  const item = getItem(itemRef.itemId);
  const rarity = refRarity(itemRef);
  const color = rarity === 'white' ? undefined : GEAR_RARITY_COLOR[rarity];
  const wearable = slotForItem(itemRef.itemId) !== null;
  const denial = wearable ? equipDenialReason(character, itemRef.itemId) : null;
  const warning = denial ? null : itemEquipNote(character, item);
  const canWear = wearable && !denial;
  return (
    <div
      className="card"
      style={{ borderColor: color }}
      draggable={canWear}
      onDragStart={(e) => e.dataTransfer.setData(DND_ITEM, String(idx))}
      onMouseEnter={onPoint}
      onFocus={onPoint}
      onMouseLeave={onLeave}
      onBlur={onLeave}
    >
      <ItemIcon item={item} gearRarity={rarity} />
      <div className="min-w-0 flex-1">
        <div className="card-title" style={{ color }}>
          {localizedItemName(itemRef)}
          {count > 1 && ` ×${count}`}
        </div>
        <div className="card-note">{item.kind === 'consumable' ? consumableBlurb(item, t, tc) : baseStatLine(item)}</div>
        <ItemLines itemRef={itemRef} character={character} />
        {warning && <p className="card-note text-[var(--color-accent-amber)]">{warning}</p>}
        {denial && <p className="card-note text-[#ff8a74]">{denial}</p>}
      </div>
      {canWear && (
        <Button size="sm" variant="primary" onClick={onWear}>
          {t('screens.inventory.wear')}
        </Button>
      )}
    </div>
  );
}

/** Every set with a piece on, and which of its bonuses are awake. */
function SetCards({ character }: { character: Character }) {
  const { t, tc } = useT();
  const wornIds = equippedSetIds(character);
  return GEAR_SETS.filter((s) => setProgress(s, wornIds) > 0).map((s) => {
    const have = setProgress(s, wornIds);
    return (
      <div key={s.id} className="card flex-col gap-1" style={{ borderColor: GEAR_RARITY_COLOR.set }}>
        <div className="card-title" style={{ color: GEAR_RARITY_COLOR.set }}>{tc('setGear', s.id, 'name', s.name)}</div>
        <div className="card-note">{t('hub.setGear.equippedCount', { n: have, total: setSize(s) })}</div>
        <ul className="card-text ware-bonuses">
          {s.bonuses.map((tier) => (
            <li key={tier.piecesRequired} className={have >= tier.piecesRequired ? undefined : 'opacity-50'}>
              {tc('setGear', `${s.id}.bonus`, String(tier.piecesRequired), tier.label)}
            </li>
          ))}
        </ul>
      </div>
    );
  });
}
