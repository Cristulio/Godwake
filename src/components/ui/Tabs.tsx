import { playSfx } from '../../engine/audio';
import { Icon } from './Icon';

interface TabsProps<T extends string> {
  value: T;
  onChange: (id: T) => void;
  tabs: { id: T; label: string; icon?: string; note?: string }[];
}

export function Tabs<T extends string>({ value, onChange, tabs }: TabsProps<T>) {
  return (
    <div role="tablist" className="tabs">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === value}
          className="tab"
          onClick={() => {
            playSfx('ui_click');
            onChange(tab.id);
          }}
        >
          {tab.icon && <Icon name={tab.icon} />}
          {tab.label}
          {tab.note && <small>{tab.note}</small>}
        </button>
      ))}
    </div>
  );
}
