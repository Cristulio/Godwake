/**
 * The twenty-sided die. `spinning` tumbles it, `glow` turns it gold for a
 * natural 20 or a critical hit, `dim` cools it after a miss.
 */
export function D20Die({ natural, spinning, glow = false, dim = false }: { natural: number; spinning: boolean; glow?: boolean; dim?: boolean }) {
  const mood = glow ? 'die-glow' : dim ? 'die-dim' : '';
  return <div className={`die ${mood} ${spinning ? 'die-spin' : ''}`}>{natural}</div>;
}
