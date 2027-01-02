import type { Character, SpellSlotLevel } from '../../types/character';
import type { CombatState } from '../../types/combat';
import type { Spell } from '../../schemas/spell';
import { getSpell } from '../../content/spells';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { canCastSpell, slotsAt } from '../../engine/combat/spells';
import { casterSpellSlots } from '../../engine/character/actions';
import { damageWord } from '../../i18n/damageWords';
import { useT } from '../../i18n/useT';
import { SlotPips } from './SlotPips';

export const SCOPE: Record<Spell['target'], string> = {
  area: 'ui.combat.hitsAll',
  single: 'ui.combat.hitsOne',
  self: 'ui.combat.selfOnly',
};

/** Spells that deal no damage say what they do with their picture. */
export const SPELL_ICON: Record<string, string> = {
  shield: 'ward',
  'mage-armor': 'ward',
  'magic-missile': 'magic-missile',
  'hold-person': 'hold',
  'bard-hold-person': 'hold',
  'power-word-bind': 'hold',
  'misty-step': 'misty-step',
  blur: 'illusion',
  'mirror-image': 'mirror',
  'soul-snare': 'soul',
  apotheosis: 'crown',
  'time-stop': 'time',
  'shape-change': 'change',
  'entangling-roots': 'nature',
  'avatar-of-the-wilds': 'spirit-beast',
  regrowth: 'heal',
  'healing-word': 'heal',
  'cure-wounds': 'heal',
  'final-crescendo': 'song',
  compel: 'taunt',
};

interface SpellPickerProps {
  character: Character;
  state: CombatState;
  /** Picked a spell to cast. Caller resolves target selection (if needed) before applying. */
  onPick: (spellId: string) => void;
  onCancel: () => void;
}

export function SpellPicker({ character, state, onPick, onCancel }: SpellPickerProps) {
  const { t, tc } = useT();
  const max = casterSpellSlots(character) ?? {};
  // A book can hold spells whose slots open levels later; those stay out of
  // sight until they can be cast at all.
  const known = (character.resources.knownSpells ?? [])
    .map(getSpell)
    .filter((s) => s.level === 0 || (max[s.level as SpellSlotLevel] ?? 0) > 0)
    .sort((a, b) => a.level - b.level);
  const levels = [...new Set(known.map((s) => s.level))];

  return (
    <Modal title={t('ui.combat.castSpell')} icon="spells" size="lg" onClose={onCancel}>
      {known.length === 0 && <p>{t('ui.combat.noSpellsPrepared')}</p>}
      {levels.map((level) => (
        <section key={level} className="flex flex-col gap-2">
          <h3 className="section-title flex items-center gap-3">
            {level === 0 ? t('ui.combat.cantripAtWill') : t('combat.hud.slot', { lvl: level })}
            {level > 0 && (
              <SlotPips left={slotsAt(character, level as SpellSlotLevel)} max={max[level as SpellSlotLevel] ?? 0} />
            )}
          </h3>
          <div className="shelf">
            {known
              .filter((s) => s.level === level)
              .map((spell) => {
                const check = canCastSpell(character, spell.id, state);
                const cost = spell.castTime === 'bonus' ? 'bonus' : 'action';
                return (
                  <button
                    key={spell.id}
                    type="button"
                    className={`card card-pick ${check.ok ? '' : 'card-off'}`}
                    disabled={!check.ok}
                    onClick={() => onPick(spell.id)}
                  >
                    <Icon name={SPELL_ICON[spell.id] ?? spell.damageType ?? 'spells'} size={48} />
                    <span className="flex flex-col gap-0.5">
                      <span className="card-title">{tc('spells', spell.id, 'name', spell.name)}</span>
                      <span className="card-note">
                        {t(SCOPE[spell.target])}
                        {spell.damageType && `, ${damageWord(spell.damageType)}`}
                      </span>
                      <span className="card-text">{tc('spells', spell.id, 'description', spell.description)}</span>
                      <span className={`tip-cost tip-cost-${cost}`}>
                        {check.ok ? t(`combat.costLong.${cost}`) : t(`combat.spellBlocked.${check.reason}`)}
                      </span>
                    </span>
                  </button>
                );
              })}
          </div>
        </section>
      ))}
    </Modal>
  );
}
