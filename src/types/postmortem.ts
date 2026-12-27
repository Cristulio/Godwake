/** What killed the player, captured as they fall and shown before the rebirth. Never persisted. */
export interface Postmortem {
  /** Display name of the killer (e.g. "Magistrate", "Karzok"). */
  killerName: string;
  /** Monster def id of the killer, when known. Lets the postmortem deep-link to the codex. */
  killerDefId?: string;
  /** English name of the attack that finished the player, the key it is counted under; missing when nothing struck them. */
  attackName?: string;
  /** Damage delivered on the killing blow (after resists). */
  damageDealt?: number;
  damageType?: string;
  crit: boolean;
  /** Most recent failed save the player suffered before dying. */
  failedSave?: {
    sourceName: string;
    casterName?: string;
    ability: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
    dc: number;
    rolled: number;
    mod: number;
  };
  /** What the player still had and could have used. */
  unspent: { id: UnspentId; n: number }[];
}

export type UnspentId = 'secondWind' | 'actionSurge' | 'spellSlots' | 'potions';
