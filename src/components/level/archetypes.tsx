/** One colour per archetype word, so the paths of a class read as different things at a glance. */
export const ARCHETYPE_ACCENTS: Record<string, string> = {
  Striker: '#ff8a74',
  'Two-Blades': '#ff9a5a',
  Tank: '#9ab8ff',
  Caster: '#c8a4ff',
  Ambusher: '#6fd992',
  Duelist: '#f0d070',
  Cleaver: '#ffb65a',
  'Boss-Killer': '#e890f0',
  Blaster: '#ff9a68',
  Warden: '#9ab8ff',
  Mirage: '#66ddd4',
  Shapeshifter: '#a8d888',
  Stormcaller: '#7accf4',
  Controller: '#a79aff',
  Elementalist: '#5cd6be',
  Reaper: '#b4d85a',
};

export function archetypeAccent(archetype: string): string {
  return ARCHETYPE_ACCENTS[archetype] ?? 'var(--color-accent-amber)';
}

const NUMBERS = /(\d*d\d+|[+−-]?\d+(?:[–-]\d+)?%?|×\d+)/g;

/** Rules text with its numbers picked out. */
export function Numbers({ text, color }: { text: string; color: string }) {
  return text.split(NUMBERS).map((part, i) =>
    i % 2 === 1 ? (
      <b key={i} style={{ color }}>
        {part}
      </b>
    ) : (
      part
    ),
  );
}
