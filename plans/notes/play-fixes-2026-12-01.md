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
   - Every Planned Shot kind, line, throw type and height is selectable, in three states (`packages/sim/src/training.ts`): **not learned** costs chance (kind 45, line 20, throw type 20, height 20 points), **learned** is par, **mastered** pays half of that back as a bonus. Mastery comes from new skill nodes (`mastery-kind-upshot`, ...), one per trainable part, each requiring the node that teaches it. `Player.plannedShots`, `lines`, `throwTypes`, `shotHeights` mean learned, `Player.mastered` means mastered. Numbers are in `untrainedTuning` (`tuning.ts`), all *(suggestion)*.
   - **Lopsided golf scale** (user, 2026-12-01: a bogey costs more than a birdie earns). `golfPoints(score, step)` in `scoring.ts`: strokes over par cost `step` each, strokes under give back 0.6 of that (`GOOD_SIDE_SHARE`). Used by driving, putting and luck. Nobody starts below par, so beginner behaviour and golden hashes are unchanged.
   - Aiming past the range costs `10 + 50 per whole range over`, capped at 60 (was a flat 10). `beyondRangePenalty` in `training.ts`.
   - Planned putts: `Untrained Big Brained Putt` (-45) in `basket-zones.ts`. Lay up is never penalised.
   - `checkPlannedShot(hole, lie, regionId, target)` and `checkPlannedPutt(hole, lie)` no longer look at the player. They still refuse: unknown region, target outside the region, a drive-length shot from inside circle 1 (use a putt), basket zones outside circle 1 or inside tap-in range.
   - Golden hashes in `golden.test.ts` changed on purpose (the beyond-range penalty is different).
   - HoleScreen shows "untrained" next to unlearned shapes instead of disabling them.
2. **Camera before a throw.** `play()` in `packages/renderer/src/index.ts` checks whether the disc is on screen (inside 80% of the half-screen). If not, the camera eases to the disc view first and the throw starts when it arrives (or at once if the player grabs the camera). **Not checked in a browser**: the automation tab did not run animation frames.
3. **Cheat panel.** Settings has a Cheats switch, or open the game with `?cheats`. In a round the panel edits attributes, skills (any node, free), gear (any item, free) and this hole's weather (rain, light, wind speed and direction, temperature). It changes the real `Character` and `Conditions`, so rolls and breakdowns are the real ones. Pure helpers: `apps/game/src/cheats.ts` with tests. A quick round starts from the tester character, a saved character from its own data.
4. **Weather is visible.** The hole screen now calls the renderer's `setWeather` and shows the weather line (`describeConditionsAt`, by the player's perception). Before, nothing in the UI showed weather even though the rolls used it.
5. **Focus on planned putts** (user, 2026-12-01: missing the centre chains is not missing the basket). `plannedPuttModifiers` in `basket-zones.ts` adds a reason `Focused: a miss can still drop in`: a share of the missed rolls still holes the putt (centre chains 50%, left/right 40%, band 20%, pole 10%, lay up 0), outcome "Dropped in anyway". The shown chance is the total. A player who never learned the putt now pays 15 (`kindPutt`) instead of 45, so a planned centre putt beats a standard putt for everyone.
6. `HoleScreen` follows a player or weather swapped from outside (gear, cheats) without remounting, so the camera stays.

## Weather visuals (2026-12-01)
- Rain streaks and wind lines already existed in the renderer but nothing called them; the hole screen now does (item 4). Rain shows at any perception, wind lines at perception 2 (or after Read the wind).
- New: **trees lean and sway** with the wind (`sway.ts`, up to about 2 degrees, quicker and harder in stronger wind), for a player with perception 1 or more.
- New: **sky and light follow the weather** (`mood.ts`): rain greys the sky and dims the sun, dusk goes warm and dim, night dark blue. Rain is seen by anyone. Dusk and night only dim for a player with perception 1 or more, matching the rule that low perception cannot tell the light is going.
- Pure specs are unit tested (`mood.test.ts`). **Not seen moving**: the automation browser does not run animation frames. Only that `setWeather` runs without errors at each perception was checked. Please look and tell me what to change.

## Scenarios to try
- Quick round, Big Brained Shot, any region: it works. With a character that has not bought the node (a saved beginner), the breakdown shows `Untrained Big Brained Upshot` -45 and the chance is low.
- Aim a Standard Shot at the far basket (138 m, range 110): the breakdown shows `Aimed beyond your range` larger than before.
- Open `/?cheats`, Quick round, set Perception to 5: the weather line gets exact. Set rain Heavy and night: the breakdown for a throw and a putt gets the rain and light lines, and the rain falls on screen.
- Pan the camera far from the disc, then throw: the camera returns to the disc before it flies.

## Placeholders
Untrained penalties, the beyond-range slope and cap, the view margin 0.8.

## Open questions for the user
1. Mastery nodes are my invention (names, costs 2 to 3, one per shot part, each needing the node that teaches it). Bonus is half of what not learning cost (`masteryShare` 0.5). The golf-scored skills (driving, putting, luck) give back 0.6 of what a bad score costs (`GOOD_SIDE_SHARE`). Right feel?
2. Nothing in the tree gets driving or putting below par yet (the nodes stop at par), so the lopsided scale cannot be felt there until more skill nodes exist. Cheats can set the nodes you want; do you want nodes beyond par?

## Done when
- [ ] You have played it and accept or change the numbers.
