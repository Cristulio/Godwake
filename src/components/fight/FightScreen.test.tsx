import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { getMonster } from '../../content/monsters';
import { refreshMonsterIntents } from '../../engine/combat/attack/monsterIntent';
import { foes, makeHero, openFight, patchFoe } from '../../test/fight';
import { again, cast, dice, hero, HIT, knowing, meet, sturdy, wholeSet, type Moment } from '../../test/powers';
import { useWildShape as wildShape } from '../../engine/combat/wildShape';
import { audioEngine } from '../../engine/audio';
import { useCharacterStore } from '../../stores/characterStore';
import { useCombatStore } from '../../stores/combatStore';
import { useMetaStore } from '../../stores/metaStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { FightScreen } from './FightScreen';
import type { Figure, Frame } from './figures';

/** Pictures arrive when the test says so, or never. */
const files = vi.hoisted(() => ({ waiting: [] as { name: string; give: () => void; lose: () => void }[] }));

const still = (n: number): Frame[] => Array.from({ length: n }, () => ({ go: 0, head: [104, 80], chest: [104, 100], hand: [120, 110], off: [90, 110] }));
const figure = (): Figure => {
  const moves = Object.fromEntries(['idle', 'attack', 'hurt', 'death', 'victory', 'cast'].map((m, i) => [m, { at: i * 10, frames: still(10) }]));
  return { book: { side: 208, moves, pieces: {} }, color: null as never, way: null as never, spots: Array.from({ length: 60 }, () => [0, 0, 40, 80, 84, 79] as [number, number, number, number, number, number]), feet: Array.from({ length: 60 }, () => [104, 12] as [number, number]) };
};
const late = <T,>(name: string, made: () => T) => new Promise<T>((give, lose) => files.waiting.push({ name, give: () => give(made()), lose: () => lose(new Error(name)) }));

const card = vi.hoisted(() => ({ broken: false }));
vi.mock('./painter', () => ({ Painter: class { constructor() { if (card.broken) throw new Error('no WebGL2'); } resize() {} draw() {} setRoom() {} sheet() { return {}; } forget() {} dispose() {} } }));
vi.mock('./figures', () => ({ loadFigure: ({ name }: { name: string }) => late(name, figure) }));
vi.mock('./rooms', async (real) => ({ ...(await real<object>()), loadRoom: () => late('room', () => ({})) }));

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  for (const [side, size] of [['clientWidth', 1584], ['clientHeight', 861]] as const) vi.spyOn(HTMLElement.prototype, side, 'get').mockReturnValue(size);
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

let heard: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  files.waiting = [];
  card.broken = false;
  heard = [];
  vi.spyOn(audioEngine, 'playSfx').mockImplementation((id) => void heard.push(id));
  useMetaStore.setState({ hasReincarnated: true });
  useSettingsStore.setState({ autoBattle: false, locale: 'en', speedMultiplier: 1 });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function Fight() {
  const character = useCharacterStore((s) => s.character), combat = useCombatStore((s) => s.combat);
  return character && combat && <FightScreen character={character} state={combat} chapter={1} onCombatResolved={() => {}} />;
}
function open({ character, state }: Pick<Moment, 'character' | 'state'>) {
  useCharacterStore.setState({ character });
  useCombatStore.getState().setCombat(state);
  return render(<Fight />);
}
/** In small steps: what one timer changes has to be on the page before the next one. */
async function pass(ms: number) {
  for (let left = ms; left > 0; left -= 20) await act(() => vi.advanceTimersByTimeAsync(Math.min(20, left)));
}
const arrive = (name?: string) => act(async () => {
  for (const f of files.waiting.filter((f) => !name || f.name === name)) f.give();
  await vi.advanceTimersByTimeAsync(0);
});
const lose = (name: string) => act(async () => {
  for (const f of files.waiting.filter((f) => f.name === name)) f.lose();
  await vi.advanceTimersByTimeAsync(0);
});
const die = () => document.querySelector('.dice-overlay');
const health = () => [...document.querySelectorAll('.fight-bar > b')].map((b) => b.textContent);
const numbers = () => [...document.querySelectorAll('.fight-float')].map((f) => f.textContent);

const BLOW = /swing|dice|hit|hurt|block|miss|death/;
const blows = () => heard.filter((id) => BLOW.test(id));

it('a foe that has struck does not strike again on the screen that takes over', async () => {
  const { character, state } = openFight(makeHero('fighter'), ['goblin']), foe = foes(state)[0].id;
  open({ character, state: { ...state, turnOrder: [foe, 'player'] } });
  await arrive();
  while (!useCombatStore.getState().combat!.lastAttack) await pass(100);
  const struck = useCombatStore.getState().combat!.lastAttack!.id;
  cleanup();
  render(<Fight />);
  await arrive();
  await pass(4000);
  expect(useCombatStore.getState().combat!.currentTurnIndex).toBe(1);
  expect(useCombatStore.getState().combat!.lastAttack!.id).toBe(struck);
});

