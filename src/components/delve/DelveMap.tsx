import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Character } from '../../types/character';
import type { DelveState, RoomKind, RoomSpec } from '../../types/delve';
import { chapterMapNodes, getTwist, grudgeIn, restHeal, roomById, roomFoes } from '../../engine/delve';
import { altarSize } from '../../engine/character/blessings';
import { canSkipRoom } from '../../engine/items';
import { mayWalkThrough } from '../../stores/delveStore';
import { useGameStore } from '../../stores/gameStore';
import { playSfx } from '../../engine/audio';
import { getMonster } from '../../content/monsters';
import { Button } from '../ui/Button';
import { Dissolve } from '../ui/Dissolve';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Tip } from '../ui/Tip';
import { ItemIcon } from '../inventory/ItemIcon';
import { Scene, SceneActor } from '../ui/Scene';
import { useRest } from '../ui/useRest';
import { EliteCoach, useEliteIntroCoach } from './EliteCoach';
import { Prizes } from './Prizes';
import { RunBar } from './RunBar';
import { roomScene, sceneSpot } from './roomScene';
import { roomTitle } from './roomTitle';
import { bondName } from '../../i18n/bonds';
import { useT } from '../../i18n/useT';

const NODE_ICON: Record<RoomKind, string> = {
  combat: 'combat',
  elite: 'elite',
  boss: 'boss',
  rest: 'rest',
  shrine: 'shrine',
  event: 'event',
  shop: 'shop',
  camp: 'camp',
};

const ARROWS: Partial<Record<string, [number, number]>> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };

/**
 * The chapter's roads across the whole window, from where you stand on the left to
 * the boss on the right. The strip at the foot says what the room you point at is,
 * and what can be won there.
 */
