---
status: review
size: M
path: critical
ideas: [shot-clock.md, aimed-shots.md, skill-scoring.md]
depends-on: [round-loop]
---
# Shot clock as action points (v1)

## Built (2026-12-01, v1)
- `packages/sim/src/clock.ts`: `AP_PER_THROW` 30, `apCostsOf(action, kind)`, `totalAp`, `clockFor`; `previewClock(state, action)` in `round.ts`. Costs in `clockTuning` (`tuning.ts`), *(suggestion)*: Standard Shot 8, Big Brained Shot 18, standard putt 4, Big Brained Putt 12, lay up 8.
- Hole screen: each shot button shows its AP, and the status line shows "N of 30 AP, M left".
- Pre-shot actions now exist (`plans/notes/prep-actions.md`): chalk up 3, read the wind 4, range find 3. `RoundState.prep` is the turn state. An action that does not fit in the 30 AP is refused. Still not built: the penalty stroke for going over, and time extensions.
- Costs should become effects on the `cost/ap` stat when the roll code moves onto the engine (`engine-tags`), so skills, Composure, nerve and tilt can change them.
- What a Big Brained Shot pays back: +10 release chance over a Standard Shot, and for putts +8 and *focus* (below). Training affects both.

## Goal
Each throw has a 30 AP budget. A Standard Shot and a Big Brained Shot cost different AP, the player sees what is left, and going over is warned and then penalised. This is the budget that every later pre-shot action (chalk, wind read, sunglasses, routine) spends from.

## Source ideas
- `ideas/shot-clock.md` (accepted): "1 AP = 1 second, 30 AP per throw" *(suggestion)*; example costs Standard Shot 8, Planned Shot 18 *(suggestion, tune later)*. Over 30: first a warning, later a penalty stroke *(suggestion)*. Time extensions are limited per round.
- `ideas/aimed-shots.md`: "A Planned Shot uses more action points than a Standard Shot."
- Critique in the idea: show remaining AP and warn before an action would go over. Saved routines keep it quick.

## Current code
- `packages/sim/src/round.ts`: `Action` has `standard-shot`, `planned-shot`, `planned-putt`. No cost, no budget.
- `apps/game/src/App.svelte`: choices are made freely, nothing is spent.

## Design
`packages/sim/src/clock.ts`:
```ts
const AP_PER_THROW = 30;
type ApCost = { readonly source: string; readonly ap: number };      // same shape idea as Reason, for the breakdown
const costOf = (state: HoleState, action: Action): readonly ApCost[];
const totalAp = (costs: readonly ApCost[]): number;
type Turn = { readonly spent: readonly ApCost[]; readonly extensions: number };  // lives in HoleState
```
- `HoleState` gains `turn: Turn`, reset after each throw.
- v1 has only the throw actions, so a turn is one action. Add `PrepAction` (e.g. `{ type: 'prep'; what: string }`) to the union later, when gear exists, with `turn.spent` already in place.
- Over the limit: `previewClock(state, action) -> { remaining, over: boolean, warning?: string }`. First overrun in a round is a warning event, then +1 stroke event via a new `ThrowEvent` variant `{ type: 'time-penalty'; strokes: 1 }`.
- Costs are data in one table so tuning does not touch logic. Skills and Composure reduce costs later (hook: `costOf` takes the player).
- Nerve and tilt raise costs later (`nerve-meter-v1.md`, `tilt-v1.md`). Leave a `modifiers` list in `costOf`, empty for now.
- UI: an AP bar in the round panel with the cost of each shot button.

## Steps
1. `clock.ts` with cost table, `costOf`, `totalAp`, tests.
2. Add `turn` to `HoleState`; `apply` records spent AP, emits `time-penalty` when over.
3. AP bar in `App.svelte`/`RoundPanel.svelte` with per-button cost.
4. Time extensions field (count per round) with no source yet.

## Tests
- `clock.test.ts`: Standard 8, Planned 18, total under 30. Two Planned Shots in one turn is impossible in v1 (documented). Overrun adds one stroke only after the warning.

## Out of scope
- Prep actions and gear costs (gear ideas are drafts).
- Search time for lost discs (needs `disc-loss-and-economy.md`).
- Saved routines.

## Open questions for the user
- With only throw actions the clock never binds. Build it now (cheap, sets the shape) or wait until the first prep action exists? Recommend now, small.
- Do penalty strokes apply from hole 1, or only in tournament play? Recommend warn-only in casual rounds.

## Done when
- [ ] Round panel shows AP left and each button's cost.
- [ ] Over-budget action produces a warning, then a penalty stroke, both visible in the log.
