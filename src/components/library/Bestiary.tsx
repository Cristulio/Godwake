import { useMemo, useState } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { listMonsters } from '../../content/monsters';
import type { MonsterHome } from '../../engine/delve';
import { CastSprite } from '../combat/CastSprite';
import { Tip } from '../ui/Tip';
import { useT } from '../../i18n/useT';

/** Every creature by the chapter it lives in. The ones never met are only a shadow. */
export function Bestiary({ homes, onOpen }: { homes: Map<string, MonsterHome>; onOpen: (id: string) => void }) {
  const { t, tc } = useT();
  const discovered = useGameStore((s) => s.discoveredMonsters);
  const defeats = useGameStore((s) => s.monsterDefeats);
  const killedBy = useGameStore((s) => s.monsterKilledBy);
  const [search, setSearch] = useState('');
  const known = useMemo(() => new Set(discovered), [discovered]);
  const all = useMemo(() => listMonsters().filter((m) => homes.has(m.id) || known.has(m.id)), [homes, known]);
  const deepest = Math.max(1, ...discovered.map((id) => homes.get(id)?.chapter ?? 1));
  const query = search.trim().toLowerCase();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <p className="card-note">{t('screens.codex.library', { discovered: all.filter((m) => known.has(m.id)).length, total: all.length })}</p>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('screens.codex.searchPlaceholder')} aria-label={t('screens.codex.searchAria')} className="field ml-auto" />
      </div>
      {Array.from({ length: deepest }, (_, i) => i + 1).map((chapter) => {
        const here = all
          .filter((m) => (homes.get(m.id)?.chapter ?? 1) === chapter)
          .filter((m) => !query || (known.has(m.id) && tc('monsters', m.id, 'name', m.name).toLowerCase().includes(query)));
        if (here.length === 0) return null;
        return (
          <section key={chapter}>
            <h2 className="section-title mb-2">{t(`scenes.place.${chapter}`)}</h2>
            <div className="beasts">
              {here.map((m) => {
                const name = tc('monsters', m.id, 'name', m.name);
                if (!known.has(m.id)) {
                  return (
                    <div key={m.id} className="beast beast-unknown" aria-label={t('screens.codex.unknownAria')}>
                      <CastSprite id={m.id} label="" fit={[120, 100]} className="beast-sprite" />
                      <span className="beast-name">?</span>
                    </div>
                  );
                }
                const unbeaten = (killedBy[m.id] ?? 0) > 0 && !defeats[m.id];
                return (
                  <Tip key={m.id} mode="wrap" className="contents" content={unbeaten && t('screens.codex.unbeatenTitle')}>
                    <button type="button" className={`beast ${unbeaten ? 'beast-unbeaten' : ''}`} onClick={() => onOpen(m.id)}>
                      <CastSprite id={m.id} label="" fit={[120, 100]} className="beast-sprite" />
                      <span className="beast-name">{name}</span>
                    </button>
                  </Tip>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
