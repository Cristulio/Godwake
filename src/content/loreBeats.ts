/**
 * The story of the game in short beats, each played once per account
 * (metaStore.seenDialogueBeats). They have to agree with docs/story.md.
 *
 * Velnaris speaks as a run starts, Inara after its first fight, one beat a run.
 * A chapter's own beats play the moment its boss falls, so nobody comments on a
 * chapter late or talks after they're dead.
 */
import type { SoulVoiceSpeaker } from './soulVoice';
import { BASE_GAME_CHAPTERS, TOTAL_CHAPTERS } from '../engine/delve/constants';

export interface LoreBeat {
  /** Stable id, persisted in seenDialogueBeats. Never reuse or renumber. */
  id: string;
  speaker: SoulVoiceSpeaker;
  moment: 'descent' | 'first-win' | 'chapter';
  text: string;
  /** For 'chapter' beats: the chapter whose boss just fell. */
  chapter?: number;
  /** For the other two: runs started and chapters ever cleared before it can play. */
  minDelves?: number;
  minChapters?: number;
  /** Playing this beat puts a name on that speaker from now on (metaStore.knownNpcs). */
  reveals?: SoulVoiceSpeaker;
}

export const LORE_BEATS: LoreBeat[] = [
  {
    id: 'lore-27-the-voice-is-gone',
    speaker: 'imoen',
    moment: 'descent',
    minChapters: BASE_GAME_CHAPTERS,
    text: "We got out. We had soup. Then the wheel turned, and here I am behind the glass again, and he's at his desk pretending he never died. So killing him isn't enough. Somebody has to get to that Throne.",
  },
  {
    id: 'lore-45-tell-it-again',
    speaker: 'imoen',
    moment: 'descent',
    minChapters: TOTAL_CHAPTERS,
    text: "You want to tell it again? Fine. From the cell, then, and no skipping the sad parts. I'll do his voice.",
  },
  {
    id: 'lore-01-the-cage-held',
    speaker: 'irenicus',
    moment: 'descent',
    minDelves: 1,
    text: 'There is a thread in your head now. You can hear me, and I can hear you. I left the door open because I want to see how far you get before something kills you. Do not worry about that part. It will not last.',
  },
  {
    id: 'lore-03-he-took-the-strength',
    speaker: 'irenicus',
    moment: 'descent',
    minDelves: 2,
    text: 'Each time you die, a little more of your soul comes loose, and I keep what falls. So there is no need to rush. I have a comfortable chair and a great many empty jars.',
  },
  {
    id: 'lore-06-a-vein-of-god',
    speaker: 'irenicus',
    moment: 'descent',
    minDelves: 4,
    text: "You must wonder why I chose you. Your father was the god of murder. Somebody murdered him, which I have always found funny. What he was is still in his children's blood, and yours is the best I have tested.",
  },
  {
    id: 'lore-07-the-repetition',
    speaker: 'irenicus',
    moment: 'descent',
    minDelves: 7,
    text: 'Have you noticed that everything you killed is standing again? When you die the wheel turns, and it puts us all back where we were. Only you, your sister and I remember. It saves me a fortune in guards.',
  },
  {
    id: 'lore-31-three-hundred-years',
    speaker: 'irenicus',
    moment: 'descent',
    minDelves: 12,
    text: 'I had a soul of my own once. I wanted to be a god, and the elves cut it out of me with a little silver knife. Then they hid their whole city so I could not come back and complain. Three hundred years I have been empty. Yours will fit nicely.',
  },
  {
    id: 'lore-32-plays-with-her-food',
    speaker: 'irenicus',
    moment: 'descent',
    minDelves: 18,
    text: "I have a sister too. She was your father's priestess, and she plays with her food. I have not told her how far you are getting. That is the closest thing to a kindness you will have from me.",
  },
  {
    id: 'lore-02-not-alone',
    speaker: 'imoen',
    moment: 'first-win',
    minDelves: 1,
    text: "You can hear me? Oh, thank the gods. It's me. I was the one shouting your name on that road. He's got me locked up, but that thread of his goes through my head too, so I can whisper. Keep going. Please keep going.",
  },
  {
    id: 'lore-05-imoen-names-herself',
    speaker: 'imoen',
    moment: 'first-win',
    minDelves: 2,
    reveals: 'imoen',
    text: "It's Inara. I never said, did I? I forget that dying knocks things loose. We grew up in a library by the sea, you and me and the old man who raised us. You still owe me a book.",
  },
  {
    id: 'lore-04-the-glass-cell',
    speaker: 'imoen',
    moment: 'first-win',
    minDelves: 4,
    text: 'He keeps me in a glass tank next to his desk. I can read his notes from here. When you die he writes "interesting" and underlines it. I\'ve started to hate that word.',
  },
  {
    id: 'lore-10-the-kid-is-still-in-there',
    speaker: 'imoen',
    moment: 'first-win',
    minDelves: 8,
    text: "Remember stealing books off the top shelf? You held the ladder, I climbed, and the old man pretended he couldn't hear us. He died on that road, standing between them and you. I thought you should have that one back.",
  },
  {
    id: 'lore-33-too-much-pepper',
    speaker: 'imoen',
    moment: 'first-win',
    minDelves: 14,
    text: "When we get out I'm making soup. Real soup, with too much pepper. I've planned the whole thing, there's not a lot to do in here. You're washing the dishes.",
  },
  {
    id: 'lore-13-dont-spend-it-all',
    speaker: 'imoen',
    moment: 'first-win',
    minDelves: 20,
    text: "I scratch a line on the glass every time you die. Don't ask me how many there are. I'm running out of glass, though, so if you could hurry up, I'd be grateful.",
  },
  {
    id: 'lore-09-the-godwake',
    speaker: 'irenicus',
    moment: 'chapter',
    chapter: 1,
    text: 'So Karzok could not hold you. Good. Now I can tell you what this is for. When a dead god wakes up inside living blood, the old books call it the Godwake. Nobody has ever done it on purpose. I expect to be the first.',
  },
  {
    id: 'lore-34-he-is-packing',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 2,
    text: 'That magistrate sold us. The two of us, on one piece of paper. Listen, he\'s packing me up now, jars and tank and all. He keeps saying "the island". If you find an asylum, look for me there.',
  },
  {
    id: 'lore-35-she-has-a-window',
    speaker: 'irenicus',
    moment: 'chapter',
    chapter: 3,
    text: 'You came all this way for your sister. I moved her this morning. She asked me for a window, so I gave her one. I am not a monster.',
  },
  {
    id: 'lore-36-your-stupid-boots',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 3,
    text: "We went right past you. I saw your stupid boots. I banged on the glass the whole way to the boat and you never looked up. It's fine. I'm fine. You're close now.",
  },
  {
    id: 'lore-37-not-much-of-a-city',
    speaker: 'irenicus',
    moment: 'chapter',
    chapter: 4,
    text: 'The Matron Mother could smell what you are. She offered me her whole city for you. I was insulted. You are worth at least three.',
  },
  {
    id: 'lore-38-he-wrote-your-name',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 5,
    text: 'You killed a god. A tired one, but still. He didn\'t write "interesting" this time. He wrote your name, and then he just sat there looking at it.',
  },
  {
    id: 'lore-39-nobody-in-the-chair',
    speaker: 'irenicus',
    moment: 'chapter',
    chapter: 6,
    text: "That was the wheel. Your father's Throne steers it, and the Throne has been empty since he died. Whoever sits there decides who comes back and who stays dead. I intend to sit. You are how I get there.",
  },
  {
    id: 'lore-40-the-page-he-copied',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 7,
    text: "I read the page he copied out of that library. He needs all of your soul, every scrap, and a tree in Tor Maladin that can put it into somebody else. When you get there, don't let him near you.",
  },
  {
    id: 'lore-41-if-you-were-about-to',
    speaker: 'irenicus',
    moment: 'chapter',
    chapter: 8,
    text: 'A man gives orders for a hundred years because he cannot admit that he lost. If you were about to compare us, do not.',
  },
  {
    id: 'lore-22-no-seam',
    speaker: 'irenicus',
    moment: 'chapter',
    chapter: 9,
    text: "That was my mother's house. My sister and I learned there which face to wear at dinner. She was always better at it. She still is.",
  },
  {
    id: 'lore-42-one-bag',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 9,
    text: "His hands are shaking. I've never seen that. He's packed one bag and left all the other jars behind, and he's going up to that tree tonight. He's scared of you, and he's going to try it anyway. Hurry.",
  },
  {
    id: 'lore-11-his-name-is-irenicus',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 10,
    reveals: 'irenicus',
    text: "The elves know him. I heard them shouting it at him from the walls. It's Velnaris. That's his name. All this time he's had yours, and now you've got his.",
  },
  {
    id: 'lore-12-the-hollow-they-made',
    speaker: 'irenicus',
    moment: 'chapter',
    chapter: 10,
    text: 'Velnaris, yes. You could have asked. I am standing under the Tree, and your soul is the last thing I need. You have carried it up all those stairs for me. Thank you. This is going to hurt.',
  },
  {
    id: 'lore-26-end-what-the-cage-began',
    speaker: 'irenicus',
    moment: 'chapter',
    chapter: 11,
    text: 'So that is what it is like. I have watched you do it so many times. Somebody make a note.',
  },
  {
    id: 'lore-43-the-other-sister',
    speaker: 'melissan',
    moment: 'chapter',
    chapter: 11,
    text: "Is he dead? Oh, he is. That was my brother, darling. Don't make that face, I couldn't stand him either. I'm Maevra. There's a city burning down the road with your family inside it, and I'd so love to help.",
  },
  {
    id: 'lore-28-child-of-bhaal',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 12,
    text: "That giant had the same father as you. There were five of them, and somebody's been whispering to each one about the others and letting them get on with it. I'd really like to know who.",
  },
  {
    id: 'lore-44-one-brother-down',
    speaker: 'melissan',
    moment: 'chapter',
    chapter: 12,
    text: "One brother down. Don't be sad, darling, you'd never have got along. And that lovely blood never goes to waste, you know. I'm seeing to that myself.",
  },
  {
    id: 'lore-29-the-kind-womans-smile',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 13,
    text: "It's Maevra. It was always Maevra. She was your father's priestess, and she's been saving up all their blood to buy his Throne, and you're carrying the last of it. She pointed us at every one of them, and we said thank you.",
  },
  {
    id: 'lore-46-clever-girl',
    speaker: 'melissan',
    moment: 'chapter',
    chapter: 13,
    text: "Clever girl, your sister. It only took her the whole way here. Come in, darling, the door's open. I promise you'll hardly feel it.",
  },
  {
    id: 'lore-30-choose-it-as-yourself',
    speaker: 'imoen',
    moment: 'chapter',
    chapter: 13,
    text: "Once she's dead that chair's going to be empty, and it's yours if you want it. You'd never die again. You'd never come home, either. I'm not going to tell you what to do. I'd like you home, though.",
  },
];

export interface LoreBeatMeta {
  delveCount: number;
  chaptersCleared: number;
  seenDialogueBeats: string[];
}

/** The first beat still unheard whose time has come, or null. */
export function nextLoreBeat(moment: 'descent' | 'first-win', meta: LoreBeatMeta): LoreBeat | null {
  return (
    LORE_BEATS.find(
      (b) =>
        b.moment === moment &&
        !meta.seenDialogueBeats.includes(b.id) &&
        meta.delveCount >= (b.minDelves ?? 0) &&
        meta.chaptersCleared >= (b.minChapters ?? 0),
    ) ?? null
  );
}

/** Every unheard beat of a chapter that just fell. Maevra only shows up when the road goes on past it. */
export function chapterBeats(chapter: number, roadGoesOn: boolean, seen: string[]): LoreBeat[] {
  return LORE_BEATS.filter(
    (b) => b.chapter === chapter && !seen.includes(b.id) && (roadGoesOn || b.speaker !== 'melissan'),
  );
}
