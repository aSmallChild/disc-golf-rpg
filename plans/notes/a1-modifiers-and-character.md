---
status: ready
size: L
path: critical
ideas: [skill-scoring.md, skill-feedback.md, luck.md, item-design-principle.md]
depends-on: [character-contract]
---
# A1: Chance modifiers and the Character

## Goal
Make the sim ready for the overarching mechanics. Every chance is built from a list of modifiers (source, value, reason), and those modifiers come from a `Character` (attributes, skills, gear) and from conditions. After this, adding a skill, an item or weather means adding modifier sources, not editing roll code.

## Source ideas
- `ideas/skill-scoring.md` (accepted): skills use golf scoring, +2 bad to -2 good, start survivable but clearly bad. Gear can backfire at low skill.
- `ideas/skill-feedback.md` (accepted): every roll reports why. The `Reason` list already exists.
- `ideas/luck.md` (accepted): luck is an attribute and a skill, small passive influence. Sizing is *(suggestion)* in `plans/notes/luck-v1.md`.
- `ideas/item-design-principle.md` (accepted): gear has several hooks and a trade-off.
- `ideas/character-stats.md` (draft): attribute list is a *(suggestion)* and only Composure is confirmed. Keep names in one place (`AttributeId`) so a rename is one edit.

## Current code
- `packages/sim/src/player.ts`: placeholder `Player` (`skills.driving`, `skills.putting`, `luck`, `maxRange`, unlocks lists), `beginner`, `tester`.
- `packages/sim/src/throw.ts`, `putt.ts`, `planned.ts`, `trees.ts`, `basket-zones.ts`: each builds chances and `Reason`s inline from `Player`.
- `packages/sim/src/events.ts`: `Reason` type.
- `packages/sim/src/character.ts`: shared contract types (base commit).

## Design
New file `packages/sim/src/modifiers.ts`:
```ts
type RollKind = 'release' | 'scatter' | 'tree' | 'landing' | 'roll' | 'putt';
type Modifier = { readonly roll: RollKind; readonly source: string; readonly label: string; readonly value: number; readonly kind: 'chance' | 'distance' | 'scatter' };
type ModifierSource = (ctx: RollContext) => readonly Modifier[];
const collectModifiers = (ctx: RollContext, sources: readonly ModifierSource[]) => Modifier[];
const toReasons = (mods: readonly Modifier[]): readonly Reason[];
```
`RollContext` = `{ character, conditions, shotKind, throwType, line, distance, lie }` (plain data).
- Skill level to value mapping goes in one table: `skillModifier(level): number` (golf score to percentage points) *(suggestion: 5 points per stroke)*.
- `playerFromCharacter(character): Player` derives the old `Player` so existing code keeps working. Migrate `throw.ts`, `putt.ts`, `trees.ts` to read modifiers one roll at a time, one commit per file, tests green after each.
- Attribute effects: Arm -> `maxRange`, Touch -> release and putt, Composure -> reserved for nerves (no effect yet), Read -> reserved for weather info. *(suggestion)*
- `Player` can stay as the roll-facing view. `beginner` and `tester` become characters: `beginnerCharacter`, `testerCharacter` (tester has every unlock).

## Steps
1. Add `modifiers.ts` with types, `collectModifiers`, `toReasons`, tests.
2. Add `playerFromCharacter`, `beginnerCharacter`, `testerCharacter`. Test: `playerFromCharacter(beginnerCharacter)` equals today's `beginner`.
3. Route the release roll through modifiers. Existing tests must still pass with identical seeds.
4. Same for scatter, tree, putt, roll.
5. `RoundState` takes a `Character` (or keeps `Player` derived, pick the smaller diff) and `apply` is unchanged for callers.
6. Expose `previewChance` and `previewReasons` with modifier sources named in the reasons.

## Tests
- Same seed, same outcome as before the refactor for `beginner` and `tester` (golden tests).
- A character with one extra skill changes only the chance it should, and the reason names the source.
- Modifier ordering is stable.

## Out of scope
Luck spread (`luck-v1`), nerves, tilt, AP, gear and skills content (A2, A3), weather (A4).

## Open questions for the user
- Confirm attribute names (`AttributeId`). Until then they are *(suggestion)*.
- Skill level to chance: 5 points per stroke is a placeholder.

## Done when
- [ ] No roll builds chances outside `modifiers.ts` sources.
- [ ] `pnpm typecheck && pnpm test && pnpm lint` pass, old tests unchanged.
