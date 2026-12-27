import { describe, it, expect, afterEach } from 'vitest';
import { getLocalized } from './index';
import { useSettingsStore } from '../stores/settingsStore';
import { SOUL_VOICE_LINES } from '../content/soulVoice';
import esSoulVoice from './locales/es/soulVoice.json';

const es = esSoulVoice as Record<string, Record<string, string>>;

afterEach(() => {
  useSettingsStore.setState({ locale: 'en' });
});

describe('es/soulVoice.json mirrors the English pools', () => {
  it('every pool has a same-length Spanish row with no empty fields', () => {
    const missing: string[] = [];
    for (const [id, { length: count }] of Object.entries(SOUL_VOICE_LINES)) {
      const row = es[id];
      if (!row || typeof row !== 'object') {
        missing.push(`missing row: ${id}`);
        continue;
      }
      for (let i = 0; i < count; i++) {
        const v = row[String(i)];
        if (typeof v !== 'string' || v.trim().length === 0) missing.push(`${id}.${i}`);
      }
      if (Object.keys(row).length !== count) missing.push(`${id} (extra fields)`);
    }
    expect(missing, `soulVoice gaps: ${missing.join(', ')}`).toEqual([]);
  });

  it('has no orphan rows (every es id maps to an English pool)', () => {
    const orphans = Object.keys(es).filter((id) => !(id in SOUL_VOICE_LINES));
    expect(orphans, `orphan soulVoice rows: ${orphans.join(', ')}`).toEqual([]);
  });
});

describe('soulVoice content seam', () => {
  it('returns Spanish in es mode and the English fallback otherwise', () => {
    useSettingsStore.setState({ locale: 'es' });
    expect(getLocalized('soulVoice', 'irenicus.death.early', '0', 'EN')).toBe(
      es['irenicus.death.early']['0'],
    );
    expect(getLocalized('soulVoice', 'melissan.clear.12', '0', 'EN')).toBe(
      es['melissan.clear.12']['0'],
    );

    useSettingsStore.setState({ locale: 'en' });
    expect(getLocalized('soulVoice', 'irenicus.death.early', '0', 'EN-FALLBACK')).toBe(
      'EN-FALLBACK',
    );
  });
});
