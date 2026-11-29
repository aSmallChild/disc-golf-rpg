---
status: in-progress
size: M
path: critical
ideas: [skill-feedback.md, luck.md]
depends-on: []
---
# Round log and tone

## Goal
Every roll of the round stays readable after the next throw: a scrolling log with the breakdown of each shot and a flavour line that names the reason the shot went the way it did. Luck is named explicitly.

## Source ideas
- `ideas/skill-feedback.md` (accepted): "Whenever a skill is used, the game tells the player why it succeeded or failed." Breakdown with numbers, "paired with a short flavour line", "the top one or two contributing factors decide which flavour line is picked".
- `ideas/luck.md` (accepted): feedback should name luck ("Lucky! A branch deflected your disc into the chains.") *(suggestion in the file)*.
- Log tone (dry or oddly specific, detailed outcomes) is T-18, accepted by the user 2026-11-30 and added to `ideas/skill-feedback.md` ("Log tone").
- User, 2026-11-30: this is a must and is partly built. Continue it.

## Current code (what is already built)
- `packages/sim/src/events.ts`: `Reason`, `ThrowEvent` (`check` with `label`, `chance`, `roll`, `outcome`, `success`, `reasons`; `message`; `contact`; `holed`; `lie`; `out-of-bounds`), `chanceFrom`.
- Every roll records reasons: `throwReasons` (`throw.ts`), `puttReasons` (`putt.ts`), `plannedPuttReasons` (`basket-zones.ts`), tree checks (`trees.ts`, with a Luck reason).
- 11 hand-written message strings across `putt.ts`, `round.ts`, `throw.ts`, `trees.ts` (tree outcome labels at `trees.ts` 151-161).
- `apps/game/src/Reasons.svelte`: the table (reasons, chance, rolled).
- `apps/game/src/App.svelte`: `story` (check and message events of the last shot only) rendered as the breakdown aside, plus a preview tooltip before the shot.

## Gaps
- The log keeps only the last shot (`lastEvents` is replaced every throw).
- Messages are fixed strings, not picked from reasons. The same bad kick always says the same thing.
- Luck contributions are not marked or called out in the text.
- No per-hole or per-round history. After `round-loop`, no scorecard link to the shots.

## Design
- `packages/sim/src/log.ts` (pure): 
  ```ts
  type LogEntry = {
    readonly hole: number;            // index in the course, 0 when there is one hole
    readonly stroke: number;
    readonly shot: string;            // "Standard Shot, 62 m" from the action
    readonly events: readonly ThrowEvent[];
  };
  const logEntry = (state: RoundState, action: Action, events: readonly ThrowEvent[]): LogEntry;
  ```
  Plain serialisable data, so it can be saved (`local-saves`) and used by stats (`player-stats-v1`).
- `packages/sim/src/flavour.ts` (pure): `flavourFor(check: CheckEvent, seedKey: number): string`. Picks from a table keyed by the outcome plus the largest negative and largest positive `Reason.source` category (skill, distance, line, luck, weather, gear, nerve). `seedKey` (stroke number) picks among variants deterministically, never `Math.random`, so replays read the same.
  - Category comes from a `category` field added to `Reason` as an optional member *(small type change, `exactOptionalPropertyTypes` safe)*. Until sources are tagged, a prefix match on `source` is the fallback.
  - Luck line: when a `Luck` reason is among the top two and the outcome flipped in its direction, the text names luck.
- `apps/game/src/RoundLog.svelte`: scrolling list grouped by hole and stroke. Each entry collapses to the flavour line and expands to the `Reasons` table. The last shot opens by default.
- `game-store.ts` (from `round-loop`) holds `log: readonly LogEntry[]`. Until then, `App.svelte` keeps it as `$state.raw`.
- Tone: concise, light. Flavour variants are data in `flavour.ts`, easy to edit by the user.

## Steps
1. Add `log.ts` and keep every `ThrowEvent` as-is. Tests for `logEntry`.
2. `RoundLog.svelte`, wired in `App.svelte` to keep all shots of the round. Replace the one-shot `story` aside. Keep the pre-shot tooltip.
3. Make the breakdown reuse `Reasons.svelte` (no new table).
4. Add `category` to `Reason` (optional) and tag sources in `throw.ts`, `putt.ts`, `basket-zones.ts`, `trees.ts`, `lines.ts`.
5. `flavour.ts` with variants for the current outcomes (release clean, wobbly, shank; leaves; trunk; putt make and miss; OB). Replace fixed message strings with flavour calls where a check exists.
6. Name luck in the line when it was a top-two factor.
7. Add persistence hooks later through `local-saves` (log is part of the save).

## Tests
- `log.test.ts`: entries append, nothing mutated, `JSON.stringify` round trip.
- `flavour.test.ts`: the same check and stroke give the same line. Different strokes can give different variants. A check whose top negative is Luck names luck. A check with no reasons falls back to the plain outcome label.
- Existing sim tests stay green (events themselves do not change).

## Out of scope
- Tilt-dependent tone (`tilt-anger.md` suggestion).
- Sound, animation of log entries.

## Open questions for the user
- Should the log persist across rounds, or reset per round? Recommend per round, with the final round summary kept in stats.

## Done when
- [ ] The log shows every shot of the hole with its breakdown, newest open.
- [ ] Flavour lines come from reasons and are deterministic per seed.
- [ ] Luck is named in the text when it mattered.
- [ ] `pnpm typecheck && pnpm test && pnpm lint` pass.
