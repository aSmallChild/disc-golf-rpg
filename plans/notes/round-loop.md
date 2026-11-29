---
status: review
size: L
path: critical
ideas: [skill-scoring.md, skill-feedback.md, aimed-shots.md]
depends-on: [course-files]
---
# Round loop: play a whole course

## Goal
The player plays every hole of a course in order, sees a scorecard, and finishes a round. Today the game ends when one hole is holed.

## Source ideas
- `docs/plan.md` roadmap 4: "9 holes, a bot card-mate, disc loss, money, game over, local saves". This note covers the 9 holes and scorecard. Disc loss and money wait on `disc-loss-and-economy.md` (draft).
- `ideas/skill-scoring.md`: hole results use golf scoring (`holeResultLabel` already does).
- `.kiro/steering/tech.md`: game state is serialisable plain data, `apply(state, action, rng)`, seeded RNG in state.

## Current code
- `packages/sim/src/round.ts`: `RoundState` is one player on one hole (`hole`, `player`, `lie`, `strokes`, `status`, `rng`). `createRound(hole, player, seed)`, `apply`, `checkAction`, `previewChance`, `previewReasons`.
- `packages/sim/src/scoring.ts`: `holeResultLabel(strokes, par)`.
- `apps/game/src/App.svelte` (499 lines): owns `round`, mode, line, throw type, height, putt choice and the playback state in one component. Uses `createRound(hole, player, Date.now() >>> 0)`.
- `packages/renderer/src/index.ts`: `mountHoleView(canvas, hole, options) -> HoleView`. Check whether `HoleView` can swap holes or must be remounted.

## Design
Keep `RoundState` as the per-hole state and rename it `HoleState` *(suggestion, keeps diffs readable if done in one commit)*. Add above it, in `packages/sim/src/game.ts`:
```ts
type GameState = {
  readonly course: Course;
  readonly holeIndex: number;
  readonly hole: HoleState;
  readonly scorecard: readonly HoleResult[];   // finished holes
  readonly status: 'playing' | 'finished';
  readonly seed: number;                       // the one RNG lives in HoleState and carries over
};
type HoleResult = { readonly holeId: string; readonly par: number; readonly strokes: number };
```
- `startGame(course, player, seed): GameState`.
- `advanceHole(state): GameState` after `hole.status === 'holed'`: push a `HoleResult`, create the next `HoleState` with the previous `rng`, or set `finished`.
- `applyInGame(state, action) -> { state, events }` wraps `apply`.
- `totalScore(scorecard): { strokes; par; relative }`.
- Scorecard result labels reuse `holeResultLabel`.

Game app:
- Split `App.svelte` into `RoundPanel.svelte` (shot choices), `Scorecard.svelte`, `HoleIntro.svelte` (hole number, par, distance). Keep state in a small store module `apps/game/src/game-store.ts` bridging sim state to components (tech.md).
- On hole change call the renderer with the new hole. If `HoleView` cannot swap, dispose and remount in `GameCanvas.svelte`.

Stroke cap: a hole ends at par + 6 *(suggestion)* so an unlucky beginner cannot loop forever. Needs a user answer.

## Steps
1. Add `game.ts` with `startGame`, `advanceHole`, `applyInGame`, `totalScore` and tests (use two copies of the sim test hole).
2. Rename `RoundState` to `HoleState` across `packages/sim`, `apps/game`. Pure rename commit.
3. Split `App.svelte` into components without changing behaviour.
4. Add `game-store.ts`; move round state there.
5. Hole intro and "Next hole" flow. Renderer swaps to the new hole.
6. Scorecard after each hole and a final screen with total relative to par and a golf label.
7. Stroke cap if the user agrees.

## Tests
- `game.test.ts`: playing out two holes gives a two-row scorecard. `rng` is not reset between holes (same seed gives the same game). Finished state refuses further actions. Totals match the sum of results.
- Existing `round.test.ts` keeps passing after the rename.

## Out of scope
- Bots and turn order (`controllers-and-bot.md`).
- Saving mid-round (`local-saves.md`).
- Disc loss, money, game over (`disc-loss-and-economy.md` is a draft).
- Tournament framing (`tournaments.md` is a draft).

## Open questions for the user
- Stroke cap per hole (par + 6)? Recommend yes, with a comedic pick-up line.
- Is the round order fixed (hole 1 to N), or can a course define a different start? Recommend fixed for now.

## Done when
- [x] A multi-hole course plays start to finish with a scorecard and final total (browser check by hand pending).
- [x] `GameState` is plain serialisable data (a `JSON.stringify` round-trip test).
- [x] `App.svelte` is under about 200 lines.
- [x] `pnpm typecheck && pnpm test && pnpm lint` pass.

## Built (path B, 2026-11-30)
- `GameState`, `startGame`, `advanceHole`, `applyInGame`, `totalScore`, `toProgress`/`restoreGame` live in `packages/career/src/game.ts`, not `packages/sim/src/game.ts`, because path A owns sim during the two-path work. Move later if wanted.
- `RoundState` was **not** renamed to `HoleState` (it touches sim). Pure rename left for after the merge.
- A save keeps `GameProgress` (course id, hole id, lie, rng), not the whole `GameState`, so saves do not hold hole grids.
- Stroke cap par + 6 *(suggestion)* is built as `STROKE_CAP_OVER_PAR` in `game.ts`, shown as a "pick up" line. Still needs the user's answer.

## User decisions (2026-11-30)
- Stroke cap is par + 5 (`STROKE_CAP_OVER_PAR` in `packages/career/src/game.ts`).
