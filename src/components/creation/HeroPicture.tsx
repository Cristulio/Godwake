import { lazy, Suspense } from 'react';
import { getClass } from '../../content/classes';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { hasStage } from '../fight/hasStage';
import { heroOutfit } from '../fight/wardrobe';
import { pageSize } from '../ui/pixels';
import { Scene, SceneActor } from '../ui/Scene';

// Written out here, so the build can see it's false and leave the new figures out of the website.
const FigureView = import.meta.env.DEV ? lazy(() => import('../fight/FigureView').then((m) => ({ default: m.FigureView }))) : null;

/** Scene pixel where the hero stands under the wheel. */
const HERO_X = 206;

/** A hero, large, in the middle of the window: the new figure once the class has one and this game can show it, the painted one until then. */
export function HeroPicture({ hero }: { hero: Character }) {
  const { tc } = useT();
  const outfit = FigureView && hasStage(1, hero, { combatants: [] }) ? heroOutfit(hero) : null;
  if (FigureView && outfit) {
    const { width, height } = pageSize();
    return (
      <Suspense>
        <FigureView outfit={outfit} width={Math.ceil(width / 3)} height={Math.ceil(height / 3)} lit />
      </Suspense>
    );
  }
  return (
    <Scene id="souls" look={HERO_X}>
      <SceneActor key={hero.classId} id={`hero-${hero.classId}`} label={tc('classes', hero.classId, 'name', getClass(hero.classId).name)} x={HERO_X} y={196} className="scene-enter" />
    </Scene>
  );
}
