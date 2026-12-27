import { ACHIEVEMENTS, type AchievementCategory } from '../../content/achievements';
import { Icon } from '../ui/Icon';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';

const CATEGORIES: AchievementCategory[] = ['progression', 'challenge', 'quirky', 'completionist'];

/** Earned deeds in full; the rest only as a count, so nothing is spoiled. */
export function Deeds() {
  const { t, tc } = useT();
  const unlocked = useGameStore((s) => s.unlockedAchievements);
  return CATEGORIES.map((category) => {
    const all = ACHIEVEMENTS.filter((a) => a.category === category);
    const earned = all.filter((a) => unlocked.includes(a.id));
    return (
      <section key={category}>
        <h2 className="section-title mb-2">{t(`screens.achievements.categories.${category}`)}</h2>
        <div className="shelf">
          {earned.map((a) => (
            <div key={a.id} className="card">
              <Icon name="deeds" size={48} />
              <span className="flex flex-col gap-1">
                <span className="card-title">{tc('achievements', a.id, 'name', a.name)}</span>
                <span className="card-text">{tc('achievements', a.id, 'description', a.description)}</span>
              </span>
            </div>
          ))}
        </div>
        {earned.length < all.length && <p className="card-note mt-2">{t('screens.achievements.left', { n: all.length - earned.length })}</p>}
      </section>
    );
  });
}
