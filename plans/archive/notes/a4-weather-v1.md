---
status: review
size: L
path: critical
ideas: [weather.md]
depends-on: [a1-modifiers-and-character]
---
# A4: Weather v1

## Goal
Weather exists in the sim, affects the roll through modifiers, ties to gear (A3), and is shown to the player through their Perception attribute (vague at the bottom, precise at the top).

## Source ideas
- `ideas/weather.md` (accepted, per working copy): wind, rain, snow. Perception hides detail: lowest perception gives only vague log text, highest gives animated wind lines. A crude wind engine with a prevailing direction, stronger on hilltops, shelter behind groups of objects, gusts with a minimum gust time. Course condition sets min and max wind.
- Suggestions in the file (headwind turns discs over, tailwind fades, rain lowers grip and roll, snow, heat, fog, lightning) are unconfirmed *(suggestion)*.
- `ideas/ground-surfaces.md` (draft) for wet ground, `ideas/gear-*.md` for ties.

## Current code
- `packages/sim`: no wind or weather. `flight.ts` is a cosmetic parabola. `course-format` has `Surface`. The `Hole` has no conditions field.
- `packages/renderer`: no particles or wind visuals.
- Roll code reads `elevationAt` for roll-out only.

## Design
`packages/sim/src/weather.ts` (pure, seeded, no time):
```ts
type Conditions = { readonly wind: { readonly dir: number; readonly speed: number }; readonly rain: 0 | 1 | 2; readonly temperature: number; readonly timeOfDay: 'day' | 'dusk' | 'night' };
type WeatherSpec = { windMin: number; windMax: number; prevailingDir: number; rain: number; ... };   // added to Course and optionally Hole (format version bump with migration)
const conditionsFor: (course: Course, holeIndex: number, seed: number) => Conditions;
const windAt: (conditions: Conditions, hole: Hole, point: Vec2) => { dir: number; speed: number };   // hilltop boost, tree-cluster shelter
const weatherSource: ModifierSource;    // headwind/tailwind/crosswind on distance and scatter, rain on grip, dusk on accuracy
const describeConditions: (c: Conditions, character: Character) => string;   // Perception decides detail
```
- Gusts: wind speed steps through a seeded sequence per throw index with a minimum hold (`minGustThrows`), never from `Math.random`.
- Conditions are part of state (`RoundState.conditions`), serialisable.
- Weather rolls use `Rng` passed in. Weather generation uses its own seed derived from the round seed so it never consumes the throw RNG.
- Gear ties via A3 `ConditionTest`: rain jacket and chalk bag in rain, sunglasses by day, cap in sun.
- Renderer: a thin `mountWeather(view, conditions, perception)` with rain streaks and wind lines, only at high perception. Keep optional. If it blows the budget, ship sim-only and note the gap.

## Steps
1. `Conditions`, `WeatherSpec`, format change (`weather?` on `Course`, migration, tests).
2. `conditionsFor` deterministic with tests (same seed, same weather).
3. `windAt` with hill and shelter, tests.
4. `weatherSource` modifiers and reasons, tests with fixed seeds.
5. `describeConditions` by perception level.
6. Renderer wind lines and rain (optional, last).
7. Expose the pieces B needs (`describeConditions`, `conditionsFor`).

## Tests
Determinism, wind bounds, min gust time, headwind lowers distance, rain lowers grip chance, the reason says "headwind" and its value, the log text changes with perception.

## Out of scope
Snow and ice ground, lightning, fog, freeze map, heat and stamina.

## Built (2026-12-01)
- `course-format`: optional `weather?: WeatherSpec` on `Course` and `Hole` (additive, so **no version bump and no migration**; a hole's fields override the course's). Validated in `parseCourse`, tests in `weather.test.ts`.
- `conditions.ts`: `Conditions` (with optional `gusts`), `ConditionTest`, `conditionHolds`.
- `weather.ts`: `conditionsFor(course, holeIndex, seed)` on its own seed stream (never touches the throw RNG), gusts with a minimum hold of 2 throws, `windAt` (gusts by throw number, hilltop boost, tree shelter), `weatherSource`, `readLevelOf`, `describeConditions`. Calm when no spec.
- Effects: headwind (chance and range), tailwind (range), crosswind (chance and scatter), rain (grip on throws and putts, shorter roll-out), dusk and night (accuracy). Wind effects need the hole, so previews without a hole show rain and light only. Lay-ups and tap-ins ignore weather.
- `RoundState.conditions?`, `createRound(hole, player, seed, conditions?)`, `throwIndex` comes from strokes.
- Gear ties through `ConditionTest` (A3), see `weather.test.ts`.
- Renderer: `HoleView.setWeather(conditions | undefined, perception)`. Rain is always drawn, wind lines only at perception level 2. Spec function tested, the WebGL part is not (no browser check done).

## User direction 2026-12-01
- Weather is always there. `RoundState.conditions` is required and `createRound` defaults to `calmDay` (fine, no wind). A course with no weather spec gives `calmDay`.
- Rain follows perception. `Player.perception` (0 to 2) comes from the attribute table. At 0 the start-of-hole text only says things like "It might be raining, but you are not sure." (three lines, picked from the conditions, never random; shown on every wet hole and on about a quarter of dry ones so the line proves nothing). At 1 it says "It is wet out.", at 2 it names raining or pouring. The breakdown label follows the same rule ("Maybe rain (you can't tell)"), but the grip penalty still applies and shows its value. Baseline Read 2 counts as no perception, so a fresh character always gets the unsure line when it rains.
- Also hidden by perception (user said yes): wind (at 0 the breakdown says "Wind (you can't tell which way)", at 1 it names headwind or crosswind, at 2 it adds m/s), dusk and night (at 0 "Light (you can't tell)" and a guessing line that also shows on about a fifth of fine days), and any gear line that only applies in some weather ("something about the weather, you can't tell what"). Numbers never change, only the words. Temperature is only ever shown at level 2.

## Open questions for the user
Wind effect sizes are *(suggestion)*, all in `weatherTuning` (`tuning.ts`). Three perception levels (vague, direction, numbers) at Perception 3 and 5 *(suggestion)*. Course-level and per-hole weather are both supported. The compass (-z is north) is a guess. Putts ignore wind. Rain always visible even at low Read, only wind lines are gated. Snow, ice, fog, lightning, heat and stamina are not built.

## Done when
- [x] A windy hole plays visibly differently and the reasons say why (sim reasons and renderer wind lines; browser look not checked).
- [x] Checks green.
