---
status: ready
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
- `describeConditions(conditions, character): string` for the weather line shown at a hole start (vague at low Read, `ideas/weather.md`).
- `Conditions` type and `conditionsFor(course, holeIndex, seed): Conditions`.

B starts with fixtures that match these signatures, then swaps in A's exports when they exist on the merged branch.

## Requests from B
(none yet)

## Done when
- [ ] Both branches build alone from the base.
- [ ] A merge of both branches typechecks after swapping fixtures for real exports.