export function DelveMap({ delve, character }: { delve: DelveState; character: Character }) {
  const { t } = useT();
  const chooseRoom = useGameStore((s) => s.chooseRoom);
  const abandonDelve = useGameStore((s) => s.abandonDelve);
  const skipRoom = useGameStore((s) => s.skipRoom);
  const [cloaked, setCloaked] = useState(false);
  const { settled, point, leave } = useRest<string>({ rest: 260, linger: 700 });
  const looking = settled ? (roomById(delve, settled) ?? null) : null;
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const here = useRef<HTMLSpanElement>(null);

  // The road is longer than a phone is wide: open it where you stand, not at the boss.
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    here.current?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, []);

  const current = delve.rooms[delve.currentRoomIdx];
  const chapter = current?.chapter ?? 1;
  const visited = useMemo(() => new Set(delve.visitedRoomIds ?? []), [delve.visitedRoomIds]);
  const reachable = useMemo(() => new Set(current?.next ?? []), [current]);

  /** Everything is placed in percent of the frame, so the whole road fits any window. */
  const { placed, at } = useMemo(() => {
    const nodes = chapterMapNodes(delve, chapter);
    const layers = Math.max(0, ...nodes.map((n) => n.layer ?? 0));
    const rows = new Map<number, RoomSpec[]>();
    for (const n of nodes) rows.set(n.layer ?? 0, [...(rows.get(n.layer ?? 0) ?? []), n]);
    const spots = nodes.map((room) => {
      const layer = room.layer ?? 0;
      const row = rows.get(layer)!;
      const k = row.indexOf(room);
      // A little sway, fixed per node, so it reads as paths and not a grid.
      const sway = ((layer * 37 + k * 53) % 11) - 5;
      return {
        room,
        x: layers === 0 ? 50 : 5 + (layer / layers) * 90,
        y: 50 + (k - (row.length - 1) / 2) * (row.length > 2 ? 36 : 44) + sway * (row.length > 2 ? 0.4 : 1.2),
      };
    });
    return { placed: spots, at: new Map(spots.map((s) => [s.room.id, s])) };
  }, [delve, chapter]);

  const roads = useMemo(
    () =>
      placed.flatMap(({ room, x, y }) =>
        (room.next ?? []).flatMap((id) => {
          const to = at.get(id);
          if (!to) return []; // the road out of the chapter
          const open = room.id === current?.id && !to.room.locked;
          const walked = visited.has(room.id) && visited.has(id);
          return [{ key: `${room.id}-${id}`, x, y, tx: to.x, ty: to.y, cls: open ? 'road-open' : walked ? 'road-walked' : 'road-far' }];
        }),
      ),
    [placed, at, visited, current],
  );

  const hasSelectableElite = placed.some(({ room }) => room.kind === 'elite' && reachable.has(room.id) && !room.locked);
  const { active: eliteCoachActive, dismiss: dismissEliteCoach } = useEliteIntroCoach(hasSelectableElite);

  useEffect(() => {
    /** The arrows walk over the rooms, near or far, and a number takes that road. */
    const onKey = (e: KeyboardEvent) => {
      const way = ARROWS[e.key];
      const nodes = [...document.querySelectorAll<HTMLButtonElement>('.bm-node')];
      if (/^[1-9]$/.test(e.key)) return nodes.filter((n) => !n.ariaDisabled)[Number(e.key) - 1]?.click();
      if (!way || document.querySelector('.modal')) return;
      e.preventDefault();
      const from = at.get((document.activeElement as HTMLElement).dataset?.room ?? '') ?? at.get(current?.id ?? '');
      if (!from) return;
      const ahead = placed
        .map((s) => ({ s, along: (s.x - from.x) * way[0] + (s.y - from.y) * way[1], aside: Math.abs((s.x - from.x) * way[1]) + Math.abs((s.y - from.y) * way[0]) }))
        .filter(({ along }) => along > 1)
        .sort((a, b) => a.along + a.aside * 0.5 - b.along - b.aside * 0.5);
      nodes.find((n) => n.dataset.room === ahead[0]?.s.room.id)?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [placed, at, current]);

  const kindOf = (room: RoomSpec) => (room.kind === 'event' && (room.next ?? []).some((id) => delve.rooms.find((r) => r.id === id)?.kind === 'boss') ? 'intel' : room.kind);
  let road = 0;

  return (
    <div className="map">
      <Scene id={`ch${chapter}-vista`} />
      <header className="map-head">
        <h1>{t(`scenes.place.${chapter}`)}</h1>
        <p className="open-kicker">{t('scenes.chapterBare', { n: chapter })}</p>
      </header>
      <div className="open-bar">
        <RunBar>
          {canSkipRoom(character, chapter) && (
            <Tip mode="wrap" className="contents" content={t('gear.cloakNote')}>
              <button type="button" className={`chip ${cloaked ? 'chip-on' : ''}`} aria-pressed={cloaked} onClick={() => setCloaked(!cloaked)}>
                <ItemIcon id="cloak-of-the-nightwind" size={30} />
                {t('gear.cloak')}
              </button>
            </Tip>
          )}
          <button type="button" className="chip" onClick={() => setConfirmAbandon(true)}>
            <Icon name="abandon" />
            {t('ui.map.abandon')}
          </button>
        </RunBar>
      </div>
      <div className="map-scroll">
        <div className="map-frame">
          <svg className="map-roads" aria-hidden="true">
            {roads.map((r) => (
              <line key={r.key} className={r.cls} x1={`${r.x}%`} y1={`${r.y}%`} x2={`${r.tx}%`} y2={`${r.ty}%`} />
            ))}
          </svg>
          {placed.map(({ room, x, y }) => {
            const isCurrent = room.id === current?.id;
            const open = reachable.has(room.id) && !room.locked;
            const state = room.locked ? 'blocked' : open ? 'reachable' : isCurrent ? 'current' : visited.has(room.id) ? 'visited' : 'locked';
            const tag = t(`ui.map.tag.${kindOf(room)}`);
            return (
              <span key={room.id} ref={isCurrent ? here : undefined} className="bm-node-anchor" style={{ left: `${x}%`, top: `${y}%` } as CSSProperties} onMouseEnter={() => point(room.id)} onMouseLeave={() => leave(room.id)}>
                <button
                  type="button"
                  data-room={room.id}
                  aria-disabled={open ? undefined : true}
                  tabIndex={open ? 0 : -1}
                  data-tutorial={room.kind === 'elite' && open ? 'elite' : undefined}
                  onFocus={(e) => e.target.matches(':focus-visible') && point(room.id, true)}
                  onBlur={() => leave(room.id)}
                  onClick={() => {
                    if (!open) return;
                    playSfx('ui_click');
                    if (cloaked && mayWalkThrough(character, room)) skipRoom(room.id);
                    else chooseRoom(room.id);
                  }}
                  className={`bm-node bm-node-${state} ${room.kind === 'boss' ? 'bm-node-boss' : ''}`}
                  aria-label={`${tag}: ${roomTitle(room)}${room.locked ? `, ${t('ui.map.sealed')}` : ''}`}
                >
                  {isCurrent && <span className="map-here" />}
                  <Icon name={kindOf(room) === 'intel' ? 'intel' : NODE_ICON[room.kind]} size={72} />
                  {open && <kbd>{++road}</kbd>}
                  {grudgeIn(delve, room) && <Icon name="grudge" className="bm-node-mark bm-node-foe" label={t('ui.map.grudgeMark')} />}
                  {room.locked && <Icon name="locked" className="bm-node-mark" />}
                  {room.twistId && !room.locked && getTwist(room.twistId) && <Icon name="death" className="bm-node-mark" label={t('ui.map.twisted')} />}
                </button>
                <span className="bm-node-tag">{tag}</span>
              </span>
            );
          })}
        </div>
      </div>

      <Dissolve id={looking?.id ?? ''} className="map-told dissolve-words">
        {looking ? (
          <RoomNote delve={delve} character={character} room={looking} kind={kindOf(looking)} />
        ) : (
          <div className="map-words">
            <h2>{t('ui.map.chooseRoad')}</h2>
            <p className="open-told">{t(`scenes.arrival.${chapter}`)}</p>
          </div>
        )}
      </Dissolve>

      {eliteCoachActive && <EliteCoach onDismiss={dismissEliteCoach} />}
      {confirmAbandon && (
        <Modal
          title={t('ui.map.abandonTitle')}
          icon="abandon"
          size="sm"
          tone="blood"
          onClose={() => setConfirmAbandon(false)}
          footer={
            <>
              <Button onClick={() => setConfirmAbandon(false)}>{t('ui.map.abandonStay')}</Button>
              <Button variant="danger" onClick={abandonDelve}>
                {t('ui.map.abandonConfirm')}
              </Button>
            </>
          }
        >
          <p>{t('ui.map.abandonBody')}</p>
        </Modal>
      )}
    </div>
  );
}

/** What a room is, and what can be won in it. */
function RoomNote({ delve, character, room, kind }: { delve: DelveState; character: Character; room: RoomSpec; kind: RoomKind | 'intel' }) {
  const { t, tc } = useT();
  const twist = getTwist(room.twistId);
  const grudge = grudgeIn(delve, room)?.bond;
  const fights = kind === 'combat' || kind === 'elite' || kind === 'boss';
  const boss = delve.rooms.find((r) => r.chapter === room.chapter && r.kind === 'boss')?.monsters?.[0]?.defId;
  const bossName = boss ? tc('monsters', boss, 'name', getMonster(boss).name) : '';
  const foes = roomFoes(delve, room).reduce((n, m) => n + m.count, 0);
  const heal = restHeal(character);
  const told =
    kind === 'combat' || kind === 'elite'
      ? t('ui.map.foes', { count: foes })
      : t(`ui.map.told.${kind === 'rest' && heal === 0 ? 'restUnhurt' : kind}`, { name: bossName, n: kind === 'shrine' ? altarSize(character) : heal });
  return (
    <>
      <div className="map-place">
        <Scene id={roomScene(room)} look={sceneSpot(roomScene(room)).x + 40}>
          {kind === 'boss' && boss && <SceneActor id={boss} label={bossName} x={190} still className="actor-shadowed" />}
        </Scene>
      </div>
      <div className="map-words">
        <h2>
          {roomTitle(room)}
          <small>{t(`ui.map.tag.${kind}`)}</small>
        </h2>
        <p>{told}</p>
        {room.locked && <p className="choice-bad">{t('ui.map.sealedHint')}</p>}
        {grudge && <p className="choice-bad">{t('ui.map.grudge', { name: bondName(grudge.id) })}</p>}
        {twist && (
          <p className="choice-bad">
            {tc('twists', twist.id, 'name', twist.name)}: {tc('twists', twist.id, 'telegraph', twist.telegraph)}
          </p>
        )}
        {fights && !room.locked && <Prizes room={room} />}
      </div>
    </>
  );
}
