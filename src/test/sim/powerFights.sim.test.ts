import { describe, expect, it } from 'vitest';
import { listClasses } from '../../content/classes';
import { playRandomFight, type Player } from './randomFights';

const FIGHTS_PER_CLASS = 24;
const PLAYABLE = listClasses().filter((c) => c.preset).map((c) => c.id);

describe('random fights with random powers obey the same rules', () => {
  for (const player of ['auto', 'random'] as Player[]) {
    it.each(PLAYABLE)(`%s, played by ${player}`, (classId) => {
      const broken: string[] = [];
      for (let seed = 1; seed <= FIGHTS_PER_CLASS; seed++) {
        const fight = playRandomFight(seed, { player, classId, powers: true });
        broken.push(...fight.problems.map((p) => `seed ${seed} (${fight.label}) ${p}`));
        if (player === 'auto' && fight.outcome === 'stalemate') broken.push(`seed ${seed} (${fight.label}) never ends`);
        const reloaded = playRandomFight(seed, { player, classId, powers: true, reload: true });
        if (reloaded.final !== fight.final) broken.push(`seed ${seed} goes differently after a reload`);
      }
      expect(broken.slice(0, 6)).toEqual([]);
    });
  }
});
