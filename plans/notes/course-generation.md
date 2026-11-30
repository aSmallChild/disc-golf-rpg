---
status: ready
size: L
path: nice
ideas: [course-generation.md]
depends-on: [course-files, course-desirability]
---
# Course generation: staged development flow

## Goal
Generate holes into the shared course format, seeded and deterministic, with themes and proposed aim regions. Built in small gated stages, one stage per card, using the standard flow in `.kiro/steering/workflow.md`.

## How to run it
Parked: nothing here is built unless the user asks. When asked, each stage is one card in the standard flow (tests first, `pnpm check`). Extra rules for this work, kept from the retired course-generation flow:
- Pick the first stage whose status is `ready`. If none, report which gate blocks the first `blocked` stage and what the user must decide.
- A gate is met only if the review row in `ideas/review/course-generation.md` says `accepted` (or the dependency note is `done`). Never decide an open row.
- Generated output is a normal `Course` in the shared format: it passes `parseCourse` and loads like a hand-built course.
- Seeded and deterministic: same seed and params give identical output, tested. Seeded `Rng` passed explicitly, no `Math.random`, no `Date.now`. Analysis and generation use their own fixed seeds and never touch a player's round RNG.
- Bump `COURSE_FORMAT_VERSION` only in the single bundled change CG-F1, with a migration.
- `packages/course-gen` is approved (user, 2026-11-30): depends on `course-format` and `sim`, only `apps/*` import it. No other new package.
- No editor UI here (`plans/notes/course-editor.md`).
- Stop and ask when a gate needs an unanswered row (CG-28, CG-31, CG-40 to CG-42), when a stage would change an accepted rule, or when an analysis step measures over 2 s for one hole at 2 m cells.

## Source ideas
- `ideas/course-generation.md` (accepted): same format as hand-built (ACCEPTED), themes driven by conditions (ACCEPTED), regions proposed from connected high-desirability areas (CG-25), desirability is one player-neutral value per cell (CG-10 to CG-13), accepted order: ground behaves (CG-C1, CG-C2) before the heatmap.
- `ideas/review/course-generation.md`: open rows CG-28, CG-31, CG-40 to CG-42. Gates below name the rows.

## Current code
- `packages/course-format/src/index.ts`: `Hole`, `Grid`, `Surface`, `Tree`, `Region`. No generator.
- `packages/sim/src/trees.ts` `findContact`: a dice-free line check, reusable for "is this line clear".
- `packages/sim/src/round.ts`: `apply` for headless play (used by the validation stage).
- Nothing reads `Surface`. Roll-out ignores slope.

## Stages
Each stage is one session, one commit group, tests with fixed seeds.

| Stage | Work | Gate (must be true to start) | Status |
|---|---|---|---|
| G0 | **Format bump CG-F1**: surfaces (asphalt, gravel, dirt, leaf-litter), OB polygons, building obstacles, bushes (CG-23). One `COURSE_FORMAT_VERSION` bump with `migrate`. | Done as step 0 of `course-files` (user decision 2026-11-30). This stage is complete when that step is. | decided to live in `course-files` step 0. Ready once that note starts |
| G1 | **Ground behaves**: sim reads `Surface` on landing and roll (CG-C1). Roll-out follows the slope (CG-C2). Each surface has a disc-wear value (CG-21). | G0 done. `ground-surfaces.md` (draft) must say what each surface does. The user decides surface effect numbers. | blocked on review |
| G2 | **Desirability grid** (`packages/sim/src/desirability.ts`): effective distance (elevation) plus best clear line (straight, hyzer, anhyzer) via `findContact`. `desirabilityGrid(hole): Grid<number>`, player-neutral, own seed if sampled. Measure cost and record in the note. | G1 done for rollaway rating only. The grid itself needs nothing from G1. CG-28 (stance availability) answered if stances count. | ready (grid), blocked (stance, rollaway) |
| G3 | **Generator skeleton** in a new `packages/course-gen`: `generateHole(params, seed): Hole`. Seeded heightmap, tee and basket from target par and distance, corridor clear of trees, scatter trees by theme. Output passes `parseCourse`. | G0 done. New package `packages/course-gen` approved by the user 2026-11-30 (dependencies: `course-format`, `sim`). | blocked on G0 |
| G4 | **Region proposal** (CG-25): connected high-desirability areas become `Region` polygons. | G2 and G3 done. | blocked |
| G5 | **Playability check**: a headless bot plays N seeded rounds on the generated hole, all finish inside the stroke cap, par is within a band of the bot average. Rejects and regenerates with the next seed. | G3, plus `controllers-and-bot` done. | blocked |
| G6 | **Themes** (CG-03): wooded, open field, mountain, lakeside, winter ice bowl as parameter sets. Ice and snow stay unused until weather exists. | G3. Winter theme waits on `weather.md` (draft). | blocked |

Wind-aware desirability (CG-17, CG-40 to CG-42) is not in any stage. It waits on `weather.md` review.

## Design (shared)
```ts
type GenParams = {
  readonly theme: Theme;               // G6; 'open-field' only in G3
  readonly par: 3 | 4 | 5;
  readonly length: number;             // metres, tee to basket
  readonly size: readonly [width: number, depth: number];
};
const generateHole = (params: GenParams, seed: number): Hole;      // pure, packages/course-gen
const generateCourse = (name: string, holes: readonly GenParams[], seed: number): Course;
```
- Seeds come from `createRng(seed)` in `packages/sim/src/rng.ts`. Each stage forks its own rng from the seed so adding a stage never changes earlier output *(suggestion)*.
- A CLI script `scripts/generate-course.ts` writes `courses/<id>/` through the same writer the loader reads *(suggestion, G3)*.

## Tests
- Same seed gives equal `Hole` (deep equal). Different seeds differ.
- Output passes `parseCourse`.
- G2: a spot behind a trunk has lower desirability than an open spot at the same distance. An uphill spot rates lower than a flat one at the same ground distance.
- G5: generated holes are playable headless.

## Out of scope
- Editor UI and analysis overlay (`course-editor.md`).
- Wind, weather, lightning, falling trees (CG-40 to CG-42).
- Tournaments' multiple tees and baskets (CG-50, CG-51).

## Decisions (user, 2026-11-30)
- `packages/course-gen` is approved for G3.
- G0 (format bump CG-F1) is done inside `course-files`.

## Open questions for the user
- Answer CG-28 (stance availability) and CG-31 (run-up strip) so G2 can include stances.
- Surface effect numbers for G1 (`ground-surfaces.md`).

## Done when
- [ ] Every stage above is `done` or consciously dropped by the user.
- [ ] A generated 3-hole course loads in the game through the normal loader and plays.
