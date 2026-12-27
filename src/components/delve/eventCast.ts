/** Who stands in front of the hero, in the events about somebody we can draw. A sheet in the cast atlas. */
const FIGURES: Record<string, string> = {
  'wounded-captain': 'bandit-captain',
  'cowled-recruiter': 'cowled-enforcer',
  'warden-deal': 'warden-lictor',
  'mad-prisoner-bargain': 'mad-mage-prisoner',
  'drow-priestess-test': 'drow-war-priestess',
  'the-unwound-soul': 'the-unwound',
  'soldier-in-the-ash': 'ember-conscript',
  'masked-hosts-invitation': 'mask-chamberlain',
  'elf-at-the-last-stair': 'suldanessellar-bladesinger',
  'marauders-bargain': 'saradush-marauder',
  'dragons-hoard-toll': 'half-dragon-reaver',
  'voice-in-the-pocket-plane': 'hollow-seraph',
  'soldier-left-to-die': 'hobgoblin',
  'captains-new-crew': 'bandit-captain',
  'prisoner-at-large': 'mad-mage-prisoner',
  'bakery-at-the-end': 'the-unwound',
  'guard-on-leave': 'ember-conscript',
  'dessert-is-served': 'mask-chamberlain',
  'elf-with-the-seeds': 'suldanessellar-bladesinger',
};

export function eventFigure(eventId: string, classId: string): { id: string; facesLeft: boolean } | null {
  if (eventId === 'trial-of-pride') return { id: `hero-${classId}`, facesLeft: false };
  const id = FIGURES[eventId];
  return id ? { id, facesLeft: true } : null;
}
