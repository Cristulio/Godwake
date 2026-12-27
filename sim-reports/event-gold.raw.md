# Event-gold scaling — meaningful-but-not-a-jackpot check (#426)

Ramp ×1 @Ch1 → ×**6** @Ch14 (knob `EVENT_GOLD_CH14_MULTIPLE` in `src/engine/delve/eventGoldScale.ts`), anchored at each event's `minChapter`. 31 of 41 events carry a positive gold reward. Normal-fight gold = mean `goldReward` over live-delve combat rooms (60 seeds). MEASUREMENT ONLY.

## A. The ramp, and a Ch1-anchored +25 boon across the delve

| Ch | ramp× | Ch1 +25 boon → | normal-fight gold | event % of a normal fight | boss-intel fee |
|---|---|---|---|---|---|
| 1 | 1.00× | 25g | 0g | — | 25g |
| 2 | 1.10× | 27g | 19g | 144% | 25g |
| 3 | 1.38× | 35g | 24g | 148% | 25g |
| 4 | 1.87× | 47g | 41g | 113% | 60g |
| 5 | 2.54× | 63g | 70g | 90% | 60g |
| 6 | 2.92× | 73g | 85g | 86% | 60g |
| 7 | 3.31× | 83g | 101g | 82% | 60g |
| 8 | 3.69× | 92g | 110g | 83% | 105g |
| 9 | 4.08× | 102g | 131g | 78% | 105g |
| 10 | 4.46× | 112g | 140g | 80% | 105g |
| 11 | 4.85× | 121g | 154g | 79% | 105g |
| 12 | 5.23× | 131g | 160g | 82% | 160g |
| 13 | 5.62× | 140g | 175g | 80% | 160g |
| 14 | 6.00× | 150g | 186g | 81% | 160g |

## B. Realized event reward (all eligible events) vs normal-fight gold

At chapter C the eligible pool is every event with `minChapter ≤ C ≤ maxChapter`, each realized at `authored × eventGoldScale(C, minChapter)`. The jackpot test rides the **MEDIAN** (the typical event) ÷ normal-fight gold — `max` is the single richest reachable event (usually a high-stakes trade/gamble, not free money) and is informational. Verdict: ✓ <0.7×, ~ rich 0.7-1×, ⚠ ≥ a normal fight.

| Ch | eligible | median reward | median ÷ normal | mean | MAX (gamble) | normal-fight gold | verdict |
|---|---|---|---|---|---|---|---|
| 1 | 6 | 15g | — | 18g | 30g | 0g | · (no fight gold) |
| 2 | 12 | 19g | 1.01× | 20g | 33g | 19g | ⚠ ≥ a fight |
| 3 | 12 | 31g | 1.31× | 37g | 110g | 24g | ⚠ ≥ a fight |
| 4 | 7 | 30g | 0.72× | 33g | 50g | 41g | ~ rich |
| 5 | 4 | 49g | 0.70× | 47g | 60g | 70g | ✓ a slice |
| 6 | 4 | 56g | 0.65× | 53g | 67g | 85g | ✓ a slice |
| 7 | 5 | 75g | 0.74× | 76g | 110g | 101g | ~ rich |
| 8 | 5 | 60g | 0.54× | 64g | 84g | 110g | ✓ a slice |
| 9 | 5 | 65g | 0.50× | 71g | 100g | 131g | ✓ a slice |
| 10 | 4 | 86g | 0.61× | 82g | 102g | 140g | ✓ a slice |
| 11 | 4 | 94g | 0.61× | 92g | 120g | 154g | ✓ a slice |
| 12 | 5 | 83g | 0.52× | 89g | 119g | 160g | ✓ a slice |
| 13 | 4 | 95g | 0.54× | 96g | 128g | 175g | ✓ a slice |
| 14 | 3 | 95g | 0.51× | 101g | 137g | 186g | ✓ a slice |

## C. Anchoring proof — deep-authored events scale from THEIR floor, not Ch1

A deep event authored rich sits at ×1 when it first appears (anchored at its own minChapter) and only creeps up by Ch14 — never the full ×6.

| event | minCh | authored | at minCh | at Ch14 | naïve ×6 (avoided) |
|---|---|---|---|---|---|
| trial-of-greed | 11 | 120g | 120g | 149g | 720g |
| marauders-bargain | 12 | 110g | 110g | 126g | 660g |
| face-that-is-not-yours | 9 | 100g | 100g | 147g | 600g |
| burning-bough | 10 | 100g | 100g | 134g | 600g |
| dragons-hoard-toll | 13 | 100g | 100g | 107g | 600g |
| altar-under-ash | 8 | 75g | 75g | 122g | 450g |

