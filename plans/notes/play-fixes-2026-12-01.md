---
status: review
size: M
path: critical
ideas: [aimed-shots.md]
depends-on: []
---
# Play fixes: nothing locked, camera before a throw, cheat panel, visible weather

## Goal
Play feels sensible and every skill, item and condition can be tried in seconds.

## What changed
1. **Nothing is locked** (user decision 2026-12-01, recorded in `ideas/aimed-shots.md`).
   - Planned Shot kinds, lines, throw types and heights are always selectable. `Player.plannedShots`, `lines`, `throwTypes` and `shotHeights` now mean "learned". Not learned costs chance (`packages/sim/src/untrained.ts`): kind 45, line 20, throw type 20, height 20 points. All *(suggestion)*, in `untrainedTuning` (`tuning.ts`).
   - Aiming past the range costs `10 + 50 per whole range over`, capped at 60 (was a flat 10). `beyondRangePenalty` in `untrained.ts`.
   - Planned putts: `Untrained Big Brained Putt` (-45) in `basket-zones.ts`. Lay up is never penalised.
   - `checkPlannedShot(hole, lie, regionId, target)` and `checkPlannedPutt(hole, lie)` no longer look at the player. They still refuse: unknown region, target outside the region, a drive-length shot from inside circle 1 (use a putt), basket zones outside circle 1 or inside tap-in range.
   - Golden hashes in `golden.test.ts` changed on purpose (the beyond-range penalty is different).
   - HoleScreen shows "untrained" next to unlearned shapes instead of disabling them.
2. **Camera before a throw.** `play()` in `packages/renderer/src/index.ts` checks whether the disc is on screen (inside 80% of the half-screen). If not, the camera eases to the disc view first and the throw starts when it arrives (or at once if the player grabs the camera). **Not checked in a browser**: the automation tab did not run animation frames.
3. **Cheat panel.** Settings has a Cheats switch, or open the game with `?cheats`. In a round the panel edits attributes, skills (any node, free), gear (any item, free) and this hole's weather (rain, light, wind speed and direction, temperature). It changes the real `Character` and `Conditions`, so rolls and breakdowns are the real ones. Pure helpers: `apps/game/src/cheats.ts` with tests. A quick round starts from the tester character, a saved character from its own data.
4. **Weather is visible.** The hole screen now calls the renderer's `setWeather` and shows the weather line (`describeConditionsAt`, by the player's perception). Before, nothing in the UI showed weather even though the rolls used it.
5. `HoleScreen` follows a player or weather swapped from outside (gear, cheats) without remounting, so the camera stays.

## Scenarios to try
- Quick round, Big Brained Shot, any region: it works. With a character that has not bought the node (a saved beginner), the breakdown shows `Untrained Big Brained Upshot` -45 and the chance is low.
- Aim a Standard Shot at the far basket (138 m, range 110): the breakdown shows `Aimed beyond your range` larger than before.
- Open `/?cheats`, Quick round, set Perception to 5: the weather line gets exact. Set rain Heavy and night: the breakdown for a throw and a putt gets the rain and light lines, and the rain falls on screen.
- Pan the camera far from the disc, then throw: the camera returns to the disc before it flies.

## Placeholders
Untrained penalties, the beyond-range slope and cap, the view margin 0.8.

## Open questions for the user
1. "Also the ..." ended there in your message. What was the fourth point?
2. Should a skill *remove* the untrained penalty only (as now), or also add a bonus when trained?
3. Should the cheat panel also edit golf-scored skills and luck directly (today they come from skill nodes)?

## Done when
- [ ] You have played it and accept or change the numbers.
