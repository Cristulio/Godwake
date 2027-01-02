import { Icon } from '../ui/Icon';
import { lootPicture } from '../loot/lootPicture';
import { itemIconName } from './itemIconName';

/** What an item or a relic looks like, in a frame: its own painting, or the icon of its kind. */
export function ItemIcon({ id, size = 56, className = '' }: { id: string; size?: number; className?: string }) {
  const painting = lootPicture(id);
  return (
    <span className={`item-icon ${className}`} style={{ width: size, maxWidth: '100%', aspectRatio: 1 }}>
      {painting ? <img src={painting} alt="" draggable={false} /> : <Icon name={itemIconName(id)} size={size >= 54 ? 48 : 24} />}
    </span>
  );
}
