// Dev only: any class against any creatures in any scene.
// /tools/arena/index.html?cls=wizard&ch=3&scene=boss&m=goblin,kobold&lvl=5
import { createRoot } from 'react-dom/client';
import '@fontsource/jersey-20';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource/alegreya/400.css';
import '@fontsource/alegreya/400-italic.css';
import '@fontsource/alegreya/700.css';
import '../../src/index.css';
import { CombatScreen } from '../../src/components/combat/CombatScreen';
import { createCombat } from '../../src/engine/combat';
import { setActiveRoller } from '../../src/engine/dice/instance';
import { presetCreationInput } from '../../src/engine/character/defaultCharacter';
import { getMonster } from '../../src/content/monsters';
import { useGameStore } from '../../src/stores/gameStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { watchPixelRatio } from '../../src/components/ui/pixels';

watchPixelRatio();

const q = new URLSearchParams(location.search);
const scene = (q.get('scene') ?? 'combat') as 'combat' | 'elite' | 'boss';
const chapter = Number(q.get('ch') ?? 1);
useSettingsStore.setState({ firstRunSeen: true, locale: (q.get('lang') ?? 'en') as 'en' | 'es' });
const roller = setActiveRoller(q.get('seed') ?? 'arena');
const game = useGameStore.getState();
game.commitCharacterCreation(presetCreationInput((q.get('cls') ?? 'fighter') as never));
const character = structuredClone(useGameStore.getState().character!);
character.level = Number(q.get('lvl') ?? 1);
const hp = Number(q.get('hp') ?? 0);
if (hp) character.hp = { ...character.hp, current: hp, max: Math.max(hp, character.hp.max) };
const combat = createCombat({
  roller,
  character,
  monsters: (q.get('m') ?? 'goblin,goblin').split(',').map((id) => ({ def: getMonster(id), displayName: getMonster(id).name })),
  chapter,
  isBoss: scene === 'boss',
  isElite: scene === 'elite',
});
game.setCharacter(combat.character);
game.setCombat(combat.state);

function Arena() {
  const c = useGameStore((s) => s.character);
  const state = useGameStore((s) => s.combat);
  if (!c || !state) return null;
  return (
    <CombatScreen
      character={c}
      state={state}
      scene={scene}
      chapter={chapter}
      roomTitle={q.get('title') ?? 'The Iron Cells'}
      onCombatResolved={() => location.reload()}
      onAbandon={() => location.reload()}
    />
  );
}

createRoot(document.getElementById('root')!).render(<Arena />);
