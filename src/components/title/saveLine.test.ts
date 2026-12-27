import { expect, it } from 'vitest';
import { t } from '../../i18n';
import { saveLine } from './saveLine';

const save = { savedAt: '', characterName: 'Mira', characterLevel: 4, chapterCleared: 0 };

it('names the hero a save holds', () => {
  expect(saveLine(save, t)).toBe('Mira, level 4');
});

it('says so when the soul has no body, in old saves too', () => {
  expect(saveLine({ ...save, characterName: '', characterLevel: 0 }, t)).toBe('Between one body and the next');
  expect(saveLine({ ...save, characterName: '\u2014', characterLevel: 0 }, t)).toBe('Between one body and the next');
});
