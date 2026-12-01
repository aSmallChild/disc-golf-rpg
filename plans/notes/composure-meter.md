---
status: review
size: M
path: critical
ideas: [nerve-meter.md, tilt-anger.md, character-stats.md, disc-brands.md]
depends-on: []
---
# Composure meter, Strength and Touch

Built 2026-12-01 on the user's request. `nerve-meter` and `tilt-anger` are accepted but this is a smaller, single meter that they can grow into. Every number is a *(suggestion)* in `composureTuning` and `attributeTuning` (`tuning.ts`).

## The meter
- A number from 0 (losing it) to 100 (calm), in `RoundState.composure`, shown on the hole screen with a bar, a word and the last throw's changes ("Composure -6: a shank"). It carries between holes (`advanceHole`) and is saved with the round.
- **Where it stands changes every release and putt** (`composureModifiers`, read through `characterSource`): calm (80+) +2 chance and 4% tighter; steady (50 to 79) nothing; on edge (30 to 49) -3 and 8% wider; rattled (15 to 29) -6 and 16% wider; losing it (under 15) -10 and 25% wider. The bad side is bigger than the good side. A lay-up ignores it: playing safe is how you stay out of trouble.
- **Composure (attribute)**: sets where it starts (70 at the baseline, 5 per point, never under 30), takes 10% off each bad change per point and adds 5% to each good one, and speeds the recovery between holes (10 plus 2 per point, back toward the start only; a hot streak above the start is kept).
- **Touch (the dexterity of the game)**: each point above the baseline takes 12% off what a low meter costs a shot (it "combats poor composure"), and Touch now also gives +2 chance per point on tree rolls ("careful shots around tight obstacles"). Still +3 on releases and putts.

## What sways it (`composureSources`, one row each, so adding one is adding a row)
| Source | Change |
|---|---|
| Clean release | +2 |
| Wobbly release | -2 |
| Shank | -6 |
| Missed putt | -6 |
| Lay-up that works | +3 (playing it safe) |
| Out of bounds | -10 |
| Holing out | +5 |
| Disc with a vice name (Destroyer, Wraith, Envy) | -2 per throw |
| Disc with a virtue name (Faith, Honor) | +2 per throw |
| Rain | -1 per level per throw |
| Dusk or night | -1 per throw |

Not built yet, from the ideas: streaks and records, long putts, shots toward OB, slopes, crowds and coverage, sunglasses and hat, cheap gear, important putts, tilt and meltdowns, the nerve cap, clutch and choke, reticle shake, AP costs rising with nerves, adrenaline cutting Touch, and Composure skills.

## Strength
Strength now adds range: 3 m per point from the baseline (Arm is 6). It still sets carry weight.

## Cheating
The cheat panel has a "Composure (this hole)" box (0 to 100). Attributes (Composure, Touch, Strength) are in the attribute list already.

## Scenarios
- Quick round, cheats on, set the meter to 20: the next throw's breakdown shows "Composure 20 (rattled) -6" and a wider spread. Raise Touch to 5: "Touch steadies it" and the penalty shrinks.
- Hold Destroyer and throw: "Composure -2: a disc with an angry name". Hold Faith: +2.
- Play in rain: -1 or -2 every throw.
- Finish a hole rattled: the next hole starts higher, but not at the start value.

## Code
`packages/sim/src/composure.ts` (+ `composure.test.ts`), `RoundState.composure`, `RollEnv.composure`, `Player.composure` and `Player.touch`, event `{ type: 'composure', level, changes }`, `withComposure` and the carry in `packages/career/src/game.ts`.

## Open questions for the user
1. Is "Touch" the dexterity attribute you meant, or do you want a separate Dexterity next to Touch? The old brain dump has both ("dexterity ... reduced by adrenaline, combats poor composure, improves touchy shots around obstacles").
2. Meter bands and sources are mine. Which of the "not built" sources should come first?
