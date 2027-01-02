const PICTURES = import.meta.glob<string>('../../assets/loot/*.webp', { query: '?url', import: 'default', eager: true });

/** The painting of a named item, when there is one. */
export const lootPicture = (id: string): string | undefined => PICTURES[`../../assets/loot/${id}.webp`];