it('says so when the card cannot draw the fight, instead of breaking the game', () => {
  card.broken = true;
  const lost = vi.fn(), { character, state } = openFight(makeHero('fighter'), ['goblin']);
  render(<FightScreen character={character} state={state} chapter={1} onCombatResolved={() => {}} onCardLost={lost} />);
  expect(lost).toHaveBeenCalled();
  expect(document.querySelector('.fight-stage canvas')).toBeNull();
});

describe('how a fight opens', () => {
  const enemiesFirst = () => {
    const { character, state } = openFight(makeHero('fighter'), ['goblin', 'skeleton']);
    return { character, state: { ...state, turnOrder: [...foes(state).map((f) => f.id), 'player'] } };
  };

  it('an enemy that goes first waits for the room and for everyone in it', async () => {
    open(enemiesFirst());
    const before = health();
    await pass(3000);
    for (const name of ['fighter', 'goblin', 'room']) {
      await arrive(name);
      await pass(1000);
      expect([die(), health(), blows()]).toEqual([null, before, []]);
    }
    await arrive('skeleton');
    await pass(420);
    expect(die()).toBeNull();
    await pass(1000);
    expect(die()).not.toBeNull();
  });

  it('the shot before the first turn is rolled, heard and felt once everyone is there', async () => {
    const shot = openFight(makeHero('ranger', 3), ['goblin', 'skeleton'], { roller: dice(HIT, 'low') });
    expect(shot.state.lastAttack!.hit).toBe(true);
    open(shot);
    const whole = health();
    expect(whole[0]).toMatch(/^(\d+) \/ \1$/);
    await pass(3000);
    expect([die(), health(), blows()]).toEqual([null, whole, []]);
    await arrive();
    await pass(1000);
    expect(die()).not.toBeNull();
    expect(health()).toEqual(whole);
    expect(blows()).toContain('swing_whoosh_bow');
    await pass(1000);
    expect(health()[0]).not.toBe(whole[0]);
  });

  it('nobody can strike before everyone is there', async () => {
    open(openFight(makeHero('fighter'), ['goblin']));
    const strike = () => act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' })));
    strike();
    expect(useCombatStore.getState().combat!.lastAttack).toBeUndefined();
    await arrive();
    await pass(600);
    strike();
    expect(useCombatStore.getState().combat!.lastAttack).toBeDefined();
  });

  it('goes on without a picture that never arrives, and waits for one that fails at first', async () => {
    open(enemiesFirst());
    for (const name of ['fighter', 'goblin']) await arrive(name);
    await pass(11000);
    expect(die()).toBeNull();
    await pass(2500);
    expect(die()).not.toBeNull();

    cleanup();
    files.waiting = [];
    open(enemiesFirst());
    await lose('skeleton');
    await arrive('fighter');
    await arrive('goblin');
    await arrive('room');
    await pass(900);
    expect(die()).toBeNull();
    await pass(200);
    await arrive('skeleton');
    await pass(1500);
    expect(die()).not.toBeNull();
  });

  it('is over to the old screen when somebody can never be shown', async () => {
    const { character, state } = enemiesFirst(), lost = vi.fn();
    useCharacterStore.setState({ character });
    useCombatStore.getState().setCombat(state);
    render(<FightScreen character={character} state={state} chapter={1} onCombatResolved={() => {}} onCardLost={lost} />);
    for (const pause of [1100, 3100, 8100]) {
      await lose('skeleton');
      await pass(pause);
    }
    expect(lost).not.toHaveBeenCalled();
    await lose('skeleton');
    await arrive();
    expect(lost).toHaveBeenCalled();
  });
});

it("an attack that Selene's Veil makes miss says so, and nobody is told that it hits", async () => {
  const m = meet(hero('fighter', 3, 'selene-veil'), ['duergar-ilyich'], [900]);
  const { kind, name } = getMonster('duergar-ilyich').actions.find((a) => a.kind === 'attack')!;
  const state = patchFoe(m.state, 0, { pendingTelegraph: { actionKind: kind, actionName: name, resolveOnRound: m.state.round } });
  open({ character: m.character, state: refreshMonsterIntents(state, m.character) });
  await arrive();
  await pass(1000);
  expect(foes(useCombatStore.getState().combat!)[0].instance.intent).toMatchObject({ kind: 'windup', imminent: true });
  expect(document.querySelector('.fight-plan')!.textContent).toBe('Will miss');
  expect(document.querySelector('.fight-end small')!.textContent).toBe('Their attack will miss');
});

