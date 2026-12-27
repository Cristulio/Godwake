import { getBond, SURVIVOR_LINES, survivorOf } from '../content/bonds';
import { hashString } from '../engine/dice';
import { getLocalized } from '.';

function survivorLine(kind: keyof typeof SURVIVOR_LINES, seed: string): string {
  const lines = SURVIVOR_LINES[kind];
  const i = hashString(`${kind}${seed}`) % lines.length;
  return getLocalized('bonds', 'survivors', `${kind}${i}`, lines[i]);
}

export function bondName(who: string): string {
  const { name } = getBond(who);
  const defId = survivorOf(who);
  return defId ? getLocalized('monsters', defId, 'name', name) : getLocalized('bonds', who, 'name', name);
}

/** What they say when you call them in. */
export function friendLine(who: string): string {
  return survivorOf(who) ? survivorLine('friend', who) : getLocalized('bonds', who, 'friendLine', getBond(who).friend!.line);
}

/** What they say when you find them waiting. */
export function foeLine(who: string): string {
  return survivorOf(who) ? survivorLine('foe', who) : getLocalized('bonds', who, 'foeLine', getBond(who).foe!.line);
}

export const beggingLine = (defId: string, roomId: string) => survivorLine('beg', `${defId}${roomId}`);
