import type { SoulVoiceSpeaker } from '../../content/soulVoice';
import inara from '../../assets/busts/inara.png';
import velnaris from '../../assets/busts/velnaris.png';
import maevra from '../../assets/busts/maevra.png';

const BUSTS: Record<SoulVoiceSpeaker, string> = { imoen: inara, irenicus: velnaris, melissan: maevra };

export function Bust({ speaker, label }: { speaker: SoulVoiceSpeaker; label: string }) {
  return <img src={BUSTS[speaker]} alt={label} className="bust" draggable={false} />;
}
