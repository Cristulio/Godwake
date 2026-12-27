import type { MusicId } from '../ids';
import { boss, dire, throne, throneRoad, wrath } from './bosses';
import { ending, victory } from './endings';
import { combat, elite, frenzy, grim, march, prowl, rally, tense } from './fights';
import { event, grove, hub, library, shop, title } from './places';
import { death, map, mapDeep } from './road';
import type { Track } from './song';

export const SCORES: Record<MusicId, () => Track> = {
  title_theme: title,
  hub_theme: hub,
  grove_theme: grove,
  library_theme: library,
  shop_theme: shop,
  event_theme: event,
  map_theme: map,
  map_theme_deep: mapDeep,
  combat_theme: combat,
  combat_theme_tense: tense,
  combat_march: march,
  combat_prowl: prowl,
  combat_grim: grim,
  combat_frenzy: frenzy,
  combat_rally: rally,
  combat_elite: elite,
  combat_throne: throneRoad,
  boss_theme: boss,
  boss_theme_dire: dire,
  boss_theme_wrath: wrath,
  boss_throne: throne,
  death_theme: death,
  victory_theme: victory,
  ending_theme: ending,
};
