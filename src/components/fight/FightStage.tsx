import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { AttackEvent, CombatState, MonsterCombatant, MonsterIntentKind } from '../../types/combat';
import type { Character } from '../../types/character';
import { chapterScene } from '../../assets/scenes';
import { lootPicture } from '../loot/lootPicture';
import { powerSign } from '../loot/powersWorn';
import { CONDITION_ICON } from '../combat/CombatHUD';
import { accuracy, threat } from './cardDamage';
import { foeStates, heroStates, type Lasting } from './states';
import type { Fight } from '../combat/useFight';
import { DIE_SETTLE_MS } from '../combat/useStagedCombat';
import { describeIntent, rangeText } from '../combat/intentText';
import { pageBox, screenRatio } from '../ui/pixels';
import { Tip } from '../ui/Tip';
import { Icon } from '../ui/Icon';
import { getLocalizedMonsterActionName } from '../../i18n';
import { useT } from '../../i18n/useT';
import { Director, flightOf } from './director';
import { loadFigure } from './figures';
import { patiently } from './keepLast';
import { foeOutfit, lightOf, heroOutfit, type Outfit } from './wardrobe';
import { openPainter } from './openPainter';
import type { Painter, SheetOnCard } from './painter';
import { lightAt, loadRoom, roomPlan } from './rooms';
import { CROWD, FINE, placeCast, type Place } from './places';

const HERO = 'player';
/** Who fights from afar. */
const SHOOTS = new Set<string>(['ranger', 'wizard']);
/** What each plan looks like. An illness or a curse shows its own. */
const PLAN_ICON: Partial<Record<MonsterIntentKind, string>> = { attack: 'attack', multiattack: 'multiattack', windup: 'windup', drain: 'drain', paralyze: 'paralyze', summon: 'summon', 'sustain-heal': 'sustain-heal', ward: 'ward' };
/** Rows of the room's picture, and how few of them leave no wall over the enemies' heads to write on. */
const ROWS = 540, LOW = 440;
/** The column of moves and its margins, in page units (`--side` in fight.css). */
const MENU = 346, MENU_NARROW = 306;

interface Size { width: number; height: number; cell: number; menu: number }

/** Whole screen pixels per pixel of the picture, never more rows than the room has. */
function measure(box: HTMLElement): Size {
  const ratio = screenRatio();
  const w = box.clientWidth * ratio, h = box.clientHeight * ratio;
  const cell = Math.max(1, Math.ceil(h / ROWS));
  return { width: Math.ceil(w / cell), height: Math.min(ROWS, Math.ceil(h / cell)), cell: cell / ratio, menu: ((box.clientWidth > 1500 ? MENU : MENU_NARROW) * ratio) / cell };
}

interface Float { id: number; who: string; text: string; kind: 'hurt' | 'crit' | 'miss' | 'heal' | 'power'; picture?: string }

const foesOf = (state: CombatState) => state.combatants.filter((c): c is MonsterCombatant => c.kind === 'monster');
const healthOf = (character: Character, state: CombatState) => new Map([[HERO, character.hp.current + character.hp.temp] as const, ...foesOf(state).map((c) => [c.id, c.instance.hp.current + c.instance.hp.temp] as const)]);

/** What is on somebody, as pictures with the turns left. Pointing at one says what it does. */
function States({ all }: { all: Lasting[] }) {
  const { t } = useT();
  if (!all.length) return null;
  return (
    <ul className="fight-states">
      {all.map((s) => (
        <li key={s.id} className={s.good ? 'fight-good' : 'fight-bad'}>
          <Tip content={<><b className="tip-title">{s.name}</b><span>{s.why}</span>{s.more && <span>{s.more}</span>}{s.turns && <span>{t('fight.turnsLeft', { n: s.turns })}</span>}</>}>
            <Icon name={s.icon} label={s.name} />
            {s.turns && <b>{s.turns}</b>}
          </Tip>
        </li>
      ))}
    </ul>
  );
}

