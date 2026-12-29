import { useEffect, useRef } from 'react';
import { getSpell } from '../../content/spells';
import { casterSpellSlots } from '../../engine/character/actions';
import { canCastSpell, slotsAt } from '../../engine/combat/spells';
import type { SpellSlotLevel } from '../../types/character';
import { useT } from '../../i18n/useT';
import { MoveNote, press } from '../combat/ActionBar';
import { CombatHUD } from '../combat/CombatHUD';
import { FoeNote } from '../combat/FoeNote';
import { useMoves, type Move } from '../combat/moves';
import { SlotPips } from '../combat/SlotPips';
import { SCOPE, SPELL_ICON } from '../combat/SpellPicker';
import type { Fight } from '../combat/useFight';
import { liveMonstersOf } from '../../engine/combat';
import { Tip } from '../ui/Tip';
import { endNote } from './endNote';
import { useEscape } from '../ui/useEscape';

/** The keyboard's own rows. */
const KEYS = [['1', '2', '3', '4', '5', '6', '7'], ['Q', 'W', 'E', 'R', 'T', 'Y', 'U'], ['A', 'S', 'D', 'F', 'G', 'H', 'J']];
/** Spells in one row of the open book: wide enough for a long name and the marks of its slot. */
const BOOK_ROW = 5;

interface Key extends Move {
  /** What it costs, or what it gives. */
  line?: string;
  note?: string;
  /** The spell slot it takes, and how many of those are there. */
  slot?: { level: SpellSlotLevel; left: number; max: number };
}

