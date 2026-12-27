import { BASE_GAME_CHAPTERS } from '../engine/delve/constants';

/** 'story' is a lore beat, which brings its own line instead of drawing one from here. */
export type TauntContext = 'death' | 'chapter-clear' | 'first-blood' | 'rest' | 'story';
export type SoulVoiceSpeaker = 'irenicus' | 'imoen' | 'melissan';

// Velnaris and Inara are "The Voice" and "A whisper" (scenes.soulVoice) until a
// lore beat reveals their names. Maevra never hides hers.
export const REAL_NAME: Record<SoulVoiceSpeaker, string> = {
  irenicus: 'Velnaris',
  imoen: 'Inara',
  melissan: 'Maevra',
};

export type VoiceTier = 'early' | 'mid' | 'late' | 'after';

/**
 * How the voices talk to you, by the furthest chapter you ever cleared. Velnaris
 * is bored, then curious, then worried; 'after' is once you have killed him, and
 * the wheel has put him back.
 */
export function progressionTier(chaptersCleared: number): VoiceTier {
  if (chaptersCleared >= BASE_GAME_CHAPTERS) return 'after';
  if (chaptersCleared >= 5) return 'late';
  if (chaptersCleared >= 1) return 'mid';
  return 'early';
}

/**
 * Lines that repeat across lives. They can't assume how often you've died, what
 * killed you or what class you are, and they have to agree with docs/story.md.
 * Keys are the row ids of es/soulVoice.json, which mirrors every list in order.
 */
