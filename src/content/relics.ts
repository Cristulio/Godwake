/** The three kinds of relic. A hero wears one of each, and keeps every one they find for good. */
export const RELIC_KINDS = {
  blood: ['heartwood-talisman', 'bulwark-sigil', 'ironheart-brooch', 'band-of-renewal', 'wardstone-of-the-unbroken', 'ring-of-the-restless-lich'],
  blade: ['sages-diadem', 'hunters-eye', 'gauntlets-of-the-titan', 'reavers-chain', 'duelists-whetstone', 'mask-of-the-perfect-kill'],
  road: ['idol-of-the-threefold-hunt', 'hammer-of-the-deep-forge', 'cloak-of-the-nightwind', 'codex-of-the-veiled-star', 'the-last-oath', 'serpent-fang-ring'],
} as const;

export type RelicKind = keyof typeof RELIC_KINDS;
export type RelicPower = (typeof RELIC_KINDS)[RelicKind][number];

export const RELICS: readonly RelicPower[] = Object.values(RELIC_KINDS).flat();

export const isRelic = (id: string): id is RelicPower => (RELICS as readonly string[]).includes(id);

export function relicKind(relic: RelicPower): RelicKind {
  return (Object.keys(RELIC_KINDS) as RelicKind[]).find((kind) => (RELIC_KINDS[kind] as readonly RelicPower[]).includes(relic))!;
}