/** The room, everyone in it, and what is written over them. */
export function FightStage({ fight, scene, chapter, onLow, onCardLost }: { fight: Fight; scene: 'combat' | 'elite' | 'boss'; chapter: number; onLow: (low: boolean) => void; onCardLost?: () => void }) {
  const { t } = useT();
  const { shown, state, rolling, speed, aim, aimedAt, foe, means, forecast, selectingTarget, handleTargetPicked, chosen, choose, hurryEnemies, curtain, drawn, raise } = fight;
  const [calm] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<{ painter: Painter; director: Director; sheets: Map<string, { key: string; sheet: SheetOnCard }>; arrived: (what: 'room' | 'cast') => void; open: () => void } | null>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0, cell: 2, menu: 0 });
  /** The light is going up, with everyone in their place. */
  const [ready, setReady] = useState(false);
  /** Goes up when Windows takes the graphics card away, and everything is drawn anew. */
  const [life, setLife] = useState(0);
  const [floats, setFloats] = useState<Float[]>([]);
  /** Health as the stage has told it so far: a wound shows when the blow arrives, not when the rules decide it. */
  const [told, setTold] = useState(() => healthOf(shown.character, shown.state));
  const pace = useRef(speed);
  const frame = useRef(size);
  /** From then on, whoever joins comes running from the dark. */
  const began = useRef(false);
  useEffect(() => { pace.current = speed; }, [speed]);
  useEffect(() => { frame.current = size; }, [size]);

  const room = roomPlan(chapterScene(chapter, scene)) ? chapterScene(chapter, scene) : 'ch1-combat';
  const plan = roomPlan(room)!;
  const foes = foesOf(shown.state);
  const places = placeCast(foes.map((c) => ({ id: c.id, name: c.instance.defId, dead: c.instance.hp.current <= 0 })), plan.width, (size.width || 960) / FINE, size.menu / FINE, SHOOTS.has(shown.character.classId));

  useLayoutEffect(() => {
    const el = box.current!;
    const again = () => { const now = measure(el); setSize(now); onLow(now.height < LOW); };
    again();
    const watch = new ResizeObserver(again);
    watch.observe(el);
    window.addEventListener('resize', again);
    return () => { watch.disconnect(); window.removeEventListener('resize', again); };
  }, [onLow]);

  useEffect(() => {
    let raf = 0, last = performance.now(), gone = false;
    const canvas = document.createElement('canvas');
    const painter = openPainter(canvas);
    if (!painter) {
      onCardLost?.();
      return;
    }
    canvas.addEventListener('webglcontextlost', () => !gone && setLife((n) => n + 1));
    box.current!.prepend(canvas);
    const director = new Director(plan, calm, lightAt(chapter));
    const loop = (now: number) => {
      const { width, height, cell } = frame.current;
      if (width) {
        painter.resize(width, height);
        Object.assign(canvas.style, { width: `${width * cell}px`, height: `${height * cell}px` });
        const picture = director.tick(now - last, pace.current, width, height);
        painter.draw(picture);
        if (picture.dim >= 1) raise();
      }
      last = now;
      raf = requestAnimationFrame(loop);
    };
    const open = () => {
      if (gone || raf) return;
      began.current = true;
      setReady(true);
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const missing = new Set(['room', 'cast']);
    const arrived = (what: string) => {
      missing.delete(what);
      if (!missing.size) open();
    };
    stage.current = { painter, director, sheets: new Map(), arrived, open };
    void patiently(() => loadRoom(room)).then((art) => {
      if (gone) return;
      painter.setRoom(art);
      arrived('room');
    }, () => !gone && onCardLost?.());
    return () => { gone = true; cancelAnimationFrame(raf); painter.dispose(); canvas.remove(); stage.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, life]);

  // Who is here and what they wear.
  const outfits: (readonly [string, Outfit, Place, boolean])[] = [
    [HERO, heroOutfit(shown.character), places.hero, shown.character.hp.current <= 0] as const,
    ...foes.map((c) => [c.id, foeOutfit(c.instance.defId)!, places.foes.get(c.id)!, c.instance.hp.current <= 0] as const),
  ];
  const cast = JSON.stringify(outfits.map(([id, o]) => [id, o]));
  const spots = JSON.stringify(outfits.map(([id, , p]) => [id, p]));
  /** Bodies take a moment to load, and by then the window has been measured. */
  const here = useRef(places);
  useEffect(() => { here.current = places; });
  useEffect(() => {
    let gone = false;
    const { current: now } = stage;
    void Promise.allSettled(outfits.map(async ([id, outfit, , dead]) => {
      const key = JSON.stringify(outfit);
      if (!now || now.sheets.get(id)?.key === key) return;
      const figure = await patiently(() => loadFigure(outfit));
      if (gone || stage.current !== now) return;
      const place = id === HERO ? here.current.hero : here.current.foes.get(id)!;
      const old = now.sheets.get(id), sheet = now.painter.sheet(figure.color, figure.way);
      now.sheets.set(id, { key, sheet });
      const weapon = outfit.pieces.find((p) => p.startsWith('main-')) ?? 'figure';
      if (now.director.actors.has(id)) now.director.dress(id, { figure, sheet, weapon, ...lightOf(outfit) });
      else {
        now.director.add({ id, figure, sheet, weapon, x: place.x, ground: place.ground, wide: place.wide, side: id === HERO ? 1 : -1, ...lightOf(outfit), bones: outfit.name === 'skeleton' });
        if (dead) now.director.lie(id);
        else if (id === HERO) now.director.moveTo(id, place.x, place.ground, place.x - 150);
        // Called in the middle of the fight: it comes running from the dark.
        else if (began.current) now.director.moveTo(id, place.x, place.ground, place.x + 190);
      }
      if (old) now.painter.forget(old.sheet);
    })).then((all) => {
      if (gone) return;
      // Nobody fights an enemy who can't be seen: the old fight has pictures of its own.
      if (all.some((one) => one.status === 'rejected')) onCardLost?.();
      else now?.arrived('cast');
    });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cast, room, life]);
  // The fight stopped waiting for a picture: whoever is here begins, and the rest come in when they can.
  useEffect(() => { if (drawn) stage.current?.open(); }, [drawn, room, life]);
  useEffect(() => {
    for (const [id, , p] of outfits) stage.current?.director.moveTo(id, p.x, p.ground);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spots]);

  const say = useCallback((who: string, text: string, kind: Float['kind'], after = 0, picture?: string) => {
    const director = stage.current?.director;
    const show = () => {
      const id = Math.random();
      setFloats((all) => [...all, { id, who, text, kind, picture }]);
      setTimeout(() => setFloats((all) => all.filter((f) => f.id !== id)), 1300);
    };
    if (after > 0 && director) director.wait(after, show);
    else show();
  }, []);

  const partiesOf = useCallback((e: AttackEvent, all: MonsterCombatant[]) => {
    const named = (name: string) => all.find((c) => c.instance.displayName === name)?.id;
    return e.attackerKind === 'player' ? [HERO, named(e.targetName)] : [e.attackerId ?? named(e.attackerName), HERO];
  }, []);

  // The die is in the air: the attacker goes now, so the blow lands when it stops.
  const flying = rolling ? state.lastAttack : undefined;
  useEffect(() => {
    if (!flying) return;
    const [from, to] = partiesOf(flying, foesOf(state));
    const charged = flying.attackerKind === 'monster' && foesOf(shown.state).find((c) => c.id === from)?.instance.intent?.kind === 'windup';
    if (from && to) stage.current?.director.swing(from, to, DIE_SETTLE_MS, charged, flying.damageType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flying?.id]);

  // The die has stopped: everything that changed since the last look happens on stage.
  const before = useRef({ health: healthOf(shown.character, shown.state), attack: shown.state.lastAttack?.id, spell: shown.state.spellEffectCounter ?? 0, power: shown.state.powerEvent?.id });
  useEffect(() => {
    const director = stage.current?.director;
    const health = healthOf(shown.character, shown.state), was = before.current, all = foesOf(shown.state);
    const attack = shown.state.lastAttack, spells = shown.state.spellEffectCounter ?? 0;
    before.current = { health, attack: attack?.id, spell: spells, power: shown.state.powerEvent?.id };
    if (!director) return;
    const lost = (id: string) => (was.health.get(id) ?? health.get(id) ?? 0) - (health.get(id) ?? 0);
    const done = new Set<string>();
    const reveal = (id: string, more = 0) => setTold((all) => new Map(all).set(id, (health.get(id) ?? 0) + more));
    const one = shown.state.spellEffectEvent, many = shown.state.spellEffectEvents ?? [];
    const events = spells > was.spell ? [...many.filter((e) => e.id > was.spell), ...(one && one.id > was.spell && !many.some((e) => e.id === one.id) ? [one] : [])] : [];
    /** What weapons took from each one, and what is left for a spell that is still on its way. */
    const struck = new Map<string, number>(), flies = events.some((e) => flightOf(e.kind) > 0);
    const rest = (id: string) => (flies || !struck.has(id) ? Math.max(0, lost(id) - (struck.get(id) ?? 0)) : 0);

    if (attack && attack.id !== was.attack) {
      const batch = (shown.state.attackEvents?.some((e) => e.id === attack.id) ? shown.state.attackEvents : [attack]).filter((e) => e.id > (was.attack ?? 0));
      for (const e of batch) {
        const [, to] = partiesOf(e, all);
        if (to) struck.set(to, (struck.get(to) ?? 0) + (e.damageDealt ?? 0));
      }
      batch.forEach((e, i, blows) => {
        const [from, to] = partiesOf(e, all);
        if (!to) return;
        const more = rest(to);
        if (!more) done.add(to);
        const landing = () => {
          if (i === blows.length - 1) reveal(to, more);
          const dead = i === blows.length - 1 && (health.get(to) ?? 0) + more <= 0;
          director.land({ targetId: to, hit: e.hit || !!e.graze, crit: e.crit, dead, damage: e.damageDealt, type: e.damageType, guarded: to === HERO && shown.character.guarding });
          if (e.damageDealt) say(to, `${e.damageDealt}`, e.crit ? 'crit' : 'hurt');
          else say(to, t('fight.miss'), 'miss');
        };
        if (i === 0) return landing();
        if (from) director.wait(i * 420 - 260, () => director.swing(from, to, 260, false, e.damageType));
        director.wait(i * 420, landing);
      });
    }

    let arrival = 0, element: string | undefined;
    events.forEach((e, i) => {
      const after = director.cast(e.kind, e.attackerId, e.targetId, e.element, i === 0);
      const who = e.targetId;
      if (after !== null && after > arrival) [arrival, element] = [after, e.element ?? (e.kind === 'burning-hands' ? 'fire' : undefined)];
      if (after === null && who && !struck.has(who) && !done.has(who) && lost(who) > 0) {
        // A blow outside anybody's turn: the answer to one that met the guard.
        done.add(who);
        const pain = lost(who);
        director.wait(460, () => director.swing(e.attackerId, who, 300));
        director.wait(760, () => { reveal(who); director.land({ targetId: who, hit: true, crit: true, dead: (health.get(who) ?? 0) <= 0, damage: pain }); });
        say(who, `${pain}`, 'crit', 760);
        return;
      }
      if (after === null || !who) return;
      const pain = e.damage ?? rest(who);
      if (!done.has(who) && rest(who) > 0) {
        done.add(who);
        director.wait(after, () => { reveal(who); director.land({ targetId: who, hit: true, dead: (health.get(who) ?? 0) <= 0, damage: pain, type: e.element }); });
        say(who, `${pain}`, 'hurt', after);
      } else if (e.damage && struck.has(who)) say(who, `${e.damage}`, 'hurt', after);
      else if (e.outcome === 'resisted') say(who, t('fight.resisted'), 'miss', after);
    });

    for (const id of health.keys()) {
      if (done.has(id)) continue;
      const pain = rest(id) || lost(id);
      if (pain > 0 && arrival) {
        // The spell reached more than the one it was aimed at.
        director.wait(arrival, () => { reveal(id); director.land({ targetId: id, hit: true, dead: (health.get(id) ?? 0) <= 0, damage: pain, type: element }); });
        say(id, `${pain}`, 'hurt', arrival);
        continue;
      }
      reveal(id);
      if (pain > 0) {
        director.suffer(id, (health.get(id) ?? 0) <= 0);
        say(id, `${pain}`, 'hurt');
      } else if (pain < 0 && was.health.has(id)) {
        director.cast('second-wind', id, id);
        say(id, `+${-pain}`, 'heal');
      }
    }
    const { powerEvent } = shown.state;
    if (powerEvent && powerEvent.id !== was.power) {
      const { name, picture } = powerSign(powerEvent.itemId);
      say(HERO, name, 'power', 260, lootPicture(picture));
    }
  }, [shown.state, shown.character, partiesOf, say, t]);

  // The fight is over when the last of them is on the floor, not when the rules say so.
  const over = shown.state.status !== 'active', won = shown.state.status === 'player-victory';
  useEffect(() => {
    if (!over || !drawn) return;
    stage.current?.director.whenStill(() => {
      if (won) stage.current?.director.cheer(HERO);
      curtain();
    });
  }, [over, won, drawn, life, curtain]);

  // How they stand between blows.
  const hero = shown.character;
  useEffect(() => {
    const director = stage.current?.director;
    if (!director) return;
    director.setIdle(HERO, hero.guarding ? 'guard' : hero.hp.current <= hero.hp.max * 0.3 ? 'weak' : 'idle');
    for (const c of foes) director.setIdle(c.id, c.instance.intent?.kind === 'windup' ? 'charge' : c.instance.hp.current <= c.instance.hp.max * 0.25 ? 'weak' : 'idle');
  });

  const turn = shown.state.turnOrder[shown.state.currentTurnIndex], next = shown.state.status === 'active' && turn !== HERO ? turn : null;
  useEffect(() => stage.current?.director.heed(aimedAt, next), [aimedAt, next, ready, life]);

  /** What is written over somebody near the edge moves in, and what would end up under the buttons goes over the enemy's legs, so that all of it can be read. */
  useLayoutEffect(() => {
    const room = box.current && pageBox(box.current), always = box.current?.parentElement?.querySelector('.fight-always'), buttons = always && pageBox(always);
    for (const e of room ? box.current!.querySelectorAll<HTMLElement>('.fight-plan, .fight-odds') : []) {
      e.style.removeProperty('--in');
      const { left, right } = pageBox(e), over = Math.max(0, right - room!.right + 8) - Math.max(0, room!.left + 8 - left);
      if (over) e.style.setProperty('--in', `${-over}px`);
      if (!e.matches('.fight-odds')) continue;
      e.classList.remove('fight-odds-up');
      const now = pageBox(e);
      e.classList.toggle('fight-odds-up', now.bottom > room!.bottom - 4 || (!!buttons && now.bottom > buttons.top && now.top < buttons.bottom && now.right > buttons.left && now.left < buttons.right));
    }
  });
  /** Page units to a step. */
  const step = size.cell * FINE;
  const left = (x: number) => (x - (plan.width - size.width / FINE) / 2) * step;
  const bottom = (y: number) => (plan.height - y) * step;
  const range = ([a, b]: [number, number]) => (a === b ? `${a}` : t('combat.aim.range', { a, b }));
  const remains = (c: MonsterCombatant) => told.get(c.id) ?? c.instance.hp.current;
  const live = foes.filter((c) => remains(c) > 0);
  const mine = Math.min(hero.hp.max, Math.max(0, told.get(HERO) ?? hero.hp.current) - (told.has(HERO) ? hero.hp.temp : 0));

  return (
    <div ref={box} className={`fight-stage ${ready ? 'fight-ready' : ''} ${foes.length >= CROWD ? 'fight-crowd' : ''}`} onClick={hurryEnemies}>
      {live.map((c, i) => {
        const place = places.foes.get(c.id)!, { intent } = c.instance, hp = { current: remains(c), max: c.instance.hp.max };
        const lit = aimedAt === c.id, promise = lit && foe && forecast && forecast.damage[1] > 0 ? forecast.left : null;
        const what = intent && (intent.condition ?? intent.kind), risk = intent && !rangeText(intent) ? threat(hero, c.instance) : null;
        const odds = intent?.condition && accuracy(hero, shown.state, c.id, intent.condition);
        const share = (n: number) => `${Math.max(0, Math.min(100, (n / hp.max) * 100))}%`;
        return (
          <div key={c.id} className={`fight-foe ${place.behind ? 'fight-behind' : ''}`} data-tutorial="targets" style={{ left: left(place.x), bottom: bottom(place.ground), width: place.wide * step, ['--tall' as string]: `${place.tall * step}px`, zIndex: place.ground }}
            onPointerOver={(e) => e.pointerType !== 'touch' && !(e.target as Element).closest('.tip-anchor') && aim(c.id)} onPointerLeave={() => aim(null)}>
            <button type="button" className={`fight-body ${lit ? 'fight-lit' : ''} ${chosen === c.id ? 'fight-chosen' : ''} ${selectingTarget ? 'fight-pick' : ''}`} aria-label={selectingTarget ? t('fight.strike', { name: c.instance.displayName }) : c.instance.displayName} aria-disabled={!selectingTarget && next !== null} aria-pressed={selectingTarget ? undefined : chosen === c.id}
              onFocus={(e) => e.target.matches(':focus-visible') && aim(c.id, true)} onBlur={() => aim(null)} onClick={(e) => { if (next) return; e.stopPropagation(); (selectingTarget ? handleTargetPicked : choose)(c.id); }}>
              {selectingTarget && <kbd>{i + 1}</kbd>}
            </button>
            {intent && (
              <Tip className={`fight-plan fight-plan-${intent.kind} ${intent.imminent ? 'fight-now' : ''}`} content={risk ? <><b className="tip-title">{getLocalizedMonsterActionName(c.instance.defId, intent.actionName)}</b><span>{t(`fight.planNote.${what}`, { n: risk.chance, turns: risk.turns, less: risk.amount, was: odds?.was ?? 0, now: odds?.now ?? 0 })}</span>{(what === 'blinded' || what === 'restrained') && <span>{t('fight.why.rollTwice')}</span>}</> : describeIntent(intent, t, c.instance.defId)}>
                <Icon name={PLAN_ICON[intent.kind] ?? (intent.condition && CONDITION_ICON[intent.condition]) ?? 'debuff'} label={t(`fight.plan.${what}`)} />
                {intent.misses ? <b>{t('fight.willMiss')}</b> : rangeText(intent) ? <b>{(intent.hits ?? 1) > 1 && <i>{intent.hits}×</i>}{rangeText(intent)}</b> : <b>{risk ? `${risk.chance}%` : t(`fight.plan.${what}`)}</b>}
                {intent.kind === 'windup' && !intent.misses && <small>{t(intent.imminent ? 'fight.hitsNow' : 'fight.hitsNext')}</small>}
              </Tip>
            )}
            <div className="fight-plate">
              <div className="fight-bar fight-bar-foe" role="meter" aria-label={c.instance.displayName} aria-valuenow={hp.current} aria-valuemin={0} aria-valuemax={hp.max}>
                <i style={{ width: share(hp.current) }} />
                {promise && <i className="fight-loss" style={{ left: share(promise[0]), width: share(hp.current - promise[0]) }} />}
                {promise && promise[1] > promise[0] && <i className="fight-maybe" style={{ left: share(promise[0]), width: share(promise[1] - promise[0]) }} />}
                <b>{hp.current} / {hp.max}</b>
              </div>
              <span className="fight-name">{c.instance.displayName}</span>
              <States all={foeStates(c, shown.state, shown.character, t)} />
              {lit && foe && forecast && (
                <p className="fight-odds">
                  {means && <b>{means}</b>}
                  <span>{forecast.kind === 'sure' ? t('combat.aim.sure') : t(forecast.kind === 'save' ? 'combat.aim.land' : 'combat.aim.hit', { n: Math.round(forecast.chance * 100) })}</span>
                  {forecast.damage[1] > 0 && <span data-damage={forecast.damage.join('-')}>{t('combat.aim.damage', { dmg: range(forecast.damage) })}</span>}
                  {forecast.damage[1] > 0 && <em>{forecast.left[1] === 0 ? t('combat.aim.kills') : forecast.left[0] === 0 ? t('fight.canKill') : t('combat.aim.left', { hp: range(forecast.left) })}</em>}
                </p>
              )}
            </div>
          </div>
        );
      })}
      <div className="fight-foe fight-me" style={{ left: left(places.hero.x), bottom: bottom(places.hero.ground), width: places.hero.wide * step }}>
        <div className="fight-plate">
          <div className="fight-bar" role="meter" aria-label={hero.name} aria-valuenow={mine} aria-valuemin={0} aria-valuemax={hero.hp.max}>
            <i style={{ width: `${Math.max(0, Math.min(100, (mine / hero.hp.max) * 100))}%` }} />
            <b>{mine} / {hero.hp.max}{hero.hp.temp > 0 && <span> +{hero.hp.temp}</span>}</b>
          </div>
          <States all={heroStates(hero, shown.state, live.find((c) => c.id === aimedAt) ?? live[0], t)} />
        </div>
      </div>
      {floats.map((f, i) => {
        const at = f.who === HERO ? places.hero : places.foes.get(f.who);
        // A new number pushes the ones before it up, so both can be read.
        const newer = floats.slice(i + 1).filter((g) => g.who === f.who).length;
        return at && <span key={f.id} className={`fight-float fight-float-${f.kind}`} style={{ left: left(at.x), bottom: bottom(at.ground) + (at.tall + 12) * step + newer * 46 }}>{f.picture && <img src={f.picture} alt="" draggable={false} />}{f.text}</span>;
      })}
    </div>
  );
}
