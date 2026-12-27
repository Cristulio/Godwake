/**
 * The long version of src/test/sim/randomFights.sim.test.ts: plays FIGHTS random
 * fights with each player (the auto-battle policy, and one that presses any
 * button), and prints every broken rule with the seed that shows it.
 *
 * Run:
 *   npx tsx scripts/fuzz-fights.ts
 *   FIGHTS=20000 FIRST=5000 npx tsx scripts/fuzz-fights.ts
 *   SEED=1234 PLAYER=auto npx tsx scripts/fuzz-fights.ts     (one fight, in full)
 */
import { useSettingsStore } from '../src/stores/settingsStore';
import { MAX_ROUNDS, playRandomFight, type Player } from '../src/test/sim/randomFights';

useSettingsStore.setState({ locale: 'en' });

const FIGHTS = Number(process.env.FIGHTS ?? 3000);
const FIRST = Number(process.env.FIRST ?? 1);
const players = (process.env.PLAYER ? [process.env.PLAYER] : ['auto', 'random']) as Player[];

if (process.env.SEED) {
  for (const player of players) {
    const fight = playRandomFight(Number(process.env.SEED), { player });
    console.log(`${player}: ${fight.label}, ${fight.outcome} in round ${fight.rounds}`);
    for (const entry of JSON.parse(fight.final).state.log) console.log(`  ${entry.text}`);
    for (const problem of fight.problems) console.log(`  BROKEN ${problem}`);
  }
} else {
  const kinds = new Map<string, { count: number; example: string }>();
  let stalemates = 0;
  for (const player of players) {
    const outcomes: Record<string, number> = {};
    for (let seed = FIRST; seed < FIRST + FIGHTS; seed++) {
      const fight = playRandomFight(seed, { player });
      outcomes[fight.outcome] = (outcomes[fight.outcome] ?? 0) + 1;
      const problems = [...fight.problems];
      if (playRandomFight(seed, { player, reload: true }).final !== fight.final) {
        problems.push('reload: the fight goes differently after a reload');
      }
      if (player === 'auto' && fight.outcome === 'stalemate') {
        stalemates += 1;
        problems.push(`stalemate: still going after ${MAX_ROUNDS} rounds`);
      }
      for (const problem of problems) {
        const kind = `${player}: ${problem.slice(problem.indexOf(': ') + 2).replace(/\d+/g, 'N')}`;
        const known = kinds.get(kind);
        kinds.set(kind, { count: (known?.count ?? 0) + 1, example: known?.example ?? `seed ${seed} (${fight.label}) ${problem}` });
      }
    }
    console.log(`${player}: ${FIGHTS} fights, ${JSON.stringify(outcomes)}`);
  }
  for (const [kind, { count, example }] of [...kinds].sort((a, b) => b[1].count - a[1].count)) {
    console.log(`\n${count} x ${kind}\n    ${example}`);
  }
  if (kinds.size === 0) console.log('No rule broken.');
  if (stalemates > 0 || kinds.size > 0) process.exitCode = 1;
}
