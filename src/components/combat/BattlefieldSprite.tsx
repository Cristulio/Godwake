import { memo, useEffect, useRef, useState } from 'react';
import type { Character } from '../../types/character';
import type { MonsterInstance, AttackEvent, SpellEffectEvent, DamageTraitEvent } from '../../types/combat';
import { computeAC, isWildShaped } from '../../engine/character/derived';
import { isDragonForm } from '../../engine/combat/shapeChange';
import { isBearForm } from '../../engine/combat/bearForm';
import { MonsterPortrait } from './MonsterPortrait';
import { PlayerPortrait } from './PlayerPortrait';
import { BeastPortrait, beastSpriteId } from './BeastPortrait';
import { castFrame, type CastPose } from './castSprites';
import { PIXEL } from './battlefieldLayout';
import { FloatingDamage, resolveSpriteFloat, attackAimedAt, isBatchedMultiattack, type FloatingDamageItem, type FloatSelf } from './FloatingDamage';
import { MirrorImages } from './SpellEffect';
import { IntentBadge } from './IntentBadge';
import { OFF_BALANCE_MULT } from '../../engine/combat/guard';
import { Icon } from '../ui/Icon';
import { Tip } from '../ui/Tip';
import { useT } from '../../i18n/useT';

type CommonProps = {
  /** Width available to the nameplate, in board units. */
  plate: number;
  /** Extra drop for creatures standing further back, so every plate sits on one line. */
  plateDrop: number;
  isActiveTurn: boolean;
  facing: 'left' | 'right';
  /** Bumps when this sprite has just executed an attack. Triggers a lunge animation. */
  attackPulse: number;
  /** Latest attack event in combat — used to detect crits against this sprite. */
  lastAttack?: AttackEvent;
  /**
   * Every attack resolved in the most recent (atomic) turn commit. A monster
   * multiattack / multi-action turn lands several swings in one commit, so
   * `lastAttack` only carries the last — the earlier swings float off this batch
   * (the main float effect owns the last one).
   */
  attackEvents?: AttackEvent[];
  /** Latest spell-effect event — used to float a control verdict (LANDED/RESISTED) on this sprite. */
  spellEffectEvent?: SpellEffectEvent;
  /**
   * Per-target batch from an AoE control cast (Entangle). Each sprite floats the
   * entry whose targetId is its own, so EVERY rooted/resisted foe gets a verdict,
   * not just the anchor. Fresh array per emit — compared by reference in the memo.
   */
  spellEffectEvents?: SpellEffectEvent[];
  /** Blows that a creature's weakness, resistance or immunity changed. */
  damageTraitEvents?: DamageTraitEvent[];
};

type PlayerProps = CommonProps & {
  kind: 'player';
  character: Character;
};

type MonsterProps = CommonProps & {
  kind: 'monster';
  instance: MonsterInstance;
  selectable: boolean;
  onSelect?: () => void;
  /**
   * boss-framework: the active condition-gate ward label ("destroy the heart")
   * when this boss is currently warded, else undefined. Computed in Battlefield,
   * which can see the whole field (the linked add).
   */
  wardLabel?: string;
  /** boss-framework: the active phase name once this boss has shifted, else undefined. */
  phaseLabel?: string;
  /** True when this monster is the ranger's marked quarry — floats a small
   *  amber reticle on the sprite so the mark reads on the battlefield, not
   *  only in the FOCUS row. */
  marked?: boolean;
  aimedAt?: boolean;
  /** The least and the most health it would keep after the hero's next blow lands. */
  leftLow?: number;
  leftHigh?: number;
};

export type BattlefieldSpriteProps = PlayerProps | MonsterProps;

/** Spark colour for an impact burst, keyed off the blow's damage type. Physical
 *  and absent types use the default torch amber so a sword hit reads as steel. */
