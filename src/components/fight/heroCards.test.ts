import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { useSettingsStore } from '../../stores/settingsStore';
import { startBardSong } from '../../engine/combat/bard';
import { useElementalBurst } from '../../engine/combat/fourElements';
import { useFlurryOfBlows } from '../../engine/combat/monk';
import { useLayOnHands } from '../../engine/combat/layOnHands';
import { useRage } from '../../engine/combat/rage';
import { useSecondWind } from '../../engine/combat/secondWind';
import { regrowthRange } from '../../engine/combat/spells/regrowth';
import { useWildShape } from '../../engine/combat/wildShape';
import { foes, makeHero, openFight } from '../../test/fight';
import { cast, dice, HIT, hpLeft, knowing, meet, swing } from '../../test/powers';
import type { ClassId } from '../../schemas/ids';
import { attackDamage } from './cardDamage';
import { heroMove } from './heroCards';
import { foeStates } from './states';

const open = (id: ClassId, level: number, patch = {}) => { const { state, character, roller } = openFight(makeHero(id, level, patch), ['goblin', 'skeleton']); return { state, character, roller, target: foes(state)[0].id }; };
const says = (id: string, { character, state, target }: Omit<ReturnType<typeof open>, 'roller'>) => heroMove(id, character, state, target, t)!.says;

const MOVES: [ClassId, string[]][] = [
  ['fighter', ['second-wind', 'surge', 'offense', 'disrupt']], ['barbarian', ['offense', 'disrupt', 'rage']], ['rogue', ['cunning']], ['ranger', ['offense', 'disrupt', 'mark']],
  ['monk', ['flurry', 'patient', 'stunning', 'burst']], ['bard', ['song-of-spite', 'song-of-steel', 'leaden-dirge', 'quickstep-reel']], ['paladin', ['lay-on-hands', 'smite', 'spells']], ['druid', ['wild-shape', 'spells']], ['wizard', ['spells']],
];

describe("a hero's own moves", () => {
  it.each(MOVES)('the %s has a card for each, in both languages, with every number filled in', (id, moves) => {
    for (const locale of ['en', 'es'] as const) {
      useSettingsStore.setState({ locale });
      for (const level of [3, 11, 20]) for (const m of moves) expect(says(m, open(id, level)), `${m} at ${level}`).toMatch(/^(?!.*[{}]|.*undefined|.*NaN|fight\.).+/);
    }
    useSettingsStore.setState({ locale: 'en' });
  });

  it.each([3, 11, 20])("Hunter's Mark adds what it says at level %i, on the card and on the enemy", (level) => {
    const m = meet(makeHero('ranger', level), ['goblin'], [900]), target = foes(m.state)[0], marked = { ...m.state, huntersMarkTargetId: target.id };
    const more = (['low', 'high'] as const).map((luck) => hpLeft(swing(m, 0, HIT, luck))[0] - hpLeft(swing({ ...m, state: marked }, 0, HIT, luck))[0]);
    const range = `${more[0]} to ${more[1]} more`;
    expect(says('mark', { ...m, target: target.id })).toContain(range);
    expect(foeStates(target, marked, m.character, t)[0].why).toContain(range);
  });

  it('Rage adds what it says', () => {
    const it = open('barbarian', 5), before = attackDamage(it.character, it.state, it.target)!, raging = useRage(it).character, after = attackDamage(raging, it.state, it.target)!;
    expect(says('rage', it)).toContain(`+${after[0] - before[0]} damage`);
    expect(says('rage', it)).toContain(`${raging.resources.rageRoundsRemaining} turns`);
  });

  it('Lay on Hands heals what it says', () => {
    const it = open('paladin', 4), hurt = { ...it.character, hp: { ...it.character.hp, current: 1 } };
    expect(says('lay-on-hands', { ...it, character: hurt })).toBe(`Heal ${useLayOnHands({ state: it.state, character: hurt }).character.hp.current - 1} HP`);
  });

  it("Eos's Renewal counts in every heal a card promises", () => {
    const hurt = (id: ClassId, level: number) => { const it = open(id, level); return { ...it, character: { ...it.character, blessings: ['eos-renewal' as const], hp: { max: 200, current: 1, temp: 0 } } }; };
    const pal = hurt('paladin', 4), fighter = hurt('fighter', 4), druid = hurt('druid', 4);
    expect(says('lay-on-hands', pal)).toBe(`Heal ${useLayOnHands(pal).character.hp.current - 1} HP`);
    const wind = (luck: 'low' | 'high') => useSecondWind({ ...fighter, roller: dice(HIT, luck) }).character.hp.current - 1;
    expect(says('second-wind', fighter)).toBe(`Heal ${wind('low')} to ${wind('high')} HP`);
    const grow = (luck: 'low' | 'high') => cast({ state: druid.state, character: knowing(druid.character, 'regrowth') }, 'regrowth', 0, HIT, luck).character.hp.current - 1;
    expect(regrowthRange(druid.character)).toEqual({ a: grow('low'), b: grow('high') });
  });

  it('Wild Shape gives the HP and the claws it says', () => {
    const it = open('druid', 5), shaped = useWildShape(it).character, [a, b] = attackDamage(shaped, it.state, it.target)!;
    expect(says('wild-shape', it)).toBe(`For ${shaped.resources.wildShapeRoundsRemaining} turns: ${shaped.hp.temp} extra HP, and claws that do ${a} to ${b} damage`);
  });

  it('Flurry of Blows gives the strikes it says', () => {
    const it = open('monk', 5);
    expect(says('flurry', it)).toContain(`${useFlurryOfBlows(it).character.flurryStrikesRemaining} more strikes`);
  });

  it('Elemental Burst stays inside its range', () => {
    const it = open('monk', 11, { subclassId: 'way-of-the-four-elements' }), [low, high] = says('burst', it).match(/\d+/g)!.map(Number);
    for (let seed = 0; seed < 40; seed++) {
      const after = useElementalBurst(it, it.roller).state;
      foes(after).forEach((f, i) => {
        const lost = foes(it.state)[i].instance.hp.current - f.instance.hp.current;
        expect(lost).toBeLessThanOrEqual(high);
        expect(lost).toBeGreaterThanOrEqual(Math.min(Math.floor(low / 2), foes(it.state)[i].instance.hp.current));
      });
    }
  });

  it('a song says its own number', () => {
    const it = open('bard', 10), playing = startBardSong(it, 'song-of-steel').character;
    expect(playing.activeSongIds).toContain('song-of-steel');
    expect(says('song-of-steel', it)).toBe('Every hit on you does 5 less damage');
  });
});
