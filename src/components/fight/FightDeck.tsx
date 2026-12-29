import { useEffect, useRef } from 'react';
import { getItem } from '../../content/items';
import { NAMED_GEAR } from '../../content/items/named';
import { getSpell } from '../../content/spells';
import { casterSpellSlots } from '../../engine/character/actions';
import { liveMonstersOf } from '../../engine/combat';
import { computeAC } from '../../engine/character/derived';
import { martialFlavor, martialOffenseAttackBonus, martialOffenseDamage, martialPointsLeft, martialPoolMax } from '../../engine/combat/martialResource';
import { canCastSpell, slotsAt } from '../../engine/combat/spells';
import { maxAttacksPerAction } from '../../engine/combat/attack/playerAttack';
import type { SpellSlotLevel } from '../../types/character';
import { useT } from '../../i18n/useT';
import { MoveNote, press } from '../combat/ActionBar';
import { useMoves, type Move } from '../combat/moves';
import { SlotPips } from '../combat/SlotPips';
import { SCOPE, SPELL_ICON } from '../combat/SpellPicker';
import type { Fight } from '../combat/useFight';
import { itemIconName } from '../inventory/itemIconName';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { useEscape } from '../ui/useEscape';
import { attackDamage, spellDamage } from './cardDamage';
import { endNote } from './endNote';

/** Cards go by number, and the open spell book by the keyboard's own rows. */
const KEYS = [['1', '2', '3', '4', '5', '6', '7', '8'], ['Q', 'W', 'E', 'R', 'T', 'Y', 'U'], ['A', 'S', 'D', 'F', 'G', 'H', 'J']];
const POTION_KEYS = ['Q', 'W', 'R'];
const END_KEY = 'E';
/** More cards than this and the spells go to a page of their own. */
const HAND = 7;
/** Spells in one row of the open book: wide enough for a long name and the marks of its slot. */
const BOOK_ROW = 5;

/** Spells without damage that have words of their own for a card. */
const SHORT = new Set(['shield', 'hold-person']);
const COST = { action: 'fight.action', bonus: 'fight.quick', free: 'fight.free' } as const;

interface Card extends Move {
  /** What it does, with its number. */
  says?: string;
  /** Who it reaches, or why it can't be used now. */
  note?: string;
  /** The spell slot it takes, and how many of those are there. */
  slot?: { level: SpellSlotLevel; left: number; max: number };
}