function sparkTint(damageType: string | undefined): { color: string; glow: string } {
  switch (damageType) {
    case 'fire':
      return { color: '#ff7a3a', glow: '0 0 6px rgba(255,107,43,0.95)' };
    case 'cold':
      return { color: '#8fe6ff', glow: '0 0 6px rgba(143,230,255,0.95)' };
    case 'lightning':
      return { color: '#ffe066', glow: '0 0 6px rgba(255,224,102,0.95)' };
    case 'poison':
    case 'acid':
      return { color: '#b6f04a', glow: '0 0 6px rgba(146,200,30,0.95)' };
    case 'necrotic':
      return { color: '#b07ad8', glow: '0 0 6px rgba(176,122,216,0.95)' };
    case 'radiant':
      return { color: '#ffe9a8', glow: '0 0 6px rgba(255,220,120,0.95)' };
    case 'force':
      return { color: '#c9a8ff', glow: '0 0 6px rgba(201,168,255,0.95)' };
    case 'psychic':
      return { color: '#ff8ae0', glow: '0 0 6px rgba(255,138,224,0.95)' };
    default:
      return {
        color: 'var(--color-accent-torch)',
        glow: '0 0 6px rgba(255,179,71,0.95), 0 0 14px rgba(255,71,48,0.6)',
      };
  }
}

