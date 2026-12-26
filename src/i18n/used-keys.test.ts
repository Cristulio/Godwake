import { describe, expect, it } from 'vitest';

type Node = string | { [k: string]: Node };

const sources = import.meta.glob<string>(['../**/*.ts', '../**/*.tsx', '!../**/*.test.*'], { eager: true, query: '?raw', import: 'default' });
const locales = import.meta.glob<Node>('./locales/*/*.json', { eager: true, import: 'default' });

const used = new Set(
  Object.values(sources).flatMap((src) => [...src.matchAll(/\bt\(\s*'([a-zA-Z][\w-]*(?:\.[\w-]+)+)'/g)].map((m) => m[1])),
);

const prefixes = new Set(
  Object.values(sources).flatMap((src) => [...src.matchAll(/\bt\(\s*`([a-zA-Z][\w-]*(?:\.[\w-]+)*)\.\$\{/g)].map((m) => m[1])),
);

function has(lang: string, key: string): boolean {
  const [file, ...path] = key.split('.');
  let node: Node | undefined = locales[`./locales/${lang}/${file}.json`];
  for (const part of path) {
    if (node === undefined || typeof node === 'string') return false;
    node = node[part];
  }
  return node !== undefined;
}

describe('every string the code asks for exists', () => {
  it.each(['en', 'es'])('%s', (lang) => {
    expect(used.size).toBeGreaterThan(300);
    expect([...used, ...prefixes].filter((k) => !has(lang, k))).toEqual([]);
  });
});
