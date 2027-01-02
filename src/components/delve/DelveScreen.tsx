import { Suspense, lazy, useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { useMetaStore } from '../../stores/metaStore';
import { useScreenStore } from '../../stores/screenStore';
import { currentRoom, grudgeIn, readyFavours, roomFoes } from '../../engine/delve';
import { createCombat } from '../../engine/combat';
import { getActiveRoller } from '../../engine/dice';
import { withResetActionEconomy } from '../../engine/character/actions';
import { choosesGift } from '../../engine/character/gifts';
import { playSfx } from '../../engine/audio';
import { getMonster } from '../../content/monsters';
import { CombatScreen } from '../combat/CombatScreen';
import { hasStage, loseCard, useWide } from '../fight/hasStage';
import { combatShouldSpawn } from './combatSpawn';
import { roomScene } from './roomScene';
import { roomTitle } from './roomTitle';
import { ShrineRoom } from './ShrineRoom';
import { CampRoom } from './CampRoom';
import { GiftRoom } from './GiftRoom';
import { EventRoom } from './EventRoom';
import { ShopRoom } from './ShopRoom';
import { EliteRoom } from './EliteRoom';
import { GrudgeRoom } from './GrudgeRoom';
import { DelveMap } from './DelveMap';
import { DelveSummary } from './DelveSummary';
import { DeathScreen } from './DeathScreen';
import type { RoomSpec } from '../../types/delve';
import { Button } from '../ui/Button';
import { Scene } from '../ui/Scene';
import { useT } from '../../i18n/useT';

// Written out here, so the build can see it's false and leave the new fights out of the website.
const FightScreen = lazy(() => import('../fight/FightScreen').then((m) => ({ default: m.FightScreen })));

/** Inara whispers in the first alcove a soul rests in and at its first camp. */
function whisperIn(room: RoomSpec) {
  const id = `imoen-${room.kind}-whisper`;
  const meta = useMetaStore.getState();
  if (meta.seenDialogueBeats.includes(id)) return;
  useScreenStore.getState().showTaunt('imoen', 'rest', undefined, room);
  meta.markDialogueBeatSeen(id);
}

export function DelveScreen() {
  const { t, tc, lr, locale } = useT();
  useWide();
  const character = useGameStore((s) => s.character);
  const delve = useGameStore((s) => s.delve);
  const combat = useGameStore((s) => s.combat);
  const postmortem = useGameStore((s) => s.postmortem);
  const setCombat = useGameStore((s) => s.setCombat);
  const setCharacter = useGameStore((s) => s.setCharacter);
  const goToHub = useGameStore((s) => s.goToHub);
  const advanceRoom = useGameStore((s) => s.advanceRoom);
  const resolveRoomVictory = useGameStore((s) => s.resolveRoomVictory);
  const finishDelve = useGameStore((s) => s.finishDelve);
  const failDelve = useGameStore((s) => s.failDelve);

  const [, drawAgain] = useReducer((n: number) => n + 1, 0);

  const room = delve ? currentRoom(delve) : null;
  const choosing = character !== null && (choosesGift(character) || delve?.firstPick !== undefined);

  // Before the room is painted, so the voice is heard first and the room opens after it.
  useLayoutEffect(() => {
    if (delve?.phase === 'in-room' && (room?.kind === 'rest' || room?.kind === 'camp')) whisperIn(room);
  }, [delve?.phase, room]);

  // Footstep on room transition — fires whenever `currentRoomIdx` increments.
  const lastRoomIdxRef = useRef<number | null>(null);
  useEffect(() => {
    if (!delve) {
      lastRoomIdxRef.current = null;
      return;
    }
    const prev = lastRoomIdxRef.current;
    if (prev !== null && delve.currentRoomIdx > prev) {
      playSfx('footstep');
    }
    lastRoomIdxRef.current = delve.currentRoomIdx;
  }, [delve?.currentRoomIdx, delve]);

  // Spawn combat on entering a combat/boss room.
  useEffect(() => {
    if (!delve || !character || !room || choosing) return;
    if (
      !combatShouldSpawn({
        phase: delve.phase,
        hasCombat: combat !== null,
        roomKind: room.kind,
        hasMonsters: room.monsters !== undefined,
        eliteEngaged: delve.eliteEngaged === true,
        grudgeWaits: grudgeIn(delve, room) !== undefined && delve.grudgeFaced !== room.id,
      })
    ) {
      return;
    }
    const roller = getActiveRoller();
    // combatShouldSpawn already guaranteed monsters; the fallback is only here to
    // narrow the optional for TypeScript.
    const roomMonsters = roomFoes(delve, room);
    const monsters = roomMonsters.flatMap((m) =>
      Array.from({ length: m.count }, (_, idx) => {
        const def = getMonster(m.defId);
        const localizedName = tc('monsters', m.defId, 'name', def.name);
        // The room's short names are written in English only.
        const shortName = (locale === 'en' && m.displayPrefix) || localizedName;
        const displayName = m.count > 1 ? `${shortName} ${String.fromCharCode(65 + idx)}` : localizedName;
        return { def, displayName, statMult: m.statMult };
      })
    );

    const fresh = withResetActionEconomy(character);
    const newCombat = createCombat({
      roller,
      character: fresh,
      monsters,
      ascension: delve.ascensionLevel ?? 0,
      chapter: room.chapter ?? 0,
      isBoss: room.kind === 'boss',
      isElite: room.kind === 'elite',
      twistId: room.twistId,
      favours: readyFavours(delve),
    });
    setCharacter(newCombat.character);
    setCombat(newCombat.state);
    // Codex: unlock each monster type fought.
    const discover = useGameStore.getState().discoverMonster;
    for (const m of roomMonsters) {
      discover(m.defId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delve?.currentRoomIdx, delve?.phase, delve?.eliteEngaged, delve?.bonds, delve?.grudgeFaced, choosing]);

  if (!character || !delve) {
    return (
      <div className="h-[calc(100*var(--vh))] grid place-content-center justify-items-center gap-4">
        <p className="card-text">{t('delve.screen.noDelve')}</p>
        <Button onClick={goToHub}>{t('hub.backWakeford')}</Button>
      </div>
    );
  }

  // Resolved states first.
  if (delve.phase === 'completed') {
    return (
      <DelveSummary
        delve={delve}
        outcome="completed"
        onReturn={() => finishDelve()}
      />
    );
  }
  if (delve.phase === 'failed') {
    // A death in a fight shows what did it. The Voice only speaks once the
    // player has read that and gone on.
    if (postmortem) {
      return (
        <DeathScreen
          postmortem={postmortem}
          onWake={() => {
            const game = useGameStore.getState();
            game.clearPostmortem();
            game.goToReincarnation();
            game.showTaunt('irenicus', 'death');
          }}
          onViewBestiary={() => useGameStore.getState().goToCodex()}
        />
      );
    }
    return (
      <DelveSummary
        delve={delve}
        outcome="failed"
        onReturn={() => {
          useGameStore.getState().goToReincarnation();
        }}
      />
    );
  }

  if (choosing) return <GiftRoom character={character} />;

  // Between nodes at a branch point: the route map. The player picks the next
  // node, which steps the run back into the in-room phase.
  if (delve.phase === 'between-rooms') {
    return (
      <div key="map" className="animate-fade-in">
        <DelveMap delve={delve} character={character} />
      </div>
    );
  }

  if (!room) {
    return null;
  }

  // Combat in progress: render the combat screen. This fires for combat /
  // boss rooms (spawned by the effect above) AND for event-room ambushes
  // (spawned directly by EventRoom via setCombat).
  if (combat) {
    const isBossRoom = room.kind === 'boss';
    const isEliteRoom = room.kind === 'elite';
    const Fight = hasStage(combat) ? FightScreen : CombatScreen;
    return (
      <Suspense fallback={<div className="h-[calc(100*var(--vh))] bg-black" />}>
        <Fight
          character={character}
          state={combat}
          scene={isBossRoom ? 'boss' : isEliteRoom ? 'elite' : 'combat'}
          chapter={room.chapter ?? 0}
          twistId={room.twistId}
          roomTitle={roomTitle(room)}
          caption={room.kind === 'event' ? undefined : lr(room.chapter, room.flavorText)}
          roomLabel={`${isBossRoom ? t('delve.screen.bossPrefix') : isEliteRoom ? t('delve.screen.elitePrefix') : ''}${t('delve.screen.round', { n: combat.round })}`}
          leavesOnWin
          onAbandon={() => useGameStore.getState().abandonDelve()}
          onCardLost={() => {
            // Once it is over its last words are on the screen, and the next fight finds out by itself.
            if (combat.status !== 'active') return;
            loseCard();
            drawAgain();
          }}
          onCombatResolved={(outcome) => {
            if (outcome === 'victory') {
              resolveRoomVictory(room);
            } else {
              setCombat(null);
              failDelve();
            }
          }}
        />
      </Suspense>
    );
  }

  // Elite node: the risk/reward decision shown before the fight. Renders until
  // the player engages (Fight) or takes the gold and advances past the node.
  if (room.kind === 'elite' && !delve.eliteEngaged) {
    return (
      <EliteRoom key={room.id} room={room} />
    );
  }

  if (delve.grudgeFaced !== room.id && grudgeIn(delve, room)) {
    return <GrudgeRoom key={room.id} room={room} />;
  }

  // The moment before the fight is built: the place it's about to happen in.
  if (room.kind === 'combat' || room.kind === 'boss' || room.kind === 'elite') {
    return (
      <div className="story scene-enter">
        <Scene bare id={roomScene(room)} />
      </div>
    );
  }

  if (room.kind === 'shrine') {
    return (
      <ShrineRoom key={room.id} room={room} onContinue={() => advanceRoom()} />
    );
  }

  if (room.kind === 'shop') {
    return (
      <ShopRoom key={room.id} room={room} onContinue={() => advanceRoom()} />
    );
  }

  if (room.kind === 'event') {
    return (
      <EventRoom
          key={room.id}
          room={room}
          onContinue={() => advanceRoom()}
          onAmbush={(monsterDefIds) => {
            const roller = getActiveRoller();
            const fresh = withResetActionEconomy(character);
            const totals: Record<string, number> = {};
            for (const id of monsterDefIds) totals[id] = (totals[id] ?? 0) + 1;
            const seen: Record<string, number> = {};
            const monsters = monsterDefIds.map((defId) => {
              const def = getMonster(defId);
              const idx = seen[defId] ?? 0;
              seen[defId] = idx + 1;
              const name = tc('monsters', defId, 'name', def.name);
              const displayName = totals[defId] > 1 ? `${name} ${String.fromCharCode(65 + idx)}` : name;
              return { def, displayName };
            });
            const newCombat = createCombat({
              roller,
              character: fresh,
              monsters,
              ascension: delve.ascensionLevel ?? 0,
              chapter: room.chapter ?? 0,
              favours: readyFavours(delve),
            });
            setCharacter(newCombat.character);
            setCombat(newCombat.state);
            const discover = useGameStore.getState().discoverMonster;
            for (const id of monsterDefIds) discover(id);
          }}
        />
    );
  }

  if (room.kind === 'camp' || room.kind === 'rest') {
    return (
      <CampRoom key={room.id} room={room} onContinue={() => advanceRoom()} />
    );
  }

  return null;
}
