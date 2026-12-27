# Balance pass, December 2026

Measured with `scripts/sim-live.ts`: Auto-Battle plays whole lives on the real stores, with the
chapter ramp, events, shops, camps, relic slots and unlock gates that the older sims left out.
A bot is not a player: compare rows, do not read a number as a player's win rate.

Investment tiers: **bare** (0 renown), **mid** (350), **full** (1200 and 3 relics), **max**
(every upgrade and 9 relics). Before: 240 lives per class and tier (8640). After: 200 (7200), on
`79734145`, the game with every branch merged. Margins are 95%.

## Result by class

Mean chapter of death / % of lives that clear chapter 14, before → after.

| Class | Bare | Mid | Full | Max |
|---|---|---|---|---|
| fighter | 1.6 / 0 → 1.8 / 0 | 3.0 / 1 → 3.6 / 2 | 11.1 / 45 → 10.9 / 31 | 14.0 / 98 → 14.0 / 98 |
| rogue | 1.6 / 0 → 1.9 / 0 | 3.4 / 0 → 3.3 / 0 | 8.5 / 5 → 9.6 / 18 | 14.0 / 81 → 14.0 / 96 |
| wizard | 1.6 / 0 → 2.5 / 0 | 2.4 / 0 → 5.0 / 4 | 3.6 / 0 → 7.9 / 9 | 11.8 / 14 → 14.0 / 90 |
| barbarian | 3.0 / 0 → 2.6 / 0 | 4.5 / 0 → 4.1 / 3 | 10.6 / 10 → 9.4 / 24 | 13.9 / 82 → 14.0 / 96 |
| ranger | 2.3 / 0 → 2.6 / 0 | 4.0 / 0 → 4.0 / 1 | 9.0 / 5 → 10.2 / 10 | 12.9 / 70 → 14.0 / 94 |
| druid | 1.8 / 0 → 2.1 / 0 | 3.0 / 0 → 5.0 / 4 | 5.8 / 0 → 10.3 / 11 | 12.6 / 9 → 14.0 / 78 |
| monk | 2.1 / 0 → 2.5 / 0 | 3.8 / 0 → 4.6 / 0 | 10.3 / 2 → 11.0 / 7 | 14.0 / 41 → 14.0 / 82 |
| bard | 2.3 / 0 → 2.1 / 0 | 4.0 / 0 → 5.1 / 3 | 6.6 / 0 → 9.1 / 4 | 13.8 / 22 → 13.9 / 52 |
| paladin | 1.6 / 0 → 2.1 / 0 | 2.6 / 0 → 3.8 / 0 | 8.4 / 1 → 10.3 / 14 | 13.9 / 54 → 14.0 / 80 |

Best class over worst class, by mean chapter: bare 1.48, mid 1.55, full 1.40, max 1.00. With full
investment it was about 3 before.

Clears with full investment run from 31 ±6 for the fighter to 4 ±2 for the bard (3.8 ±1.8 over 450
lives). The bard is the only class under 5.

## Result by chapter

% of the lives that reach a chapter and die in it, before → after, all classes. In brackets: fewer
than 20 lives got there, so only the number of lives is shown.

| Chapter | Bare | Mid | Full | Max |
|---|---|---|---|---|
| 1 | 46 → 39 | 17 → 13 | 2 → 0 | 0 → 0 |
| 2 | 82 → 79 | 65 → 58 | 20 → 15 | 1 → 0 |
| 3 | 24 → 24 | 12 → 10 | 5 → 3 | 0 → 0 |
| 4 | 7 → 7 | 5 → 4 | 1 → 0 | 0 → 0 |
| 5 | 22 → 13 | 14 → 9 | 4 → 2 | 0 → 0 |
| 6 | 28 → 17 | 23 → 15 | 8 → 4 | 0 → 0 |
| 7 | 17 → 19 | 19 → 16 | 4 → 3 | 0 → 0 |
| 8 | 43 → 41 | 54 → 22 | 34 → 12 | 3 → 0 |
| 9 | 5 → 26 | 2 → 18 | 1 → 8 | 1 → 0 |
| 10 | 16 → 5 | 14 → 11 | 8 → 6 | 0 → 0 |
| 11 | 38 → 25 | 38 → 28 | 22 → 14 | 6 → 0 |
| 12 | 15 → 20 | 15 → 19 | 11 → 9 | 2 → 0 |
| 13 | (17) → 46 | 31 → 34 | 8 → 25 | 2 → 0 |
| 14 | (13) → (13) | 90 → 57 | 68 → 57 | 39 → 15 |

