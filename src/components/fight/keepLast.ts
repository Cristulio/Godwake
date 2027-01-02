/** Remembers the last `most` things that were asked for, by key. What fails is forgotten, so it can be asked for again. */
export function keepLast<T>(most: number) {
  const kept = new Map<string, Promise<T>>();
  return (key: string, make: () => Promise<T>): Promise<T> => {
    const known = kept.get(key), thing = known ?? make();
    // Last in the map is last asked for.
    kept.delete(key);
    kept.set(key, thing);
    if (!known) thing.catch(() => kept.get(key) === thing && kept.delete(key));
    for (const old of kept.keys()) {
      if (kept.size <= most) break;
      kept.delete(old);
    }
    return thing;
  };
}

const PAUSES = [1000, 3000, 8000];

/** Tries again after a while, three times: a download that fails often works a moment later. */
export async function patiently<T>(load: () => Promise<T>): Promise<T> {
  for (const pause of PAUSES) {
    try {
      return await load();
    } catch {
      await new Promise((go) => setTimeout(go, pause));
    }
  }
  return load();
}
