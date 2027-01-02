import { describe, expect, it } from 'vitest';
import { getBlessing, listBlessings, OF_TWO_GODS } from '../../content/blessings';
import { hero } from '../../test/powers';
import { setActiveRoller } from '../dice';
import { blessingsFor, offerBlessings, toldTo } from './blessings';

const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

describe('what a shrine offers', () => {
  it('3, never two of the same god, never one the hero has', () => {
    const fighter = hero('fighter', 3, 'ares-fury', 'eos-dawn');
    for (const seed of seeds) {
      const offer = offerBlessings(setActiveRoller(seed), fighter), gods = offer.flatMap((id) => getBlessing(id).gods);
      expect([offer.length, new Set(gods).size]).toEqual([3, gods.length]);
      expect(offer).not.toContain('ares-fury');
    }
  });

  it('the magic ones only go to heroes with spells', () => {
    expect(blessingsFor(hero('fighter', 3)).some((b) => b.magic)).toBe(false);
    expect(blessingsFor(hero('wizard', 3)).filter((b) => b.magic).map((b) => b.id)).toEqual(['hecate-acuity', 'hecate-surge', 'hecate-echo']);
  });

  it('one of two gods comes only with a blessing of each, and then for sure', () => {
    for (const [id, gods] of Object.entries(OF_TWO_GODS)) {
      const of = (god: string) => listBlessings().find((b) => b.gods.length === 1 && b.gods[0] === god)!.id;
      const both = hero('wizard', 3, of(gods[0]), of(gods[1])), one = hero('wizard', 3, of(gods[0]));
      for (const seed of seeds.slice(0, 15)) {
        expect(offerBlessings(setActiveRoller(seed), both)).toContain(id);
        expect(offerBlessings(setActiveRoller(seed), one)).not.toContain(id);
      }
    }
  });

  it('every blessing can come up', () => {
    const seen = new Set(Array.from({ length: 400 }, (_, seed) => offerBlessings(setActiveRoller(seed + 1), hero('wizard', 3))).flat());
    expect(seen.size).toBe(32);
  });
});

describe('the numbers a blessing says', () => {
  it('are the ones of this hero', () => {
    const c = { ...hero('rogue', 1), hp: { max: 40, current: 40, temp: 0 } };
    expect(toldTo('eos-dawn', c, 1).n.n).toBe(6);
    expect(toldTo('tyche-wink', c, 1).n).toMatchObject({ low: 18, high: 3 });
    expect(toldTo('silvanus-venom', c, 7).n.n).toBe(6);
    expect([toldTo('hecate-reserve', c, 1).effect, toldTo('hecate-reserve', hero('wizard', 1), 1).effect]).toEqual(['points', 'effect']);
  });
});
