import { describe, expect, it } from 'vitest';
import { getBond, listBonds, survivorBond, SURVIVOR_LINES, SURVIVORS } from '../../content/bonds';
import { listEvents, listSequels, eventsForChapter } from '../../content/events';
import { getMonster } from '../../content/monsters';
import { hasCastSprite } from '../../components/combat/castSprites';
import esBonds from '../../i18n/locales/es/bonds.json';
import type { DelveState } from '../../types/delve';
import { createGodwakeDelve } from './createDelve';
import { arrive, grudgeIn, lastOneBreathing, placeGrudges, priceFactor, readyFavours, rememberOutcome, roomFoes, roomToCome, settleGrudge, spendFavours } from './bonds';

const start = (seed = 7): DelveState => createGodwakeDelve({ seed });
const stand = (delve: DelveState, id: string): DelveState => ({ ...delve, currentRoomId: id, currentRoomIdx: delve.rooms.findIndex((r) => r.id === id) });
const waiting = (delve: DelveState) => delve.rooms.find((r) => grudgeIn(delve, r));

describe('the people a run remembers', () => {
  it('every event bond is somebody, and does something', () => {
    for (const ev of listEvents()) {
      for (const e of ev.choices.flatMap((c) => [...c.outcome.effects, ...(c.failureOutcome?.effects ?? [])])) {
        if (e.kind !== 'bond') continue;
        const bond = getBond(e.who);
        expect(e.as === 'friend' ? bond.friend : bond.foe, `${ev.id}: ${e.who} as ${e.as}`).toBeDefined();
      }
    }
  });

  it('everybody can be drawn, can fight and speaks both languages', () => {
    const spanish = esBonds as Record<string, Record<string, string>>;
    for (const b of listBonds()) {
      expect(hasCastSprite(b.figure), b.id).toBe(true);
      if (b.foe) expect(getMonster(b.foe.monster).maxHp).toBeGreaterThan(0);
      expect(Object.keys(spanish[b.id]).sort()).toEqual(['name', ...(b.friend ? ['friendLine'] : []), ...(b.foe ? ['foeLine'] : [])].sort());
      for (const text of [b.name, b.friend?.line, b.foe?.line, ...Object.values(spanish[b.id])]) expect(text ?? '').not.toMatch(/[\u2013\u2014]/);
    }
    expect(Object.keys(spanish).length).toBe(listBonds().length + 1);
    for (const kind of ['beg', 'friend', 'foe'] as const) SURVIVOR_LINES[kind].forEach((_, i) => expect(spanish.survivors[`${kind}${i}`]).toBeTruthy());
    for (const id of Object.keys(SURVIVORS)) {
      expect(getMonster(id).id).toBe(id);
      expect(hasCastSprite(id), id).toBe(true);
    }
  });

  it('every sequel can follow from something that happens before it, and is never drawn by chance', () => {
    for (const s of listSequels()) {
      const roots = listEvents().filter((ev) =>
        ev.id !== s.id && ev.choices.some((c) => c.outcome.effects.some((e) => e.kind === 'bond' && e.as === s.sequelTo!.as && (!s.sequelTo!.who || e.who === s.sequelTo!.who))),
      );
      expect(roots.some((r) => (r.minChapter ?? 1) < s.maxChapter!), s.id).toBe(true);
      for (let ch = 1; ch <= 14; ch++) expect(eventsForChapter(ch)).not.toContain(s);
    }
  });
});

describe('a grudge', () => {
  it('waits in a fight at least two rooms ahead, never the next one', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const delve = rememberOutcome(start(seed), [{ kind: 'bond', who: 'captain', as: 'foe' }], 1);
      const room = waiting(delve)!;
      expect(room.kind).toBe('combat');
      expect(delve.rooms[delve.currentRoomIdx].next).not.toContain(room.id);
      expect(room.id).not.toBe(delve.currentRoomId);
    }
  });

  it('looks for the hero again when they walk around it', () => {
    const delve = rememberOutcome(start(), [{ kind: 'bond', who: 'captain', as: 'foe' }], 1);
    const first = waiting(delve)!;
    const camp = delve.rooms.find((r) => r.kind === 'camp')!;
    const later = placeGrudges(stand(delve, camp.id));
    const second = waiting(later)!;
    expect(second.id).not.toBe(first.id);
    expect(second.chapter).toBeGreaterThan(first.chapter!);
  });

  it('adds one enemy, as strong as the room it waits in', () => {
    const delve = rememberOutcome(start(), [{ kind: 'bond', who: 'captain', as: 'foe' }], 1);
    const room = waiting(delve)!;
    const foes = roomFoes(delve, room);
    expect(foes).toHaveLength(room.monsters!.length + 1);
    const own = room.monsters!.reduce((n, m) => n + m.count * getMonster(m.defId).maxHp, 0);
    const extra = foes.at(-1)!;
    expect(getMonster(extra.defId).maxHp * extra.statMult!).toBeLessThanOrEqual(Math.max(own, getMonster(extra.defId).maxHp * 0.35));
  });

  it('ends when it is settled', () => {
    const delve = rememberOutcome(start(), [{ kind: 'bond', who: 'captain', as: 'foe' }], 1);
    const after = placeGrudges(settleGrudge(delve, waiting(delve)!.id));
    expect(waiting(after)).toBeUndefined();
  });
});

