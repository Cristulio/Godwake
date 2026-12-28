import type { SoulVoiceSpeaker } from '../../content/soulVoice';
import { BUSTS } from '../../assets/busts';

export function Bust({ speaker, label }: { speaker: SoulVoiceSpeaker; label: string }) {
  return <img src={BUSTS[speaker]} alt={label} className="bust" draggable={false} />;
}
