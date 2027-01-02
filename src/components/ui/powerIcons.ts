import type { God } from '../../content/blessings';
import type { GiftId } from '../../content/gifts';

export const GOD_ICON: Record<God, string> = {
  tyche: 'dice', argus: 'shield', ares: 'power-attack', hecate: 'spells-arcane', eos: 'radiant', selene: 'precision', atlas: 'hp', silvanus: 'nature',
};

export const GIFT_ICON: Record<GiftId, string> = {
  glassbone: 'power-attack', stonehide: 'shield', 'cursed-coin': 'gold', 'old-soldier': 'level', 'magpies-eye': 'treasure', 'berserkers-patience': 'rage',
  plaguebound: 'poison', 'gamblers-soul': 'dice', featherlight: 'dodge', 'iron-stomach': 'potion', 'silver-tongue': 'taunt', 'empty-purse': 'blessing',
};

/** Blessings that do something else with a spell, and say it only to heroes who have them. */
export const TELL_SPELLS: ReadonlySet<string> = new Set(['tyche-coin', 'tyche-wink', 'ares-hunger', 'selene-clarity', 'selene-beacon', 'winning-streak']);
