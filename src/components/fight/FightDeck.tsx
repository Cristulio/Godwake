import { useEffect, useRef } from 'react';
import { getItem } from '../../content/items';
import { getSpell } from '../../content/spells';
import type { Spell } from '../../schemas/spell';
import { casterSpellSlots } from '../../engine/character/actions';
import { intentsHidden, liveMonstersOf } from '../../engine/combat';
import { damageComing } from '../../engine/combat/attack/monsterIntent';
import { canDrink, potionIsFree } from '../../engine/combat/useItem';
import { computeAC } from '../../engine/character/derived';
import { martialFlavor, martialPointsLeft, martialPoolMax } from '../../engine/combat/martialResource';
import { canCastSpell, slotsAt } from '../../engine/combat/spells';
import { REGROWTH_TICKS, regrowthRange } from '../../engine/combat/spells/regrowth';
import { lootPicture } from '../loot/lootPicture';
import { powersWorn } from '../loot/powersWorn';
import { attackWeaponId, maxAttacksPerAction } from '../../engine/combat/attack/playerAttack';
import { useSettingsStore } from '../../stores/settingsStore';
import type { SpellSlotLevel } from '../../types/character';
import { useT } from '../../i18n/useT';
import { MoveNote, press } from '../combat/ActionBar';
import { useMoves, type Move } from '../combat/moves';
import { SlotPips } from '../combat/SlotPips';
import { SPELL_ICON } from '../combat/SpellPicker';
import type { Fight } from '../combat/useFight';
import { ItemIcon } from '../inventory/ItemIcon';
import { itemIconName } from '../inventory/itemIconName';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { useEscape } from '../ui/useEscape';
import { attackDamage, spellOutlook } from './cardDamage';
import { endNote } from './endNote';
import { heroMove } from './heroCards';
import { useFit } from './useFit';

/** Moves go by number, and the open spell book takes the whole keyboard. */
const KEYS = [...'1234567890'];
const BOOK_KEYS = [...'1234567890QWERTYUIOPASDFGHJKL'];
const POTION_KEYS = ['Q', 'W', 'R', 'T'];
const END_KEY = 'E';
/** Spells kept at hand, next to the book. */
const QUICK = 3;
const COST = { action: 'fight.action', bonus: 'fight.quick', free: 'fight.free' } as const;

interface Card extends Move {
  /** What it does, with its number. */
  says?: string;
  /** Why it can't be used now. */
  note?: string;
  /** The spell slot it takes, and how many of those are there. */
  slot?: { level: SpellSlotLevel; left: number; max: number };
}

