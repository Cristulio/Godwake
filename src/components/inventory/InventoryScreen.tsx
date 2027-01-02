import { useGameStore } from '../../stores/gameStore';
import { chapterScene } from '../../assets/scenes';
import { getClass } from '../../content/classes';
import { getItem } from '../../content/items';
import { martialArtsWeaponId } from '../../engine/combat/monk';
import { EQUIP_SLOTS, type EquipSlot } from '../../engine/character/equip';
import { critRange } from '../../engine/character/derived';
import { currentRoom } from '../../engine/delve';
import { growth, statOf } from '../../engine/items';
import type { Character } from '../../types/character';
import { RunBar } from '../delve/RunBar';
import { sceneSpot } from '../delve/roomScene';
import { Rules } from '../loot/ItemWords';
import { factsOf, type Fact } from '../loot/outlook';
import { useItemWords } from '../loot/useItemWords';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { OpenStage } from '../ui/OpenStage';
import { SceneActor } from '../ui/Scene';
import { useEscape } from '../ui/useEscape';
import { useT } from '../../i18n/useT';
import { ItemIcon } from './ItemIcon';

/** In scene pixels: to the right of everything there is to read. */
const HERO_X = 306;
const EMPTY: Record<EquipSlot, string> = { mainHand: 'fists', offHand: 'charm', helm: 'helm', armor: 'medium', boots: 'boots' };
const FACT_ICON: Record<Fact, string> = { damage: 'attack', spells: 'spells', armor: 'ac', hp: 'hp' };

/** What the hero wears in the five places, the relics, and the potions. There is nothing to tidy: gear goes on when it is taken. */
export function InventoryScreen() {
  const { t, tc } = useT();
  const { nameOf } = useItemWords();
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const goToHub = useGameStore((s) => s.goToHub);
  const goToDelve = useGameStore((s) => s.goToDelve);
  const back = delve ? goToDelve : goToHub;
  useEscape(back);
  if (!character) return null;

  const scene = delve ? chapterScene(currentRoom(delve)?.chapter ?? 1, 'vista') : 'souls';
  const facts = factsOf(character), crit = critRange(character)[0] ?? 20;
  const potions = [...new Set(character.inventory.map((r) => r.itemId))];
  const relics = character.powerRelics ?? [];

  return (
    <OpenStage
      className="open-level"
      scene={scene}
      look={HERO_X}
      cast={<SceneActor id={`hero-${character.classId}`} label={tc('classes', character.classId, 'name', getClass(character.classId).name)} x={HERO_X} y={delve ? sceneSpot(scene).y : 196} flip />}
      title={t('gear.title')}
      kicker={character.name}
      bar={delve ? <RunBar /> : undefined}
      actions={
        <Button variant="primary" size="lg" onClick={back}>
          {t(delve ? 'gear.back' : 'hub.backWakeford')}
        </Button>
      }
    >
      <ul className="gear-facts">
        {(Object.entries(facts) as [Fact, [number, number]][]).map(([fact, [a, b]]) => (
          <li key={fact}>
            <Icon name={FACT_ICON[fact]} />
            {t(`gear.fact.${fact}`)}
            <b>{a === b ? `${fact === 'spells' ? '+' : ''}${a}` : t('gear.range', { a, b })}</b>
          </li>
        ))}
        <li>
          <Icon name="precision" />
          {t('gear.crit')}
          <b>{crit < 20 ? t('gear.range', { a: crit, b: 20 }) : 20}</b>
        </li>
      </ul>
      <div className="wares">
        {EQUIP_SLOTS.map((slot) => (
          <Worn key={slot} slot={slot} character={character} />
        ))}
      </div>
      {relics.length > 0 && (
        <>
          <h2 className="section-title">{t('gear.relics')}</h2>
          <div className="wares wares-small">
            {relics.map((id) => (
              <article key={id} className="card">
                <ItemIcon id={id} size={64} />
                <div className="ware-words">
                  <h3 className="card-title">{nameOf(id)}</h3>
                  <Rules id={id} />
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      <h2 className="section-title">{t('gear.potions')}</h2>
      {potions.length === 0 && <p className="card-note">{t('gear.noPotions')}</p>}
      <div className="wares wares-small">
        {potions.map((id) => {
          const item = getItem(id);
          return (
            <article key={id} className="card">
              <ItemIcon id={id} />
              <div className="ware-words">
                <h3 className="card-title">
                  {nameOf(id)} ×{character.inventory.filter((r) => r.itemId === id).length}
                </h3>
                {item.kind === 'consumable' && <span>{tc('items', id, 'description', item.description ?? '')}</span>}
              </div>
            </article>
          );
        })}
      </div>
    </OpenStage>
  );
}

/** One of the five places. */
function Worn({ slot, character }: { slot: EquipSlot; character: Character }) {
  const { t } = useT();
  const { nameOf, placeName, placeOf, flavorOf } = useItemWords();
  const ref = character.equipped[slot];
  if (!ref) {
    const fists = slot === 'mainHand' && character.classId === 'monk' ? martialArtsWeaponId(character) : null;
    return (
      <article className={`card ${fists ? '' : 'card-off'}`}>
        <span className="item-icon" style={{ width: 72, height: 72 }}>
          <Icon name={EMPTY[slot]} size={48} />
        </span>
        <div className="ware-words">
          <h3 className="card-title">{fists ? nameOf(fists) : placeName(slot)}</h3>
          <span className="item-place">{fists ? placeName(slot) : t('gear.empty')}</span>
        </div>
      </article>
    );
  }
  const level = ref.level ?? 0, flavor = flavorOf(ref.itemId);
  const more = growth(slot, ref.itemId, level), stat = statOf(slot, ref.itemId);
  return (
    <article className="card">
      <ItemIcon id={ref.itemId} size={72} />
      <div className="ware-words">
        <h3 className="card-title">{nameOf(ref.itemId)}</h3>
        <span className="item-place">{placeOf(ref.itemId)}</span>
        {level > 0 && <span className="item-number">{t('gear.number', { n: more, fact: t(`gear.fact.${stat === 'damage' && character.classId === 'wizard' ? 'spells' : stat}`), chapter: level })}</span>}
        <Rules id={ref.itemId} character={character} />
        {flavor && <span className="item-flavor">{flavor}</span>}
      </div>
    </article>
  );
}
