import { getQuirk } from '../../content/quirks';
import { useT } from '../../i18n/useT';
import { Icon } from './Icon';

interface QuirkCardProps {
  quirkId: string;
}

export function QuirkCard({ quirkId }: QuirkCardProps) {
  const { t, tc } = useT();
  let q;
  try {
    q = getQuirk(quirkId);
  } catch {
    return null;
  }

  const tone = { boon: '#b6e04a', bane: '#ff7a64', odd: '#f4a742' }[q.sentiment === 'boon' || q.sentiment === 'bane' ? q.sentiment : 'odd'];

  return (
    <div className="card" style={{ borderColor: tone }}>
      <Icon name="quirk" size={48} />
      <span className="flex flex-col gap-1 min-w-0">
        <span className="card-title">
          {tc('quirks', q.id, 'name', q.name)}
          <small className="ml-2 text-[17px]" style={{ color: tone }}>
            {t(`screens.quirk.${q.sentiment === 'boon' || q.sentiment === 'bane' ? q.sentiment : 'odd'}`)}
          </small>
        </span>
        <span className="card-text">{tc('quirks', q.id, 'effect', q.effect)}</span>
        <span className="card-note font-narrative italic">{tc('quirks', q.id, 'flavor', q.flavor)}</span>
      </span>
    </div>
  );
}
