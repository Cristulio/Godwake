import { getBlessing, GODS, isBlessing, listBlessings, type Blessing, type BlessingId, type God } from '../../content/blessings';
import type { Character } from '../../types/character';
import { draw, type DiceRoller } from '../dice';
import { venomOf } from '../combat/powers/damage';
import { hedgeOf } from '../combat/powers/defence';
import { critRange } from './derived';
import { fitMaxHp } from './maxHp';
import { hasSlots, pointsOf } from './purse';

const OFFER = 3;

/** Spells that an enemy can take damage from, or resist. */
export const hasMagic = (character: Pick<Character, 'resources'>): boolean => (character.resources.knownSpells?.length ?? 0) > 0;

const godsOf = (character: Pick<Character, 'blessings'>): Set<God> =>
  new Set(character.blessings.filter(isBlessing).flatMap((id) => (getBlessing(id).gods.length === 1 ? getBlessing(id).gods : [])));

/** Every blessing this hero could still be given. The ones of two gods ask for a blessing of each first. */
export function blessingsFor(character: Pick<Character, 'blessings' | 'resources'>): Blessing[] {
  const known = godsOf(character), magic = hasMagic(character);
  return listBlessings().filter(
    (b) => !character.blessings.includes(b.id) && (magic || !b.magic) && (b.gods.length === 1 || b.gods.every((god) => known.has(god))),
  );
}

/** Blessings for a shrine to offer, never two of the same god. One of two gods always comes as soon as it can. */
export function offerBlessings(roller: DiceRoller, character: Pick<Character, 'blessings' | 'resources'>, count = OFFER): BlessingId[] {
  const pool = blessingsFor(character), shared = pool.filter((b) => b.gods.length === 2);
  const offer: Blessing[] = shared.length > 0 ? [draw(roller, shared)] : [];
  const taken = new Set<God>(offer.flatMap((b) => b.gods));
  while (offer.length < count) {
    const gods = GODS.filter((god) => !taken.has(god) && pool.some((b) => b.gods.length === 1 && b.gods[0] === god));
    if (gods.length === 0) break;
    const god = draw(roller, gods);
    offer.push(draw(roller, pool.filter((b) => b.gods.length === 1 && b.gods[0] === god)));
    taken.add(god);
  }
  return offer.map((b) => b.id);
}

/** The hero has this blessing from now until the run ends. */
export const giveBlessing = (character: Character, id: BlessingId): Character => fitMaxHp({ ...character, blessings: [...character.blessings, id] });

/** How many an altar offers: three, and what the Grove adds. */
export const altarSize = (character: Character): number => OFFER + (character.shrineOptionBonus ?? 0);

/** What a blessing says to this hero: which words it uses, and its numbers worked out. */
export function toldTo(id: BlessingId, character: Character, chapter: number): { effect: 'effect' | 'points'; spells: boolean; n: Record<string, number> } {
  const share = (part: number) => Math.round(character.hp.max * part);
  const low = critRange(character)[0] - (id === 'tyche-wink' && !character.blessings.includes(id) ? 2 : 0);
  const shares: Partial<Record<BlessingId, number>> = { 'argus-aegis': 0.1, 'ares-hunger': 0.08, 'eos-dawn': 0.15, 'eos-ember': 0.1 };
  return {
    effect: id === 'hecate-reserve' && !hasSlots(character) && pointsOf(character) ? 'points' : 'effect',
    spells: hasMagic(character),
    n: { n: id === 'silvanus-venom' ? venomOf(chapter) : id === 'hedge' ? hedgeOf(character) : share(shares[id] ?? 0), low, high: 21 - low },
  };
}