- Bare souls that finish: 3 of 1800 (0.2%). Before: 1 of 2160.
- With full investment, chapters 13 (25 ±3) and 14 (57 ±4) are the hardest. At mid they also kill
  more than any other chapter after the second (34 ±8 and 57 ±11).
- The monsters and the ramp of chapters 1 to 4 did not get new numbers in this pass, apart from the
  first room and the resistances below. Classes did get stronger, so chapter 2 is easier: 82 → 79
  bare, 65 → 58 mid, 20 → 15 full.
- Chapters 8 (12) and 11 (14) are still small walls between easier chapters at full.
- At max nobody dies before chapter 11, and chapter 14 fell from 39 to 15.

## Findings

### The first room killed careless players

% of first lives that die in room 1 when the player only attacks (4000 lives per class, ±1.8 or less).

| | fighter | rogue | barbarian | paladin | monk | ranger | wizard | bard |
|---|---|---|---|---|---|---|---|---|
| Before | 57.7 | 61.0 | 55.6 | 48.7 | 43.4 | 41.3 | 33.9 | 27.9 |
| After | 3.9 | 7.7 | 3.9 | 2.5 | 1.6 | 1.1 | 0.4 | 0.2 |

Change: the first fight of a first life runs at 0.45 of its strength. The druid still dies 89% of
the time when it only attacks, but it is not a starting class. Measured before the class changes.

### Boss wind-ups did nothing

% of the hero's max HP lost on the turn the wind-up lands / on any other turn. 60 lives per class,
1200 renown, 5 relics.

| Boss | Before | After |
|---|---|---|
| The Unmade | 0.0 / 13.3 | 19.0 / 12.8 |
| Drowned Custodian | 0.0 / 1.6 | 19.7 / 0.5 |
| Ashen Marshal | 14.2 / 14.9 | 22.4 / 6.1 |
| Hollow Pretender | 4.6 / 6.8 | 12.7 / 7.1 |
| Nethrazyl | 0.0 / 24.5 | 14.7 / 27.1 |
| Velnaris | 0.3 / 24.0 | 15.7 / 21.2 |

Change: these six wind-ups deal damage, and a passed save halves it. The Marshal lost HP and an
attack in exchange.

### Casters fell behind as they levelled

Mean chapter / clears %, full tier, by how fast levelled spells grow (`LEVEL_K`, cantrips at 0.16).

| | wizard | druid | bard |
|---|---|---|---|
| 0.12 | 5.8 / 1 | 7.2 / 1 | 6.7 / 0 |
| 0.16 | 6.1 / 1 | 7.4 / 0 | 7.0 / 1 |
| 0.20 | 6.8 / 7 | 7.7 / 2 | 7.6 / 4 |

Change: 0.05 → 0.15. From 0.16 on, an old level 3 slot hits harder than a new level 9 one. The
wizard was still last at 6.5 / 2, so Mage Armor went from +3 to +4: 7.7 / 5 (200 lives).

### Some subclasses were a trap

Mean chapter, full tier, before → final game (50 to 100 lives each, about ±1): Abjuration 4.2 → 6.4,
Evocation 4.6 → 6.4, Tempest 5.4 → 10.7, Valor 5.2 → 9.6, Radiant 7.2 → 9.5. Whispers went from
6.3 to 7.2: its bonus damage to frightened enemies now starts at level 3 instead of 10. It is still
the weakest bard.

Illusion is still the best wizard school by far: 11.4, and 26% of its lives finish against 0 to 6%.
It was left alone. The wizard clears 9% in all and most of it is Illusion, so a cut there would put
the class under 5% while the other three schools stayed where they are.

### The fighter won by its third strike

Clears at full, 200 lives each (±7), one piece taken out at a time.

| Nothing | Fourth strike | Second Improved Surge use | Half of Second Wind's level bonus | Brace | Third strike before level 20, and the fourth |
|---|---|---|---|---|---|
| 57 | 47 | 50 | 46 | 41 | 31 |

Change: the third strike is now the level 20 capstone and the fourth is gone. Nothing changes before
level 17. An earlier step had already moved it from 11 to 17.

That same step moved Improved Surge from 17 to 11 in the class page only. The number of uses still
had level 17 written into it, so fighters from 11 to 16 were promised two uses and got one. Fixed. The
first final table (52%) was measured with that bug.

### Druids and bards were slow, and Auto-Battle made it worse

In chapters 11 to 14 they won ordinary fights, but in 10 to 17 rounds against the fighter's 6 to 10,
and lost 9 to 24% of their HP in each one. They reached the boss with
56 to 76% of their HP, against 80 to 85% for the fighter.

