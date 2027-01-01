import { getBlessing, isBlessing } from '../../content/blessings';
import { toldTo } from '../../engine/character/blessings';
import { currentRoom } from '../../engine/delve';
import { useGameStore } from '../../stores/gameStore';
import { useT } from '../../i18n/useT';
import { Icon } from './Icon';
import { GOD_ICON, TELL_SPELLS } from './powerIcons';

interface BlessingCardProps {
  blessingId: string;
  /** Makes the whole card a button. */
  onPick?: () => void;
}

/** A blessing, with its numbers worked out for the hero who reads it. */
export function BlessingCard({ blessingId, onPick }: BlessingCardProps) {
  const { t } = useT();
  const character = useGameStore((s) => s.character);
  const chapter = useGameStore((s) => (s.delve && currentRoom(s.delve)?.chapter) ?? 1);
  if (!character || !isBlessing(blessingId)) return null;
  const { gods } = getBlessing(blessingId), say = `blessings.${blessingId}`;
  const { effect, spells, n } = toldTo(blessingId, character, chapter);
  const names = gods.map((god) => t(`blessings.gods.${god}`));

  const inner = (
    <>
      <span className="flex flex-col gap-1 flex-none">
        {gods.map((god) => <Icon key={god} name={GOD_ICON[god]} size={48} />)}
      </span>
      <span className="flex flex-col gap-1 min-w-0">
        <span className="card-head">
          <span className="card-title">{t(`${say}.name`)}</span>
          <span className="card-note">{names.length > 1 ? t('blessings.ofTwo', { a: names[0], b: names[1] }) : `${names[0]}, ${t(`blessings.about.${gods[0]}`)}`}</span>
        </span>
        <span className="card-text">{t(`${say}.${effect}`, n)}</span>
        {spells && TELL_SPELLS.has(blessingId) && <span className="card-text">{t(`${say}.spells`, n)}</span>}
        <span className="card-note card-flavor font-narrative italic">{t(`${say}.flavor`)}</span>
      </span>
    </>
  );
  return onPick ? (
    <button type="button" onClick={onPick} className="card">
      {inner}
    </button>
  ) : (
    <div className="card">{inner}</div>
  );
}
