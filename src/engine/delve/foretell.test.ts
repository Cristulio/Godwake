import { afterEach, describe, expect, it } from 'vitest';
import { eventsForChapter, getEvent, listEvents } from '../../content/events';
import { BOSS_INTEL_CARDS, intelEventIdFor } from '../../content/bossIntel';
import { listClasses } from '../../content/classes';
import type { EventTemplate } from '../../schemas/event';
import { useSettingsStore } from '../../stores/settingsStore';
import type { Character } from '../../types/character';
import { createDiceRoller } from '../dice';
import { createCharacter } from '../character/initialize';
import { presetCreationInput } from '../character/defaultCharacter';
import { applyEventOutcome, canTakeChoice, rollChoiceCheck, type EventOutcomeResult } from './applyEventOutcome';
import { eventGoldScale, eventHpScale } from './eventGoldScale';
import { choiceOdds, foretellChoice } from './foretell';

/** Hurt, with a bane to trade and enough gold for anything. */
const HEROES = listClasses().map(({ id }): Character => {
  const c = createCharacter({ id, ...presetCreationInput(id) });
  return { ...c, goldInPocket: 3000, quirks: ['pinchpurse'], hp: { max: 90, current: 60, temp: 0 } };
});

const EVENTS = [...listEvents(), ...BOSS_INTEL_CARDS.map((c) => getEvent(intelEventIdFor(c.bossDefId)))];
const isIntel = (ev: EventTemplate) => ev.id.startsWith('boss-intel-');
/** First and last chapter an event can happen in, which is where its numbers are smallest and largest. */
const chaptersOf = (ev: EventTemplate) => {
  if (isIntel(ev)) return [1];
  const all = Array.from({ length: 14 }, (_, i) => i + 1).filter((c) => ev.sequelTo ? c >= (ev.minChapter ?? 1) && c <= (ev.maxChapter ?? 14) : eventsForChapter(c).includes(ev));
  return [...new Set([all[0], all[all.length - 1]])];
};
const scales = (ev: EventTemplate, chapter: number): [number, number, number] => (isIntel(ev) ? [1, 1, chapter] : [eventGoldScale(chapter, ev.minChapter ?? 1), eventHpScale(chapter, ev.minChapter ?? 1), chapter]);

const EXACT = /\d/;
const VAGUE = /\b(a little|some|much more|a lot|un poco|algo de|mucho más)\b/i;