export const SOUL_VOICE_LINES: Record<string, string[]> = {
  'irenicus.death.early': [
    'Dead. And you were doing so well for a moment there.',
    'That was quick. I had barely sat down.',
    'Karzok bet against you. I owe him a silver piece.',
    'I wrote down your last words. They were not very good.',
    'You were facing the wrong way. I mention it in case it helps.',
    'Another body gone. Fortunately I only want what was inside.',
    'Thank you. That shook a little more of you loose.',
    'Was that a plan? I ask because I could not tell.',
    'I had a rat who got further than that. He bit me, too.',
    'The druids will have you out of the water by morning. Such reliable people.',
    'Take your time getting up. I have your sister to talk to.',
    'I left the door open. I did say you could walk through it. I never said anything about the rest.',
  ],
  'irenicus.death.mid': [
    'You have done better than this. I have it in writing.',
    'It was the left side. You leave the left side open.',
    "You said your sister's name at the end. I thought she would like to know, so I told her.",
    'I felt that one from my chair. Drink something before you go back down.',
    'That was a good body. I was sorry to see you waste it.',
    'A druid is wading into cold water for you right now. Do thank him.',
    'You cost me a candle. I was watching you and forgot it was lit.',
    'Whatever killed you is picking its teeth. I thought you should know how it is getting on.',
    'Please, no apologies. I learned something.',
    'I once opened a man who had never made a mistake. He was very dull. Carry on.',
    'I was eating breakfast when you went in. I still am.',
    'I am going to need a bigger jar.',
  ],
  'irenicus.death.late': [
    'Stay down a while, if you like. There is no hurry at all.',
    'I used to know how far you would get. I had a table for it.',
    'I moved my desk to a room without windows. It has nothing to do with you.',
    'I could not finish my page tonight. That has not happened in years.',
    'Good. I could use the extra day.',
    'You were smiling when it happened. Do not do that.',
    'I checked the locks tonight. It is a habit of mine.',
    'Somebody should tell you that most people stop.',
    'There is so little of you left to come loose. You must feel lighter.',
    'That is enough for today, I think. We are both tired.',
    'You came closer than I told your sister you would.',
    'I have stopped betting on these. I kept losing.',
  ],
  'irenicus.death.after': [
    'You killed me once. I took notes.',
    'So we both know what dying is like. I did not care for it.',
    'You could have stayed in bed. I am told there was soup.',
    'Same desk, same candle, same chair. It is humiliating, and I blame you.',
    'You left me at the bottom of a hole. I would like you to know that it was cold.',
    'Neither of us stays dead. Ask yourself who arranges that. I have begun to.',
    'My sister has been asking about you. In your place, I would walk faster.',
    'I have moved the trapdoor since last time. Do not waste an evening looking for it.',
    'I remember your face when you killed me. It was a different face. I would still know it.',
    'One death each, then. No, forgive me. You are a long way ahead.',
  ],
  // Karzok, the cells under Wakeford.
  'irenicus.clear.1': [
    'Karzok is dead? He asked me for a raise this morning.',
    'Those are his keys. You will not need them. I never lock anything.',
    'That man broke forty prisoners for me. You are the forty-first. Well done.',
    'Karzok charged me by the head. You have just saved me a great deal of money.',
    'Stormhaven next. Keep a hand on your purse. They are all thieves there. I should know, I pay them.',
    'Up the stairs, then. You will want a coat.',
    'He told me nobody would ever get past him. I did not have the heart to correct him.',
    'One jailer. I have others. Please do not take that as a reason to hurry.',
  ],
  // The Magistrate, Stormhaven.
  'irenicus.clear.2': [
    'He signed the paper that sold you to me. You cost less than this chair.',
    'A dead magistrate. Stormhaven will have a new one by lunch.',
    'He begged me for a bodyguard last week. I told him to lock his door.',
    'Did you let him finish? No? Very wise. He does go on.',
    'No further objections from the law, then. Your boat is on the left.',
    'I always found him overpriced.',
  ],
  // The Asylum Director, Glassreach.
  'irenicus.clear.3': [
    'The Director wrote to me every week about his methods. I never wrote back.',
    'He believed that he and I did the same work. I am glad somebody told him.',
    'I was his patient once, for an afternoon. After that he was mine.',
    'Your sister had the third cell on the left. She has moved.',
    'There is no boat back. You were going the other way in any case.',
  ],
  // The Matron Mother, Zhal Vasha.
  'irenicus.clear.4': [
    'She offered me a house down there once. Eight bedrooms, and a spider in each.',
    'Look at the finger bones she wore. One of them belonged to a friend of mine.',
    'Nobody will cry at the funeral. In Zhal Vasha they only come to be sure.',
    'Eight houses will be fighting over her chair by tonight. You might want to leave.',
  ],
  // Aurelach, the Hollow Dawn.
  'irenicus.clear.5': [
    'You put out a god. Do try not to look so pleased.',
    'He was afraid of the dark. Gods usually are.',
    'Noon at last. I had forgotten how ugly it is up there.',
  ],
  // The Unmade, at the wheel.
  'irenicus.clear.6': [
    'My people have songs about that thing. In none of them does somebody hit it in the face.',
    'It still turns, you notice. There is nobody in the chair to stop it.',
    'You told it no. You say that to everyone, I have noticed.',
  ],
  // The Drowned Custodian, the Archive.
  'irenicus.clear.7': [
    'I copied the one page I needed and asked him to flood the rest. He took it very seriously.',
    'He once read me the library rules from the first to the last. It took a day. I feel much better.',
    'You are dripping on something. I can hear it from here.',
  ],
  // Dravok, the Ashen Marshal.
  'irenicus.clear.8': [
    'A hundred years of orders, and nobody left to hear the last one.',
    'Somebody should have told him that the war was over. I suppose you did.',
    'He never could admit that he had lost. I have no idea why you are looking at me.',
  ],
  // The Hollow Pretender, Velnaris's old house.
  'irenicus.clear.9': [
    'I learned to dance in that room. Kindly stop bleeding in it.',
    'My sister hid my shoes in that house for a whole winter. Burn it, if you like.',
    "Was he wearing my mother's face at the end? He does that. I do not mind.",
  ],
  // Nethrazyl, at the Tree of Life.
  'irenicus.clear.10': [
    'The dragon was supposed to keep you for an hour. Come up, then. It is the same tree.',
    'They hid this city from me for three hundred years. You walked in with mud on your boots.',
    'You have carried your soul all the way up here for me again. I wish you would stop looking surprised.',
  ],
  // His own death, at the bottom of the Pit.
  'irenicus.clear.11': [
    'Yes, yes. I know this part.',
    'You have improved. Write that down for me, would you? My hands are busy.',
    'Quicker this time. I appreciate that.',
    'Until tomorrow, then.',
  ],
  'imoen.first-blood.early': [
    "That's one. I heard it hit the floor from here.",
    "You're up, you're walking, and something else isn't. Good start.",
    'Is it dead? It sounds dead. Hit it again anyway.',
    'He just looked up from his desk. That means you did it right.',
    'Check its pockets. I would.',
    "I was holding my breath. You can't see it, but I was.",
    "Are you hurt? No, don't tell me, he's listening. Just don't be hurt.",
    'That sounded horrible. I mean that as a compliment.',
    "First one's done. Drink some water, if there's any down there you trust.",
    'One down. Save something for the next one.',
  ],
  'imoen.first-blood.mid': [
    "There you are. I'd know that racket anywhere.",
    "I've started betting against him. I'm up two candles and his good pen.",
    "You still squint before you hit something. You've done it since we were nine.",
    "That's my favorite sound in this whole place.",
    "Good. Now wipe your hands. You don't know where that thing's been.",
    "He's crossed out half a page already, and that was only one fight.",
    "If there's food, eat it. If the food moves, don't.",
    "Mind the stairs. You wouldn't believe how many people in here died on the stairs.",
  ],
  'imoen.first-blood.late': [
    'He flinched. I saw it. He blamed the draft.',
    "He asked me what you're afraid of. I said geese.",
    'I bang on the glass every time you win one. You should see my knuckles.',
    "You're getting scary, you know that? Don't stop.",
    "Quick and clean. The old man would've pretended he wasn't proud.",
    "He hung your old coat by the door. I'm going to steal it back for you.",
    "That's one. I can't see how many more there are, so let's say you're nearly here.",
    "He's humming. He only hums when he's nervous.",
  ],
  'imoen.first-blood.after': [
    'Back in the glass. Same smudge in the same corner. Come and get me, please.',
    'He knows how it ends now. So do we, and we liked it better.',
    'You got me out once. No pressure.',
    "I told him you'd be down soon. He's moved his chair against the wall.",
    'He looks tired. Good. So am I.',
    "One down. I'm going to have that soup again if it kills him.",
    "Keep going. And don't stop at him this time.",
    "I asked him if it hurt. He's not speaking to me now.",
  ],
  // The first quiet corner and the first camp of the whole game.
  'imoen.rest': [
    "He's gone to bed. I didn't know he slept. Sit down a minute, would you?",
    "Eat something. I'll keep talking, and you pretend I'm not worried.",
    "Take your boots off, if you've got boots. I'll listen for him.",
    "You used to fall asleep with a book on your face. Do that. I'll wake you if I hear anything.",
    "It's so quiet. Is it quiet where you are? Good. Stay there for a bit.",
  ],
  // Only when the road goes on past Velnaris.
  'melissan.clear.11': [
    "You've got a little Velnaris on your sleeve, darling. There. Off to Karthen.",
    "Poor brother. He never did learn to share. Karthen's this way, dear. Follow the smoke.",
    'He was the clever one, everybody said so. And look which of us is still standing.',
    "Leave him there, he likes the floor. There's a city on fire and you're so good in a crisis.",
  ],
  // Hargan-Vor, the siege of Karthen.
  'melissan.clear.12': [
    "That was your brother, by the way. The big one. You needn't send flowers.",
    'He had his own heart cut out so nobody could hurt it. Boys.',
    "Oh, you're bleeding. No, don't wipe it off. It suits you.",
    "Karthen's still burning, but you tried, darling, and that's what counts. Come along.",
  ],
  // Szendra and Korvazel, the last of the Five.
  'melissan.clear.13': [
    'I held Szendra when she was a baby. She bit me. I do hope you were thorough.',
    "A priestess and a dragon in one cave. I'd have paid to hear them argue.",
    "That's everyone, dear. Nearly everyone. Would you walk a little faster?",
    "You must be so tired. Come and stand by my chair, darling. It's only a few more steps.",
  ],
};

export interface VoiceProgression {
  /** Furthest chapter ever cleared (metaStore). */
  chaptersCleared: number;
  /** The chapter that just fell, for 'chapter-clear' only. */
  clearedChapter?: number;
  seed: number;
}

export interface SoulVoiceLine {
  /** Row and field of the same line in es/soulVoice.json. */
  id: string;
  field: string;
  text: string;
}

function poolId(speaker: SoulVoiceSpeaker, context: TauntContext, progression: VoiceProgression): string {
  if (context === 'chapter-clear') return `${speaker}.clear.${progression.clearedChapter}`;
  if (context === 'rest') return `${speaker}.rest`;
  return `${speaker}.${context}.${progressionTier(progression.chaptersCleared)}`;
}

export function selectSoulVoiceLine(speaker: SoulVoiceSpeaker, context: TauntContext, progression: VoiceProgression): SoulVoiceLine {
  const id = poolId(speaker, context, progression);
  const pool = SOUL_VOICE_LINES[id];
  const index = progression.seed % pool.length;
  return { id, field: String(index), text: pool[index] };
}
