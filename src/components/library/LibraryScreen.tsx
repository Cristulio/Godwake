import { useState } from 'react';
import { Button } from '../ui/Button';
import { SceneActor } from '../ui/Scene';
import { Stage } from '../ui/Stage';
import { Tabs } from '../ui/Tabs';
import { useEscape } from '../ui/useEscape';
import { useGameStore } from '../../stores/gameStore';
import { getMonster } from '../../content/monsters';
import { monsterHomes } from '../../engine/delve';
import { chapterScene, SCENE_W } from '../../assets/scenes';
import { getClass } from '../../content/classes';
import { sceneSpot } from '../delve/roomScene';
import { useT } from '../../i18n/useT';
import { Bestiary } from './Bestiary';
import { MonsterEntry } from './MonsterEntry';
import { Glossary } from './Glossary';
import { Deeds } from './Deeds';

type Page = 'bestiary' | 'glossary' | 'deeds';

/** The sage's tower: everything the soul has written down. A chosen creature steps into the painting. */
export function LibraryScreen() {
  const { t, tc } = useT();
  // From the death screen the tower leads back to it: the soul hasn't woken yet.
  const dead = useGameStore((s) => s.delve?.phase === 'failed');
  const leave = useGameStore((s) => (dead ? s.goToDelve : s.goToHub));
  const classId = useGameStore((s) => s.character?.classId);
  const [page, setPage] = useState<Page>('bestiary');
  const killer = useGameStore((s) => (dead ? s.postmortem?.killerDefId : undefined));
  const [openId, setOpenId] = useState<string | null>(killer ?? null);
  const [homes] = useState(monsterHomes);
  const monster = openId ? getMonster(openId) : null;
  const home = openId ? homes.get(openId) : undefined;

  const back = () => (openId && openId !== killer ? setOpenId(null) : leave());

  useEscape(back);

  return (
    <Stage
      key={openId ?? 'library'}
      wide
      scene={monster ? chapterScene(home?.chapter, home?.kind ?? 'combat') : 'library'}
      look={monster ? SCENE_W / 2 : sceneSpot('library').x + 90}
      title={monster ? tc('monsters', monster.id, 'name', monster.name) : t('hub.place.tower')}
      kicker={monster && home ? t(`scenes.place.${home.chapter}`) : undefined}
      caption={monster?.flavorText && tc('monsters', monster.id, 'flavorText', monster.flavorText)}
      cast={
        monster ? (
          <SceneActor id={monster.id} label={tc('monsters', monster.id, 'name', monster.name)} x={SCENE_W / 2} needed />
        ) : (
          classId && <SceneActor id={`hero-${classId}`} label={tc('classes', classId, 'name', getClass(classId).name)} x={sceneSpot('library').x} />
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
        <Button onClick={back}>
          {t(monster && openId !== killer ? 'screens.codex.backToList' : dead ? 'ui.common.back' : 'hub.backWakeford')}
        </Button>
      }
    >
      {monster ? <MonsterEntry monster={monster} /> : page === 'bestiary' ? <Bestiary homes={homes} onOpen={setOpenId} /> : page === 'glossary' ? <Glossary /> : <Deeds />}
    </Stage>
  );
}