Damage of one action against a late boss, level 17, all spell slots full:

| | Weapon or claws | Cantrip | Level 3 | Level 5 | Level 6 | Level 8 |
|---|---|---|---|---|---|---|
| Moon druid | 32 | 23 | 81 | 88 | 63 | 58 |
| Valor bard | 46 | 18 | 69 | 69 | 115 | 71 |

- Auto-Battle clawed for as long as the druid was a bear, though the game lets a bear cast. It now
  casts while it has slots: 8.5 / 1 → 10.3 / 9 (mean chapter / clears %, full tier).
- A Valor bard left bosses with every deep slot unspent. It now spends them on elites and bosses.
- Level 6, 7 and 8 area spells went from 11d6, 13d6 and 15d6 to 16d6, 18d6 and 22d6, for druids and
  wizards.
- Songs grow to 5 and 8 at levels 10 and 15 instead of 4 and 5. With the picks: bard 8.7 / 1 → 10.1 / 9.
- That put Valor too far ahead at mid, so its temporary HP is now twice the song's power, not three
  times. This is one number, and both sides were measured with 450 lives:

| Valor temporary HP | Clears at full | Mean chapter at mid | Best over worst class at mid |
|---|---|---|---|
| 2 x song power (kept) | 3.8 ±1.8 | 5.2 | 1.6 |
| 3 x song power | 9.3 ±2.7 | 6.1 | 1.9 |

### Fighters and paladins died too early

At mid the fighter reached 2.8 and the paladin 2.5 against the wizard's 5.0. Second Wind heals 2d10
instead of 1d10, and the Lay on Hands pool starts at 14 instead of 4: 3.6 and 3.8.

### Auto-Battle played some classes badly

- It spent level 3 to 8 area slots on lone enemies. Wizard 3.6 → 4.3 at full, druid 6.0 → 6.2.
- A hurt monk guarded every turn. Now it guards only against a wind-up: 10.5 → 11.5.

### Camps after the third had no boon

Rooms gained over doing nothing, full tier, 100 lives per class, three groups of classes.

| Camps | Rest | Bones | Weapon or spell boon | Second boon | Third boon |
|---|---|---|---|---|---|
| 4, 7, 10, 13 | -1.4 to +0.6 | +0.8 to +1.8 | +3.3 to +6.7 | Scar Tissue +3.2 to +4.8 | Pot of Coals +1.0 to +2.6 |
| 5, 8, 11 | -0.1 to +1.0 | +0.2 to +2.2 | +1.5 to +4.1 | Second Shirt +4.6 to +7.2 | Knotted String +3.3 to +4.9 |
| 6, 9, 12 | -0.1 to +2.2 | -0.9 to +2.3 | +3.2 to +5.0 | Heavy Cloak +3.8 to +6.4 | Red Thread +3.4 to +4.8 |

Margins are 1 to 3 rooms. The first version was worth up to 10 rooms and was cut. Pot of Coals is
the weakest. The boons of camps 1 to 3 were not measured again.

### Velnaris was as deadly as chapter 13

Chapter 11 killed 23 ±3 at full against 24 ±3 in chapter 13, and more than chapter 13 at mid. Binding
Word 6d10 → 5d10, his blow 2d12+10 → 2d12+8. On the seven classes that did not change in the same
step: 26.5 ±3.3 → 22.6 ±3.2. The direction is right but the margins overlap.

### Tried and left out

- Marshal at 210 HP and 2d12+5: it put him level with the chapter 7 boss and his blow under his own
  elite's. He has 215 HP and 2d12+8 instead. On the same 946 lives of the five classes that did not
  change, 14 fewer died in chapter 8.
- Auto-Battle spending level 3 to 5 slots in ordinary fights: no difference with any reserve.
- Rogue's Cunning Action at level 2: chapter 1 deaths went from 60 to 83%.
- Stagger costing a boss one of its two actions: fighter clears 58 → 53, not enough to matter.
- Shield Bash at 3 stamina from level 11: fighter 29%, but the barbarian fell from 25 to 11.

## Renown and battle speed

Renown from bare lives (150 per class, before the last class changes, without ambush kills). 2x costs
15, 4x costs 90 more.

| | Median per life | Has 15 after life 1 | Lives to 15 | Lives to 105 |
|---|---|---|---|---|
| Lowest | fighter 13 | 43% | 2 | 4 |
| Highest | barbarian, bard 55 | 86% | 1 | 2 |

## Not measured

Which blessings, upgrades, relics and spells never win, and shop prices against drops.