describe('favours and rumours', () => {
  it('a favour is spent once, and two from the same person are two', () => {
    const delve = rememberOutcome(start(), [{ kind: 'bond', who: 'captain', as: 'friend' }, { kind: 'bond', who: 'captain', as: 'friend' }], 1);
    expect(readyFavours(delve)).toEqual(['captain', 'captain']);
    expect(readyFavours(spendFavours(delve, ['captain']))).toEqual(['captain']);
    expect(readyFavours(spendFavours(delve, ['captain', 'captain']))).toEqual([]);
  });

  it('a rumour reaches the next two merchants and no more', () => {
    let delve = rememberOutcome(start(), [{ kind: 'shop_prices', percent: 25 }], 1);
    const factors = delve.rooms.filter((r) => r.kind === 'shop').slice(0, 3).map((shop) => {
      delve = arrive(stand(delve, shop.id));
      return priceFactor(delve, shop.id);
    });
    expect(factors).toEqual([1.25, 1.25, 1]);
  });

  it('somebody you helped turns up in a later event room, once', () => {
    let delve = rememberOutcome(start(), [{ kind: 'bond', who: 'captain', as: 'friend' }], 1);
    const intel = (id: string) => delve.rooms.find((r) => r.id === id)!.eventTemplateId!.startsWith('boss-intel');
    const events = delve.rooms.filter((r) => r.kind === 'event' && !intel(r.id));
    const own = events.find((r) => r.chapter === 1);
    if (own) expect(arrive(stand(delve, own.id)).rooms.find((r) => r.id === own.id)!.eventTemplateId).toBe(own.eventTemplateId);
    const waits = () => delve.rooms.filter((r) => roomToCome(delve, r).eventTemplateId === 'captains-new-crew');
    const [first, ...more] = waits();
    expect([first.kind, first.chapter! >= 2, more]).toEqual(['event', true, []]);
    delve = arrive(stand(delve, first.id));
    expect(delve.rooms.find((r) => r.id === first.id)!.eventTemplateId).toBe('captains-new-crew');
    expect(waits().map((r) => r.id)).toEqual([first.id]);
  });

  it('moves further on when the hero walks around it', () => {
    const delve = rememberOutcome(start(), [{ kind: 'bond', who: 'captain', as: 'friend' }], 1);
    const spot = (d: DelveState) => d.rooms.find((r) => roomToCome(d, r).eventTemplateId === 'captains-new-crew')!;
    const boss = delve.rooms.find((r) => r.kind === 'boss' && r.chapter === spot(delve).chapter)!;
    expect(spot(arrive(stand(delve, boss.id))).chapter).toBeGreaterThan(spot(delve).chapter!);
  });

  it('the map says which event is in every room, whatever the run remembers', () => {
    for (let seed = 1; seed <= 30; seed++) {
      let delve = rememberOutcome(start(seed), [{ kind: 'bond', who: 'captain', as: 'friend' }, { kind: 'bond', who: 'elf', as: 'foe' }, { kind: 'bond', who: 'sentry', as: 'friend' }], 1);
      const met: string[] = [];
      for (let k = seed; ; k++) {
        const next = delve.rooms[delve.currentRoomIdx].next ?? [];
        if (next.length === 0) break;
        const promised = roomToCome(delve, delve.rooms.find((r) => r.id === next[k % next.length])!);
        delve = arrive(stand(delve, promised.id));
        const { title, eventTemplateId } = delve.rooms[delve.currentRoomIdx];
        expect([title, eventTemplateId]).toEqual([promised.title, promised.eventTemplateId]);
        if (listSequels().some((e) => e.id === eventTemplateId)) met.push(eventTemplateId!);
      }
      expect(new Set(met).size).toBe(met.length);
    }
  });
});

describe('the last one breathing', () => {
  const fights = (delve: DelveState) => delve.rooms.filter((r) => r.kind === 'combat');

  it('is somebody from that fight who can talk, and the same one after a reload', () => {
    const found = [1, 2, 3, 4, 5].flatMap((seed) => {
      const delve = start(seed);
      return fights(delve).map((room) => {
        const who = lastOneBreathing(delve, room);
        expect(lastOneBreathing(JSON.parse(JSON.stringify(delve)), room)).toBe(who);
        if (who) {
          expect(SURVIVORS[who]).toBeDefined();
          expect(room.monsters!.map((m) => m.defId)).toContain(who);
        }
        return who;
      });
    });
    const share = found.filter(Boolean).length / found.length;
    expect(share).toBeGreaterThan(0.08);
    expect(share).toBeLessThan(0.3);
  });

  it('always turns up on the third room if anybody there can talk', () => {
    const delve = { ...start(3), roomsCleared: 2 };
    for (const room of fights(delve)) {
      const talkers = room.monsters!.some((m) => SURVIVORS[m.defId]);
      expect(lastOneBreathing(delve, room) !== undefined).toBe(talkers);
    }
  });

  it('comes back as itself, for you or against you', () => {
    const bond = getBond(survivorBond('kobold'));
    expect(bond).toMatchObject({ figure: 'kobold', friend: { does: SURVIVORS.kobold }, foe: { monster: 'kobold' } });
    const delve = placeGrudges(rememberOutcome(start(), [{ kind: 'bond', who: bond.id, as: 'foe' }], 1));
    expect(roomFoes(delve, waiting(delve)!).at(-1)?.defId).toBe('kobold');
  });
});
