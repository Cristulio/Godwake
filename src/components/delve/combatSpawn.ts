import type { RoomKind, DelvePhase } from '../../types/delve';

/** The single decision for "should the spawn-on-enter effect build combat NOW?", pulled out of DelveScreen so it can be tested. */
export interface CombatSpawnGate {
  phase: DelvePhase;
  /** A combat is already live for this room — never rebuild it. */
  hasCombat: boolean;
  roomKind: RoomKind;
  /** The room actually carries an encounter to spawn. */
  hasMonsters: boolean;
  /** Elite nodes wait on the player's risk/reward choice before the fight builds. */
  eliteEngaged: boolean;
  /** Somebody the hero crossed is waiting in the room and hasn't had an answer yet. */
  grudgeWaits: boolean;
}

/** True only when a combat/boss/elite room is ready to fight and nothing has to be answered first. */
export function combatShouldSpawn(g: CombatSpawnGate): boolean {
  if (g.phase !== 'in-room') return false;
  if (g.hasCombat) return false;
  if (g.roomKind !== 'combat' && g.roomKind !== 'boss' && g.roomKind !== 'elite') return false;
  if (!g.hasMonsters) return false;
  if (g.roomKind === 'elite' && !g.eliteEngaged) return false;
  if (g.grudgeWaits) return false;
  return true;
}