describe('the turn that ends by itself', () => {
  const key = (k: string) => act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: k })));
  const turnsLeft = () => useCharacterStore.getState().character!.resources.extraTurnsRemaining ?? 0;
  /** Out of moves, with one more turn to come. */
  const spent = (): Moment => {
    const m = meet(hero('barbarian', 1), ['goblin'], [900]);
    const { character } = m;
    return { ...m, character: { ...character, actionEconomy: { ...character.actionEconomy, actionUsed: true, bonusActionUsed: true }, resources: { ...character.resources, extraTurnsRemaining: 2 } } };
  };
  async function untilItEnds() {
    open(spent());
    await arrive();
    for (let i = 0; i < 300 && turnsLeft() === 2; i++) await pass(20);
    expect(turnsLeft()).toBe(1);
  }

  it('an E that was meant for it does not end the next one', async () => {
    await untilItEnds();
    await pass(400);
    key('e');
    expect(turnsLeft()).toBe(1);
  });

  it('after half a second E ends the turn again', async () => {
    await untilItEnds();
    await pass(520);
    key('e');
    expect(turnsLeft()).toBe(0);
  });
});

describe('the enemy that was clicked', () => {
  const key = (k: string) => act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: k })));
  const now = () => useCombatStore.getState().combat!;
  const body = (i: number) => document.querySelectorAll<HTMLElement>('.fight-body')[i];
  const marked = () => {
    const m = meet(hero('ranger', 5), ['goblin', 'skeleton'], [900, 900]);
    return { ...m, state: { ...m.state, huntersMarkTargetId: foes(m.state)[0].id } };
  };
  async function begin(m: Moment) {
    open(m);
    await arrive();
    // The bow's own shot comes first.
    await pass(3000);
  }

  it('is the one attacked, also with a mark on another', async () => {
    await begin(marked());
    fireEvent.click(body(1));
    key('1');
    expect(now().lastAttack!.targetName).toBe('Skeleton');
    await pass(2500);
    key('1');
    expect(now().lastAttack!.targetName).toBe('Skeleton');
  });

  it('with nobody clicked, or a second click on the same one, the marked one is', async () => {
    await begin(marked());
    key('1');
    expect(now().lastAttack!.targetName).toBe('Goblin');
    await pass(2500);
    fireEvent.click(body(1));
    fireEvent.click(body(1));
    key('1');
    expect(now().lastAttack!.targetName).toBe('Goblin');
  });

  it('is also the one a spell and the mark go to', async () => {
    await begin(meet(knowing(hero('wizard', 3), 'magic-missile'), ['goblin', 'skeleton'], [900, 900]));
    fireEvent.click(body(1));
    key('2');
    fireEvent.click([...document.querySelectorAll('.fight-key')].find((b) => b.textContent!.includes('Magic Missile'))!);
    expect(foes(now()).map((f) => f.instance.hp.current < 900)).toEqual([false, true]);
    cleanup();
    files.waiting = [];
    await begin(meet(hero('ranger', 3), ['goblin', 'skeleton'], [900, 900]));
    fireEvent.click(body(1));
    fireEvent.click(document.querySelector('.fight-key[data-tutorial="abilities"]')!);
    expect(now().huntersMarkTargetId).toBe(foes(now())[1].id);
  });
});

it.each([['leaves it standing', 900], ['finishes it', 30], ['would have been enough with either', 29]])('a spell and the claws that come with it each show their number: %s', async (_, hp) => {
  const before = again(wildShape(meet(knowing(sturdy(hero('druid', 5, ...wholeSet('greenmantle-vestments'))), 'thornlash'), ['goblin'], [hp])));
  const after = cast(before, 'thornlash', 0, HIT);
  const claws = after.state.lastAttack!.damageDealt!, spell = after.state.spellEffectEvents![0].damage!;
  expect(claws).toBe(17);
  expect(spell).toBe(28);

  open(before);
  await arrive();
  await pass(1500);
  act(() => { useCharacterStore.setState({ character: after.character }); useCombatStore.getState().setCombat(after.state); });
  const seen = new Set<string>();
  for (let i = 0; i < 16; i++) {
    await pass(100);
    for (const n of numbers()) seen.add(n!);
    if (!i) expect(health()[0]).toBe(`${hp} / 1000`);
  }
  expect([...seen]).toEqual(expect.arrayContaining([`${claws}`, `${spell}`]));
  const left = Math.max(0, hp - claws - spell);
  if (left) expect(health()[0]).toBe(`${left} / 1000`);
  else expect(document.querySelector('.fight-body')).toBeNull();
});
