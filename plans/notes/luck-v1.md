---
status: review
size: S
path: critical
ideas: [luck.md, skill-scoring.md, skill-feedback.md]
depends-on: []
---
# Luck seam: wire luck into every roll, effect switched off

## Goal
Every roll in the game passes through one luck function, so the game is set up to apply luck everywhere. The strength of luck is set by one table, and for every new roll type the strength is 0 for now. No gameplay changes until the user has reviewed luck. Luck is a must-have, so the seam ships first and the effects come after review (see `luck-effects` below).

## User direction (2026-11-30)
"Luck needs more review. Let's set up the game to apply luck to it but not do it just yet, but also it is a must."

## Source ideas
- `ideas/luck.md` (accepted): "Luck attribute: a small passive influence on everything." "Luck skill: a concentrated application of luck toward a chosen outcome ... flukes."
- `ideas/skill-scoring.md`: luck is golf-scored (+2 is bad).
- `ideas/skill-feedback.md`: each contribution appears in the `Reason` list.
- `luck.md` was fleshed out on 2026-11-30 from all notes. Luck is the mechanic that knows what a desirable and undesirable outcome is (from `course-generation.md` desirability). Its "Where luck acts" table is the list of roll types here. The luck charge, flukes, lost and found and lucky hat are still *(suggestion)* there, so they are not built.

## Current code
- `packages/sim/src/player.ts`: `luck: 2` (beginner).
- `packages/sim/src/trees.ts` lines 119-135: private `luckReason(player, step)`. Canopy step 3, trunk step 5. This is the only place luck acts today.
- `packages/sim/src/throw.ts` `throwReasons`, `packages/sim/src/putt.ts` `puttReasons`, `packages/sim/src/basket-zones.ts` `plannedPuttReasons`: no luck reason.
- Roll sites: release roll (`throw.ts`), tree canopy and trunk (`trees.ts`), putt (`putt.ts`), basket zone (`basket-zones.ts`), roll-out and kick direction (`trees.ts`, kick side is random).

## Design
`packages/sim/src/luck.ts` (pure):
```ts
type LuckRoll = 'release' | 'canopy' | 'trunk' | 'putt' | 'basket-zone' | 'kick-direction' | 'roll-out';
// Later, when their systems exist: 'zero-chance' (tombstone on a road), 'surface-landing', 'wind', 'lightning', 'lost-disc'.

/** Percentage points per golf stroke of luck, per roll type. Zero means luck is wired but off. */
const LUCK_STEP: Record<LuckRoll, number> = {
  canopy: 3,          // as today
  trunk: 5,           // as today
  release: 0,
  putt: 0,
  'basket-zone': 0,
  'kick-direction': 0,
  'roll-out': 0,
};

const luckReason = (player: Player, roll: LuckRoll): readonly Reason[];   // [] when step is 0 or luck is par
```
- `trees.ts` imports `luckReason` and loses its private copy. Behaviour for canopy and trunk is identical (tests prove it).
- Add `...luckReason(player, 'release')` to `throwReasons`, `puttReasons`, `plannedPuttReasons` (as `putt` and `basket-zone`). With step 0 they return `[]`, so chances and replays do not change.
- `kick-direction` and `roll-out` are named seams for the places `course-generation` (CG-C4) and the slope roll-out will need. Add the call sites only where a `Reason` list exists. Where the code has none (kick side), leave a one-line comment at the site naming the seam, no behaviour.
- Each `Reason` carries `source: 'Luck (Double bogey)'` as now. The feedback and the round log (`round-log-and-tone`) already pick it up when it becomes non-zero.
- A test locks "everything off": all `LUCK_STEP` entries except `canopy` and `trunk` are 0. When the user decides numbers, the test changes with the decision, in one place.
- Optional: `luckLevel?: number` on `Player` stays the single field. The luck skill and charge go on `Player` later when `character-stats` and `skill-tree` are reviewed.

## Steps
1. Create `luck.ts` with `LuckRoll`, `LUCK_STEP`, `luckReason`, tests.
2. Move tree luck to it. Run `trees.test.ts` unchanged.
3. Add the (zero) seams to throw, putt, basket-zone reasons. Test chances are unchanged versus before for beginner and tester profiles.
4. Comment the kick-direction and roll-out seams.
5. Update `player.ts` comment ("luck touches every roll through `luck.ts`; strength table lives there").

## Tests
- `luck.test.ts`: reason sign and size at each golf score for a roll with a non-zero step. Zero-step rolls return `[]`. Par luck returns `[]`.
- Regression: `throwChance`, `puttChance`, `plannedPuttChance` equal their previous values for `beginner` and `tester` at several distances (pin the numbers in the test).
- `trees.test.ts` unchanged and green.

## luck-effects (not started, blocked on review)
Held back until the user reviews luck. Candidates, all from `luck.md`:
- Non-zero `LUCK_STEP` values for release, putt, basket-zone (how big is "small passive"? recommend 1 point per golf stroke).
- Fluke roll and fluke events.
- Luck charge per round and a luck skill.
- Bad luck inversion.
- Steering kicks and rollaways toward desirable ground. This is what makes luck more than a percentage shift. Needs `course-desirability` (luck reads the per-position value) and a roll-out that follows slope.
- Zero-chance actions given a small chance, no damage on a bad surface, lightning outcomes: each waits on its own system.

## Out of scope
- Any change in how the game plays or in any displayed chance.
- Luck as a character-sheet attribute (`character-stats.md`, draft).

## Open questions for the user
The full list is at the end of `ideas/luck.md`. Summary:
- How big is a "small passive influence"? 
- Which of the *(suggestion)* items in `luck.md` do you accept: luck charge, flukes, bad-luck inversion?
- Should luck also act on rolls the player never sees as a percentage (kick side, roll-out), or only on rolls with a shown chance?

## Done when
- [ ] Every roll site calls `luckReason` with its roll type.
- [ ] Nothing about gameplay or displayed chances changed (regression tests).
- [ ] The strength table is the single place to turn luck on.

## Built (2026-12-01)
- `packages/sim/src/luck.ts`: `LuckRoll`, `LUCK_STEP` (canopy 3, trunk 5, release, putt and basket-zone 0), `luckModifiers`, `luckSource`. The tree code uses it instead of its private copy. `luck.test.ts` locks the "off" values and shows shown chances are unchanged for luck -2, 0 and 2.
- Kick direction and roll-out have no shown chance, so they have no call site yet (named in the `luck.ts` comment).
- To turn luck on for a roll, change its number in `LUCK_STEP` and the lock test in the same commit.
