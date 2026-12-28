import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Character } from '../../types/character';
import type { DelveState, RoomKind, RoomSpec } from '../../types/delve';
import { chapterMapNodes, getTwist, grudgeIn, roomById } from '../../engine/delve';
import { useGameStore } from '../../stores/gameStore';
import { playSfx } from '../../engine/audio';
import { getMonster } from '../../content/monsters';
import { Button } from '../ui/Button';
import { Dissolve } from '../ui/Dissolve';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Scene, SceneActor } from '../ui/Scene';
import { useRest } from '../ui/useRest';
import { EliteCoach, useEliteIntroCoach } from './EliteCoach';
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

/**
 * The chapter's roads, climbing from where you stand to the boss. The painting
 * beside it shows the place the road under the cursor leads to, so picking a
 * road is looking at somewhere and going there.
 */
export function DelveMap({ delve, character }: { delve: DelveState; character: Character }) {
  const { t, tc } = useT();
  const chooseRoom = useGameStore((s) => s.chooseRoom);
  const abandonDelve = useGameStore((s) => s.abandonDelve);
  // The painting is big, so it only changes for a road someone stops to look at.
  const { settled, point, leave } = useRest<string>({ rest: 260, linger: 700 });
  const looking = settled ? (roomById(delve, settled) ?? null) : null;
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const here = useRef<HTMLSpanElement>(null);

  // The climb is taller than a phone: open it where you stand, not at the boss.
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    here.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  const current = delve.rooms[delve.currentRoomIdx];
  const chapter = current?.chapter ?? 1;
  const visited = useMemo(() => new Set(delve.visitedRoomIds ?? []), [delve.visitedRoomIds]);
  const reachable = useMemo(() => new Set(current?.next ?? []), [current]);

  /** Everything is placed in percent of the frame, so the whole climb fits any window. */
  const { placed, at } = useMemo(() => {
    const nodes = chapterMapNodes(delve, chapter);
    const layers = Math.max(0, ...nodes.map((n) => n.layer ?? 0));
    const rows = new Map<number, RoomSpec[]>();
    for (const n of nodes) rows.set(n.layer ?? 0, [...(rows.get(n.layer ?? 0) ?? []), n]);
    const spots = nodes.map((room) => {
      const layer = room.layer ?? 0;
      const row = rows.get(layer)!;
      const k = row.indexOf(room);
      // A little sway, fixed per node, so the climb reads as paths and not a grid.
      const sway = ((layer * 37 + k * 53) % 11) - 5;
      return {
        room,
        x: 47 + (k - (row.length - 1) / 2) * 31 + (row.length > 1 ? sway * 0.8 : 0),
        y: layers === 0 ? 50 : 93 - (layer / layers) * 86,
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

  const isIntel = (room: RoomSpec) => room.kind === 'event' && (room.next ?? []).some((id) => delve.rooms.find((r) => r.id === id)?.kind === 'boss');
  const shown = looking ?? current;
  const scene = looking ? roomScene(looking) : `ch${chapter}-vista`;
  const spot = sceneSpot(scene);
  const twist = looking ? getTwist(looking.twistId) : undefined;
  const grudge = looking ? grudgeIn(delve, looking)?.bond : undefined;
  const boss = looking?.kind === 'boss' ? looking.monsters?.[0]?.defId : undefined;

  return (
    <div className="split">
      <div className="split-view">
        <Dissolve id={scene + (boss ?? '')} className="dissolve-scene">
          <Scene id={scene} focus={spot.focus}>
            {boss && <SceneActor id={boss} label={tc('monsters', boss, 'name', getMonster(boss).name)} x={260} still className="actor-shadowed" />}
            {looking ? null : <SceneActor id={`hero-${character.classId}`} label={tc('classes', character.classId, 'name', character.classId)} x={spot.x} y={spot.y} />}
          </Scene>
        </Dissolve>
        <Dissolve id={looking?.id ?? ''} className="split-title dissolve-words">
          <h1>{looking ? roomTitle(looking) : t(`scenes.place.${chapter}`)}</h1>
          <p className="split-kicker">{looking ? t(`ui.map.tag.${isIntel(looking) ? 'intel' : looking.kind}`) : t('scenes.chapterBare', { n: chapter })}</p>
        </Dissolve>
      </div>
      <Dissolve id={looking?.id ?? ''} className="split-caption dissolve-words">
        {shown && looking ? t(`ui.map.blurb.${isIntel(looking) ? 'intel' : looking.kind}`) : t(`scenes.arrival.${chapter}`)}
        {looking?.locked && <span className="block text-[#ffb09a]">{t('ui.map.sealedHint')}</span>}
        {grudge && <span className="block text-[#ffb09a]">{t('ui.map.grudge', { name: bondName(grudge.id) })}</span>}
        {twist && (
          <span className="block text-[#ffb09a]">
            {tc('twists', twist.id, 'name', twist.name)}: {tc('twists', twist.id, 'telegraph', twist.telegraph)}
          </span>
        )}
      </Dissolve>

      <div className="split-panel">
        <div className="split-bar">
          <RunBar />
        </div>
        <div className="map-head">
          <h2 className="section-title">{t('ui.map.chooseRoad')}</h2>
          <Button size="sm" variant="ghost" icon="abandon" onClick={() => setConfirmAbandon(true)}>
            {t('ui.map.abandon')}
          </Button>
        </div>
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
            const tag = t(`ui.map.tag.${isIntel(room) ? 'intel' : room.kind}`);
            return (
              <span key={room.id} ref={isCurrent ? here : undefined} className="bm-node-anchor" style={{ left: `${x}%`, top: `${y}%` } as CSSProperties} onMouseEnter={() => !isCurrent && point(room.id)} onMouseLeave={() => leave(room.id)}>
                <button
                  type="button"
                  disabled={!open}
                  data-tutorial={room.kind === 'elite' && open ? 'elite' : undefined}
                  onFocus={(e) => e.target.matches(':focus-visible') && point(room.id)}
                  onBlur={() => leave(room.id)}
                  onClick={() => {
                    playSfx('ui_click');
                    chooseRoom(room.id);
                  }}
                  className={`bm-node bm-node-${state} ${room.kind === 'boss' ? 'bm-node-boss' : ''}`}
                  aria-label={`${tag}: ${roomTitle(room)}${room.locked ? `, ${t('ui.map.sealed')}` : ''}`}
                >
                  {isCurrent ? <span className="map-here" /> : null}
                  <Icon name={isIntel(room) ? 'intel' : NODE_ICON[room.kind]} size={48} />
                  {grudgeIn(delve, room) && <Icon name="grudge" className="bm-node-mark bm-node-foe" label={t('ui.map.grudgeMark')} />}
                  {room.locked && <Icon name="locked" className="bm-node-mark" />}
                  {room.twistId && !room.locked && getTwist(room.twistId) && <Icon name="death" className="bm-node-mark" label={t('ui.map.twisted')} />}
                </button>
                {open && <span className="bm-node-tag">{tag}</span>}
              </span>
            );
          })}
        </div>
      </div>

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
