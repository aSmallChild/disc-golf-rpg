---
status: ready
size: L
path: critical
ideas: [weather.md]
depends-on: [a1-modifiers-and-character]
---
# A4: Weather v1

## Goal
Weather exists in the sim, affects the roll through modifiers, ties to gear (A3), and is shown to the player through their Read attribute (vague at the bottom, precise at the top).

## Source ideas
- `ideas/weather.md` (accepted, per working copy): wind, rain, snow. Perception hides detail: lowest Read gives only vague log text, highest gives animated wind lines. A crude wind engine with a prevailing direction, stronger on hilltops, shelter behind groups of objects, gusts with a minimum gust time. Course condition sets min and max wind.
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
const describeConditions: (c: Conditions, character: Character) => string;   // Read decides detail
```
- Gusts: wind speed steps through a seeded sequence per throw index with a minimum hold (`minGustThrows`), never from `Math.random`.
- Conditions are part of state (`RoundState.conditions`), serialisable.
- Weather rolls use `Rng` passed in. Weather generation uses its own seed derived from the round seed so it never consumes the throw RNG.
- Gear ties via A3 `ConditionTest`: rain jacket and chalk bag in rain, sunglasses by day, cap in sun.
- Renderer: a thin `mountWeather(view, conditions, readLevel)` with rain streaks and wind lines, only at high Read. Keep optional. If it blows the budget, ship sim-only and note the gap.

## Steps
1. `Conditions`, `WeatherSpec`, format change (`weather?` on `Course`, migration, tests).
2. `conditionsFor` deterministic with tests (same seed, same weather).
3. `windAt` with hill and shelter, tests.
4. `weatherSource` modifiers and reasons, tests with fixed seeds.
5. `describeConditions` by Read level.
6. Renderer wind lines and rain (optional, last).
7. Expose the pieces B needs (`describeConditions`, `conditionsFor`).

## Tests
Determinism, wind bounds, min gust time, headwind lowers distance, rain lowers grip chance, the reason says "headwind" and its value, the log text changes with Read.

## Out of scope
Snow and ice ground, lightning, fog, freeze map, heat and stamina.

## Open questions for the user
Wind effect sizes are *(suggestion)*. How many Read levels (3 suggested: vague, direction, full). Course-level weather only, or per hole?

## Done when
- [ ] A windy hole plays visibly differently and the reasons say why.
- [ ] Checks green.