function BattlefieldSpriteImpl(props: BattlefieldSpriteProps) {
  const { t } = useT();
  const hpCurrent =
    props.kind === 'player' ? props.character.hp.current : props.instance.hp.current;
  const hpMax = props.kind === 'player' ? props.character.hp.max : props.instance.hp.max;
  const hpTemp =
    props.kind === 'player' ? props.character.hp.temp : props.instance.hp.temp;
  const ac = props.kind === 'player' ? computeAC(props.character) : props.instance.ac;
  const acVisible = props.kind === 'player' ? true : props.instance.acRevealed;
  const name = props.kind === 'player' ? props.character.name : props.instance.displayName;
  const dead = hpCurrent <= 0;
  // When temp HP is present, scale the bar against (max + temp) so the temp
  // buffer reads as an extension of the bar instead of overlapping current.
  const hpScale = hpMax + hpTemp;
  const hpPercent = hpScale > 0 ? (hpCurrent / hpScale) * 100 : 0;
  const tempPercent = hpScale > 0 ? (hpTemp / hpScale) * 100 : 0;
  const healthRatio = hpMax > 0 ? hpCurrent / hpMax : 0;

  const prevHp = useRef(hpCurrent);
  const [damageFloats, setDamageFloats] = useState<FloatingDamageItem[]>([]);
  const [hitFlash, setHitFlash] = useState<'normal' | 'crit' | null>(null);
  const [hitPause, setHitPause] = useState(false);
  const [sparks, setSparks] = useState<
    Array<{ id: number; dx: number; dy: number; color: string; glow: string; size: number }>
  >([]);
  const [knockback, setKnockback] = useState<'left' | 'right' | null>(null);
  const [lunge, setLunge] = useState(false);
  const lastAttackPulse = useRef(props.attackPulse);
  const lastSeenAttackId = useRef<number | undefined>(undefined);
  const lastSeenSpellEffectId = useRef<number | undefined>(undefined);
  // The spell-vamp heal batch isn't cleared between commits (like attackEvents),
  // so the main effect must only defer to it once — on the commit that emitted
  // it — or a later unrelated heal (potion) would be wrongly suppressed.
  const lastDeferredHealBatch = useRef<SpellEffectEvent[] | undefined>(undefined);

  // The floating combat number. Sourced from the landing attack event so it
  // shows the TRUE rolled damage (crits, affix bonuses, off-type all live in
  // `damageDealt`) instead of the clamped HP delta — overkill and temp-HP soak
  // no longer collapse the number to "1". Non-attack damage (poison/bleed
  // ticks, environment) falls back to the HP delta; HP gains float as heals.
  // Keyed on both HP and the latest attack id so a landed-but-fully-soaked hit
  // still surfaces its number.
  useEffect(() => {
    const attackId = props.lastAttack?.id;
    const isNewAttack = attackId !== undefined && attackId !== lastSeenAttackId.current;
    const hpDelta = prevHp.current - hpCurrent;
    const self: FloatSelf =
      props.kind === 'player'
        ? { kind: 'player' }
        : { kind: 'monster', displayName: props.instance.displayName };
    // Multi-swing turn aimed at this sprite: the batch effect floats every swing
    // (and the cues), so defer here — just advance the bookkeeping so the hpDelta
    // fallback doesn't double-count the swings' damage as a phantom tick. Guards
    // against a stale monster batch capturing the player's fresh swing (see
    // isBatchedMultiattack) — that would otherwise eat the player's damage float.
    const batched = isBatchedMultiattack(props.attackEvents, props.lastAttack, self);
    if (batched) {
      prevHp.current = hpCurrent;
      if (attackId !== undefined) lastSeenAttackId.current = attackId;
      return;
    }
    // A fresh single-target damage SPELL on this sprite: the spell-effect
    // effect below floats the event's TRUE damage (overkill shows the real
    // number, not the clamped HP delta) — defer here, bookkeeping only. The
    // spell effect runs after this one in the same commit and marks the id.
    const ev = props.spellEffectEvent;
    const myId = props.kind === 'player' ? 'player' : props.instance.id;
    if (
      ev &&
      (ev.damage ?? 0) > 0 &&
      ev.targetId === myId &&
      ev.id !== lastSeenSpellEffectId.current
    ) {
      prevHp.current = hpCurrent;
      if (attackId !== undefined) lastSeenAttackId.current = attackId;
      return;
    }
    // A spell-vamp heal arrives as an explicit batch entry (floated by the batch
    // effect below). Defer the hpDelta heal here so the same drink isn't floated
    // twice — but only on the commit that emitted the batch (the batch isn't
    // cleared afterward, so a stale entry must not suppress a later heal).
    const healBatch = props.spellEffectEvents;
    if (
      healBatch &&
      healBatch !== lastDeferredHealBatch.current &&
      healBatch.some((e) => (e.heal ?? 0) > 0 && e.targetId === myId)
    ) {
      lastDeferredHealBatch.current = healBatch;
      prevHp.current = hpCurrent;
      if (attackId !== undefined) lastSeenAttackId.current = attackId;
      return;
    }
    const float = resolveSpriteFloat({ lastAttack: props.lastAttack, self, hpDelta, isNewAttack });
    prevHp.current = hpCurrent;
    if (attackId !== undefined) lastSeenAttackId.current = attackId;

    if (!float) {
      // Whiff — a fresh swing aimed at this sprite that missed floats a faint
      // MISS so a dodged blow still reads on the battlefield.
      if (isNewAttack && props.lastAttack && !props.lastAttack.hit && attackAimedAt(props.lastAttack, self)) {
        const id = Date.now() + Math.random();
        setDamageFloats((d) => [...d, { id, amount: 0, kind: 'miss' }]);
        setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), 1000);
      }
      return;
    }

    // The cues below (flash, recoil, sparks) read as a struck blow, so only
    // arm them for a fresh landed attack — not a poison/bleed tick that fell
    // back to the HP delta.
    const fromAttack = isNewAttack && !!props.lastAttack?.hit;
    const damageType = fromAttack && float.kind !== 'heal' ? props.lastAttack?.damageType : undefined;

    const id = Date.now() + Math.random();
    setDamageFloats((d) => [...d, { id, amount: float.amount, kind: float.kind, damageType }]);

    if (float.kind === 'heal') {
      setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), 1500);
      return;
    }

    const isCrit = float.kind === 'crit';
    setTimeout(
      () => setDamageFloats((d) => d.filter((x) => x.id !== id)),
      isCrit ? 1500 : 1200,
    );

    setHitFlash(isCrit ? 'crit' : 'normal');
    setTimeout(() => setHitFlash(null), isCrit ? 320 : 240);
    setHitPause(true);
    setTimeout(() => setHitPause(false), 160);

    // Knockback recoil — the struck sprite is shoved away from its attacker.
    // The attacker stands on the side this sprite faces, so it reels the
    // opposite way. The offensive swing itself rides the VFX bus overlay.
    const recoil: 'left' | 'right' = props.facing === 'right' ? 'left' : 'right';
    setKnockback(recoil);
    setTimeout(() => setKnockback((k) => (k === recoil ? null : k)), 300);

    // Impact spark burst at the point of contact, tinted by the blow's element.
    // Crits throw a wide radial shower; ordinary landed hits still kick a few
    // sparks so every connecting blow pops. DoT/environment ticks stay quiet.
    if (isCrit || fromAttack) {
      const { color, glow } = sparkTint(damageType);
      const count = isCrit ? 8 : 4;
      const minDist = isCrit ? 36 : 22;
      const spreadDist = isCrit ? 20 : 14;
      const size = isCrit ? 6 : 4;
      const burst = Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const dist = minDist + Math.random() * spreadDist;
        return {
          id: id + i + 1,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 8,
          color,
          glow,
          size,
        };
      });
      setSparks((s) => [...s, ...burst]);
      setTimeout(() => {
        setSparks((s) => s.filter((sp) => !burst.find((b) => b.id === sp.id)));
      }, 600);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hpCurrent, props.lastAttack?.id]);

  // Multi-swing monster turn (a Fire Giant's two strikes, a multi-action boss).
  // The whole turn commits one atomic state, so `lastAttack` only carries the
  // LAST swing — left to the main effect alone the turn would float a single
  // number. When the batch holds 2+ swings the main effect defers (below) and
  // this effect floats EVERY swing aimed at this sprite, staggered so they read
  // as distinct blows. Keyed on the batch array identity — a fresh array per
  // turn, so it fires once per turn and resets cleanly across fights (no
  // monotonic-id bookkeeping).
  useEffect(() => {
    const events = props.attackEvents;
    if (!events || events.length < 2) return;
    const self: FloatSelf =
      props.kind === 'player'
        ? { kind: 'player' }
        : { kind: 'monster', displayName: props.instance.displayName };
    const swings = events.filter((e) => attackAimedAt(e, self));
    if (swings.length === 0) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    swings.forEach((e, i) => {
      timers.push(
        setTimeout(() => {
          const float = resolveSpriteFloat({ lastAttack: e, self, hpDelta: 0, isNewAttack: true });
          const id = Date.now() + Math.random();
          if (!float) {
            if (!e.hit) {
              setDamageFloats((d) => [...d, { id, amount: 0, kind: 'miss' }]);
              timers.push(setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), 1000));
            }
            return;
          }
          const isCrit = float.kind === 'crit';
          const damageType = e.hit && float.kind !== 'heal' ? e.damageType : undefined;
          setDamageFloats((d) => [...d, { id, amount: float.amount, kind: float.kind, damageType }]);
          timers.push(
            setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), isCrit ? 1500 : 1200),
          );
          setHitFlash(isCrit ? 'crit' : 'normal');
          timers.push(setTimeout(() => setHitFlash(null), isCrit ? 320 : 240));
        }, i * 160),
      );
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.attackEvents]);

  // The spell-effect bus floats two things on the target sprite:
  //  - a control verdict (LANDED / RESISTED) for outcome-carrying casts, and
  //  - the TRUE rolled damage of a single-target damage cast (`ev.damage`), so
  //    an overkill shows the spell's real number instead of the clamped HP
  //    delta (the main effect above defers to this one for those events).
  useEffect(() => {
    const ev = props.spellEffectEvent;
    if (!ev || (!ev.outcome && !(ev.damage && ev.damage > 0))) return;
    const isNew = ev.id !== lastSeenSpellEffectId.current;
    lastSeenSpellEffectId.current = ev.id;
    if (!isNew) return;
    const myId = props.kind === 'player' ? 'player' : props.instance.id;
    if (ev.targetId !== myId) return;
    const id = Date.now() + Math.random();
    if (ev.outcome) {
      setDamageFloats((d) => [...d, { id, amount: 0, kind: ev.outcome! }]);
      setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), 1200);
      return;
    }
    setDamageFloats((d) => [
      ...d,
      { id, amount: ev.damage!, kind: 'damage', damageType: ev.element },
    ]);
    setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), 1200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.spellEffectEvent?.id]);

  // AoE control cast (Entangle): one verdict per foe arrives in this batch. Each
  // sprite floats the entry aimed at it, so every rooted (LANDED) / saved
  // (RESISTED) foe shows its own verdict — not just the anchor. The same batch
  // also carries the spell-vamp heal number (an explicit green heal on the
  // player), so a multi-foe AoE drink floats reliably instead of riding the
  // fragile hpDelta inference. Keyed on the array identity (a fresh array per
  // emit), mirroring the attackEvents batch.
  useEffect(() => {
    const events = props.spellEffectEvents;
    if (!events || events.length === 0) return;
    const myId = props.kind === 'player' ? 'player' : props.instance.id;
    const mine = events.filter(
      (e) => e.targetId === myId && (e.outcome || (e.heal ?? 0) > 0),
    );
    if (mine.length === 0) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    mine.forEach((e) => {
      const id = Date.now() + Math.random();
      if (e.outcome) {
        setDamageFloats((d) => [...d, { id, amount: 0, kind: e.outcome! }]);
        timers.push(setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), 1200));
        return;
      }
      setDamageFloats((d) => [...d, { id, amount: e.heal!, kind: 'heal' }]);
      timers.push(setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), 1500));
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.spellEffectEvents]);

  // Weak, half or immune: the word above a number that this creature changed.
  const lastTraitId = useRef(props.damageTraitEvents?.at(-1)?.id ?? 0);
  useEffect(() => {
    const events = props.damageTraitEvents ?? [];
    const myId = props.kind === 'player' ? 'player' : props.instance.id;
    const mine = new Set(events.filter((e) => e.id > lastTraitId.current && e.targetId === myId).map((e) => e.trait));
    lastTraitId.current = events.at(-1)?.id ?? 0;
    for (const trait of mine) {
      const id = Date.now() + Math.random();
      setDamageFloats((d) => [...d, { id, amount: 0, kind: 'trait', trait }]);
      setTimeout(() => setDamageFloats((d) => d.filter((x) => x.id !== id)), 1200);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.damageTraitEvents]);

  // Lunge only when this sprite has actually attacked (attackPulse bumps).
  useEffect(() => {
    if (props.attackPulse === lastAttackPulse.current) return;
    if (props.attackPulse === 0) return;
    lastAttackPulse.current = props.attackPulse;
    if (dead) return;
    setLunge(true);
    const t = setTimeout(() => setLunge(false), 460);
    return () => clearTimeout(t);
  }, [props.attackPulse, dead]);

  const selectable = props.kind === 'monster' && props.selectable && !dead;
  // enemy-telegraph: show the monster's next-turn intent, except while it's
  // mid-execution on its own turn (the action is already resolving).
  const intent =
    props.kind === 'monster' && !dead && !props.isActiveTurn ? props.instance.intent : undefined;

  const conditions =
    props.kind === 'player' ? props.character.conditions : props.instance.conditions;
  const staggered =
    !dead && props.kind === 'monster' && (props.instance.staggeredTurns ?? 0) > 0;
  const held = !dead && !staggered && conditions.some((c) => c.name === 'paralyzed');
  const frightened =
    !dead && !staggered && !held && conditions.some((c) => c.name === 'frightened');

  const dragon = props.kind === 'player' && isDragonForm(props.character);
  const bear =
    props.kind === 'player' && !dragon
      ? isBearForm(props.character)
        ? 'great-bear'
        : isWildShaped(props.character)
          ? props.character.level >= 10
            ? 'dire'
            : 'young'
          : null
      : null;
  const spriteId =
    props.kind === 'monster'
      ? props.instance.defId
      : dragon
        ? 'nizidramaniiyt'
        : bear
          ? beastSpriteId(bear)
          : `hero-${props.character.classId}`;
  const frame = castFrame(spriteId);
  const width = frame.w * PIXEL;
  const height = frame.h * PIXEL;
  const lift = (frame.hover ?? 0) * PIXEL;
  // The dragon sheet faces left like every creature; worn by the hero it turns.
  const anchor = dragon ? frame.w - frame.ax : frame.ax;
  const pose: CastPose = dead || hitFlash || knockback ? 'hurt' : lunge ? 'strike' : 'idle';

  const motion = dead
    ? 'animate-die-fall'
    : lunge
      ? props.facing === 'right'
        ? 'animate-lunge-right'
        : 'animate-lunge-left'
      : staggered
        ? 'animate-stun-slump'
        : held
          ? 'animate-held-shiver'
          : frightened
            ? 'animate-fright-rattle'
            : '';
  const recoil =
    knockback === 'left'
      ? 'animate-knockback-left'
      : knockback === 'right'
        ? 'animate-knockback-right'
        : '';
  const flash =
    hitFlash === 'crit' ? 'cast-hit-crit' : hitFlash === 'normal' ? 'cast-hit' : healthRatio <= 0.3 && !dead ? 'cast-bloodied' : '';
  const barColor =
    props.kind === 'monster'
      ? 'bg-[var(--color-accent-blood)]'
      : healthRatio > 0.5
        ? 'bg-[#6fa83a]'
        : healthRatio > 0.25
          ? 'bg-[var(--color-accent-amber)]'
          : 'bg-[var(--color-accent-blood)]';

  return (
    <button
      type="button"
      aria-disabled={!selectable}
      tabIndex={selectable ? 0 : -1}
      onClick={selectable && props.kind === 'monster' ? props.onSelect : undefined}
      className={`cast-slot ${selectable ? 'cast-selectable' : ''} ${props.kind === 'monster' && props.aimedAt && !dead ? 'cast-aimed' : ''}`}
      style={{ width: 0, height: 0 }}
    >
      <span
        className="cast-shadow"
        style={{ width: frame.body * PIXEL * 0.9, left: -frame.body * PIXEL * 0.45, opacity: dead ? 0 : lift > 0 ? 0.35 : 0.6 }}
      />
      <span className={`cast-body ${recoil}`} style={{ width, height, left: -anchor * PIXEL, bottom: lift }}>
        {props.kind === 'player' && !dead && (
          <MirrorImages classId={props.character.classId} count={props.character.resources.mirrorImages ?? 0} />
        )}
        <span className={`cast-motion ${motion} ${hitPause ? 'animate-hit-pause' : ''}`}>
          <span className={`cast-art ${flash} ${props.isActiveTurn && !dead ? 'cast-active' : ''} ${dragon ? '-scale-x-100' : ''}`}>
            {props.kind === 'monster' ? (
              <MonsterPortrait defId={props.instance.defId} pose={pose} className="w-full h-full" />
            ) : dragon ? (
              <MonsterPortrait defId="nizidramaniiyt" pose={pose} className="w-full h-full" />
            ) : bear ? (
              <BeastPortrait variant={bear} pose={pose} className="w-full h-full" />
            ) : (
              <PlayerPortrait classId={props.character.classId} pose={pose} className="w-full h-full" />
            )}
          </span>
          {held && <BindRing left={anchor * PIXEL} />}
        </span>
        {sparks.map((s) => (
          <span
            key={s.id}
            className="absolute top-1/2 pointer-events-none animate-spark"
            style={{
              left: anchor * PIXEL,
              width: s.size,
              height: s.size,
              background: s.color,
              boxShadow: s.glow,
              ['--spark-dest' as string]: `translate(${s.dx}px, ${s.dy}px)`,
            }}
          />
        ))}
      </span>

      {!dead && (
        <span className="cast-overhead" style={{ bottom: `min(${height + lift + 4}px, 266px - var(--crop, 0px))` }}>
          {props.kind === 'monster' && props.instance.offBalance && (
            <Tip className="cast-open" content={t('combat.offBalance.tip')}>
              {t('combat.offBalance.chip')} ×{OFF_BALANCE_MULT}
            </Tip>
          )}
          {intent && (
            <IntentBadge intent={intent} monsterId={props.kind === 'monster' ? props.instance.defId : undefined} />
          )}
          {staggered && <DizzyStars />}
          {selectable && <span className="cast-pick" aria-hidden="true" />}
        </span>
      )}
      <span className="absolute left-0 z-30 pointer-events-none" style={{ bottom: Math.min(height + lift, 190), width: 0 }}>
        <span className="block relative" style={{ width: 120, height: 60, left: -60 }}>
          <FloatingDamage items={damageFloats} />
        </span>
      </span>

      {!dead && (
        <span className="cast-plate" style={{ width: props.plate, left: -props.plate / 2, top: 9 + props.plateDrop }}>
          <span className="cast-hp">
            <span className={`h-full transition-[width] duration-500 ease-out ${barColor}`} style={{ width: `${hpPercent}%` }} />
            {hpTemp > 0 && (
              <span className="h-full bg-[var(--color-accent-gold)]" style={{ width: `${tempPercent}%` }} />
            )}
            {props.kind === 'monster' && props.leftLow !== undefined && props.leftHigh !== undefined && (
              <>
                <i className="cast-hp-sure" style={{ left: `${(props.leftHigh / hpScale) * 100}%`, width: `${((hpCurrent - props.leftHigh) / hpScale) * 100}%` }} />
                <i className="cast-hp-maybe" style={{ left: `${(props.leftLow / hpScale) * 100}%`, width: `${((props.leftHigh - props.leftLow) / hpScale) * 100}%` }} />
              </>
            )}
            <span className="cast-hp-text">
              {hpCurrent}/{hpMax}
              {hpTemp > 0 && ` +${hpTemp}`}
            </span>
          </span>
          <span className="cast-name">
            {props.kind === 'monster' && props.marked && (
              <Tip className="cast-mark" content={t('combat.quarryMarked')} label={t('combat.quarryMarked')}>
                <Icon name="hunters-mark" />
              </Tip>
            )}
            {/* The letter that tells twins apart must survive when a phone cuts the name short. */}
            <span className="cast-name-text">{name.replace(/ [A-Z]$/, '')}</span>
            {/ [A-Z]$/.test(name) && name.slice(-2)}
            {acVisible && (
              <span className={`cast-ac ${props.plate < 104 ? 'block' : 'ml-1.5'}`}>
                {t('combat.hud.ac')} {ac}
              </span>
            )}
          </span>
          {props.kind === 'monster' && (props.wardLabel || props.phaseLabel) && (
            <span className="flex flex-wrap items-center justify-center gap-1">
              {props.wardLabel && (
                <Tip className="boss-state-chip boss-state-warded" content={t('combat.phase.wardTitle', { label: props.wardLabel })}>
                  {props.wardLabel}
                </Tip>
              )}
              {props.phaseLabel && (
                <Tip className="boss-state-chip boss-state-phase" content={t('combat.phase.phaseTitle', { label: props.phaseLabel })}>
                  {props.phaseLabel}
                </Tip>
              )}
            </span>
          )}
        </span>
      )}
    </button>
  );
}

