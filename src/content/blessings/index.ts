export const GODS = ['tyche', 'argus', 'ares', 'hecate', 'eos', 'selene', 'atlas', 'silvanus'] as const;
export type God = (typeof GODS)[number];

/** Four for each god. Their rules are in `engine/combat/powers` and their words in `locales/<language>/blessings.json`. */
export const BLESSINGS_OF = {
  tyche: ['tyche-coin', 'tyche-wink', 'tyche-gambit', 'tyche-purse'],
  argus: ['argus-aegis', 'argus-vigil', 'argus-rampart', 'argus-watch'],
  ares: ['ares-fury', 'ares-bloodfury', 'ares-march', 'ares-hunger'],
  hecate: ['hecate-acuity', 'hecate-surge', 'hecate-echo', 'hecate-reserve'],
  eos: ['eos-dawn', 'eos-mantle', 'eos-ember', 'eos-renewal'],
  selene: ['selene-clarity', 'selene-beacon', 'selene-veil', 'selene-tide'],
  atlas: ['atlas-crown', 'atlas-forbearance', 'atlas-shoulders', 'atlas-patience'],
  silvanus: ['silvanus-thorn', 'silvanus-root', 'silvanus-communion', 'silvanus-venom'],
} as const satisfies Record<God, readonly string[]>;

/** Only for whoever already has a blessing of each of the two. */
export const OF_TWO_GODS = {
  'winning-streak': ['ares', 'tyche'],
  hedge: ['argus', 'silvanus'],
  'new-moon': ['hecate', 'selene'],
  'long-morning': ['atlas', 'eos'],
} as const satisfies Record<string, readonly [God, God]>;

export type BlessingId = (typeof BLESSINGS_OF)[God][number] | keyof typeof OF_TWO_GODS;

/** They change spells, so a hero without spells is never offered one. */
const MAGIC: ReadonlySet<BlessingId> = new Set<BlessingId>(['hecate-acuity', 'hecate-surge', 'hecate-echo', 'new-moon']);

export interface Blessing {
  id: BlessingId;
  /** One god, or the two who give it together. */
  gods: readonly God[];
  magic: boolean;
}

const bless = (id: BlessingId, gods: readonly God[]): [string, Blessing] => [id, { id, gods, magic: MAGIC.has(id) }];

const BY_ID = new Map<string, Blessing>([
  ...GODS.flatMap((god) => BLESSINGS_OF[god].map((id) => bless(id, [god]))),
  ...(Object.keys(OF_TWO_GODS) as (keyof typeof OF_TWO_GODS)[]).map((id) => bless(id, OF_TWO_GODS[id])),
]);

export const listBlessings = (): Blessing[] => [...BY_ID.values()];
export const isBlessing = (id: string): id is BlessingId => BY_ID.has(id);

export function getBlessing(id: string): Blessing {
  const blessing = BY_ID.get(id);
  if (!blessing) throw new Error(`Unknown blessing: ${id}`);
  return blessing;
}