/** The hero's side of the fight: what they have on the left, what they can do in the middle, and what is always there on the right. */
export function FightDeck({ fight }: { fight: Fight }) {
  const { t, tc } = useT();
  const { character, state, shown, rolling, isResolved, aim, aimedAt, obviousTarget, pickingSpell, setPickingSpell, selectingTarget, handleTargetPicked, blockingModalOpen } = fight;
  const { attack, guard, moves, favour, end } = useMoves({
    character, state,
    onAttack: fight.handleAttackClick, onGuard: fight.handleGuard, onSecondWind: fight.handleSecondWind, onActionSurge: fight.handleActionSurge,
    onMartialOffense: fight.handleMartialOffense, onMartialDefense: fight.handleMartialDefense, onMartialDisrupt: fight.handleMartialDisrupt,
    onCunningAction: () => fight.setPickingCunning(true), onRage: fight.handleRage, onFlurry: fight.handleFlurry, onPatientDefense: fight.handlePatientDefense,
    onStunningStrike: fight.handleStunningStrike, onElementalBurst: fight.handleElementalBurst, onBardSong: fight.handleBardSong, onLayOnHands: fight.handleLayOnHands,
    onDivineSmite: fight.handleDivineSmite, onHuntersMark: fight.handleHuntersMarkClick, onWildShape: fight.handleWildShape,
    onSpells: () => setPickingSpell(true), onUseItem: () => fight.setPickingItem(true), onFavour: () => fight.setPickingFavour(true), onEndTurn: fight.handleEndTurn,
  });

  useEscape(() => setPickingSpell(false), pickingSpell);

  const { actionUsed, bonusActionUsed } = character.actionEconomy;
  const foes = liveMonstersOf(state);
  // With everybody down, the cards still say what they do.
  const target = aimedAt ?? foes[0]?.id ?? state.combatants.find((c) => c.kind === 'monster')?.id;
  const blow = target ? attackDamage(character, state, target) : null;
  const range = ([a, b]: [number, number]) => (a === b ? `${a}` : t('combat.aim.range', { a, b }));
  const swings = maxAttacksPerAction(character) - (actionUsed ? 0 : (state.playerAttacksThisTurn ?? 0));

  const says: Record<string, string> = {
    attack: blow ? t(swings > 1 ? 'fight.card.attackMany' : 'fight.card.attack', { dmg: range(blow), n: swings }) : '',
    guard: t('fight.card.guard'),
    'second-wind': t('fight.card.secondWind', { a: 2 + character.level, b: 20 + character.level }),
    surge: t('fight.card.surge'),
    offense: t(martialOffenseAttackBonus(character) ? 'fight.card.offenseHit' : 'fight.card.offense', { dmg: martialOffenseDamage(character), hit: martialOffenseAttackBonus(character) }),
    disrupt: t('fight.card.disrupt'),
    mark: t('fight.card.mark'),
    spells: t('fight.card.spells'),
  };
  /** A spell in a few words: its damage as the rules work it out now, or what it is for. */
  const spellSays = (id: string, area: boolean, full: string) => {
    const damage = target && spellDamage(character, state, id, target);
    return damage && damage[1] > 0 ? t(area ? 'fight.card.spellAll' : 'fight.card.attack', { dmg: range(damage) }) : SHORT.has(id) ? t(`fight.card.${id}`) : full;
  };
  const card = (m: Move): Card => ({ ...m, says: says[m.id] ?? m.tip, left: m.id === 'spells' ? undefined : m.left });

  const max = casterSpellSlots(character) ?? {};
  const book = (): Card[] =>
    (character.resources.knownSpells ?? [])
      .map(getSpell)
      .filter((s) => s.level === 0 || (max[s.level as SpellSlotLevel] ?? 0) > 0)
      .sort((a, b) => a.level - b.level)
      .map((s): Card => {
        const check = canCastSpell(character, s.id), level = s.level as SpellSlotLevel;
        return {
          id: s.id, icon: SPELL_ICON[s.id] ?? s.damageType ?? 'spells', label: tc('spells', s.id, 'name', s.name), cost: s.castTime === 'bonus' ? 'bonus' : 'action', can: check.ok, run: () => fight.handleSpellPicked(s.id),
          tip: tc('spells', s.id, 'description', s.description), says: spellSays(s.id, s.target === 'area', tc('spells', s.id, 'description', s.description)), note: check.ok ? t(SCOPE[s.target]) : t(`combat.spellBlocked.${check.reason}`),
          slot: s.level === 0 ? undefined : { level, left: slotsAt(character, level), max: max[level]! },
        };
      });

  let rows: Card[][];
  if (pickingSpell) {
    const back: Card = { id: 'back', icon: 'back', label: t('fight.back'), cost: 'free', can: true, run: () => setPickingSpell(false), tip: '' };
    const page = [...book(), back], wide = Math.max(BOOK_ROW, Math.ceil(page.length / KEYS.length));
    rows = Array.from({ length: Math.ceil(page.length / wide) }, (_, r) => page.slice(r * wide, (r + 1) * wide));
  } else {
    const others = [...moves, ...(favour ? [favour] : [])];
    const open = others.some((m) => m.id === 'spells') && others.length + 1 + (character.resources.knownSpells?.length ?? 0) <= HAND;
    rows = [[card({ ...attack, left: undefined }), ...others.flatMap((m) => (m.id === 'spells' && open ? book() : [card(m)])), card(guard)]];
  }

  const potions = new Map<string, { index: number; count: number }>();
  character.inventory.forEach(({ itemId }, index) => {
    if (getItem(itemId).kind !== 'consumable') return;
    const same = potions.get(itemId);
    if (same) same.count++;
    else potions.set(itemId, { index, count: 1 });
  });
  const mine = state.turnOrder[state.currentTurnIndex] === 'player' && state.status === 'active';
  const belt = [...potions].map(([id, { index, count }]) => {
    const item = getItem(id);
    const quick = item.kind === 'consumable' && item.actionCost === 'bonus';
    return { id, item, count, quick, can: mine && !(quick ? bonusActionUsed : actionUsed), run: () => fight.handleUseItem(index) };
  });

  // One key per place. While a target is being chosen, the numbers belong to the enemies.
  const live = { rows, belt, end, pickingSpell, targets: selectingTarget ? foes.map((c) => c.id) : null, off: rolling || isResolved || blockingModalOpen, handleTargetPicked };
  const now = useRef(live);
  useEffect(() => { now.current = live; });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const { rows, belt, end, pickingSpell, targets, off, handleTargetPicked } = now.current;
      if (off || e.ctrlKey || e.altKey || e.metaKey || e.repeat || (e.target as Element).matches?.('input, textarea') || document.querySelector('.modal, .fight-log')) return;
      const key = e.key.toUpperCase(), r = KEYS.findIndex((row) => row.includes(key)), i = KEYS[r]?.indexOf(key) ?? -1;
      if (targets && r === 0) {
        if (targets[i]) handleTargetPicked(targets[i]);
        return;
      }
      const it = !pickingSpell && key === END_KEY ? end : !pickingSpell && POTION_KEYS.includes(key) ? belt[POTION_KEYS.indexOf(key)] : rows[r]?.[i];
      if (it?.can) press(it.run);
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  const martial = martialFlavor(shown.character);
  const slots = (Object.keys(max).map(Number) as SpellSlotLevel[]).filter((l) => (max[l] ?? 0) > 0);
  const powers = NAMED_GEAR.filter(({ id }) => Object.values(character.equipped).some((worn) => worn?.itemId === id));
  const coming = foes.reduce((n, { instance: { intent } }) => n + (intent?.kind === 'windup' && !intent.imminent ? 0 : (intent?.damageMax ?? 0) * (intent?.hits ?? 1)), 0);
  const wide = Math.max(...rows.map((r) => r.length)), last = rows.length - 1, spare = pickingSpell ? wide - rows[last].length : 0;
  const pointAt = (m: Card) => m.id === 'attack';

  return (
    <div className="fight-deck">
      <section className="fight-have" aria-label={character.name}>
        <h2>{character.name}</h2>
        <ul className="fight-uses">
          <li className={`fight-use ${mine && !actionUsed ? 'fight-use-on' : ''}`}><Tip content={t('fight.actionNote')}><i />{t('fight.action')}</Tip></li>
          <li className={`fight-use fight-use-quick ${mine && !bonusActionUsed ? 'fight-use-on' : ''}`}><Tip content={t('fight.quickNote')}><i />{t('fight.quick')}</Tip></li>
        </ul>
        <Tip className="fight-pool" content={t('fight.armorNote', { n: computeAC(shown.character) })}><Icon name="ac" /><span>{t('fight.gear.armor')}</span><b>{computeAC(shown.character)}</b></Tip>
        {martial && martialPoolMax(shown.character) > 0 && <p className="fight-pool"><span>{martial.pool}</span><SlotPips left={martialPointsLeft(shown.character)} max={martialPoolMax(shown.character)} /></p>}
        {slots.length > 0 && (
          <Tip className="fight-pool" content={t('fight.slotsNote')}>
            <span>{t('fight.slots')}</span>
            {slots.map((l) => <span key={l} className="fight-slot"><i>{l}</i><SlotPips left={slotsAt(shown.character, l)} max={max[l]!} label={t('combat.hud.slotAvailable', { lvl: l, n: slotsAt(shown.character, l), max: max[l]! })} /></span>)}
          </Tip>
        )}
        {powers.map((item) => (
          <Tip key={item.id} className="fight-power" content={<><b className="tip-title">{t(`fight.gear.${item.id}.name`)}</b><span>{t(`fight.gear.${item.id}.power`)}</span></>}>
            <Icon name={itemIconName(item)} />{t(`fight.gear.${item.id}.name`)}
          </Tip>
        ))}
      </section>

      <fieldset className={pickingSpell ? 'fight-keys fight-keys-low' : 'fight-hand'} disabled={rolling || isResolved}>
        {rows.map((row, r) => (
          <div key={r} className="fight-row" style={{ ['--keys' as string]: wide }}>
            {row.map((m, i) => (
              <Tip key={m.id} mode="wrap" className="contents" content={m.tip && !(pointAt(m) && obviousTarget()) && <MoveNote label={m.label} cost={m.cost} price={m.note ?? m.price} text={m.tip} />}>
                <button type="button" data-tutorial={m.tutorial} disabled={!m.can} aria-pressed={m.on} className={`fight-key fight-key-${m.cost} ${m.on ? 'fight-key-on' : ''}`} style={spare && r === last && i === row.length - 1 ? { gridColumnEnd: `span ${spare + 1}` } : undefined} onClick={() => press(m.run)}
                  onPointerEnter={() => pointAt(m) && aim(obviousTarget())} onPointerLeave={() => pointAt(m) && aim(null)} onFocus={(e) => pointAt(m) && e.target.matches(':focus-visible') && aim(obviousTarget(), true)} onBlur={() => pointAt(m) && aim(null)}>
                  <kbd>{KEYS[r][i]}</kbd>
                  {!pickingSpell && <Icon name={m.icon} size={48} className="fight-art" />}
                  <b>{m.label}</b>
                  {!pickingSpell && m.says && <span className="fight-says">{m.says}</span>}
                  {m.id !== 'back' && (
                    <span className="fight-cost">
                      {m.cost !== 'free' && <i className={`fight-dot fight-dot-${m.cost}`} />}
                      {m.slot ? <span className="fight-slot"><i>{m.slot.level}</i><SlotPips left={m.slot.left} max={m.slot.max} /></span> : m.price ?? t(COST[m.cost])}
                      {m.left !== undefined && <em>{typeof m.left === 'number' ? t('fight.left', { n: m.left }) : m.left}</em>}
                    </span>
                  )}
                </button>
              </Tip>
            ))}
          </div>
        ))}
      </fieldset>

      <section className="fight-always">
        <div className="fight-belt">
          {belt.map(({ id, item, count, quick, can, run }, i) => (
            <Tip key={id} mode="wrap" content={<MoveNote label={tc('items', id, 'name', item.name)} cost={quick ? 'bonus' : 'action'} text={tc('items', id, 'description', item.description ?? '')} />}>
              <button type="button" className="fight-potion" disabled={!can || rolling || isResolved} aria-label={tc('items', id, 'name', item.name)} onClick={() => press(run)}>
                {POTION_KEYS[i] && <kbd>{POTION_KEYS[i]}</kbd>}
                <Icon name={itemIconName(item)} size={48} />
                <em>{count}</em>
              </button>
            </Tip>
          ))}
        </div>
        <Tip mode="wrap" className="contents" content={t(endNote(character))}>
          <button type="button" className={`fight-end ${end.on ? 'fight-end-now' : ''}`} disabled={!end.can || rolling || isResolved} onClick={() => press(end.run)}>
            <kbd>{END_KEY}</kbd>
            <b>{end.label}</b>
            <small>{coming ? t('fight.coming', { n: coming }) : t('fight.comingNone')}</small>
          </button>
        </Tip>
      </section>
    </div>
  );
}
