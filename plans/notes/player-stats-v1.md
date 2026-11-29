---
status: ready
size: L
path: critical
ideas: [player-stats.md, luck.md, skill-feedback.md]
depends-on: [round-loop, local-saves]
---
# Player stats v1

## Goal
Every round feeds a stats record. A character summary shows on the landing page, a full stats page opens from it, and time-series stats drill in.

## Source ideas
- `ideas/player-stats.md` (accepted): three views (main menu with character select and brief summary, full stats page defaulting to all-time, drill-in for time series). Priority order: 1 sport stats (C1 and C2 putt ratio, fairway hits, career earnings), 2 birdies/pars/bogeys, 3 disc accounting, 4 luck-versus-skill decided shots, plus counts of every skill that affected a shot. Time series older than 7 days condense to a calendar date.
- `ideas/player-stats.md` has `related: []`. The link rule needs two or more. Waiting on the user (see overview, housekeeping).
- `ideas/luck.md`, `ideas/skill-feedback.md`: stat 4 reads the `Reason` lists. *(suggestion)* links.

## Current code
- `packages/sim/src/events.ts`: `ThrowEvent` already carries `check` events with `label`, `chance`, `roll`, `success`, `reasons[]`. This is enough to count luck-driven outcomes (a `Luck` reason on the deciding check).
- `packages/sim/src/scoring.ts`: `holeResultLabel`.
- No stats, no character, no menu.

## Design
Pure, in `packages/sim/src/stats.ts`:
```ts
type StatEvent =                      // derived from sim events + hole result, no new randomness
  | { type: 'putt'; circle: 1 | 2; made: boolean; at: number }
  | { type: 'fairway-hit'; hit: boolean; at: number }
  | { type: 'hole'; result: HoleResult; at: number }
  | { type: 'luck-decided'; by: 'luck' | 'skill'; at: number }
  | { type: 'skill-used'; skill: string; at: number };
type StatsState = { readonly daily: Record<string, DayStats>; readonly recent: readonly StatEvent[]; readonly allTime: Totals };
```
- `statEventsFrom(before: GameState, after: GameState, events: readonly ThrowEvent[], at: number): readonly StatEvent[]`.
- `recordStats(stats, events): StatsState` (returns new value).
- `condense(stats, now): StatsState`: events older than 7 days fold into `daily[date]` and lose time of day.
- Time is passed in (`at`), never read inside sim.
- Views in `apps/game/src/stats/`: `CharacterSummary.svelte`, `StatsPage.svelte`, `SeriesChart.svelte` (plain SVG, no dependency). Luck-versus-skill gets its own small graphic.
- Fairway hit needs a definition: landed inside a region labelled as fairway. Needs a `kind` on `Region` or reuse labels. Open question.
- Career earnings and disc accounting have no source until `disc-loss-and-economy.md` is accepted. Leave the counters out. Do not stub fake data.

## Steps
1. `stats.ts` types, `statEventsFrom`, `recordStats` with tests.
2. `condense` with tests (boundary at exactly 7 days).
3. Persist `StatsState` in `CharacterSave` (needs `local-saves`).
4. Character summary on the landing page, full page, one series drill-in.
5. Luck-versus-skill graphic.
6. Menu: character select (create, pick). Only a name for now. Stats and skills come from `character-stats.md` once accepted.

## Tests
- `stats.test.ts`: a scripted round gives expected C1/C2 putt ratios, birdie counts and fairway hits. Condense keeps totals equal before and after.
- Series drill-in is checked by hand in the browser.

## Out of scope
- Disc and money counters, per-skill progression levels (need `skill-tree.md`, `character-stats.md`).
- Leaderboards, sharing.

## Open questions for the user
- What counts as a fairway hit: landing in a region marked fairway, or on `Surface` fairway? Recommend the surface, since `Surface` already has `fairway`.
- Does "luck decided" mean the deciding check had a `Luck` reason of any size, or only a fluke? Recommend any check where Luck flipped the result when removed.

## Done when
- [ ] After a round the summary shows putt ratios, scores and luck-versus-skill.
- [ ] 8-day-old events are condensed, totals unchanged.
- [ ] Stats survive reload.

## Path B progress
Steps 1 to 4 and 6 are built in `packages/career/src/stats.ts` plus the stats screens (see `b5-stats-screen.md`). Step 5 (luck-versus-skill graphic) and the C2 and luck stats wait on the open questions above.
