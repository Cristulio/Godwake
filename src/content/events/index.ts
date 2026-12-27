import { EventTemplateSchema, type EventTemplate } from '../../schemas/event';
import { buildAllIntelEventTemplates } from '../bossIntel';

const POOL: EventTemplate[] = [
  EventTemplateSchema.parse({
    id: 'pale-cleric-shrine',
    eventType: 'shrine',
    title: "The Crying God's Cleric",
    flavor:
      'A woman in a moth-eaten grey robe sits by a stone basin full of coins. "Atlas cries for everyone," she says. "What are you sorry for?"',
    minChapter: 1,
    choices: [
      {
        id: 'sit',
        label: 'Drop a coin and tell her',
        hint: 'Healing and a new quirk in place of a bane.',
        requiresGold: 5,
        outcome: {
          resolution:
            "You tell her. She nods and says it's only the third worst thing she's heard today.",
          effects: [
            { kind: 'gold_delta', amount: -5 },
            { kind: 'hp_delta', amount: 4 },
            { kind: 'grant_quirk_reroll' },
          ],
        },
      },
      {
        id: 'speak-gently',
        label: "Ask what she's sorry for",
        hint: 'A blessing and healing. Fail and you lose HP.',
        skillCheck: { skill: 'persuasion', dc: 12 },
        outcome: {
          resolution:
            'She laughs, then cries, then tells you about her sister. Before you go she wets her thumb and draws a tear on your forehead.',
          effects: [{ kind: 'hp_delta', amount: 4 }, { kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'Wrong question. She stands up fast and the basin lands on your foot.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'refuse',
        label: "Say you're not sorry for anything",
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"You must sleep very well," she says. You leave with your chin up.',
          effects: [{ kind: 'temp_hp', amount: 2 }],
        },
      },
      {
        id: 'steal',
        label: 'Grab the coins from the basin',
        hint: 'Gold.',
        outcome: {
          resolution:
            'You get a good fistful. The water is tears, and it burns up to the wrist.',
          effects: [{ kind: 'gold_delta', amount: 12 }, { kind: 'hp_delta', amount: -4 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'cracked-mirror',
    eventType: 'omen',
    title: 'A Cracked Mirror',
    flavor:
      'A hand mirror leans against the wall, cracked down the middle. Both halves show your face. One of them is winking.',
    minChapter: 1,
    choices: [
      {
        id: 'press',
        label: 'Press your hand to the glass',
        hint: '+1 to hit for this run.',
        outcome: {
          resolution:
            "The crack cuts you deep. The one who winked raises its weapon, slowly, so you can see how it's done.",
          effects: [{ kind: 'hp_delta', amount: -6 }, { kind: 'apply_attack_bonus_run', amount: 1 }],
        },
      },
      {
        id: 'leave',
        label: 'Throw a cloth over it',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"Rude," says the mirror.',
          effects: [{ kind: 'temp_hp', amount: 2 }],
        },
      },
      {
        id: 'read-the-reflection',
        label: 'Read the runes on the frame',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'arcana', dc: 11 },
        outcome: {
          resolution:
            "It's a luck charm, made by someone cheap. There's one use left and you take it.",
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'You read one rune upside down. A cold hand comes out of the glass and slaps you.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'shatter',
        label: 'Smash it',
        hint: 'A blessing. Fail and you lose HP.',
        successChance: 0.5,
        outcome: {
          resolution:
            "It breaks into seven pieces. Something warm was trapped behind the glass, and it's very grateful.",
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            "It breaks into seven pieces. You're wearing one of them.",
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'wounded-captain',
    eventType: 'stranger',
    title: 'The Captain Who Needs Blood',
    flavor:
      'A bandit captain leans against the wall, holding his side. "My crew wants to see blood before they let me go," he says. "I\'m nearly out. How much for some of yours?"',
    minChapter: 1,
    maxChapter: 3,
    choices: [
      {
        id: 'take-the-blow',
        label: 'Sell him some of your blood',
        hint: 'A little gold and a favour.',
        outcome: {
          resolution:
            'He cuts you, neat as a barber, and smears it all over his coat. "Beautiful," he says. "I look terrible."',
          effects: [{ kind: 'hp_delta', amount: -5 }, { kind: 'gold_delta', amount: 15 }, { kind: 'bond', who: 'captain', as: 'friend' }],
        },
      },
      {
        id: 'tend-him',
        label: 'Bind his wound',
        hint: 'Gold and a new quirk in place of a bane. Fail and you lose HP.',
        skillCheck: { skill: 'medicine', dc: 12 },
        outcome: {
          resolution:
            '"Didn\'t ask for that," he says. He pays you anyway, and spits on your boots for luck.',
          effects: [{ kind: 'gold_delta', amount: 15 }, { kind: 'grant_quirk_reroll' }],
        },
        failureOutcome: {
          resolution:
            'You pull the wrong end of the bandage. He screams, kicks you in the ribs and does it himself.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'walk-past',
        label: 'Keep walking',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"Fine," he calls after you. "I\'ll ask the rats."',
          effects: [{ kind: 'temp_hp', amount: 2 }],
        },
      },
      {
        id: 'loot-him',
        label: 'Take his purse',
        hint: 'Gold and a grudge. Fail and you lose HP.',
        successChance: 0.65,
        outcome: {
          resolution:
            "He's too weak to stop you. He tells you what he thinks of your mother instead.",
          effects: [{ kind: 'gold_delta', amount: 26 }, { kind: 'bond', who: 'captain', as: 'foe' }],
        },
        failureOutcome: {
          resolution:
            'He had one knife left. He shows you where.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'whispering-door',
    eventType: 'omen',
    title: 'The Whispering Door',
    flavor:
      "There's a black door where no door should be. Something behind it is whispering, and something else keeps telling it to shush.",
    minChapter: 1,
    maxChapter: 1,
    choices: [
      {
        id: 'lift-latch',
        label: 'Open it',
        hint: 'A blessing. Fail and you fight 2 enemies.',
        successChance: 0.5,
        outcome: {
          resolution:
            "It's a cupboard with a tiny altar inside. The whispering was a prayer, and it was for you.",
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'Two goblins fall out. They were hiding from you.',
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['goblin', 'goblin'] }],
        },
      },
      {
        id: 'listen-first',
        label: 'Listen first',
        hint: 'A blessing. Fail and you fight 2 enemies.',
        skillCheck: { skill: 'perception', dc: 12 },
        outcome: {
          resolution:
            "You hear two goblins lose their nerve and run. They were guarding a small altar, and it's still warm.",
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'You hear nothing at all. That was two goblins holding their breath.',
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['goblin', 'goblin'] }],
        },
      },
      {
        id: 'shoulder-the-door',
        label: 'Break it down',
        hint: '+1 to hit for this run. Fail and you fight 2 enemies.',
        skillCheck: { skill: 'athletics', dc: 12 },
        outcome: {
          resolution:
            'The door goes down flat, with two goblins under it. You feel unstoppable.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }],
        },
        failureOutcome: {
          resolution:
            "It wasn't locked. You fly in and land on two goblins.",
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['goblin', 'goblin'] }],
        },
      },
      {
        id: 'walk-on',
        label: 'Leave it shut',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"Is it gone?" whispers the door. "Shush," says the door.',
          effects: [{ kind: 'temp_hp', amount: 2 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'bones-on-stake',
    eventType: 'ruin',
    title: 'The Jailer on the Post',
    flavor:
      'Years ago the prisoners tied their jailer to an iron post. He still has his keys, his jaw and a sign around his neck. It says WORST ONE.',
    minChapter: 1,
    maxChapter: 4,
    choices: [
      {
        id: 'take',
        label: 'Take his jaw for luck',
        hint: '+1 to hit for this run.',
        outcome: {
          resolution:
            'It bites you on the way out of the skull. You like its spirit.',
          effects: [{ kind: 'hp_delta', amount: -6 }, { kind: 'apply_attack_bonus_run', amount: 1 }],
        },
      },
      {
        id: 'leave',
        label: 'Leave him up there',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'He earned that sign. You straighten it for him.',
          effects: [{ kind: 'temp_hp', amount: 2 }],
        },
      },
      {
        id: 'name-the-dead',
        label: 'Read the names scratched in the wall',
        hint: 'Gold and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'history', dc: 12 },
        outcome: {
          resolution:
            "They're the people he kept here. You read every name out loud, and a loose stone gives up their savings.",
          effects: [{ kind: 'temp_hp', amount: 8 }, { kind: 'gold_delta', amount: 12 }],
        },
        failureOutcome: {
          resolution:
            'You get one name wrong. The post falls on you, which seems fair.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'spit',
        label: 'Spit on him',
        hint: 'Temporary HP. Fail and you lose HP.',
        successChance: 0.55,
        outcome: {
          resolution:
            'It feels great. You suspect the whole corridor has done it.',
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
        failureOutcome: {
          resolution:
            "You slip on everyone else's spit.",
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'rats-in-the-grain',
    eventType: 'beast',
    title: 'Rats in the Lunch',
    flavor:
      "Two rats are eating a guard's lunch. They look at you. They look at the lunch. They keep eating.",
    minChapter: 1,
    maxChapter: 3,
    choices: [
      {
        id: 'cook',
        label: 'Chase them off and eat it',
        hint: 'Temporary HP. Fail and you lose HP.',
        successChance: 0.65,
        outcome: {
          resolution:
            "You beat two rats in a fight over half a loaf. You'd do it again.",
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
        failureOutcome: {
          resolution:
            'The big one bites you and keeps the bread.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'forage',
        label: 'Pick out the clean grain',
        hint: 'Healing. Fail and you lose HP.',
        skillCheck: { skill: 'survival', dc: 12 },
        outcome: {
          resolution:
            "You find a corner they haven't touched. It's dry, it's plain and it stays down.",
          effects: [{ kind: 'hp_delta', amount: 6 }],
        },
        failureOutcome: {
          resolution:
            'It looked clean. An hour later you know what it was.',
          effects: [{ kind: 'hp_delta', amount: -2 }],
        },
      },
      {
        id: 'scan-the-mess',
        label: 'Look for what the guard hid',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'perception', dc: 11 },
        outcome: {
          resolution:
            "There's a loose stone under the sack, and the guard's pay under the stone.",
          effects: [{ kind: 'gold_delta', amount: 12 }],
        },
        failureOutcome: {
          resolution:
            'You put your hand in a hole. There was a third rat.',
          effects: [{ kind: 'hp_delta', amount: -2 }],
        },
      },
      {
        id: 'leave',
        label: 'Let them finish',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'One of them pushes you a crust. You take it.',
          effects: [{ kind: 'temp_hp', amount: 2 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'dead-mans-steel',
    eventType: 'treasure',
    title: "A Dead Man's Weapon",
    flavor:
      'A dead sellsword sits against the wall with his weapon in his fist and a pack at his hip. Somebody tried to open the pack and left in a hurry. They left two fingers behind.',
    minChapter: 1,
    maxChapter: 3,
    choices: [
      {
        id: 'take-blade',
        label: 'Pry the weapon from his hand',
        hint: 'A weapon you can use.',
        outcome: {
          resolution:
            'His fingers open one at a time. The last one lets go all at once, and your new weapon cuts you.',
          effects: [
            { kind: 'hp_delta', amount: -5 },
            { kind: 'grant_item', item: { rarity: 'white', kind: 'weapon' } },
          ],
        },
      },
      {
        id: 'search-pack',
        label: 'Cut the pack loose',
        hint: 'Gold. Fail and you lose HP.',
        successChance: 0.55,
        outcome: {
          resolution:
            'Coins, a whetstone and a letter that starts "Dear Mum". You leave the letter.',
          effects: [{ kind: 'gold_delta', amount: 18 }],
        },
        failureOutcome: {
          resolution:
            'A blade springs out of the buckle. You keep all your fingers, just.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'examine-pack',
        label: 'Check the buckle for traps',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'investigation', dc: 12 },
        outcome: {
          resolution:
            "There's a spring blade under the flap. You set it off with his thumb and empty the pack.",
          effects: [{ kind: 'gold_delta', amount: 24 }],
        },
        failureOutcome: {
          resolution:
            'You find the trap. The second trap finds you.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'leave',
        label: 'Close his eyes and go',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'You close them. One opens again. You call it even.',
          effects: [{ kind: 'temp_hp', amount: 2 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'soldier-left-to-die',
    eventType: 'stranger',
    title: 'A Soldier Left Behind',
    flavor:
      'A soldier in the wrong colours sits at a fork in the tunnel, bleeding into his boot. "They said they\'d be right back," he tells you. "That was three days ago."',
    minChapter: 1,
    maxChapter: 4,
    choices: [
      {
        id: 'assess-his-state',
        label: 'Tell him how long he has',
        hint: 'Gold and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'survival', dc: 11 },
        outcome: {
          resolution:
            '"Till morning," you say. He thanks you for not lying, and shares his rum and his pay.',
          effects: [{ kind: 'temp_hp', amount: 10 }, { kind: 'gold_delta', amount: 8 }],
        },
        failureOutcome: {
          resolution:
            'You lean in to look and he panics. His elbow finds your nose.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'notice-what-hes-holding',
        label: "See what he's hiding in his coat",
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'perception', dc: 11 },
        outcome: {
          resolution:
            'It\'s the whole company\'s pay. "That\'s why they\'ll come back," he says. Then he thinks about it, and hands it over.',
          effects: [{ kind: 'gold_delta', amount: 18 }],
        },
        failureOutcome: {
          resolution:
            "It's a knife. He thought you were one of them.",
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'bind-the-wound',
        label: 'Bind his wound',
        hint: 'Healing and a favour. Fail and you lose HP.',
        skillCheck: { skill: 'medicine', dc: 12 },
        outcome: {
          resolution:
            'He stops bleeding and starts talking. You leave with half his brandy in you. "I owe you one," he says.',
          effects: [{ kind: 'hp_delta', amount: 8 }, { kind: 'bond', who: 'soldier', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            'You pull the bandage too tight. He hits you, apologises and hits you again.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'take-his-kit',
        label: 'Take his things',
        hint: 'Gold and a grudge.',
        outcome: {
          resolution:
            '"Take the boots as well," he says. There\'s a nail in the left one.',
          effects: [{ kind: 'gold_delta', amount: 24 }, { kind: 'hp_delta', amount: -3 }, { kind: 'bond', who: 'soldier', as: 'foe' }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'beggar-at-the-gate',
    eventType: 'stranger',
    title: 'The Beggar with the Scales',
    flavor:
      'A beggar in faded yellow sits by the customs post with a bowl and a tiny pair of scales. "Pecunia weighs everyone," he says. "You look light."',
    minChapter: 2,
    maxChapter: 2,
    choices: [
      {
        id: 'give',
        label: 'Put gold on the scales',
        hint: 'A blessing.',
        requiresGold: 15,
        outcome: {
          resolution:
            'The scales balance. He looks surprised, and blesses you before they change their mind.',
          effects: [{ kind: 'gold_delta', amount: -15 }, { kind: 'grant_blessing', random: true }],
        },
      },
      {
        id: 'recall-waukeens-prayer',
        label: "Say Pecunia's old prayer",
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'history', dc: 11 },
        outcome: {
          resolution:
            'Seven syllables, no mistakes. He gives the answer with his eyes shut. Nobody has let him do that in years.',
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'You ask the goddess of trade for a discount by accident. He throws the scales at you.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'walk-past',
        label: 'Walk past him',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"Lighter every day!" he calls after you.',
          effects: [{ kind: 'temp_hp', amount: 3 }],
        },
      },
      {
        id: 'palm-the-takings',
        label: 'Steal from his bowl',
        hint: 'Gold, and dearer merchants. Fail and you lose HP.',
        skillCheck: { skill: 'sleight-of-hand', dc: 13 },
        outcome: {
          resolution:
            'You drop nothing in and take a handful out. He blesses you for your kindness.',
          effects: [{ kind: 'gold_delta', amount: 24 }, { kind: 'shop_prices', percent: 25 }],
        },
        failureOutcome: {
          resolution:
            'The bowl rings. Three customs men explain the law to you with sticks.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'cowled-recruiter',
    eventType: 'stranger',
    title: 'The Licence',
    flavor:
      'A wizard in a grey hood steps out of an arch. "Fighting without a licence from the Veiled Court," she says. "That\'s a fine. Or you can buy the licence. It costs the same."',
    minChapter: 2,
    maxChapter: 3,
    choices: [
      {
        id: 'pay-the-cowl',
        label: 'Buy the licence',
        hint: '+1 to hit for this run.',
        requiresGold: 25,
        outcome: {
          resolution:
            'She stamps your hand with a chalk rune. It tingles every time you attack.',
          effects: [{ kind: 'gold_delta', amount: -25 }, { kind: 'apply_attack_bonus_run', amount: 1 }],
        },
      },
      {
        id: 'wave-them-off',
        label: 'Walk away',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"I\'ll put you down as unlicensed," she says. You\'ve been called worse.',
          effects: [{ kind: 'temp_hp', amount: 3 }],
        },
      },
      {
        id: 'bluff-the-cowl',
        label: 'Say your friend on the Court has it',
        hint: '+1 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'deception', dc: 13 },
        outcome: {
          resolution:
            'You make up a name. "Him? I can\'t stand him," she says, and stamps your hand to annoy him.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }],
        },
        failureOutcome: {
          resolution:
            "You make up a name. It's hers. The arch hits you with lightning.",
          effects: [{ kind: 'hp_delta', amount: -5 }],
        },
      },
      {
        id: 'draw-on-them',
        label: 'Rob her',
        hint: 'Gold and a grudge.',
        outcome: {
          resolution:
            'She snaps her fingers and everything flies backwards, you included. Her purse lands on your side.',
          effects: [{ kind: 'hp_delta', amount: -6 }, { kind: 'gold_delta', amount: 40 }, { kind: 'bond', who: 'licence', as: 'foe' }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'wine-merchant',
    eventType: 'bargain',
    title: 'The Wine Merchant',
    flavor:
      'A man in a saffron coat pours you a cup before you say hello. "First one\'s free," he says. There are a lot of empty bottles behind him.',
    minChapter: 2,
    maxChapter: 2,
    choices: [
      {
        id: 'free-cup',
        label: 'Drink the free cup',
        hint: '+1 to hit for this run.',
        outcome: {
          resolution:
            'There was no such thing as one cup. You beat a sailor at arm wrestling, and then you fall down the stairs.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'hp_delta', amount: -7 }],
        },
      },
      {
        id: 'buy-bottle',
        label: 'Buy a bottle',
        hint: 'Healing.',
        requiresGold: 15,
        outcome: {
          resolution:
            "It's good wine, and it does you good. He says that's the cork's fault.",
          effects: [{ kind: 'gold_delta', amount: -15 }, { kind: 'hp_delta', amount: 10 }],
        },
      },
      {
        id: 'haggle',
        label: 'Haggle for a bottle',
        hint: 'Heals you for less. Fail and you still pay something.',
        requiresGold: 8,
        skillCheck: { skill: 'persuasion', dc: 13 },
        outcome: {
          resolution:
            "You tell him about a wedding where the wine ran out. He's so upset that he sells you one at half price.",
          effects: [{ kind: 'gold_delta', amount: -8 }, { kind: 'hp_delta', amount: 10 }],
        },
        failureOutcome: {
          resolution:
            'He lets you talk for an hour, and then he charges you for the free cup.',
          effects: [{ kind: 'gold_delta', amount: -5 }],
        },
      },
      {
        id: 'decline',
        label: 'Say no, thank you',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"Nobody\'s perfect," he says, and drinks yours.',
          effects: [{ kind: 'temp_hp', amount: 3 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'street-orphan',
    eventType: 'stranger',
    title: 'The Boy with the Knife',
    flavor:
      'A boy of about ten steps out with a knife held backwards. "Purse," he says. Then, after a moment: "Please."',
    minChapter: 2,
    maxChapter: 2,
    choices: [
      {
        id: 'pay',
        label: 'Buy him a hot pie',
        hint: 'Healing and cheaper merchants.',
        requiresGold: 5,
        outcome: {
          resolution:
            'He splits it down the middle and gives you the bigger half. His aunt runs half the market, and she hears about it.',
          effects: [{ kind: 'gold_delta', amount: -5 }, { kind: 'hp_delta', amount: 6 }, { kind: 'shop_prices', percent: -20 }],
        },
      },
      {
        id: 'disarm',
        label: 'Reach out and take the knife',
        hint: 'A dagger and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'insight', dc: 13 },
        outcome: {
          resolution:
            'He was hoping someone would. He walks with you to the corner and tells you the names of all the cats.',
          effects: [{ kind: 'grant_item', item: 'dagger' }, { kind: 'temp_hp', amount: 8 }],
        },
        failureOutcome: {
          resolution:
            'It turns out a knife still works backwards.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'tend-the-cut',
        label: 'Bandage his cut hand',
        hint: 'Gold and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'medicine', dc: 12 },
        outcome: {
          resolution:
            "He holds still and counts to twenty, skipping seven. He pays you with a ring and won't say whose it is.",
          effects: [{ kind: 'temp_hp', amount: 8 }, { kind: 'gold_delta', amount: 8 }],
        },
        failureOutcome: {
          resolution:
            "It stings, so he swings. You'd have done the same.",
          effects: [{ kind: 'hp_delta', amount: -2 }],
        },
      },
      {
        id: 'intimidate',
        label: 'Growl at him',
        hint: 'Gold, and dearer merchants. Fail and you lose HP.',
        skillCheck: { skill: 'intimidation', dc: 13 },
        outcome: {
          resolution:
            "He runs so fast that his pocket tears. It rains other people's coins, and you pick them up.",
          effects: [{ kind: 'gold_delta', amount: 26 }, { kind: 'shop_prices', percent: 25 }],
        },
        failureOutcome: {
          resolution:
            'His grandmother is scarier than you. He cuts your arm and leaves in no hurry.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'oghma-scribe',
    eventType: 'lore',
    title: 'A Scribe of Ogma',
    flavor:
      'A bald man sits by the road with a huge book on his knees. "I write down lives for Ogma," he says. He looks you over. "How many have you had?"',
    minChapter: 2,
    choices: [
      {
        id: 'sell-name',
        label: 'Sell him your name',
        hint: 'Gold.',
        outcome: {
          resolution:
            'He writes it in red. It takes you a moment to notice whose blood it is.',
          effects: [{ kind: 'gold_delta', amount: 10 }, { kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'sell-truth',
        label: 'Tell him how you died last time',
        hint: 'Gold and a new quirk in place of a bane.',
        outcome: {
          resolution:
            'Your old wounds open to listen. He thanks you, and crosses out a line about you that you never liked.',
          effects: [
            { kind: 'hp_delta', amount: -6 },
            { kind: 'grant_quirk_reroll' },
            { kind: 'gold_delta', amount: 12 },
          ],
        },
      },
      {
        id: 'sell-lie',
        label: 'Tell him a better story',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'deception', dc: 13 },
        outcome: {
          resolution:
            "There's a dragon in it, and a wedding. He cries on the page and pays you double.",
          effects: [{ kind: 'gold_delta', amount: 25 }],
        },
        failureOutcome: {
          resolution:
            '"I\'ve written this one before," he says. "The hero was taller." He shuts the book on your fingers.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'walk-on',
        label: 'Tell him nothing',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'He writes that down too.',
          effects: [{ kind: 'temp_hp', amount: 3 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'pilgrim-road-smith',
    eventType: 'bargain',
    title: 'The Forgetful Smith',
    flavor:
      'A smith has set up her anvil by a milestone, with something long finished under a cloth. "I made it for someone," she says. "I can\'t remember who. Show me your hands."',
    minChapter: 2,
    maxChapter: 2,
    choices: [
      {
        id: 'buy-blade',
        label: "Buy what's under the cloth",
        hint: 'An uncommon item you can use.',
        requiresGold: 50,
        outcome: {
          resolution:
            "It fits you perfectly. She swears she's never seen you before.",
          effects: [{ kind: 'gold_delta', amount: -50 }, { kind: 'grant_item', item: { rarity: 'green' } }],
        },
      },
      {
        id: 'haggle-smith',
        label: 'Haggle for it',
        hint: 'The same item for less. Fail and you lose a little gold.',
        requiresGold: 30,
        skillCheck: { skill: 'persuasion', dc: 13 },
        outcome: {
          resolution:
            'You ask for the price again. And again. The third time she gives you a different one.',
          effects: [{ kind: 'gold_delta', amount: -30 }, { kind: 'grant_item', item: { rarity: 'green' } }],
        },
        failureOutcome: {
          resolution:
            '"I don\'t forget prices," she says, and sells you a horseshoe.',
          effects: [{ kind: 'gold_delta', amount: -6 }],
        },
      },
      {
        id: 'pocket-tools',
        label: 'Pocket one of her tools',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'sleight-of-hand', dc: 12 },
        outcome: {
          resolution:
            "You sell a good chisel at the next farm. She'll think she left it somewhere.",
          effects: [{ kind: 'gold_delta', amount: 15 }],
        },
        failureOutcome: {
          resolution:
            "She taps your knuckles with the hammer. For her that's a tap.",
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'walk-on-smith',
        label: 'Keep walking',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"It\'ll be here," she says. "I always forget to sell it."',
          effects: [{ kind: 'temp_hp', amount: 3 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'dropped-ledger',
    eventType: 'treasure',
    title: 'A Ledger in the Gutter',
    flavor:
      "There's a merchant's ledger in the gutter. Half the names are in code, and the last entry just says RUN.",
    minChapter: 2,
    maxChapter: 2,
    choices: [
      {
        id: 'decode-the-cipher',
        label: 'Break the code',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'investigation', dc: 12 },
        outcome: {
          resolution:
            "The code is the merchant's birthday. Behind it there's an address, and a box of silver nobody picked up.",
          effects: [{ kind: 'gold_delta', amount: 28 }],
        },
        failureOutcome: {
          resolution:
            'The page gets hot. You decode the word TRAP just before it goes off.',
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'identify-the-house',
        label: 'Take it back to its owner',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'history', dc: 12 },
        outcome: {
          resolution:
            "You know the seal: the salt guild. They're so glad that their priest blesses you before you've sat down.",
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'Wrong guild. These are the people he was running from.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'read-the-margins',
        label: 'Read the notes in the margins',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'insight', dc: 12 },
        outcome: {
          resolution:
            'The clerk was stealing for the treasurer, because he was in love with her. He pays you to forget it.',
          effects: [{ kind: 'gold_delta', amount: 24 }],
        },
        failureOutcome: {
          resolution:
            "You're just getting to the good part when a horse steps on you.",
          effects: [{ kind: 'hp_delta', amount: -3 }],
        },
      },
      {
        id: 'sell-it-outright',
        label: 'Sell it for the paper',
        hint: 'Gold.',
        outcome: {
          resolution:
            "The buyer weighs it and never opens it. Tomorrow half the city will wrap fish in somebody's secrets.",
          effects: [{ kind: 'gold_delta', amount: 6 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'mad-prisoner-bargain',
    eventType: 'bargain',
    title: 'The Purse That Talks',
    flavor:
      'A man in a torn smock pushes a purse through the bars of his cell. It\'s far too heavy for him. "Take it," he says. "It talks at night."',
    minChapter: 3,
    maxChapter: 3,
    choices: [
      {
        id: 'take-the-purse',
        label: 'Take the purse',
        hint: 'Gold and a grudge.',
        outcome: {
          resolution:
            "It's full of gold, and something with teeth. At night it asks for him.",
          effects: [{ kind: 'gold_delta', amount: 58 }, { kind: 'hp_delta', amount: -5 }, { kind: 'bond', who: 'prisoner', as: 'foe' }],
        },
      },
      {
        id: 'talk-down',
        label: 'Ask him what it says',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'persuasion', dc: 13 },
        outcome: {
          resolution:
            '"It says thank you," he whispers. He gives you the gold and keeps the voice. It\'s the only one that visits.',
          effects: [{ kind: 'gold_delta', amount: 58 }],
        },
        failureOutcome: {
          resolution:
            '"It says you work for the Director!" His nails go right through your sleeve.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'leave-him',
        label: 'Leave it with him',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"It liked you," he calls down the corridor.',
          effects: [{ kind: 'temp_hp', amount: 4 }],
        },
      },
      {
        id: 'pry-the-bars',
        label: 'Pull the bars off his cell',
        hint: 'A blessing and a favour. Fail and you lose HP and have to fight him.',
        skillCheck: { skill: 'athletics', dc: 13 },
        outcome: {
          resolution:
            'The bars come off. He hugs you, blesses you and walks the wrong way down the corridor, very happy.',
          effects: [{ kind: 'grant_blessing', random: true }, { kind: 'bond', who: 'prisoner', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            'One bar comes off. It was the one that kept him calm.',
          effects: [
            { kind: 'hp_delta', amount: -5 },
            { kind: 'spawn_ambush', monsterDefIds: ['mad-mage-prisoner'] },
          ],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'hollow-library',
    eventType: 'lore',
    title: 'The Book That Writes Itself',
    flavor:
      'The shelves are empty except for one open book. A line of ink is writing itself across the page: HELLO. PLEASE READ ME OUT LOUD.',
    minChapter: 3,
    choices: [
      {
        id: 'read-the-line',
        label: 'Read it out loud',
        hint: 'A blessing. Fail and you lose HP.',
        successChance: 0.55,
        outcome: {
          resolution:
            'Nothing explodes. Nobody has read to it in years, and it thanks you the only way it knows.',
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'It was a spell, and it was aimed at you. The next line says HA HA.',
          effects: [{ kind: 'hp_delta', amount: -6 }],
        },
      },
      {
        id: 'parse-the-script',
        label: 'Read it quietly first',
        hint: 'A blessing and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'arcana', dc: 13 },
        outcome: {
          resolution:
            'The second half is a curse, so you only read the first. The book writes: SPOILSPORT.',
          effects: [{ kind: 'grant_blessing', random: true }, { kind: 'temp_hp', amount: 10 }],
        },
        failureOutcome: {
          resolution:
            'Your lips were moving.',
          effects: [{ kind: 'hp_delta', amount: -5 }],
        },
      },
      {
        id: 'tear-out-the-page',
        label: 'Tear the page out',
        hint: 'Gold.',
        outcome: {
          resolution:
            'It gives you the worst paper cut of your life. The page is gold leaf, though.',
          effects: [{ kind: 'hp_delta', amount: -4 }, { kind: 'gold_delta', amount: 22 }],
        },
      },
      {
        id: 'close-the-folio',
        label: 'Close the book',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'Something inside knocks twice, politely. You put a chair on top of it.',
          effects: [{ kind: 'temp_hp', amount: 4 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'warden-deal',
    eventType: 'treasure',
    title: "The Warden's Key",
    flavor:
      'A warden leans on a doorframe, spinning a key on one finger. "The Director\'s strongbox is three doors down," she says. "I could lose this for an hour."',
    minChapter: 3,
    maxChapter: 3,
    choices: [
      {
        id: 'buy-the-key',
        label: 'Buy the key',
        hint: "Much more gold than you pay. Fail and you've lost your money.",
        requiresGold: 40,
        successChance: 0.75,
        outcome: {
          resolution:
            'It opens on the first try. You take the gold and leave the Director his love letters.',
          effects: [{ kind: 'gold_delta', amount: -40 }, { kind: 'gold_delta', amount: 110 }],
        },
        failureOutcome: {
          resolution:
            "It opens a broom cupboard. When you get back, she's gone.",
          effects: [{ kind: 'gold_delta', amount: -40 }],
        },
      },
      {
        id: 'refuse',
        label: 'Say no',
        hint: 'A favour.',
        outcome: {
          resolution:
            '"Honest," she says. "That\'ll kill you. Shout if it starts to."',
          effects: [{ kind: 'bond', who: 'warden', as: 'friend' }],
        },
      },
      {
        id: 'slip-past-warden',
        label: 'Sneak past her to the box',
        hint: 'Gold and a grudge. Fail and you have to fight 2 enemies.',
        skillCheck: { skill: 'stealth', dc: 13 },
        outcome: {
          resolution:
            "She's so busy looking casual that she never sees you. You open the box with a spoon.",
          effects: [{ kind: 'gold_delta', amount: 90 }, { kind: 'bond', who: 'warden', as: 'foe' }],
        },
        failureOutcome: {
          resolution:
            '"I\'m bored, I\'m not blind," she says, and whistles. An apprentice and a hound come running.',
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['wardens-apprentice', 'slayer-hound'] }],
        },
      },
      {
        id: 'lean-on-him',
        label: 'Hold out your hand and wait',
        hint: 'Gold and a grudge. Fail and you lose HP.',
        skillCheck: { skill: 'intimidation', dc: 13 },
        outcome: {
          resolution:
            'She holds out longer than most. Then she drops the key in your palm and goes to look at a wall.',
          effects: [{ kind: 'gold_delta', amount: 90 }, { kind: 'bond', who: 'warden', as: 'foe' }],
        },
        failureOutcome: {
          resolution:
            'She breaks your nose with the key.',
          effects: [{ kind: 'hp_delta', amount: -8 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'forgotten-offering-table',
    eventType: 'ruin',
    title: 'A Forgotten God',
    flavor:
      "Behind a fallen door there's a small altar with a copper figure, a bowl and dead flowers. The dust is thick enough to write in. Somebody has: STILL HERE.",
    minChapter: 3,
    maxChapter: 3,
    choices: [
      {
        id: 'honour-the-god',
        label: 'Work out which god it is',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'religion', dc: 13 },
        outcome: {
          resolution:
            "It's Hermes, who looks after travellers. You say his name and the flowers stand up.",
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'You say the wrong name. The bowl flies off the altar and hits you.',
          effects: [{ kind: 'hp_delta', amount: -4 }],
        },
      },
      {
        id: 'read-the-weave',
        label: "Draw out the magic that's left",
        hint: '+1 to hit for this run and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'arcana', dc: 13 },
        outcome: {
          resolution:
            "There's a little left at the bottom, like soup. It goes straight to your hands.",
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'temp_hp', amount: 8 }],
        },
        failureOutcome: {
          resolution:
            'There was a lot left. It goes out through you.',
          effects: [{ kind: 'hp_delta', amount: -6 }],
        },
      },
      {
        id: 'pocket-the-trinkets',
        label: 'Take it all without a sound',
        hint: 'Gold. Fail and you fight 1 enemy.',
        skillCheck: { skill: 'stealth', dc: 13 },
        outcome: {
          resolution:
            'You lift every piece and smooth the dust back over. Under STILL HERE you write SORRY.',
          effects: [{ kind: 'gold_delta', amount: 45 }],
        },
        failureOutcome: {
          resolution:
            'The bowl rings like a dinner bell, and a hound comes.',
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['slayer-hound'] }],
        },
      },
      {
        id: 'take-the-offerings',
        label: 'Grab the copper figure and go',
        hint: 'Gold.',
        outcome: {
          resolution:
            "You trip over a step on the way out. It wasn't there on the way in.",
          effects: [{ kind: 'gold_delta', amount: 20 }, { kind: 'hp_delta', amount: -4 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'drow-priestess-test',
    eventType: 'shrine',
    title: "The Priestess's Toll",
    flavor:
      'A drow priestess in purple silk blocks the corridor. "Arachne takes blood or gold from everyone who passes," she says. There\'s a box for each behind her, neatly labelled.',
    minChapter: 4,
    maxChapter: 4,
    choices: [
      {
        id: 'cut',
        label: 'Pay in blood',
        hint: '+1 to hit for this run.',
        outcome: {
          resolution:
            'She fills a small bottle and writes your name on it. Arachne likes people who pay on time.',
          effects: [{ kind: 'hp_delta', amount: -10 }, { kind: 'apply_attack_bonus_run', amount: 1 }],
        },
      },
      {
        id: 'pay',
        label: 'Pay in gold',
        hint: 'A blessing.',
        requiresGold: 60,
        outcome: {
          resolution:
            'She counts it twice and ties a red thread around your wrist. The spiders step aside for you after that.',
          effects: [{ kind: 'gold_delta', amount: -60 }, { kind: 'grant_blessing', random: true }],
        },
      },
      {
        id: 'flatter-the-spider',
        label: 'Praise the Spider Queen',
        hint: 'A blessing and a favour. Fail and you have to fight.',
        skillCheck: { skill: 'deception', dc: 14 },
        outcome: {
          resolution:
            'You say she has lovely eyes. All of them. The priestess writes it down.',
          effects: [{ kind: 'grant_blessing', random: true }, { kind: 'bond', who: 'priestess', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            "You say she has lovely hands. There's a long silence, and then a guard.",
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['drow-warrior'] }],
        },
      },
      {
        id: 'refuse-spider',
        label: 'Refuse to pay',
        hint: 'Gold and a fight against 2 enemies.',
        outcome: {
          resolution:
            '"Good, I was bored," she says, and throws you a purse. "That\'s for their funeral." Two guards draw their weapons.',
          effects: [
            { kind: 'gold_delta', amount: 50 },
            { kind: 'spawn_ambush', monsterDefIds: ['drow-warrior', 'drow-crossbowman'] },
          ],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'eilistraee-shrine',
    eventType: 'shrine',
    title: 'The Hidden Moon',
    flavor:
      "There's a candle in a crack in the rock, and next to it a silver woman the size of your thumb. Somebody down here still prays to Selene. They could be killed for it.",
    minChapter: 4,
    maxChapter: 4,
    choices: [
      {
        id: 'leave-coin',
        label: 'Leave gold for more candles',
        hint: 'A blessing from Selene.',
        requiresGold: 30,
        outcome: {
          resolution:
            'You leave enough for a month. From somewhere in the rock, a child says thank you.',
          effects: [
            { kind: 'gold_delta', amount: -30 },
            { kind: 'grant_blessing_id', ids: ['selunes-veil', 'selunes-beacon'] },
          ],
        },
      },
      {
        id: 'observe-the-rite',
        label: 'Whisper the moon prayer',
        hint: 'A blessing from Selene and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'religion', dc: 14 },
        outcome: {
          resolution:
            'You know the first half. A voice in the dark finishes it with you.',
          effects: [
            { kind: 'grant_blessing_id', ids: ['selunes-veil', 'selunes-beacon'] },
            { kind: 'temp_hp', amount: 10 },
          ],
        },
        failureOutcome: {
          resolution:
            'You get it wrong, and someone in the dark takes you for a spy. They have a good arm and a lot of rocks.',
          effects: [{ kind: 'hp_delta', amount: -5 }],
        },
      },
      {
        id: 'take-the-silver',
        label: 'Take the silver figure',
        hint: 'Gold.',
        outcome: {
          resolution:
            "It's so cold that it burns your palm. Behind you the candle goes out.",
          effects: [{ kind: 'gold_delta', amount: 30 }, { kind: 'hp_delta', amount: -5 }],
        },
      },
      {
        id: 'pass-by',
        label: 'Hide it better',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'You stack a few stones in front of the light. The next patrol walks right past it, and past you.',
          effects: [{ kind: 'temp_hp', amount: 5 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'pilgrim-turned-back',
    eventType: 'stranger',
    title: 'The Pilgrim on the Stair',
    flavor:
      'A pilgrim sits on a white step, sorting his luggage. "I got to the top," he says. "The god said my name and I woke up down here. That\'s eleven times now."',
    minChapter: 5,
    maxChapter: 5,
    choices: [
      {
        id: 'hear-the-climb',
        label: 'Ask him what goes wrong at the top',
        hint: 'Healing and a favour. Fail and you lose HP.',
        skillCheck: { skill: 'insight', dc: 14 },
        outcome: {
          resolution:
            'Nobody ever asked him that. He talks, and shares his bread. "I\'ll be passing again tomorrow," he says. "I always am."',
          effects: [{ kind: 'hp_delta', amount: 8 }, { kind: 'bond', who: 'pilgrim', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            "He tells you about all eleven. The light moves while he talks, and you don't notice that you're burning.",
          effects: [{ kind: 'hp_delta', amount: -9 }],
        },
      },
      {
        id: 'take-the-castoffs',
        label: 'Take what he leaves behind',
        hint: 'Gold.',
        outcome: {
          resolution:
            '"Go ahead, it always comes back with me," he says. The coins are still hot from the top.',
          effects: [{ kind: 'gold_delta', amount: 60 }, { kind: 'hp_delta', amount: -8 }],
        },
      },
      {
        id: 'name-the-god',
        label: 'Curse the god who sends him back',
        hint: 'A blessing. Fail and you fight 1 enemy.',
        skillCheck: { skill: 'religion', dc: 14 },
        outcome: {
          resolution:
            'You call Aurelach a thief, with the right words and in the right order. The pilgrim laughs for the first time in eleven lives.',
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'Aurelach hears you. Something white gets up from the stair above and starts walking down.',
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['reborn-husk'] }],
        },
      },
      {
        id: 'climb-past',
        label: 'Keep climbing',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"See you tomorrow," he says.',
          effects: [{ kind: 'temp_hp', amount: 6 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'choir-of-first-light',
    eventType: 'omen',
    title: 'The Choir of First Light',
    flavor:
      "Stone angels line the gallery, all singing the same note. When you walk in, they turn to look at you. They're one voice short.",
    minChapter: 5,
    maxChapter: 5,
    choices: [
      {
        id: 'hold-the-tune',
        label: 'Mouth the words',
        hint: '+1 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'deception', dc: 14 },
        outcome: {
          resolution:
            "You don't make a sound and nobody notices. That's how most choirs work. You leave with the beat in your arms.",
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }],
        },
        failureOutcome: {
          resolution:
            'The angel next to you stops and listens. Then they all stop, and the silence knocks you down.',
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'study-the-throats',
        label: 'Find out what makes them sing',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'arcana', dc: 14 },
        outcome: {
          resolution:
            "There's a piece of the first morning in every throat. You take a small one, and that angel looks relieved.",
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            "You touch the light. For a while you can't see anything else.",
          effects: [{ kind: 'hp_delta', amount: -9 }],
        },
      },
      {
        id: 'walk-the-gallery',
        label: 'Cover your ears and walk',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            "You come out humming it anyway. You'll hum it for days.",
          effects: [{ kind: 'temp_hp', amount: 6 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'loose-thread-on-the-loom',
    eventType: 'omen',
    title: 'Your Thread on the Loom',
    flavor:
      "The walls here are woven out of people's lives. You find your own thread near the floor. It's short, and it's been knotted back together a lot.",
    minChapter: 6,
    maxChapter: 6,
    choices: [
      {
        id: 'tie-it-off',
        label: 'Tie a better knot',
        hint: '+1 to hit for this run and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'sleight-of-hand', dc: 15 },
        outcome: {
          resolution:
            'You tie it the way sailors do. The Loom pulls on it twice and gives up.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'temp_hp', amount: 16 }],
        },
        failureOutcome: {
          resolution:
            "You tie it to somebody else's. You both feel it, wherever they are.",
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'pull-the-thread',
        label: 'Pull on it',
        hint: 'A blessing and gold. Fail and you fight 2 enemies.',
        successChance: 0.5,
        outcome: {
          resolution:
            "Someone's savings come loose, and then someone's luck. The Loom starts a new row to cover the hole.",
          effects: [{ kind: 'gold_delta', amount: 65 }, { kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'Two weavers come out of the wall to see who did that.',
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['loom-apostle', 'threadbare-penitent'] }],
        },
      },
      {
        id: 'read-the-pattern',
        label: 'Follow it to see where it goes',
        hint: '+1 to hit for this run and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'investigation', dc: 15 },
        outcome: {
          resolution:
            'It goes under a door, around a fight and up some stairs. Now you know about the fight.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'temp_hp', amount: 10 }],
        },
        failureOutcome: {
          resolution:
            'You follow it with your finger for an hour. Then it goes through your finger.',
          effects: [{ kind: 'hp_delta', amount: -8 }],
        },
      },
      {
        id: 'leave-it-loose',
        label: 'Tuck it back in',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'You tuck it in so nobody trips on it. The knots hold, for now.',
          effects: [{ kind: 'temp_hp', amount: 7 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'the-unwound-soul',
    eventType: 'ruin',
    title: 'Someone Coming Undone',
    flavor:
      'Somebody is standing in the corridor, coming apart into threads. They look at you politely. "Sorry to bother you," they say. "Do you know who I was?"',
    minChapter: 6,
    maxChapter: 7,
    choices: [
      {
        id: 'speak-to-it',
        label: 'Make up a nice life for them',
        hint: 'Temporary HP and a favour. Fail and you lose HP.',
        skillCheck: { skill: 'persuasion', dc: 14 },
        outcome: {
          resolution:
            'You give them a bakery and a bad-tempered cat. They smile. "Come by," they say. "I\'ll save you a loaf."',
          effects: [{ kind: 'temp_hp', amount: 12 }, { kind: 'bond', who: 'unwound', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            "They don't believe you. They hold on to your arm while they think, and it goes numb to the shoulder.",
          effects: [{ kind: 'hp_delta', amount: -9 }],
        },
      },
      {
        id: 'gather-the-drift',
        label: "Catch what's falling off them",
        hint: '+2 to hit for this run, and a grudge. Fail and you lose HP.',
        skillCheck: { skill: 'arcana', dc: 15 },
        outcome: {
          resolution:
            "You catch a lifetime of sword lessons in both hands. They don't seem to miss it.",
          effects: [{ kind: 'apply_attack_bonus_run', amount: 2 }, { kind: 'bond', who: 'unwound', as: 'foe' }],
        },
        failureOutcome: {
          resolution:
            'You catch the last day of it.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'let-it-drift',
        label: "Tell them you don't know",
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"That\'s all right," they say. They tidy your collar before they go.',
          effects: [{ kind: 'temp_hp', amount: 7 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'page-that-will-not-drown',
    eventType: 'lore',
    title: 'The Dry Page',
    flavor:
      'The library is flooded up to your chest. One page is still dry, still floating and still being written. Whoever is writing it is under the water.',
    minChapter: 7,
    maxChapter: 7,
    choices: [
      {
        id: 'read-before-touch',
        label: 'Read it without touching it',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'arcana', dc: 14 },
        outcome: {
          resolution:
            'The last line drowns whoever reads it, so you skip it. The rest is a blessing, in lovely handwriting.',
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            "You read it to the end. You shouldn't have read it to the end.",
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'name-the-author',
        label: "Work out who's writing it",
        hint: 'Gold and a favour. Fail and you lose HP.',
        skillCheck: { skill: 'insight', dc: 14 },
        outcome: {
          resolution:
            "It's the archivist, and she's still worried about the wages. She writes down where she hid them, and you promise to pay everyone.",
          effects: [{ kind: 'gold_delta', amount: 45 }, { kind: 'bond', who: 'archivist', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            'You lean in to see the handwriting. A hand comes up and holds your head under.',
          effects: [{ kind: 'hp_delta', amount: -8 }],
        },
      },
      {
        id: 'snatch-it',
        label: 'Grab it and run',
        hint: 'Gold and a fight against 2 enemies.',
        outcome: {
          resolution:
            "It's worth a fortune upstairs. Two drowned librarians get up to discuss the late fee.",
          effects: [
            { kind: 'gold_delta', amount: 100 },
            { kind: 'spawn_ambush', monsterDefIds: ['drowned-acolyte', 'drowned-mnemonic'] },
          ],
        },
      },
      {
        id: 'leave-it-floating',
        label: 'Let it float past',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            "It's still being written when you reach the stairs. The last thing you see is your name, spelled wrong.",
          effects: [{ kind: 'temp_hp', amount: 7 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'flooded-reliquary-dive',
    eventType: 'treasure',
    title: 'Gold Under Black Water',
    flavor:
      "There's a gold box at the bottom of the flooded hall. You can see it clearly. You can also see the last person who tried.",
    minChapter: 7,
    maxChapter: 7,
    choices: [
      {
        id: 'dive-clean',
        label: 'Dive for it',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'athletics', dc: 14 },
        outcome: {
          resolution:
            'Three strokes down and one very long one up. You nod to the last person on the way past.',
          effects: [{ kind: 'gold_delta', amount: 110 }],
        },
        failureOutcome: {
          resolution:
            'You run out of air before you run out of water.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'read-the-current',
        label: 'Watch the current first',
        hint: 'Gold and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'survival', dc: 14 },
        outcome: {
          resolution:
            'The water turns in a slow circle. You step in, and it carries you to the box and back again.',
          effects: [{ kind: 'gold_delta', amount: 95 }, { kind: 'temp_hp', amount: 10 }],
        },
        failureOutcome: {
          resolution:
            'The water looks still. It drags you under twice before you find the stairs.',
          effects: [{ kind: 'hp_delta', amount: -10 }],
        },
      },
      {
        id: 'leave-it-sunk',
        label: 'Leave it down there',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'The last person seems to agree.',
          effects: [{ kind: 'temp_hp', amount: 7 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'soldier-in-the-ash',
    eventType: 'stranger',
    title: "The Guard Who Won't Go Home",
    flavor:
      'A burnt soldier is standing guard in the falling ash. There\'s nothing left to guard. "Password," he says.',
    minChapter: 8,
    maxChapter: 8,
    choices: [
      {
        id: 'give-the-order',
        label: 'Order him to stand down',
        hint: '+1 to hit for this run and gold. Fail and you fight 2 enemies.',
        skillCheck: { skill: 'intimidation', dc: 15 },
        outcome: {
          resolution:
            '"At ease," you say, and he cries with relief. He shows you his best thrust, hands you his pay and lies down.',
          effects: [{ kind: 'gold_delta', amount: 60 }, { kind: 'apply_attack_bonus_run', amount: 1 }],
        },
        failureOutcome: {
          resolution:
            '"The captain never says it like that." He whistles for the others.',
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['ember-conscript', 'gravesmoke-revenant'] }],
        },
      },
      {
        id: 'tend-the-burns',
        label: 'Treat his burns',
        hint: 'Gold and a favour. Fail and you lose HP.',
        skillCheck: { skill: 'medicine', dc: 14 },
        outcome: {
          resolution:
            "He can't feel them anymore, but he likes the company. He shows you where the unit buried its supplies.",
          effects: [{ kind: 'gold_delta', amount: 30 }, { kind: 'bond', who: 'sentry', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            "You find the one burn that still hurts. He's very strong for a dead man.",
          effects: [{ kind: 'hp_delta', amount: -9 }],
        },
      },
      {
        id: 'take-the-kit',
        label: 'Take his pack',
        hint: 'Gold and a grudge.',
        outcome: {
          resolution:
            "He lets you take it. Then he remembers he's a guard.",
          effects: [{ kind: 'gold_delta', amount: 75 }, { kind: 'hp_delta', amount: -9 }, { kind: 'bond', who: 'sentry', as: 'foe' }],
        },
      },
      {
        id: 'march-past',
        label: 'Walk past him',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"Correct," he says. You hadn\'t said anything.',
          effects: [{ kind: 'temp_hp', amount: 8 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'altar-under-ash',
    eventType: 'shrine',
    title: 'The Altar Under the Ash',
    flavor:
      "A war altar stands waist-deep in ash, and the god's name has burned off the stone. The offering bowl is full of old uniform buttons.",
    minChapter: 8,
    maxChapter: 8,
    choices: [
      {
        id: 'clear-the-bowl',
        label: "Guess the god's name",
        hint: '+2 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'religion', dc: 15 },
        outcome: {
          resolution:
            '"Ares," you say, because it\'s usually Ares. It\'s Ares.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 2 }],
        },
        failureOutcome: {
          resolution:
            '"Ares," you say, because it\'s usually Ares. The ash goes down your throat.',
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'sift-the-ash',
        label: 'Dig through the ash',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'perception', dc: 14 },
        outcome: {
          resolution:
            'Some of the buttons are silver. The officers prayed here too, when it got bad.',
          effects: [{ kind: 'gold_delta', amount: 75 }],
        },
        failureOutcome: {
          resolution:
            'One coal was still lit, and you find it.',
          effects: [{ kind: 'hp_delta', amount: -10 }],
        },
      },
      {
        id: 'kneel',
        label: 'Kneel for a minute',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            "Nobody answers. Your knees crack, and it's the loudest thing for miles.",
          effects: [{ kind: 'temp_hp', amount: 8 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'face-that-is-not-yours',
    eventType: 'omen',
    title: "A Face That Isn't Yours",
    flavor:
      'Your reflection in the gilt mirror has your clothes, your wounds and somebody else\'s face. "There you are," it says. "You\'re late for dinner."',
    minChapter: 9,
    maxChapter: 9,
    choices: [
      {
        id: 'name-the-lie',
        label: 'Tell it which of you is real',
        hint: '+1 to hit for this run and a blessing. Fail and you lose HP.',
        skillCheck: { skill: 'insight', dc: 16 },
        outcome: {
          resolution:
            '"Me," you say, and it can\'t think of an answer. The glass cracks and gives back everything it took.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            '"Me," you say, one second after it does.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'lie-better',
        label: 'Say you came as somebody grander',
        hint: 'Gold and temporary HP. Fail and you fight 2 enemies.',
        skillCheck: { skill: 'deception', dc: 15 },
        outcome: {
          resolution:
            "Tonight you're royalty, from Somewhere. You eat very well, and nobody counts the spoons after you leave.",
          effects: [{ kind: 'gold_delta', amount: 100 }, { kind: 'temp_hp', amount: 12 }],
        },
        failureOutcome: {
          resolution:
            "Tonight you're royalty, from Somewhere. The King of Somewhere is already at the table.",
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['veilsworn-courtier', 'mask-chamberlain'] }],
        },
      },
      {
        id: 'shatter-the-glass',
        label: 'Smash it and keep the frame',
        hint: 'Gold.',
        outcome: {
          resolution:
            "Seven years of bad luck, a cut hand and a gilt frame. You've had worse deals.",
          effects: [{ kind: 'gold_delta', amount: 35 }, { kind: 'hp_delta', amount: -6 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'masked-hosts-invitation',
    eventType: 'bargain',
    title: 'Dinner with the Masked Court',
    flavor:
      'A man in a gold mask bows and pulls out a chair for you. "Dinner costs one memory," he says. "Most guests give us their wedding."',
    minChapter: 9,
    maxChapter: 9,
    choices: [
      {
        id: 'haggle-the-price',
        label: 'Argue about the price',
        hint: 'Gold and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'persuasion', dc: 15 },
        outcome: {
          resolution:
            '"I\'ve died a lot," you say. "That\'s dinner and a show." He\'s so pleased that he pays you.',
          effects: [{ kind: 'temp_hp', amount: 16 }, { kind: 'gold_delta', amount: 50 }],
        },
        failureOutcome: {
          resolution:
            '"You argue very well," he says. "I\'ll take that." It hurts coming out.',
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'pay-a-memory',
        label: 'Give him one of your deaths',
        hint: 'Gold and a favour.',
        outcome: {
          resolution:
            'You give him the one with the goblins, and it hurts as much as the first time. He eats it with a small fork and leaves you a tip.',
          effects: [{ kind: 'hp_delta', amount: -8 }, { kind: 'gold_delta', amount: 45 }, { kind: 'bond', who: 'host', as: 'friend' }],
        },
      },
      {
        id: 'unmask-it',
        label: 'Look behind the mask',
        hint: '+1 to hit for this run, gold and a grudge. Fail and you lose HP.',
        skillCheck: { skill: 'perception', dc: 15 },
        outcome: {
          resolution:
            "There's nobody in there. After that the whole court looks slow and full of holes.",
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'gold_delta', amount: 30 }, { kind: 'bond', who: 'host', as: 'foe' }],
        },
        failureOutcome: {
          resolution:
            "It's your face, and it screams first.",
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'decline-the-seat',
        label: "Say you've already eaten",
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"So has everyone," he says. All the chairs are empty.',
          effects: [{ kind: 'temp_hp', amount: 8 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'burning-bough',
    eventType: 'ruin',
    title: 'A Branch of the Burning Tree',
    flavor:
      "A branch of the Tree of Life has fallen across the stairs. It's burning slowly, and a line of ants is carrying the eggs out.",
    minChapter: 10,
    maxChapter: 10,
    choices: [
      {
        id: 'tend-the-tree',
        label: 'Splint the branch',
        hint: 'A blessing and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'medicine', dc: 15 },
        outcome: {
          resolution:
            'You bind it with your sleeve and the fire goes out. The Tree drops one green leaf on your head.',
          effects: [{ kind: 'grant_blessing', random: true }, { kind: 'temp_hp', amount: 12 }],
        },
        failureOutcome: {
          resolution:
            'The fire climbs into your other sleeve. The ants had the right idea.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'gather-the-sap',
        label: 'Catch the golden sap',
        hint: 'Gold and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'sleight-of-hand', dc: 14 },
        outcome: {
          resolution:
            'You fill a flask before it turns black, and lick your fingers. Alchemists pay for this by the drop.',
          effects: [{ kind: 'gold_delta', amount: 100 }, { kind: 'temp_hp', amount: 8 }],
        },
        failureOutcome: {
          resolution:
            'It had already turned. It goes through the flask, the glove and some of the hand.',
          effects: [{ kind: 'hp_delta', amount: -10 }],
        },
      },
      {
        id: 'climb-the-bough',
        label: 'Climb over it',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'You go over on your hands and knees. The ants go under, and get there first.',
          effects: [{ kind: 'temp_hp', amount: 8 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'elf-at-the-last-stair',
    eventType: 'stranger',
    title: 'The Elf on the Last Stair',
    flavor:
      'An elf leans on a broken column with her sword drawn, watching her city burn. "If you\'re going up to the dragon," she says, "I know how it starts."',
    minChapter: 10,
    maxChapter: 10,
    choices: [
      {
        id: 'win-her-trust',
        label: "Promise her you'll finish it",
        hint: '+2 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'persuasion', dc: 16 },
        outcome: {
          resolution:
            '"It lifts its left wing before it breathes," she says. "Don\'t be there."',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 2 }],
        },
        failureOutcome: {
          resolution:
            '"The last one promised too." She tests your guard with the flat of her sword. You haven\'t got one.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'tend-her-wounds',
        label: 'Look at her wound',
        hint: 'A blessing and a favour. Fail and you lose HP.',
        skillCheck: { skill: 'medicine', dc: 15 },
        outcome: {
          resolution:
            '"It\'s nothing," she says. It\'s most of her side. When you finish she gives you her charm, because you didn\'t argue.',
          effects: [{ kind: 'grant_blessing', random: true }, { kind: 'bond', who: 'elf', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            "You touch it and she grabs your wrist. Something cracks, and it isn't hers.",
          effects: [{ kind: 'hp_delta', amount: -8 }],
        },
      },
      {
        id: 'sit-with-her',
        label: 'Sit down next to her',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'She points at a burning roof and tells you who lived there. Then she points at the next one.',
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'trial-of-pride',
    eventType: 'omen',
    title: 'The Trial of Pride',
    flavor:
      'There\'s a narrow bridge over the fire, and your double stands at the far end with its arms crossed. "Bow and you can cross," it says. It has Velnaris\'s voice.',
    minChapter: 11,
    maxChapter: 11,
    choices: [
      {
        id: 'refuse-to-bow',
        label: 'Cross with your head up',
        hint: '+1 to hit for this run and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'athletics', dc: 15 },
        outcome: {
          resolution:
            'Every step weighs more than the last. You get there anyway, and your double has to move.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'temp_hp', amount: 20 }],
        },
        failureOutcome: {
          resolution:
            "You look magnificent, and you don't look down.",
          effects: [{ kind: 'hp_delta', amount: -18 }],
        },
      },
      {
        id: 'see-the-trick',
        label: 'Tell your double to bow first',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'insight', dc: 15 },
        outcome: {
          resolution:
            "It can't, because you wouldn't. You stare at each other until it gives up and goes out like a candle.",
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'It bows beautifully, and kicks your legs out on the way up.',
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'bow-and-cross',
        label: 'Bow',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'It costs nothing and nobody saw. Velnaris will bring it up later.',
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'trial-of-greed',
    eventType: 'bargain',
    title: 'The Trial of Greed',
    flavor:
      "A vault full of gold, with a small sign: TAKE ALL YOU CAN CARRY. By the door there's a heap of people who did.",
    minChapter: 11,
    maxChapter: 11,
    choices: [
      {
        id: 'take-only-what-you-need',
        label: 'Work out how much is safe',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'investigation', dc: 14 },
        outcome: {
          resolution:
            'Everyone in the heap has two full pockets. You fill one.',
          effects: [{ kind: 'gold_delta', amount: 120 }],
        },
        failureOutcome: {
          resolution:
            'You get the sum right and forget to count your boots. The door shuts on you.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'leave-the-vault',
        label: 'Take nothing',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'The door opens for you. It seems a bit hurt.',
          effects: [{ kind: 'temp_hp', amount: 12 }],
        },
      },
      {
        id: 'grab-everything',
        label: 'Take all you can carry',
        hint: 'Gold and a fight against 2 enemies.',
        outcome: {
          resolution:
            'You make it three steps. Then two of the piles of gold stand up.',
          effects: [
            { kind: 'gold_delta', amount: 120 },
            { kind: 'spawn_ambush', monsterDefIds: ['hoarding-fiend-of-greed', 'spined-abishai'] },
          ],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'breach-in-the-wall',
    eventType: 'ruin',
    title: 'A Hole in the City Wall',
    flavor:
      'A giant\'s boulder has gone through the wall of Karthen. Two soldiers are trying to plug the hole with furniture. "Help or move," says the one holding a wardrobe.',
    minChapter: 12,
    maxChapter: 12,
    choices: [
      {
        id: 'shore-the-breach',
        label: 'Lift the boulder into the hole',
        hint: '+1 to hit for this run and gold. Fail and you lose HP.',
        skillCheck: { skill: 'athletics', dc: 15 },
        outcome: {
          resolution:
            "It fits better than the wardrobe did. They pay you, and ask what you're doing tomorrow.",
          effects: [{ kind: 'gold_delta', amount: 70 }, { kind: 'apply_attack_bonus_run', amount: 1 }],
        },
        failureOutcome: {
          resolution:
            "You lift it. Then you're under it.",
          effects: [{ kind: 'hp_delta', amount: -16 }],
        },
      },
      {
        id: 'read-the-siege',
        label: 'Study the giants through the hole',
        hint: '+2 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'investigation', dc: 16 },
        outcome: {
          resolution:
            'They always drop the left shoulder before a big swing. You watch ten of them do it.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 2 }],
        },
        failureOutcome: {
          resolution:
            'One of them is studying you back, and he has another boulder.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'loot-the-fallen',
        label: 'Search the dead',
        hint: 'Gold.',
        outcome: {
          resolution:
            "You find a captain's purse. Then the rest of the wall finds you.",
          effects: [{ kind: 'gold_delta', amount: 60 }, { kind: 'hp_delta', amount: -10 }],
        },
      },
      {
        id: 'get-clear',
        label: 'Move',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"Thank you," says the one with the wardrobe, and he means it.',
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'marauders-bargain',
    eventType: 'stranger',
    title: "The Deserter's Sack",
    flavor:
      'A deserter waits in a doorway with a stolen axe and a sack of loot. "The city\'s lost," he says. "Want to buy a candlestick?"',
    minChapter: 12,
    maxChapter: 12,
    choices: [
      {
        id: 'haggle-the-sack',
        label: 'Talk him into sharing',
        hint: 'Gold and a grudge. Fail and you have to fight 2 enemies.',
        skillCheck: { skill: 'persuasion', dc: 15 },
        outcome: {
          resolution:
            '"You can\'t run with all that," you say. He looks at the sack, then at the giants, and gives you the heavy half.',
          effects: [{ kind: 'gold_delta', amount: 130 }, { kind: 'bond', who: 'deserter', as: 'foe' }],
        },
        failureOutcome: {
          resolution:
            '"I wasn\'t going to run," he says. Behind him, the owner of the axe stands up.',
          effects: [
            { kind: 'spawn_ambush', monsterDefIds: ['saradush-marauder', 'half-giant-siegebreaker'] },
          ],
        },
      },
      {
        id: 'read-the-deserter',
        label: "Check that it isn't a trap",
        hint: 'Gold and a favour. Fail and you lose HP.',
        skillCheck: { skill: 'insight', dc: 14 },
        outcome: {
          resolution:
            'His hands are shaking. He only wants to go home. He lets you have the candlesticks for the price of a bowl of soup.',
          effects: [{ kind: 'gold_delta', amount: 40 }, { kind: 'bond', who: 'deserter', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            "It isn't a trap. It's his sister, behind you, with a shovel.",
          effects: [{ kind: 'hp_delta', amount: -10 }],
        },
      },
      {
        id: 'move-along',
        label: 'Wish him luck',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"You need it more, you\'re going in," he says, and wishes you some back.',
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'bhaalspawn-shrine',
    eventType: 'shrine',
    title: 'The Family Altar',
    flavor:
      "Somebody has built an altar out of bones. You don't know how you know, but these are your brothers and sisters.",
    minChapter: 13,
    maxChapter: 14,
    choices: [
      {
        id: 'master-the-taint',
        label: 'Ask them for their strength',
        hint: '+2 to hit for this run and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'religion', dc: 16 },
        outcome: {
          resolution:
            'Nobody ever asked them for anything. There are hundreds of them, and every one says yes.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 2 }, { kind: 'temp_hp', amount: 14 }],
        },
        failureOutcome: {
          resolution:
            'They all answer at once.',
          effects: [{ kind: 'hp_delta', amount: -18 }],
        },
      },
      {
        id: 'read-the-essence',
        label: 'Read the names on the bones',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'perception', dc: 15 },
        outcome: {
          resolution:
            'You read every name. The last bone is blank, and somebody has polished it. You leave it blank.',
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'You read every name. The last one is yours.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'break-the-altar',
        label: 'Take it apart and bury them',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            'It takes all night. Nothing bothers you the whole time.',
          effects: [{ kind: 'temp_hp', amount: 12 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'dragons-hoard-toll',
    eventType: 'bargain',
    title: "The Dragon's Toll",
    flavor:
      'A half-dragon stands on a hill of gold behind a very small desk. "Toll," he says. "Gold, or whatever you\'ve got inside you. I give receipts."',
    minChapter: 13,
    maxChapter: 13,
    choices: [
      {
        id: 'riddle-the-dragon',
        label: 'Say his master already charged you',
        hint: '+1 to hit for this run and temporary HP. Fail and you fight 2 enemies.',
        skillCheck: { skill: 'deception', dc: 15 },
        outcome: {
          resolution:
            'He checks his book, and he\'s clearly terrified of it. "Go, go," he says, and shows you the quick way up.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'temp_hp', amount: 10 }],
        },
        failureOutcome: {
          resolution:
            'He checks his book for a long time. Then he asks the drake to check it too.',
          effects: [{ kind: 'spawn_ambush', monsterDefIds: ['half-dragon-reaver', 'stormscale-drake'] }],
        },
      },
      {
        id: 'pay-the-toll',
        label: 'Pay the toll',
        hint: 'A blessing.',
        requiresGold: 100,
        outcome: {
          resolution:
            'He stamps your receipt. His master is half a god, so it counts as a holy relic.',
          effects: [{ kind: 'gold_delta', amount: -100 }, { kind: 'grant_blessing', random: true }],
        },
      },
      {
        id: 'spot-the-hoard',
        label: 'Look for a sack he forgot',
        hint: 'Gold and a grudge. Fail and you lose HP.',
        skillCheck: { skill: 'perception', dc: 15 },
        outcome: {
          resolution:
            'One has a hole in it, and the hole is on your side of the desk. You talk about the weather until your boots are full.',
          effects: [{ kind: 'gold_delta', amount: 120 }, { kind: 'bond', who: 'toll', as: 'foe' }],
        },
        failureOutcome: {
          resolution:
            "He hadn't forgotten any. His tail comes around the desk before he does.",
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'throne-that-waits',
    eventType: 'omen',
    title: 'A Throne in Your Size',
    flavor:
      "The throne of the Slain God stands in the middle of nothing. It's exactly your size. Somebody has put a cushion on it.",
    minChapter: 14,
    maxChapter: 14,
    choices: [
      {
        id: 'refuse-the-throne',
        label: 'Look at it and say no',
        hint: '+2 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'insight', dc: 16 },
        outcome: {
          resolution:
            "You want it badly, and you say no out loud. It's the strongest you've ever felt.",
          effects: [{ kind: 'apply_attack_bonus_run', amount: 2 }],
        },
        failureOutcome: {
          resolution:
            'You say no. Your legs have already taken three steps, and getting them back hurts.',
          effects: [{ kind: 'hp_delta', amount: -22 }],
        },
      },
      {
        id: 'commune-with-the-dead-god',
        label: 'Ask who sat here last',
        hint: 'A blessing and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'religion', dc: 16 },
        outcome: {
          resolution:
            "The throne shows you how he died: slowly, and from the front. That's good to know.",
          effects: [{ kind: 'grant_blessing', random: true }, { kind: 'temp_hp', amount: 25 }],
        },
        failureOutcome: {
          resolution:
            "He's still in it.",
          effects: [{ kind: 'hp_delta', amount: -18 }],
        },
      },
      {
        id: 'leave-the-throne-empty',
        label: 'Walk around it',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            "It's the only chair for a thousand miles and your feet hurt. You walk around it.",
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'voice-in-the-pocket-plane',
    eventType: 'stranger',
    title: 'The Angel at the Last Door',
    flavor:
      'An angel stands in front of the last door with a sword as tall as you. "Child of murder," she says kindly. "What will you do with what you are?"',
    minChapter: 14,
    maxChapter: 14,
    choices: [
      {
        id: 'answer-true',
        label: 'Tell her the truth',
        hint: 'A blessing and a favour. Fail and you lose HP.',
        skillCheck: { skill: 'persuasion', dc: 15 },
        outcome: {
          resolution:
            '"I don\'t know," you say. "But I know who\'s behind that door, and she goes first." She laughs, badly, and blesses you.',
          effects: [{ kind: 'grant_blessing', random: true }, { kind: 'bond', who: 'angel', as: 'friend' }],
        },
        failureOutcome: {
          resolution:
            'You start with a small lie, out of habit. The light gets very bright.',
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'read-the-light',
        label: 'Look past the light',
        hint: '+1 to hit for this run and temporary HP. Fail and you lose HP.',
        skillCheck: { skill: 'arcana', dc: 15 },
        outcome: {
          resolution:
            "Behind the light she's covered in cuts. She has already fought Maevra, and now you know where Maevra aims.",
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }, { kind: 'temp_hp', amount: 20 }],
        },
        failureOutcome: {
          resolution:
            "Behind the light there's more light.",
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'pass-in-silence',
        label: 'Walk past her',
        hint: 'A little temporary HP.',
        outcome: {
          resolution:
            '"That\'s an answer too," she says, and holds the door for you.',
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'captains-new-crew',
    eventType: 'stranger',
    title: 'The Captain\'s New Crew',
    flavor:
      'The bandit captain has a new crew: two cousins and a goat. "This is the one who bled for me," he tells them. The goat nods.',
    minChapter: 2,
    maxChapter: 4,
    sequelTo: { who: 'captain', as: 'friend' },
    choices: [
      {
        id: 'rob-a-cart',
        label: 'Rob a cart with them',
        hint: 'Gold, and dearer merchants.',
        outcome: {
          resolution:
            'The cart is full of merchants. You didn\'t check. They empty their pockets and learn your face by heart.',
          effects: [{ kind: 'gold_delta', amount: 50 }, { kind: 'shop_prices', percent: 25 }],
        },
      },
      {
        id: 'hire-him-again',
        label: 'Pay him for another round',
        hint: 'A favour.',
        requiresGold: 20,
        outcome: {
          resolution:
            '"For you, half price," he says. You didn\'t know there was a price.',
          effects: [{ kind: 'gold_delta', amount: -20 }, { kind: 'bond', who: 'captain', as: 'friend' }],
        },
      },
      {
        id: 'drill-the-cousins',
        label: 'Teach the cousins to hold a sword',
        hint: '+1 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'athletics', dc: 13 },
        outcome: {
          resolution:
            'You explain it six times. By the sixth you finally understand it yourself.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }],
        },
        failureOutcome: {
          resolution:
            'The cousins drop their swords. The goat doesn\'t need one.',
          effects: [{ kind: 'hp_delta', amount: -6 }],
        },
      },
      {
        id: 'share-the-stew',
        label: 'Sit down and eat',
        hint: 'Healing.',
        outcome: {
          resolution:
            'It\'s a very good stew. You count the goats again, just in case. Still one.',
          effects: [{ kind: 'hp_delta', amount: 9 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'wanted-poster',
    eventType: 'omen',
    title: 'Wanted: You',
    flavor:
      'There\'s a poster with your face on it. The nose is wrong and the reward is insulting. Two people are looking at the poster, and then at you.',
    minChapter: 2,
    maxChapter: 9,
    sequelTo: { as: 'foe' },
    choices: [
      {
        id: 'sign-it',
        label: 'Sign it',
        hint: '+1 to hit for this run.',
        outcome: {
          resolution:
            'A crowd gathers. Somebody asks for a drawing, and somebody throws a brick. You\'ve never felt so sharp.',
          effects: [{ kind: 'hp_delta', amount: -7 }, { kind: 'apply_attack_bonus_run', amount: 1 }],
        },
      },
      {
        id: 'split-the-reward',
        label: 'Turn yourself in and split the reward',
        hint: 'Gold. Fail and you lose HP.',
        skillCheck: { skill: 'deception', dc: 13 },
        outcome: {
          resolution:
            'Your new friend collects the money, and you leave by the window. It works twice before lunch.',
          effects: [{ kind: 'gold_delta', amount: 45 }],
        },
        failureOutcome: {
          resolution:
            'He collects the money. The window has bars.',
          effects: [{ kind: 'hp_delta', amount: -7 }],
        },
      },
      {
        id: 'change-the-name',
        label: 'Pay the painter to change the name',
        hint: 'Cheaper merchants.',
        requiresGold: 15,
        outcome: {
          resolution:
            'Now it says you\'re a visiting prince. The nose stays wrong, but the merchants start to bow.',
          effects: [{ kind: 'gold_delta', amount: -15 }, { kind: 'shop_prices', percent: -20 }],
        },
      },
      {
        id: 'tear-it-down',
        label: 'Tear it down',
        hint: 'Temporary HP.',
        outcome: {
          resolution:
            'There\'s another one underneath. In that one the nose is right.',
          effects: [{ kind: 'temp_hp', amount: 8 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'prisoner-at-large',
    eventType: 'stranger',
    title: 'The Man Without a Cell',
    flavor:
      'The prisoner you let out is sitting in the road with a new purse. "This one sings," he says. "I\'d like you to have it. I\'d like anybody to have it."',
    minChapter: 4,
    maxChapter: 6,
    sequelTo: { who: 'prisoner', as: 'friend' },
    choices: [
      {
        id: 'take-the-singer',
        label: 'Take the purse that sings',
        hint: 'Gold.',
        outcome: {
          resolution:
            'It\'s full of gold and it knows one song. You don\'t sleep, but you can pay for the inn.',
          effects: [{ kind: 'gold_delta', amount: 55 }, { kind: 'hp_delta', amount: -8 }],
        },
      },
      {
        id: 'sing-along',
        label: 'Sing with it',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'persuasion', dc: 14 },
        outcome: {
          resolution:
            'You take the low part. He cries, the purse cries, and something above you decides to be kind.',
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'You come in late. The purse has perfect pitch, and teeth.',
          effects: [{ kind: 'hp_delta', amount: -9 }],
        },
      },
      {
        id: 'walk-him-home',
        label: 'Walk him home',
        hint: 'An item.',
        outcome: {
          resolution:
            'It\'s a long way and it rains arrows. His mother gives you his father\'s things and doesn\'t ask about the cell.',
          effects: [{ kind: 'hp_delta', amount: -10 }, { kind: 'grant_item', item: { rarity: 'blue' } }],
        },
      },
      {
        id: 'leave-him-singing',
        label: 'Tell him to keep it',
        hint: 'Temporary HP.',
        outcome: {
          resolution:
            '"It said you\'d say that," he says. You hear them both for the next hour, and it isn\'t bad.',
          effects: [{ kind: 'temp_hp', amount: 10 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'bakery-at-the-end',
    eventType: 'stranger',
    title: 'A Bakery Down Here',
    flavor:
      'There\'s a bakery in the corridor. The soul you met behind the loom is wearing an apron. "You made it up, didn\'t you?" they ask. "I don\'t mind. What will it be?"',
    minChapter: 8,
    maxChapter: 10,
    sequelTo: { who: 'unwound', as: 'friend' },
    choices: [
      {
        id: 'bread',
        label: 'Bread',
        hint: 'Healing.',
        outcome: {
          resolution:
            'It\'s warm and it\'s real. You eat it standing up, very slowly.',
          effects: [{ kind: 'hp_delta', amount: 12 }],
        },
      },
      {
        id: 'the-odd-cake',
        label: 'The cake that\'s looking at you',
        hint: 'A new quirk in place of a bane.',
        outcome: {
          resolution:
            'You eat it before it can say anything. You feel like somebody else, and somebody else is feeling well.',
          effects: [{ kind: 'grant_quirk_reroll' }],
        },
      },
      {
        id: 'tell-the-truth',
        label: 'Tell them who they really were',
        hint: '+2 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'history', dc: 15 },
        outcome: {
          resolution:
            'A sword teacher, and a great one. They show you everything between two trays of rolls, and go back to the rolls.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 2 }],
        },
        failureOutcome: {
          resolution:
            'You guess wrong. They go very still, and the oven door swings open.',
          effects: [{ kind: 'hp_delta', amount: -13 }],
        },
      },
      {
        id: 'buy-the-shelf',
        label: 'Buy everything on the shelf',
        hint: 'A blessing.',
        requiresGold: 35,
        outcome: {
          resolution:
            'You\'re the first customer who ever paid. They write your name on the wall, and the wall glows a little.',
          effects: [{ kind: 'gold_delta', amount: -35 }, { kind: 'grant_blessing', random: true }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'guard-on-leave',
    eventType: 'stranger',
    title: 'The Guard on Leave',
    flavor:
      'The burnt soldier is sitting on a wall with his boots off. "First day off in forty years," he says. "What do people do?"',
    minChapter: 9,
    maxChapter: 11,
    sequelTo: { who: 'sentry', as: 'friend' },
    choices: [
      {
        id: 'buy-him-a-drink',
        label: 'They drink',
        hint: 'Healing.',
        requiresGold: 25,
        outcome: {
          resolution:
            'It runs straight through him and puts out a small fire. He asks for another. You both feel a lot better.',
          effects: [{ kind: 'gold_delta', amount: -25 }, { kind: 'hp_delta', amount: 18 }],
        },
      },
      {
        id: 'spar-for-fun',
        label: 'They fight for fun',
        hint: '+1 to hit for this run. Fail and you lose HP.',
        skillCheck: { skill: 'athletics', dc: 15 },
        outcome: {
          resolution:
            'He laughs for the first time since the war. It\'s a terrible sound. You learn his whole left side.',
          effects: [{ kind: 'apply_attack_bonus_run', amount: 1 }],
        },
        failureOutcome: {
          resolution:
            'He forgets the fun part.',
          effects: [{ kind: 'hp_delta', amount: -12 }],
        },
      },
      {
        id: 'give-him-a-post',
        label: 'They look after their friends',
        hint: 'A favour.',
        outcome: {
          resolution:
            'He puts his boots back on so fast that he treads on your hand. "Name and position," he says. "Yours, I mean."',
          effects: [{ kind: 'hp_delta', amount: -6 }, { kind: 'bond', who: 'sentry', as: 'friend' }],
        },
      },
      {
        id: 'let-him-sleep',
        label: 'They sleep in',
        hint: 'Temporary HP.',
        outcome: {
          resolution:
            'He\'s asleep before you finish saying it. You sit there for a while and guard the guard.',
          effects: [{ kind: 'temp_hp', amount: 12 }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'dessert-is-served',
    eventType: 'bargain',
    title: 'Dessert Is Served',
    flavor:
      'The man in the gold mask is waiting by the road with a small table and two spoons. "Your death was delicious," he says. "Everybody wants seconds."',
    minChapter: 10,
    maxChapter: 12,
    sequelTo: { who: 'host', as: 'friend' },
    choices: [
      {
        id: 'serve-a-better-one',
        label: 'Give him a better one',
        hint: 'Gold and a favour.',
        outcome: {
          resolution:
            'You give him the one with the stairs. He has to sit down. "The whole court will hear of this," he says.',
          effects: [{ kind: 'hp_delta', amount: -14 }, { kind: 'gold_delta', amount: 55 }, { kind: 'bond', who: 'host', as: 'friend' }],
        },
      },
      {
        id: 'tell-a-funny-one',
        label: 'Act out a funny one',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'deception', dc: 15 },
        outcome: {
          resolution:
            'You do all the voices, even the bucket\'s. The mask cracks. Whatever is under it blesses you.',
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'He doesn\'t laugh. The spoons do.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'eat-the-dessert',
        label: 'Just eat the dessert',
        hint: 'Healing.',
        outcome: {
          resolution:
            'It tastes like the wedding of someone you\'ve never met. It was a lovely wedding.',
          effects: [{ kind: 'hp_delta', amount: 14 }],
        },
      },
      {
        id: 'steal-the-spoons',
        label: 'Steal the spoons',
        hint: 'Gold and a grudge.',
        outcome: {
          resolution:
            'They\'re solid gold, and they scream all the way to the next room.',
          effects: [{ kind: 'gold_delta', amount: 95 }, { kind: 'bond', who: 'host', as: 'foe' }],
        },
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'elf-with-the-seeds',
    eventType: 'stranger',
    title: 'The Elf with the Seeds',
    flavor:
      'The elf from the stair has followed you with a bag of seeds. "The dragon\'s dead," she says. "I told everybody it was me. I hope that\'s all right."',
    minChapter: 11,
    maxChapter: 13,
    sequelTo: { who: 'elf', as: 'friend' },
    choices: [
      {
        id: 'let-her-have-it',
        label: 'Tell her it was her',
        hint: 'A favour.',
        outcome: {
          resolution:
            'She looks at you for a long time. "Then I still owe you one dragon," she says.',
          effects: [{ kind: 'bond', who: 'elf', as: 'friend' }],
        },
      },
      {
        id: 'half-the-reward',
        label: 'Ask for half of the reward',
        hint: 'Gold, and dearer merchants.',
        outcome: {
          resolution:
            'She pays you in coins from a city that burned down. Then she tells people what you\'re like.',
          effects: [{ kind: 'gold_delta', amount: 95 }, { kind: 'shop_prices', percent: 25 }],
        },
      },
      {
        id: 'plant-one-here',
        label: 'Help her plant one here',
        hint: 'A blessing. Fail and you lose HP.',
        skillCheck: { skill: 'survival', dc: 15 },
        outcome: {
          resolution:
            'It comes up while you\'re still kneeling. It\'s the only green thing for a mile, and it likes you.',
          effects: [{ kind: 'grant_blessing', random: true }],
        },
        failureOutcome: {
          resolution:
            'It comes up very fast, and hungry.',
          effects: [{ kind: 'hp_delta', amount: -14 }],
        },
      },
      {
        id: 'ask-for-a-lesson',
        label: 'Ask for a lesson',
        hint: '+1 to hit for this run.',
        outcome: {
          resolution:
            'She corrects your feet with the flat of her sword. All of your feet, as many times as it takes.',
          effects: [{ kind: 'hp_delta', amount: -12 }, { kind: 'apply_attack_bonus_run', amount: 1 }],
        },
      },
    ],
  }),
];

// Boss-intel templates are looked up by id (the pre-boss slot picks them
// deterministically — they must never appear in the random narrative pool).
const INTEL_POOL: EventTemplate[] = buildAllIntelEventTemplates();

const BY_ID: Map<string, EventTemplate> = new Map(
  [...POOL, ...INTEL_POOL].map((e) => [e.id, e]),
);

export function getEvent(id: string): EventTemplate {
  const e = BY_ID.get(id);
  if (!e) throw new Error(`Event template not found: ${id}`);
  return e;
}

export function listEvents(): EventTemplate[] {
  return POOL;
}

/** Events that only a certain past can bring about. Never drawn at random. */
export function listSequels(): EventTemplate[] {
  return POOL.filter((e) => e.sequelTo);
}

export function eventsForChapter(chapter: number): EventTemplate[] {
  return POOL.filter((e) => !e.sequelTo && (e.minChapter ?? 1) <= chapter && chapter <= (e.maxChapter ?? chapter));
}