describe.each(['en', 'es'] as const)('every choice says what it does (%s)', (locale) => {
  afterEach(() => useSettingsStore.setState({ locale: 'en' }));

  it('with an amount, and with odds when there is a die', () => {
    useSettingsStore.setState({ locale });
    const silent: string[] = [];
    for (const ev of EVENTS) {
      for (const choice of ev.choices) {
        if (choice.mystery) continue;
        for (const hero of HEROES) {
          const { chance, gains, losses } = foretellChoice(hero, choice, ...scales(ev, chaptersOf(ev)[0]));
          const lines = [...gains, ...losses].map((l) => l.detail);
          const gamble = choice.skillCheck !== undefined || choice.successChance !== undefined;
          const told = gains.length > 0 && (gamble ? chance !== undefined && chance > 0 && chance < 1 && losses.length > 0 : chance === undefined);
          const loose = lines.filter((l) => VAGUE.test(l) || /\{|^delve\.|undefined|NaN/.test(l));
          const bare = gains.concat(losses).filter((l) => (l.kind.includes('hp') || l.kind.includes('gold')) && !EXACT.test(l.detail));
          if (!told || loose.length || bare.length) silent.push(`${ev.id}/${choice.id} (${hero.classId}): ${lines.join(' | ')}`);
        }
      }
    }
    expect(silent).toEqual([]);
  });
});

describe('what was promised is what happens', () => {
  /** Reads the change off the hero, never off the words. */
  const changes = (before: Character, { character: after, ambush }: EventOutcomeResult) => ({
    hp_delta: after.hp.current - before.hp.current,
    temp_hp: after.hp.temp - before.hp.temp,
    gold: after.goldInPocket - before.goldInPocket,
    items: after.inventory.length - before.inventory.length,
    blessings: after.blessings.length - before.blessings.length,
    toHit: (after.delveAttackBonus ?? 0) + (after.delveSpellAttackBonus ?? 0) - (before.delveAttackBonus ?? 0) - (before.delveSpellAttackBonus ?? 0),
    enemies: ambush?.monsterDefIds.length ?? 0,
    quirks: after.quirks.filter((q) => !before.quirks.includes(q)).length,
  });
  const count = (lines: { kind: string; detail: string }[], kinds: string[]) => lines.filter((l) => kinds.includes(l.kind));
  const sum = (lines: { kind: string; detail: string }[], kinds: string[]) => count(lines, kinds).reduce((n, l) => n + Number(/[+-]?\d+/.exec(l.detail)?.[0] ?? 0), 0);

  it('for every choice, hero and end of its road, whatever the dice say', () => {
    const broken: string[] = [];
    let resolved = 0;
    for (const ev of EVENTS) {
      for (const chapter of chaptersOf(ev)) {
        const scale = scales(ev, chapter);
        for (const choice of ev.choices) {
          for (const hero of HEROES) {
            if (!canTakeChoice(hero, choice, scale[0], scale[1]).ok) throw new Error(`${ev.id}/${choice.id} can't be paid`);
            const told = foretellChoice(hero, choice, ...scale);
            for (const seed of [1, 2, 3, 4]) {
              const roller = createDiceRoller(`${ev.id}${choice.id}${seed}`);
              const { succeeded, outcome } = rollChoiceCheck(choice, roller, hero);
              const result = applyEventOutcome(hero, outcome, roller, ...scale);
              const lines = succeeded === false ? told.losses : told.gains;
              const real = changes(hero, result);
              resolved++;
              const wrong = [
                sum(lines, ['hp_delta']) !== real.hp_delta && 'HP',
                sum(lines, ['temp_hp']) !== real.temp_hp && 'temporary HP',
                sum(lines, ['gold_delta', 'cha_scaled_gold']) !== real.gold && 'gold',
                count(lines, ['grant_item']).length !== real.items && 'items',
                count(lines, ['grant_blessing', 'grant_blessing_id']).length !== real.blessings && 'blessings',
                sum(lines, ['apply_attack_bonus_run']) !== real.toHit && 'to hit',
                count(lines, ['spawn_ambush']).length !== Math.min(1, real.enemies) && 'a fight',
                count(lines, ['grant_quirk_reroll']).length !== real.quirks && 'quirks',
                lines.length !== result.effectsApplied.length && 'the number of effects',
              ].filter(Boolean);
              if (wrong.length) broken.push(`${ev.id}/${choice.id} ch${chapter} ${hero.classId}: ${wrong.join(', ')}. Told: ${lines.map((l) => l.detail).join(' | ')}`);
            }
          }
        }
      }
    }
    expect(resolved).toBeGreaterThan(5000);
    expect([...new Set(broken)]).toEqual([]);
  });

  it('and as often as promised', () => {
    const off: string[] = [];
    for (const ev of EVENTS) {
      for (const choice of ev.choices) {
        if (!choice.skillCheck && choice.successChance === undefined) continue;
        const hero = HEROES[0];
        const roller = createDiceRoller(`${ev.id}${choice.id}`);
        const throws = 3000;
        let won = 0;
        for (let i = 0; i < throws; i++) if (rollChoiceCheck(choice, roller, hero).succeeded) won++;
        if (Math.abs(won / throws - choiceOdds(choice, hero)) > 0.035) off.push(`${ev.id}/${choice.id}: ${won / throws}, promised ${choiceOdds(choice, hero)}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('never throws the dice of the run', () => {
    const roller = createDiceRoller('run');
    const before = roller.serialize();
    foretellChoice(HEROES[0], getEvent('cracked-mirror').choices[3]);
    expect(roller.serialize()).toEqual(before);
  });
});