/** Everything the hero does, one key each. Spells take the same places while a spell is being chosen. */
export function FightDeck({ fight, caption }: { fight: Fight; caption?: string }) {
  const { t, tc } = useT();
  const { character, state, shown, rolling, isResolved, aim, obviousTarget, foe, means, forecast, setPanel, pickingSpell, setPickingSpell, selectingTarget, handleTargetPicked, blockingModalOpen } = fight;
  const { attack, guard, moves, favour, item, end } = useMoves({
    character, state,
    onAttack: fight.handleAttackClick, onGuard: fight.handleGuard, onSecondWind: fight.handleSecondWind, onActionSurge: fight.handleActionSurge,
    onMartialOffense: fight.handleMartialOffense, onMartialDefense: fight.handleMartialDefense, onMartialDisrupt: fight.handleMartialDisrupt,
    onCunningAction: () => fight.setPickingCunning(true), onRage: fight.handleRage, onFlurry: fight.handleFlurry, onPatientDefense: fight.handlePatientDefense,
    onStunningStrike: fight.handleStunningStrike, onElementalBurst: fight.handleElementalBurst, onBardSong: fight.handleBardSong, onLayOnHands: fight.handleLayOnHands,
    onDivineSmite: fight.handleDivineSmite, onHuntersMark: fight.handleHuntersMarkClick, onWildShape: fight.handleWildShape, onSpells: () => setPickingSpell(true),
    onUseItem: () => fight.setPickingItem(true), onFavour: () => fight.setPickingFavour(true), onEndTurn: fight.handleEndTurn,
  });

  useEscape(() => setPickingSpell(false), pickingSpell);

  const costOf = (m: Move) => m.price ?? (m.cost === 'bonus' ? t('fight.fast') : m.cost === 'free' ? t('fight.free') : undefined);
  const plain = (m: Move): Key => ({ ...m, line: costOf(m), left: m.id === 'spells' ? undefined : m.left });
  const range = attack.tip;
  let rows: Key[][];
  const max = casterSpellSlots(character) ?? {};
  const book = (): Key[] => {
    const spells = (character.resources.knownSpells ?? []).map(getSpell).filter((s) => s.level === 0 || (max[s.level as SpellSlotLevel] ?? 0) > 0).sort((a, b) => a.level - b.level);
    return spells.map((s): Key => {
      const check = canCastSpell(character, s.id);
      return {
        id: s.id, icon: SPELL_ICON[s.id] ?? s.damageType ?? 'spells', label: tc('spells', s.id, 'name', s.name), cost: s.castTime === 'bonus' ? 'bonus' : 'action', can: check.ok, run: () => fight.handleSpellPicked(s.id),
        ...(s.level === 0 ? { line: t('fight.free') } : { slot: { level: s.level as SpellSlotLevel, left: slotsAt(character, s.level as SpellSlotLevel), max: max[s.level as SpellSlotLevel]! } }),
        tip: tc('spells', s.id, 'description', s.description), note: check.ok ? t(SCOPE[s.target]) : t(`combat.spellBlocked.${check.reason}`),
      };
    });
  };
  if (pickingSpell) {
    const all = book();
    const back: Key = { id: 'back', icon: 'back', label: t('fight.back'), cost: 'free', can: true, run: () => setPickingSpell(false), tip: '' };
    const page = [...all, back], wide = Math.max(BOOK_ROW, Math.ceil(page.length / KEYS.length));
    rows = Array.from({ length: Math.ceil(page.length / wide) }, (_, r) => page.slice(r * wide, (r + 1) * wide));
  } else {
    const first: Key = { ...attack, line: attack.left ? `${attack.left}` : undefined, left: undefined, note: undefined };
    // A thin spell book needs no page of its own: each spell gets a key.
    const direct = moves.some((m) => m.id === 'spells') && moves.length + (character.resources.knownSpells?.length ?? 0) <= 8;
    const rest = [...moves.flatMap((m) => (m.id === 'spells' && direct ? book() : [plain(m)])), ...(favour ? [plain(favour)] : [])];
    const wide = Math.max(4, Math.ceil((rest.length + 4) / 2));
    rows = [[first, ...rest.slice(0, wide - 1)], [{ ...guard, line: undefined }, ...rest.slice(wide - 1), { ...item }, { ...end, tip: t(endNote(character)) }]];
  }

  // Every row shares the same columns, and the last key takes what is left.
  const wide = Math.max(...rows.map((r) => r.length)), last = rows.length - 1, spare = wide - rows[last].length;

  // One key per place. While a target is being chosen, the numbers belong to the enemies.
  const live = { rows, targets: selectingTarget ? liveMonstersOf(state).map((c) => c.id) : null, off: rolling || isResolved || blockingModalOpen, handleTargetPicked };
  const now = useRef(live);
  useEffect(() => { now.current = live; });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const { rows, targets, off, handleTargetPicked } = now.current;
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || (e.target as Element).matches?.('input, textarea') || document.querySelector('.modal, .fight-log')) return;
      const key = e.key.toUpperCase(), r = KEYS.findIndex((row) => row.includes(key)), i = KEYS[r]?.indexOf(key) ?? -1;
      if (off || r < 0) return;
      if (targets && r === 0) {
        if (targets[i]) handleTargetPicked(targets[i]);
        return;
      }
      const move = rows[r]?.[i];
      if (move?.can) press(move.run);
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  const pointAt = (m: Key) => m.id === 'attack';
  return (
    <div className="fight-deck">
      <CombatHUD character={shown.character} state={shown.state} onToggleShieldAutoFire={fight.handleToggleShieldAutoFire} />
      <fieldset className={`fight-keys ${rows.length > 2 ? 'fight-keys-low' : ''}`} disabled={rolling || isResolved}>
        {rows.map((row, r) => (
          <div key={r} className={`fight-row ${wide > 4 ? 'fight-row-full' : ''}`} style={{ ['--keys' as string]: wide }}>
            {row.map((m, i) => (
              <Tip key={m.id} mode="wrap" className="contents" content={(m.tip || m.note) && !(pointAt(m) && obviousTarget()) && <MoveNote label={m.label} cost={m.cost} price={m.price ?? m.note} text={m.tip} />}>
                <button type="button" data-tutorial={m.tutorial} disabled={!m.can} aria-pressed={m.on} className={`fight-key ${m.id === 'attack' ? 'fight-key-main' : ''} ${m.on ? 'fight-key-on' : ''}`} style={spare && r === last && i === row.length - 1 ? { gridColumnEnd: `span ${spare + 1}` } : undefined} onClick={() => press(m.run)}
                  onPointerEnter={() => pointAt(m) && aim(obviousTarget())} onPointerLeave={() => pointAt(m) && aim(null)} onFocus={(e) => pointAt(m) && e.target.matches(':focus-visible') && aim(obviousTarget(), true)} onBlur={() => pointAt(m) && aim(null)}>
                  <kbd>{KEYS[r][i]}</kbd>
                  <span><b>{m.label}</b>{m.line && <small>{m.line}</small>}{m.slot && <small className="fight-slot"><i>{m.slot.level}</i><SlotPips left={m.slot.left} max={m.slot.max} label={t('combat.hud.slotAvailable', { lvl: m.slot.level, n: m.slot.left, max: m.slot.max })} /></small>}</span>
                  {m.left !== undefined && <em>{m.left}</em>}
                </button>
              </Tip>
            ))}
          </div>
        ))}
      </fieldset>
      <div className="combat-side">
        {!foe && <div className="fight-idle">{caption ? <p>{caption}</p> : <p>{range}</p>}</div>}
        {foe && <div className="combat-detail"><FoeNote key={foe.id} foe={foe} means={means} forecast={forecast} /></div>}
        <div ref={setPanel} className="combat-dock" />
      </div>
    </div>
  );
}
