import { describe, expect, it } from 'vitest';
import en from './locales/en/gear.json';
import es from './locales/es/gear.json';

type Node = string | { [k: string]: Node };
const leaves = (node: Node, path = ''): [string, string][] => (typeof node === 'string' ? [[path, node]] : Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k)));

describe('the words of the gear', () => {
  const both = { en: new Map(leaves(en)), es: new Map(leaves(es)) };

  it('are the same in both languages', () => {
    expect([...both.es.keys()]).toEqual([...both.en.keys()]);
  });

  it('fill in the same things', () => {
    const holes = (s = '') => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [key, text] of both.en) expect(holes(both.es.get(key)), key).toEqual(holes(text));
  });

  it('have no long dashes', () => {
    expect([...both.en.values(), ...both.es.values()].join(' ')).not.toMatch(/[\u2014\u2013]/);
  });
});
