---
status: done
size: S
path: critical
ideas: [skill-scoring.md, item-design-principle.md, player-stats.md]
depends-on: []
---
# Character contract (shared by path A and path B)

## Goal
Two branches build in parallel without colliding. This note says who owns what and which types are shared.

## The two paths
| | Path A: Systems | Path B: Menus and career |
|---|---|---|
| Branch | `path-a/systems` | `path-b/ui-career` |
| Owns | `packages/sim/**` (except `character.ts` fields B depends on, see below), `packages/renderer/**` (weather visuals only), sim tests | `apps/game/**`, new `packages/career/**`, `packages/save/**` (if created by B), UI tests |
| Notes | a1 to a4 | b1 to b6 |
| Base | `origin/planning/two-paths` | same |

## Shared types
`packages/sim/src/character.ts` (committed in the base): `Character`, `Attributes`, `AttributeId`, `Loadout`, `ItemSlot`, `ItemSummary`, `SkillId`, `ItemId`, `newCharacter`.

Rules:
- Path A owns the file. It may **add** fields and attributes. It must not rename or remove existing ones without editing this note.
- Path B reads these types and never edits `packages/sim`. If B needs a new field, add it under "Requests from B" below, and use a fixture in `apps/game/src/fixtures/` until A lands it.
- Conflicts at merge time: sim files go to A's version, `apps/game` files go to B's version.

## What B needs from A (the interface B codes against)
All exported from `@dgrpg/sim`, pure, plain data:
- `skillTree: readonly SkillNode[]` and `buySkill(character, id): Character | Refusal` plus `canBuySkill`. `SkillNode = { id, name, description, cost, requires: readonly SkillId[], kind: 'chance' | 'unlock' }`.
- `catalogue: readonly ItemSummary[]` and `itemEffects(id)` for tooltips: `readonly string[]` of short effect lines.
- `equip(character, id): Character | Refusal`, `unequip(character, slot): Character`.
- `playerFromCharacter(character): Player` (the sim's `Player` type stays, now derived).
- `describeConditions(conditions, character): string` for the weather line shown at a hole start (vague at low Perception, `ideas/weather.md`).
- `Conditions` type and `conditionsFor(course, holeIndex, seed): Conditions`.

B starts with fixtures that match these signatures, then swaps in A's exports when they exist on the merged branch.

## Requests from B
- Skill points have no source. B starts new characters with 3 (`careerData.startingSkillPoints` in `packages/career/src/data.ts`). A could define how points are earned (round results, level) and change that number.
- `Refusal` is used as `{ allowed: false, why: string }`, matching `packages/sim/src/planned.ts`. B's fixtures use that shape, so A's `buySkill`, `equip` should return the same.
- `SkillNode`, `Conditions` and `Refusal` types need to be exported from `@dgrpg/sim` so `sim-adapter.ts` can re-export them.
- B's fixture `playerFromCharacter` fills the existing placeholder `Player`. Real item effects (gain and cost per item) should come from `itemEffects(id)` lines that match what the sim applies.

## Landed from A (2026-12-01, branch `path-a/systems`)
All of "What B needs from A" is exported from `@dgrpg/sim` with the listed signatures: `skillTree`, `SkillNode` (also has `effects`), `canBuySkill`, `buySkill`, `awardSkillPoints`, `catalogue` (items also carry `hooks` and `tradeOff`), `itemEffects`, `equip`, `unequip`, `playerFromCharacter`, `beginnerCharacter`, `testerCharacter`, `Conditions`, `conditionsFor`, `describeConditions`, plus `readLevelOf`. `buySkill` and `equip` return `Character | Refusal`; tell them apart with `'allowed' in result` (`Refusal = { allowed: false, why }`). `canBuySkill` returns `{ ok: true } | Refusal`. Added to `Character`: nothing. `createRound(hole, player, seed, conditions?)` takes weather as an optional fourth argument. Derive the `Player` with `playerFromCharacter(character)`.

## Changes from A after the first landing (2026-12-01)
- `AttributeId` `read` is now `perception` (user's choice of default name; `attributes.perception`). `readLevelOf` is gone, use `perceptionOf`. `HoleView.setWeather` takes the perception level.
- `AttributeId` and `Attributes` gained `strength`. A fixture that builds `Attributes` by hand needs it; `newCharacter` already has it.
- `RoundState.conditions` is required (default `calmDay`). `createRound(hole, player, seed, conditions?)` is unchanged for callers.
- New exports: `addToInventory` (refuses over the carry limit), `carryCapacity`, `carriedWeight`, `itemWeight`, `perceptionOf`, attribute checks. `Item` has `weight` (kg).
- `describeConditions` hides rain from low perception, see a4.

## Done when
- [x] Both branches build alone from the base (B checked: typecheck, tests, lint, build pass).
- [x] A merge of both branches typechecks after swapping fixtures for real exports (2026-12-01: merged into master, `apps/game/src/sim-adapter.ts` re-exports `@dgrpg/sim`, fixtures deleted; typecheck, 250 tests, lint, build pass).

## Path B status
B reaches A's work through `apps/game/src/sim-adapter.ts` only. To merge: replace the re-exports in that file with `@dgrpg/sim` imports and delete `apps/game/src/fixtures/`. `sim-adapter.test.ts` then checks the real exports.
