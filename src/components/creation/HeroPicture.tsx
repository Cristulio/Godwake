import { lazy, Suspense } from 'react';
import { getClass } from '../../content/classes';
import type { Character } from '../../types/character';
import { useT } from '../../i18n/useT';
import { hasStage } from '../fight/hasStage';
import { heroOutfit } from '../fight/wardrobe';
import { pageSize } from '../ui/pixels';
import { Scene, SceneActor } from '../ui/Scene';

const FigureView = lazy(() => import('../fight/FigureView').then((m) => ({ default: m.FigureView })));

/** Scene pixel where the hero stands under the wheel. */
const HERO_X = 660;

/** A hero, large, in the middle of the window: the figure of the new fights, or the painted one where this computer can't draw it. */
export function HeroPicture({ hero }: { hero: Character }) {
  const { tc } = useT();
  const still = (
    <Scene id="souls" look={HERO_X}>
      <SceneActor key={hero.classId} id={`hero-${hero.classId}`} label={tc('classes', hero.classId, 'name', getClass(hero.classId).name)} x={HERO_X} className="scene-enter" />
    </Scene>
  );
  if (!hasStage(1, { combatants: [] })) return still;
  const { width, height } = pageSize();
  return (
    <Suspense>
      <FigureView outfit={heroOutfit(hero)} width={Math.ceil(width / 3)} height={Math.ceil(height / 3)} lit instead={still} />
    </Suspense>
  );
}
