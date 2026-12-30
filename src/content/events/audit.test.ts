import { describe, it, expect } from 'vitest';
import { listEvents, eventsForChapter } from './index';
import { canDoNothing, dominatedChoices, goldAtRisk, riskFreeGambles } from './audit';
import { listClasses } from '../classes';
import { getMonster } from '../monsters';
import { normalFights } from '../../engine/delve/createDelve';
import { createCharacter } from '../../engine/character/initialize';
import { presetCreationInput } from '../../engine/character/defaultCharacter';
import { canTakeChoice } from '../../engine/delve/applyEventOutcome';
import { choiceOdds } from '../../engine/delve/foretell';
import { SKILL_TO_ABILITY } from '../../types/skills';
import type { EventChoice } from '../../schemas/event';

const HEROES = listClasses().map(({ id }) =>
  createCharacter({ id, ...presetCreationInput(id) }),
);

function offenders(isBad: (choice: EventChoice) => boolean): string[] {
  return listEvents().flatMap((ev) => ev.choices.filter(isBad).map((c) => `${ev.id}/${c.id}`));
}

describe('events: every choice is a real one', () => {
  it('every skill-check / chance option carries a real cost on failure', () => {
    // A gated option that costs nothing on failure is a free shot at the reward —
    // the Slay-the-Spire "?" room never gives that. Every gamble must bite when lost.
    const free = listEvents().flatMap((ev) => riskFreeGambles(ev).map((c) => `${ev.id}/${c.id}`));
    expect(free).toEqual([]);
  });

  it('no option is only flavor, whichever way it goes', () => {
    expect(offenders(canDoNothing)).toEqual([]);
  });

  it('no option is worse than another one of the same event for all nine heroes', () => {
    const dominated = listEvents().flatMap((ev) =>
      dominatedChoices(ev, HEROES).map((c) => `${ev.id}/${c.id}`),
    );
    expect(dominated).toEqual([]);
  });

  it('nobody can be charged gold they were never asked for', () => {
    expect(offenders((c) => goldAtRisk(c) > (c.requiresGold ?? 0))).toEqual([]);
  });

  it('a broke character at 1 HP always has a way out of the room', () => {
    const broke = { ...HEROES[0], goldInPocket: 0, hp: { ...HEROES[0].hp, current: 1 } };
    const stuck = listEvents().filter((ev) => !ev.choices.some((c) => canTakeChoice(broke, c).ok));
    expect(stuck.map((ev) => ev.id)).toEqual([]);
  });
});

describe('events: difficulty fits the chapter', () => {
  /**
   * Ability modifier of the hero who is good at the roll. Souls have no skill
   * training, so the check is d20 + this: 16-17 at the start, 18 after the first
   * improvement, 20 from around chapter 8.
   */
  const keyModifier = (chapter: number) => (chapter >= 8 ? 5 : chapter >= 3 ? 4 : 3);

  it('the right hero makes every check at least half of the time', () => {
    const tooHard = listEvents().flatMap((ev) =>
      ev.choices
        .filter((c) => c.skillCheck && 21 - c.skillCheck.dc + keyModifier(ev.minChapter ?? 1) < 10)
        .map((c) => `${ev.id}/${c.id}`),
    );
    expect(tooHard).toEqual([]);
  });

  it('every ability a check reads belongs to at least one hero who is good at it', () => {
    for (const ev of listEvents()) {
      for (const c of ev.choices) {
        if (!c.skillCheck) continue;
        const best = Math.max(...HEROES.map((h) => choiceOdds(c, h)));
        const flat = (21 - c.skillCheck.dc) / 20;
        expect(best, `${ev.id}/${c.id} (${SKILL_TO_ABILITY[c.skillCheck.skill]})`).toBeGreaterThanOrEqual(flat + 0.15);
      }
    }
  });
});

describe('events: the right place', () => {
  it('an event tied to a place stops at its last chapter', () => {
    const inChapter = (chapter: number) => eventsForChapter(chapter).map((e) => e.id);
    expect(inChapter(2)).toContain('wine-merchant');
    expect(inChapter(3)).not.toContain('wine-merchant');
    expect(inChapter(14)).toContain('pale-cleric-shrine');
  });

  it('every chapter keeps at least three events to draw from', () => {
    for (let chapter = 1; chapter <= 14; chapter += 1) {
      expect(eventsForChapter(chapter).length, `Ch${chapter}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('an ambush is as tough as the fights of every chapter it can happen in', () => {
    const health = (ids: string[]) => ids.reduce((sum, id) => sum + getMonster(id).maxHp, 0);
    const tooWeak = listEvents().flatMap((ev) => {
      const ambushes = ev.choices
        .flatMap((c) => [c.outcome, c.failureOutcome])
        .flatMap((o) => o?.effects ?? [])
        .filter((e) => e.kind === 'spawn_ambush');
      const chapters = Array.from({ length: 14 }, (_, i) => i + 1).filter((c) => eventsForChapter(c).includes(ev));
      return chapters.flatMap((chapter) => {
        const weakest = Math.min(
          ...normalFights(chapter).map((f) => health(f.monsters.flatMap((m) => Array<string>(m.count).fill(m.defId)))),
        );
        return ambushes.filter((a) => health(a.monsterDefIds) < weakest).map(() => `${ev.id} in Ch${chapter}`);
      });
    });
    expect([...new Set(tooWeak)]).toEqual([]);
  });

  it('no event ends before it starts', () => {
    for (const ev of listEvents()) {
      expect(ev.maxChapter ?? 14, ev.id).toBeGreaterThanOrEqual(ev.minChapter ?? 1);
    }
  });
});
