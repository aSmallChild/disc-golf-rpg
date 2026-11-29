---
status: ready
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
- [ ] Finishing a round updates the stats and they show after a reload.
