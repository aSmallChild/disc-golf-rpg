---
status: review
size: L
path: critical
ideas: [tournaments.md]
depends-on: [b4-shop, round-loop, controllers-and-bot]
---
# B6: Career mode (seasons, events, divisions, prize pools)

## Goal
A career is a run of seasons. A season has a fixed number of events. Events belong to divisions with different prize pools, entry fees and opponents. The player enters events, plays them as multi-round tournaments against bots, earns prize money and standing, and moves through divisions.

## Source ideas
- `ideas/tournaments.md` (draft, user-directed here): tiers (local weekly, regional, pro tour), entry fees and prize money feed the economy, multi-round events, special rules per event. *(suggestion)* bot balance so safe play does not always win.
- `ideas/disc-loss-and-economy.md` (draft): game over when no discs and no money. Not part of this note.
- `ideas/multiplayer.md` (draft): bots share the same action interface.

## Current code
Nothing. `packages/bots` is empty. `plans/notes/controllers-and-bot.md` plans the controller interface and a first bot (needs user confirmation).

## Design (pure model, `packages/career`)
```ts
type Division = { id: string; name: string; tier: number; entryFee: number; prizePool: number; field: number; botSkill: number; payouts: readonly number[] };
type EventDef = { id: string; name: string; courseId: string; rounds: number; division: string; weather?: WeatherSpec; rules?: readonly string[] };
type Season = { index: number; events: readonly EventDef[]; standings: Standings };
type Career = { characterId: string; seasonIndex: number; seasons: readonly Season[]; divisionId: string; results: readonly EventResult[] };
const startCareer, enterEvent, finishEvent(career, event, scores) => { career, payout }, endSeason(career) => career (promotion/relegation by points)
```
- Payouts by finishing place from `payouts` fractions of the pool *(suggestion)*. Entry fee is paid on entry.
- Season: 6 events *(suggestion)*. Season points per placing decide promotion to the next division. Promotion unlocks bigger events and shop stock tiers.
- Bots: a `BotProfile { skill, risk }` generates a field's scores. v1 may simulate bot scores statistically (round score ~ course par + skill offset + noise from a seeded RNG) so no full bot play is needed yet. Real bots replace it later via `controllers-and-bot`.
- Data-driven: `career/data/divisions.json` style TS data module so numbers are easy to tweak.
- UI: `CareerScreen.svelte` (season calendar, division, standings, enter event), `EventResultScreen.svelte` (leaderboard, payout).
- Persistence: career slice in the save layer.

## Steps
1. Types and data for 3 divisions *(suggestion)* and a 6-event season template.
2. Pure functions with tests (fees, payouts, standings, promotion).
3. Statistical bot field with seeded RNG.
4. Career screen, event flow reusing the round loop for the player's rounds.
5. Results and payouts update money and stats.

## Tests
Deterministic seasons from a seed, payouts sum to the pool, entry gates, promotion rule.

## Out of scope
Live bots on course, multiplayer, sponsors, event special rules beyond a label.

## Open questions for the user
Division count and names, season length, entry gates (skills or money), whether a bad season can relegate, how bots behave. Because `tournaments.md` is a draft, the model is *(suggestion)* throughout.

## Done when
- [x] A new career can play a full season of statistical events and show payouts (model tested; the screen is a basic prototype, browser check by hand pending).
- [x] Checks green.

## Built (path B)
Still **blocked on the user's decision about bots and tournaments** (both ideas are drafts), so everything is a prototype, kept small and easy to throw away.
- `packages/career/src/career.ts`: `startCareer`, `seasonEvents`, `enterEvent` (pays the fee), `recordEventRound`, `finishEvent` (statistical field, leaderboard, payout, points), `endSeason` (promotion by points), `applyPayout`. Deterministic from the career seed. Tested: payouts sum to the pool, entry gate, determinism, full season, promotion.
- `packages/career/src/divisions.ts`: all numbers in one place: 3 divisions (Local weekly, Regional, Pro tour), fees, pools, payout shares, bot strength, 6 events a season, rounds per event, season points per place, promotion thresholds, relegation off. All *(suggestion)*.
- Statistical bots: each bot's round is the division's `botRelative` plus a per-day form and noise from the seeded RNG. Ties go to the bots. No bot plays a hole. Real bots would replace `botField` (`controllers-and-bot.md`).
- `CareerScreen` (season calendar, enter, play rounds, finish, leaderboard, next season), reachable from the menu and the character landing page. Event rounds reuse `PlayScreen` in `eventMode` (no restart); each finished round feeds `recordEventRound` and the stats. Career state lives in `CharacterSave.career`.
- Not done: event rules and weather (`EventDef` has no `rules`), entry gates by skill, a mid-round save for event rounds (leaving an event round loses that round), results screen beyond the leaderboard shown right after finishing, shop stock tiers by division.
- Open questions for the user stay as listed above. Specific values to confirm: 3 divisions, 6 events, 2 or 3 rounds, entry fee $10/$40/$150, promotion at 18/24 points, relegation off.

## User decisions (2026-11-30)
- The starting numbers (3 divisions, 6 events, fees, promotion thresholds, no relegation) are a good starting point.