/** The hero's side of the fight: what they have and can do on the left, and what is always there in the right corner. */
export function FightDeck({ fight }: { fight: Fight }) {
  const { t, tc } = useT();
  const { character, state, shown, waiting, aim, aimedAt, chosen, obviousTarget, pickingSpell, setPickingSpell, selectingTarget, handleTargetPicked, blockingModalOpen } = fight;
  const { attack, guard, moves, favour, end } = useMoves({
    character, state,
    onAttack: fight.handleAttackClick, onGuard: fight.handleGuard, onSecondWind: fight.handleSecondWind, onActionSurge: fight.handleActionSurge,
    onMartialOffense: fight.handleMartialOffense, onMartialDefense: fight.handleMartialDefense, onMartialDisrupt: fight.handleMartialDisrupt,
    onCunningAction: () => fight.setPickingCunning(true), onRage: fight.handleRage, onFlurry: fight.handleFlurry, onPatientDefense: fight.handlePatientDefense,
    onStunningStrike: fight.handleStunningStrike, onElementalBurst: fight.handleElementalBurst, onBardSong: fight.handleBardSong, onLayOnHands: fight.handleLayOnHands,
    onDivineSmite: fight.handleDivineSmite, onHuntersMark: fight.handleHuntersMarkClick, onWildShape: fight.handleWildShape,
    onSpells: () => setPickingSpell(true), onUseItem: () => fight.setPickingItem(true), onFavour: () => fight.setPickingFavour(true), onRingBell: fight.handleRingBell, onChoosePrey: fight.handleChoosePrey, onEndTurn: fight.handleEndTurn,
  });

  useEscape(() => setPickingSpell(false), pickingSpell);
  const saved = useSettingsStore((s) => s.quickSpells[character.classId]), saveQuick = useSettingsStore((s) => s.setQuickSpells);

  const { actionUsed, bonusActionUsed } = character.actionEconomy;
  const foes = liveMonstersOf(state);
  // With everybody down, the cards still say what they do.
  const target = aimedAt ?? chosen ?? foes[0]?.id ?? state.combatants.find((c) => c.kind === 'monster')?.id;
  const blow = target ? attackDamage(character, state, target) : null;
  const range = ([a, b]: [number, number]) => (a === b ? `${a}` : t('combat.aim.range', { a, b }));
  const swings = maxAttacksPerAction(character) - (actionUsed ? 0 : (state.playerAttacksThisTurn ?? 0));

  const says: Record<string, string> = {
    attack: blow ? t(swings > 1 ? 'fight.card.attackMany' : 'fight.card.attack', { dmg: range(blow), n: swings }) : '',
    guard: t('fight.card.guard'),
    'small-bell': t('fight.card.small-bell'),
    'hunters-eye': t('fight.card.hunters-eye'),
  };
  /** A spell in a few words: its damage as the rules work it out now, or what it is for. */
  const spellSays = ({ id, effectKey, target: reach }: Spell, full: string) => {
    if (id === 'shield') return t('fight.card.shield');
    if (effectKey === 'regrowth') return t('fight.card.healAgain', { ...regrowthRange(character), n: REGROWTH_TICKS });
    const it = target ? spellOutlook(character, state, id, target) : null;
    const turns = effectKey === 'hold-person' ? 2 : effectKey === 'soul-snare' ? 3 : 0;
    if (it && turns) return t('fight.card.hold', { n: Math.round(it.chance * 100), turns });
    if (it && effectKey === 'entangle') return t('fight.card.holdAll', { n: Math.round(it.chance * 100) });
    if (!it || it.damage[1] <= 0) return full;
    const says = t(reach === 'area' ? 'fight.card.spellAll' : 'fight.card.attack', { dmg: range(it.damage) });
    return it.kind === 'sure' ? t('fight.card.sure', { says }) : it.kind === 'save' && it.otherwise[1] > 0 ? t('fight.card.spellHalf', { says }) : says;
  };
  const weapon = attackWeaponId(character);
  const card = (m: Move): Card => {
    const own = heroMove(m.id, character, state, target, t);
    return { ...m, says: says[m.id] ?? own?.says ?? m.tip, tip: own?.more ?? m.tip, left: m.id === 'spells' ? undefined : m.left };
  };

  const max = casterSpellSlots(character) ?? {};
  const book = (character.resources.knownSpells ?? [])
    .map(getSpell)
    .filter((s) => s.level === 0 || (max[s.level as SpellSlotLevel] ?? 0) > 0)
    .sort((a, b) => a.level - b.level)
    .map((s): Card => {
      const check = canCastSpell(character, s.id, state), level = s.level as SpellSlotLevel;
      return {
        id: s.id, icon: SPELL_ICON[s.id] ?? s.damageType ?? 'spells', label: tc('spells', s.id, 'name', s.name), cost: s.castTime === 'bonus' ? 'bonus' : 'action', can: check.ok, run: () => fight.handleSpellPicked(s.id),
        tip: tc('spells', s.id, 'description', s.description), says: spellSays(s, tc('spells', s.id, 'description', s.description)), note: check.ok ? undefined : t(`combat.spellBlocked.${check.reason}`),
        slot: s.level === 0 ? undefined : { level, left: slotsAt(character, level), max: max[level]! },
      };
    });
  const quick = (saved ?? book.filter((m) => m.slot).slice(0, QUICK).map((m) => m.id)).filter((id) => book.some((m) => m.id === id)).slice(0, QUICK);
  const keep = (id: string) => saveQuick(character.classId, quick.includes(id) ? quick.filter((q) => q !== id) : [...quick, id]);

  // Guard already is the way to take less damage, for everybody.
  const others = [...moves.filter((m) => m.id !== 'defense' && !m.from), ...(favour ? [favour] : [])];
  const list: Card[] = [
    { ...card({ ...attack, left: undefined }), icon: weapon ? itemIconName(weapon) : attack.icon, from: weapon ?? undefined },
    ...others.flatMap((m) => (m.id === 'spells' ? [card(m), ...quick.map((id) => book.find((b) => b.id === id)!)] : [card(m)])),
    card(guard),
    // Last, so that no other move changes its number when one of these shows up.
    ...moves.filter((m) => m.from).map(card),
  ];

  const potions = new Map<string, { index: number; count: number }>();
  character.inventory.forEach(({ itemId }, index) => {
    if (getItem(itemId).kind !== 'consumable') return;
    const same = potions.get(itemId);
    if (same) same.count++;
    else potions.set(itemId, { index, count: 1 });
  });
  const over = state.status !== 'active', mine = state.turnOrder[state.currentTurnIndex] === 'player' && !over;
  const belt = [...potions].map(([id, { index, count }]) => {
    const item = getItem(id);
    const quick = !potionIsFree(state, character);
    return { id, item, count, quick, can: mine && canDrink(state, character, id), run: () => fight.handleUseItem(index) };
  });

  // One key per place. While a target is being chosen, the numbers belong to the enemies.
  const live = { list, book, belt, end, pickingSpell, targets: selectingTarget ? foes.map((c) => c.id) : null, off: waiting || over || blockingModalOpen, handleTargetPicked };
  const now = useRef(live);
  useEffect(() => { now.current = live; });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const { list, book, belt, end, pickingSpell, targets, off, handleTargetPicked } = now.current;
      if (off || e.ctrlKey || e.altKey || e.metaKey || e.repeat || (e.target as Element).matches?.('input, textarea') || document.querySelector('.modal')) return;
      const key = e.key.toUpperCase(), n = KEYS.indexOf(key);
      if (targets && n >= 0) {
        if (targets[n]) handleTargetPicked(targets[n]);
        return;
      }
      const it = pickingSpell ? book[BOOK_KEYS.indexOf(key)] : key === END_KEY ? end : POTION_KEYS.includes(key) ? belt[POTION_KEYS.indexOf(key)] : list[n];
      if (it?.can) press(it.run);
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  const martial = martialFlavor(shown.character);
  const slots = (Object.keys(max).map(Number) as SpellSlotLevel[]).filter((l) => (max[l] ?? 0) > 0);
  const powers = powersWorn(character);
  const coming = damageComing(state);
  const told = coming ? t('fight.coming', { n: coming }) : t(foes.some((c) => c.instance.intent?.misses) ? 'fight.comingMisses' : 'fight.comingNone');
  const pointAt = (m: Card) => m.id === 'attack';
  const side = useRef<HTMLDivElement>(null);
  const fit = useFit(side, [...list.map((m) => `${m.label}${m.says}`), powers.length, slots.length].join());
  /** What doesn't fit on the button goes in its note. */
  const noteOf = (m: Card) => (fit > 0 && m.says && m.says !== m.tip ? `${m.says}. ${m.tip}` : m.tip);
  /** With nobody to aim at there is nothing to say: aiming at nobody would close the note of the button itself. */
  const aimAhead = (byKey = false) => {
    const target = obviousTarget();
    if (target) aim(target, byKey);
  };
  const off = waiting || over;

  /** A square button like the ones in the corner of the window, its name, what it does and what it takes. */
  const key = (m: Card, by: string | undefined) => (
    <Tip key={m.id} mode="wrap" className="contents" content={m.tip && !(pointAt(m) && obviousTarget()) && <MoveNote label={m.label} cost={m.cost} price={m.note ?? m.price} text={noteOf(m)} />}>
      <button type="button" data-tutorial={m.tutorial} disabled={!m.can || off} aria-pressed={m.on} className={`fight-key ${m.on ? 'fight-key-on' : ''}`} onClick={() => press(m.run)}
        onPointerEnter={() => pointAt(m) && aimAhead()} onPointerLeave={() => pointAt(m) && aim(null)} onFocus={(e) => pointAt(m) && e.target.matches(':focus-visible') && aimAhead(true)} onBlur={() => pointAt(m) && aim(null)}>
        <span className="fight-box">{m.from && lootPicture(m.from) ? <img src={lootPicture(m.from)} alt="" draggable={false} /> : <Icon name={m.icon} size={48} />}{by && <kbd>{by}</kbd>}</span>
        <b>{m.label}</b>
        <span className="fight-cost">
          {m.slot && <span className="fight-slot"><i>{m.slot.level}</i><SlotPips left={m.slot.left} max={m.slot.max} /></span>}
          {m.left !== undefined && <em>{typeof m.left === 'number' ? t('fight.left', { n: m.left }) : m.left}</em>}
          {m.price && <em>{m.price}</em>}
          {m.cost !== 'free' && <i className={`fight-dot fight-dot-${m.cost}`} role="img" aria-label={t(COST[m.cost])} />}
        </span>
        {m.says && <span className="fight-says">{m.says}</span>}
      </button>
    </Tip>
  );

  return (
    <>
      <div ref={side} className="fight-side">
        <section className="fight-have" aria-label={character.name}>
          <h2>{character.name}</h2>
          <ul className="fight-uses">
            <li className={`fight-use ${mine && !actionUsed ? 'fight-use-on' : ''}`}><Tip content={t('fight.actionNote')}><i />{t('fight.action')}</Tip></li>
            <li className={`fight-use fight-use-quick ${mine && !bonusActionUsed ? 'fight-use-on' : ''}`}><Tip content={t('fight.quickNote')}><i />{t('fight.quick')}</Tip></li>
            <li><Tip className="fight-pool" content={t('fight.armorNote', { n: computeAC(shown.character) })}><Icon name="ac" /><span>{t('gear.fact.armor')}</span><b>{computeAC(shown.character)}</b></Tip></li>
          </ul>
          {martial && martialPoolMax(shown.character) > 0 && <p className="fight-pool"><span>{martial.pool}</span><SlotPips left={martialPointsLeft(shown.character)} max={martialPoolMax(shown.character)} /></p>}
          {slots.length > 0 && (
            <Tip className="fight-pool" content={t('fight.slotsNote')}>
              <span>{t('fight.slots')}</span>
              {slots.map((l) => <span key={l} className="fight-slot"><i>{l}</i><SlotPips left={slotsAt(shown.character, l)} max={max[l]!} label={t('combat.hud.slotAvailable', { lvl: l, n: slotsAt(shown.character, l), max: max[l]! })} /></span>)}
            </Tip>
          )}
          {powers.length > 0 && (
            <ul className="fight-powers">
              {powers.map(({ id, picture, name, rules }) => (
                <li key={id} className={shown.state.powerEvent?.itemId === id ? 'fight-power-on' : ''}>
                  <Tip content={<><b className="tip-title">{name}</b>{rules.map((rule) => <span key={rule}>{rule}</span>)}</>}>
                    <ItemIcon id={picture} size={44} />
                  </Tip>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="fight-moves">{list.map((m, i) => key(m, KEYS[i]))}</div>
      </div>

      {pickingSpell && (
        <section className="fight-book" aria-label={t('fight.book.title')}>
          <header>
            <h2>{t('fight.book.title')}</h2>
            <button type="button" className="stage-btn" onClick={() => setPickingSpell(false)}>{t('fight.back')} (Esc)</button>
          </header>
          <div className="fight-pages">
            {book.map((m, i) => {
              const at = quick.indexOf(m.id), full = at < 0 && quick.length >= QUICK;
              return (
                <div key={m.id} className="fight-page">
                  {key(m, BOOK_KEYS[i])}
                  <button type="button" className={`fight-keep ${at < 0 ? '' : 'fight-keep-on'}`} disabled={full} title={t(at >= 0 ? 'fight.book.remove' : full ? 'fight.book.full' : 'fight.book.save')} onClick={() => keep(m.id)}>
                    {at < 0 ? t('fight.book.save') : t('fight.book.saved', { n: at + 1 })}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="fight-always">
        {belt.map(({ id, item, count, quick, can, run }, i) => (
          <Tip key={id} mode="wrap" className="contents" content={<MoveNote label={tc('items', id, 'name', item.name)} cost={quick ? 'bonus' : 'free'} text={tc('items', id, 'description', item.kind === 'consumable' ? (item.description ?? '') : '')} />}>
            <button type="button" className="fight-potion" disabled={!can || off} aria-label={tc('items', id, 'name', item.name)} onClick={() => press(run)}>
              <Icon name={itemIconName(id)} size={48} />
              {POTION_KEYS[i] && <kbd>{POTION_KEYS[i]}</kbd>}
              <em>{count}</em>
            </button>
          </Tip>
        ))}
        <Tip mode="wrap" className="contents" content={t(endNote(character))}>
          <button type="button" className={`fight-end ${end.on ? 'fight-end-now' : ''}`} disabled={!end.can || off} onClick={() => press(end.run)}>
            <kbd>{END_KEY}</kbd>
            <b>{end.label}</b>
            <small>{intentsHidden(character) ? t('fight.comingHidden') : told}</small>
          </button>
        </Tip>
      </section>
    </>
  );
}
