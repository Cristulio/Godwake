import { useEffect, useState } from 'react';
import { getAchievement } from '../../content/achievements';
import { Icon } from '../ui/Icon';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';

interface AchievementToastProps {
  /** The achievement id at the head of the toast queue. */
  id: string;
  onDismiss: () => void;
}

const DISPLAY_MS = 3800;
const FADE_MS = 280;

/** A deed just done, shown over whatever's on screen without stopping it. Goes away by itself, or on a click, and waits out a fight or someone speaking. */
export function AchievementToast({ id, onDismiss }: AchievementToastProps) {
  const { t, tc } = useT();
  const achievement = getAchievement(id);
  const [leaving, setLeaving] = useState(false);
  const held = useGameStore((s) => s.taunt !== null || s.combat !== null);

  useEffect(() => {
    if (held) return;
    const hold = setTimeout(() => setLeaving(true), DISPLAY_MS);
    const gone = setTimeout(onDismiss, DISPLAY_MS + FADE_MS);
    return () => {
      clearTimeout(hold);
      clearTimeout(gone);
    };
  }, [id, onDismiss, held]);

  if (!achievement || held) return null;

  return (
    <button type="button" role="status" aria-live="polite" onClick={onDismiss} className={`toast ${leaving ? 'toast-out' : ''}`}>
      <Icon name="deeds" size={48} />
      <span>
        <small>{t('screens.achievements.toastTitle')}</small>
        <b>{tc('achievements', achievement.id, 'name', achievement.name)}</b>
        <small>{tc('achievements', achievement.id, 'description', achievement.description)}</small>
      </span>
    </button>
  );
}
