import type { ReactNode } from 'react';
import { getItem } from '../../content/items';
import { choosesGift } from '../../engine/character/gifts';
import { playSfx } from '../../engine/audio';
import { useGameStore } from '../../stores/gameStore';
import { useDelveStore } from '../../stores/delveStore';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { ItemIcon } from '../inventory/ItemIcon';
import { baseStatLine, itemTypeLabel } from '../inventory/itemDisplay';
import { getClass } from '../../content/classes';
import { BlessingCard } from '../ui/BlessingCard';
import { OpenStage } from '../ui/OpenStage';
import { SceneActor } from '../ui/Scene';
import { GiftCard } from './GiftCard';
import { RunBar } from './RunBar';
import { sceneSpot } from './roomScene';

const SCENE = 'grove';

function FirstItem({ id, onPick }: { id: string; onPick: () => void }) {
  const { t } = useT();
  const item = getItem(id);
  return (
    <button type="button" className="card" onClick={onPick}>
      <ItemIcon item={item} gearRarity="purple" />
      <span className="flex flex-col gap-1 min-w-0">
        <span className="card-title">{t(`powers.${id}.name`)}</span>
        <span className="card-note">{item.kind === 'accessory' ? itemTypeLabel(item) : baseStatLine(item)}</span>
        <span className="card-text">{t(`powers.${id}.power`)}</span>
        <span className="card-note font-narrative italic">{t(`powers.${id}.flavor`)}</span>
      </span>
    </button>
  );
}

/** The start of a life: one gift from the ones on offer, and what some of them let the hero pick. */
export function GiftRoom({ character }: { character: Character }) {
  const { t, tc } = useT();
  const firstPick = useDelveStore((s) => s.delve?.firstPick);
  const chooseGift = useGameStore((s) => s.chooseGift);
  const takeFirstPick = useGameStore((s) => s.takeFirstPick);
  const spot = sceneSpot(SCENE);

  const stage = (words: 'choose' | 'item' | 'blessing', cards: ReactNode) => (
    <OpenStage
      key={words}
      scene={SCENE}
      look={spot.x}
      flip={spot.flip}
      title={t(`gifts.${words}.title`)}
      caption={t(`gifts.${words}.told`)}
      bar={<RunBar />}
      cast={<SceneActor id={`hero-${character.classId}`} label={tc('classes', character.classId, 'name', getClass(character.classId).name)} x={spot.x} y={spot.y} flip={spot.flip} />}
    >
      {cards}
    </OpenStage>
  );
  const first = (id: string) => () => {
    playSfx('shrine_chime');
    takeFirstPick(id);
  };

  if (choosesGift(character)) {
    return stage('choose', character.giftOffer!.map((gift) => (
      <GiftCard key={gift} gift={gift} character={character} onPick={() => { playSfx('shrine_chime'); chooseGift(gift); }} />
    )));
  }
  if (!firstPick) return null;
  return 'items' in firstPick
    ? stage('item', firstPick.items.map((id) => <FirstItem key={id} id={id} onPick={first(id)} />))
    : stage('blessing', firstPick.blessings.map((id) => <BlessingCard key={id} blessingId={id} onPick={first(id)} />));
}
