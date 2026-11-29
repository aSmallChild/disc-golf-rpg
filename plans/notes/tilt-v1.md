---
status: ready
size: M
path: critical
ideas: [tilt-anger.md, nerve-meter.md, luck.md, shot-clock.md]
depends-on: [nerve-meter-v1]
---
# Tilt and meltdowns v1

## Goal
Bad shots raise a tilt meter. A warning stage shows before the top. At the top the player has a meltdown, then cools off for a number of shots with a reduced but non-empty choice set.

## Source ideas
- `ideas/tilt-anger.md` (accepted): tilt is frustration after bad shots, nerves are pressure before. Composure resists both. Terms: Tilt, Meltdown, Cooling off *(suggestions)*.
- *(suggestions in the idea)*: raises from bad kicks, OB, missed short putts, lost discs, gear backfires, a card-mate's lucky shot. Warning stage ("steaming"). Meltdown effects: disc thrown into bushes or lake, time violation, accuracy penalties. Cooling off lasts shots or holes, locks some shot types, never removes all choices. Faster cool-down actions. Tilt matters mostly after several bad shots in a row, not after each one.
- Critique: keep player choices during cooling off. A cap stops snowballing.

## Current code
- Nothing in the sim. Failure signals exist: `check` events with `success: false`, `out-of-bounds`, tree trunk kick outcomes in `trees.ts`.

## Design
`packages/sim/src/tilt.ts`:
```ts
type TiltState =
  | { readonly kind: 'calm'; readonly level: number; readonly badStreak: number }
  | { readonly kind: 'steaming'; readonly level: number; readonly badStreak: number }
  | { readonly kind: 'cooling'; readonly shotsLeft: number };
const afterShot = (tilt: TiltState, player: Player, events: readonly ThrowEvent[], nerve: number): TiltState;
const tiltReasons = (tilt: TiltState): readonly Reason[];       // accuracy penalty in the breakdown
const restrictions = (tilt: TiltState): { lockedLines: readonly ThrowLine[]; lockedKinds: readonly PlannedShotKind[] };
```
- Discriminated union, per the coding standards.
- Gain is small for one bad shot and larger for a streak (`badStreak`), and larger when the miss happened at high nerve (the idea's feed-each-other rule). Composure divides the gain.
- Meltdown effect v1: a time-penalty line and an accuracy `Reason` for the cooling period. Disc loss waits on `disc-loss-and-economy.md`, so v1 never throws a disc away.
- Cooling restricts through `checkPlannedShot`: add a `tiltRestrictions` argument, refused with a readable `why`. Standard Shot always stays.
- Cool-off actions (walk, snack, breath) need prep actions from `shot-clock-ap`, so v1 only cools by playing safe shots and by holes passing.
- UI: tilt bar next to the nerve bar and a steaming banner.

## Steps
1. `tilt.ts` types, `afterShot`, tests.
2. Wire into `GameState` and `apply` flow.
3. `tiltReasons` into `throwReasons` and putt reasons.
4. Restrictions through `checkPlannedShot` and `checkPlannedPutt`.
5. UI bar, warning banner, meltdown message.
6. Bot behaviour: bots tilt too (same rules).

## Tests
- `tilt.test.ts`: one bad shot is a small gain, three in a row cross the warning. Meltdown enters cooling with the right `shotsLeft`. Cooling ends. Composure lowers the gain. A good shot lowers tilt.
- `planned.test.ts`: planned shots refused with a reason while cooling. Standard Shot still allowed.

## Out of scope
- Thrown or destroyed discs, bag kicking (needs economy and gear ideas).
- Skills "Walk It Off", "Short Memory", "Controlled Rage" (skill tree is a draft).
- Chalk clap and other cool-off actions.

## Open questions for the user
- Cap the cooling period to 3 shots? Recommend yes.
- Show tilt as a bar or as an expression on the character only? Recommend a bar, since "the player must see it" is in the critique.

## Done when
- [ ] Three bad shots in a row show the steaming warning.
- [ ] A meltdown starts a cooling period that restricts Big Brained Shots but not Standard Shots.
- [ ] Reasons list shows the tilt penalty.
