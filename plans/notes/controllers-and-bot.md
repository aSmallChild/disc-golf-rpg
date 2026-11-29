---
status: blocked
size: M
path: critical
ideas: [nerve-meter.md, skill-feedback.md]
depends-on: [round-loop]
---
# Controllers and a bot card-mate

## Goal
Humans and bots submit actions through one `Controller` interface, and a card of two or more players plays a course in turn order. A bot plays by the same rules and sees the same chances as the human.

## Source ideas
- `docs/plan.md` section 4: "Players are controllers", "A turn queue holds several players even in single-player", "Bots use the same rules and see the same success chances".
- `.kiro/steering/tech.md`: "Humans, bots, and remote players all submit actions through one controller interface."
- `ideas/nerve-meter.md`: competitors must reward risk-taking so safe play every shot loses. Bot personalities are what makes that true, so personalities come after this note.
- No accepted idea describes bots directly. This item comes from the roadmap and tech decisions, not from an idea file. Flagged on the overview. Status is `blocked` until the user confirms it belongs on the critical path.

## Current code
- `packages/bots/src/index.ts`: empty (`export {}`).
- `packages/sim/src/round.ts`: `Action` union, `checkAction`, `previewChance` already work for any caller.
- `packages/sim/src/rng.ts`: `createRng`, `Rng` is a value, so each player holds its own.

## Design
In `packages/sim/src/controller.ts`:
```ts
type Controller = (view: PlayerView) => Action;   // pure, no async for bots
type PlayerView = { state: HoleState; options: readonly Action[]; chances: ReadonlyMap<Action, number> };
```
- `legalActions(state): readonly Action[]`: standard shot per region centre, every allowed planned shot and putt zone. Built from `checkAction`.
- Turn order: farthest from the basket throws first (disc golf rule). `nextToThrow(players: readonly HoleState[]): number`.
- `GameState` gains `players: readonly PlayerSlot[]` where each slot holds its own `HoleState` fields (`lie`, `strokes`, `rng`, `status`) and `scorecard`. Human is slot 0.
- `packages/bots/src/index.ts`: `cautious`, `reckless` as `Controller`s choosing by chance and distance gain. Bots get a seed for tie-breaks, not the human's rng.
- Bots never call `Math.random`.

## Steps
1. Define `Controller`, `legalActions`, `nextToThrow` with tests.
2. Refactor `GameState` from one player to `players[]` (human only first, tests unchanged in meaning).
3. Add a `greedy` bot (best chance times distance gain) in `packages/bots`.
4. Run bots headless in a test: two bots play a course to the end, deterministic for a seed.
5. UI: show the card-mate's throws with the same playback, a "Watch" button to skip.
6. Add `cautious` and `reckless` once nerves exist (`nerve-meter-v1.md`).

## Tests
- `controller.test.ts`: `legalActions` never contains an action `checkAction` refuses. Turn order picks the farthest.
- `bots.test.ts`: same seed gives the same game. Bot finishes every hole within the stroke cap.

## Out of scope
- Remote players, networking.
- Bot personalities beyond the three above.
- Desirability-aware bots (`course-desirability.md`).

## Open questions for the user
- Does a bot card-mate belong before skills and stats, or after? Recommend here: it forces the controller interface and gives scores something to be compared with.
- Does the human watch bot throws every time (slow) or get a skip? Recommend skip by default after the first hole.

## Done when
- [ ] A card of the human and one bot plays 3 holes with turn order by distance.
- [ ] Two bots finish a course headless in tests.
- [ ] `packages/bots` imports only `sim`.