/** Every art pixel of the ring, front half lit, with a gap every few degrees. */
const RING = [
  ...new Map(
    Array.from({ length: 360 }, (_, deg) => {
      const a = (deg * Math.PI) / 180;
      const [x, y] = [Math.round(Math.cos(a) * 21), Math.round(Math.sin(a) * 6)];
      return [`${x},${y}`, { x, y, on: deg % 30 < 22, front: y >= 0 }] as const;
    }),
  ).values(),
].filter((p) => p.on);

/** A paralyzed creature wears an arcane ring at the waist while the hold lasts. */
function BindRing({ left }: { left: number }) {
  return (
    <svg
      width="96"
      height="36"
      viewBox="-24 -9 48 18"
      shapeRendering="crispEdges"
      className="absolute pointer-events-none"
      style={{ left: left - 48, bottom: 48 }}
      aria-hidden="true"
    >
      {RING.map(({ x, y, front }) => (
        <rect key={`${x},${y}`} x={x} y={y} width="1" height="2" fill={front ? '#c79bff' : '#7a4fb0'} />
      ))}
    </svg>
  );
}

/** A staggered creature sees stars until its lost turn passes. */
function DizzyStars() {
  return (
    <span className="relative block h-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="absolute left-0 top-0 animate-stun-star-orbit"
          style={{ width: 8, height: 8, marginLeft: -4, background: '#ffd166', boxShadow: '0 0 0 2px #6b4a12', animationDelay: `${-i * 600}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * Memoized: combat state changes ~6-8x in a single dice/swing/hit cascade.
 * A sprite only needs to re-render when its OWN HP / activity / attack-pulse
 * changes, or when the latest attack might target it. The comparator below
 * skips render when none of those changed.
 */
export const BattlefieldSprite = memo(BattlefieldSpriteImpl, (prev, next) => {
  if (prev.kind !== next.kind) return false;
  if (prev.isActiveTurn !== next.isActiveTurn) return false;
  if (prev.facing !== next.facing) return false;
  if (prev.plate !== next.plate || prev.plateDrop !== next.plateDrop) return false;
  if (prev.attackPulse !== next.attackPulse) return false;
  // lastAttack: only matters if it CHANGES — a new event id triggers a flash.
  // Sprite reads `lastAttack` to detect crits against itself, so id is enough.
  if (prev.lastAttack?.id !== next.lastAttack?.id) return false;
  // attackEvents: a fresh per-turn batch (multi-swing turns) must re-render so
  // each swing floats. New array identity each turn — compare by reference.
  if (prev.attackEvents !== next.attackEvents) return false;
  // spellEffectEvent: a new id may carry a control verdict to float on this sprite.
  if (prev.spellEffectEvent?.id !== next.spellEffectEvent?.id) return false;
  // spellEffectEvents: a fresh AoE-control batch must re-render so each foe floats
  // its own verdict. New array identity per emit — compare by reference.
  if (prev.spellEffectEvents !== next.spellEffectEvents) return false;
  if (prev.damageTraitEvents !== next.damageTraitEvents) return false;
  if (prev.kind === 'player' && next.kind === 'player') {
    return (
      prev.character.hp.current === next.character.hp.current &&
      prev.character.hp.max === next.character.hp.max &&
      prev.character.hp.temp === next.character.hp.temp &&
      prev.character === next.character // catch any other field via identity
    );
  }
  if (prev.kind === 'monster' && next.kind === 'monster') {
    // onSelect intentionally NOT compared: Battlefield re-creates it each
    // render, and any of them reaches the newest handler through a ref.
    return (
      prev.selectable === next.selectable &&
      prev.marked === next.marked &&
      prev.aimedAt === next.aimedAt &&
      prev.leftLow === next.leftLow &&
      prev.leftHigh === next.leftHigh &&
      // boss-framework: ward/phase chips flip on field changes (add dies, boss
      // shifts) without the instance identity necessarily moving — compare them.
      prev.wardLabel === next.wardLabel &&
      prev.phaseLabel === next.phaseLabel &&
      prev.instance.hp.current === next.instance.hp.current &&
      prev.instance.hp.max === next.instance.hp.max &&
      prev.instance.hp.temp === next.instance.hp.temp &&
      prev.instance.ac === next.instance.ac &&
      prev.instance.acRevealed === next.instance.acRevealed &&
      prev.instance === next.instance
    );
  }
  return false;
});
