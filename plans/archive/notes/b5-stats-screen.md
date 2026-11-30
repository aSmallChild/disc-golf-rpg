---
status: review
size: L
path: critical
ideas: [player-stats.md]
depends-on: [b2-character-and-course-select, round-loop]
---
# B5: Player stats screen

## Goal
Menu access to the stats pages described in `player-stats.md`: a summary on the character landing page and a full page with drill-in. The data and rules are in the existing note.

## Source ideas
`ideas/player-stats.md` (accepted). Metric definitions and data shape: follow `plans/notes/player-stats-v1.md`. That note has open definitions, so ask or use its *(suggestion)* values.

## Design
- Reuse `player-stats-v1` for the stats record, recording rule and series. This note adds only the menu wiring: `StatsScreen.svelte` reachable from the character landing page and from the end-of-round screen.
- If `player-stats-v1` is not built when B reaches this, build the minimal record first (`recordRound(stats, result)`) as described in that note, then the screens.

## Steps
1. Build or reuse the stats record and persistence from `player-stats-v1`.
2. Summary card on the landing page.
3. Full page with series drill-in.

## Tests
As in `player-stats-v1`, plus svelte-check.

## Out of scope
Cross-character leaderboards.

## Open questions for the user
Metric definitions from `player-stats-v1`.

## Done when
- [x] Finishing a round updates the stats and they show after a reload (browser check by hand pending).

## Built (path B)
- `packages/career/src/stats.ts`: `StatsState { rounds, recent, daily }`, `statEventsFrom(before, after, at)`, `recordEvents`, `recordRound`, `condense` (older than 7 days folds to a UTC date, exactly 7 days is kept), `series`, `summarise`, `percent`. Tested, including that condensing keeps totals.
- Lives in `packages/career`, not `packages/sim/src/stats.ts`, because path A owns sim.
- Screens: summary lines on the landing page, `StatsScreen` (all time, putting over time, fairways over time) with an SVG `SeriesChart`.
- Built: circle 1 putts (the sim's putt range is 10 m), fairway hits (a tee shot landing on `fairway` surface, the recommended default), score counts, best round.
- **Not built, no fake data:** circle 2 putts (the sim has no circle 2 putt, only throws; needs a decision), luck-versus-skill decided shots (needs the "what counts" answer from `player-stats-v1`), per-skill use counts, disc accounting, earnings.
- Rounds are kept whole (small); only putt and fairway events condense.

## User decisions (2026-11-30)
- A fairway hit counts only a tee shot that lands on the designated fairway surface, as built.
