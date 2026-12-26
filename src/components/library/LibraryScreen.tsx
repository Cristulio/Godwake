import { useState } from 'react';
import { Button } from '../ui/Button';
import { SceneActor } from '../ui/Scene';
import { Stage } from '../ui/Stage';
import { Tabs } from '../ui/Tabs';
import { useEscape } from '../ui/useEscape';
import { useGameStore } from '../../stores/gameStore';
import { getMonster } from '../../content/monsters';
import { monsterHomes } from '../../engine/delve';
import { chapterScene } from '../../assets/scenes';
import { getClass } from '../../content/classes';
import { useT } from '../../i18n/useT';
import { Bestiary } from './Bestiary';
import { MonsterEntry } from './MonsterEntry';
import { Glossary } from './Glossary';
import { Deeds } from './Deeds';

type Page = 'bestiary' | 'glossary' | 'deeds';

/** The sage's tower: everything the soul has written down. A chosen creature steps into the painting. */
export function LibraryScreen() {
  const { t, tc } = useT();
  const goToHub = useGameStore((s) => s.goToHub);
  const classId = useGameStore((s) => s.character?.classId);
  const [page, setPage] = useState<Page>('bestiary');
  const [openId, setOpenId] = useState<string | null>(null);
  const [homes] = useState(monsterHomes);
  const monster = openId ? getMonster(openId) : null;
  const home = openId ? homes.get(openId) : undefined;

  useEscape(() => (monster ? setOpenId(null) : goToHub()));

  return (
    <Stage
      key={openId ?? 'library'}
      wide
      scene={monster ? chapterScene(home?.chapter, home?.kind ?? 'combat') : 'library'}
      focus={0.5}
      title={monster ? tc('monsters', monster.id, 'name', monster.name) : t('hub.place.tower')}
      kicker={monster && home ? t(`scenes.place.${home.chapter}`) : undefined}
      caption={monster?.flavorText && tc('monsters', monster.id, 'flavorText', monster.flavorText)}
      cast={
        monster ? (
          <SceneActor id={monster.id} label={tc('monsters', monster.id, 'name', monster.name)} x={214} y={178} />
        ) : (
          classId && <SceneActor id={`hero-${classId}`} label={tc('classes', classId, 'name', getClass(classId).name)} x={172} y={192} />
        )
      }
      bar={
        <Tabs
          value={page}
          onChange={(p) => {
            setPage(p);
            setOpenId(null);
          }}
          tabs={[
            { id: 'bestiary', icon: 'codex', label: t('screens.codex.heading') },
            { id: 'glossary', icon: 'glossary', label: t('screens.codex.glossary') },
            { id: 'deeds', icon: 'deeds', label: t('screens.achievements.title') },
          ]}
        />
      }
      actions={
        monster ? (
          <Button onClick={() => setOpenId(null)}>{t('screens.codex.backToList')}</Button>
        ) : (
          <Button onClick={goToHub}>{t('hub.backWakeford')}</Button>
        )
      }
    >
      {monster ? <MonsterEntry monster={monster} /> : page === 'bestiary' ? <Bestiary homes={homes} onOpen={setOpenId} /> : page === 'glossary' ? <Glossary /> : <Deeds />}
    </Stage>
  );
}
