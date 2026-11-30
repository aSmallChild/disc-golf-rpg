---
status: review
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
- Attribute effects: Arm -> `maxRange`, Touch -> release and putt, Composure -> reserved for nerves (no effect yet), Perception -> what the character notices (weather text and labels, see a4). *(suggestion)*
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

## Built (2026-12-01)
- `modifiers.ts`: `Modifier`, `RollContext`, `RollEnv`, `collectModifiers`, `toReasons`, `totalOf`, `scaledBy`, `characterSource`. Only `chance` modifiers become reasons. `distance` scales range (release) or roll-out (roll), `scatter` scales spread.
- `conditions.ts`: `Conditions` type and `calmDay` (A4 builds on them).
- `character-player.ts`: `playerFromCharacter`, `beginnerCharacter`, `testerCharacter`. `Player.rules` (optional, plain data) carries everything derived from attributes, skills and gear. `beginner` and `tester` are derived.
- `tuning.ts`: all new numbers (Arm 6 m per point, Touch 3 points per point, baseline attribute 2).
- Release, release range, scatter, roll-out, putt, planned putt and tree rolls all go through the pipeline. A tap-in and a lay-up skip character modifiers (gimme and safe shot).
- `RoundState.conditions?` and `createRound(hole, player, seed, conditions?)`. `envOf(state)` feeds the hole and weather to sources. `Player` is kept as the roll view, so `RoundState` stays small.
- Golden hashes (`golden.test.ts`) prove identical events for fixed seeds.

## Attribute engine (user direction 2026-12-01)
The user will review attributes in detail later; for now the engine matters. `attributes.ts` holds one table (`attributeEffects`) saying what each attribute does: roll modifiers, range, carry weight, perception, or reserved (waiting for a system). Everything else asks it (`attributeModifiers`, `rangeAdjustment`, `carryCapacity`, `perceptionOf`). `rollAttributeCheck` / `attributeCheckChance` give any system a seeded, reasoned d100 check on an attribute. Added `strength` to `AttributeId`. **Perception** was `read` until 2026-12-01 (renamed at the user's request; it is the default name until a better one turns up). Name ideas for the review, none chosen: Perception, Awareness, Nous, Senses, Eye, Savvy, Spot, Instinct, Vision, Observance. Rename = change `AttributeId` and `attributeLabels`. Numbers in `attributeTuning`.

## Open questions for the user
- Confirm attribute names (`AttributeId`). Until then they are *(suggestion)*.
- Skill level to chance: 5 points per stroke is a placeholder.
- *(suggestion)* Arm: 6 m range per point from 2. Touch: 3 chance points per point from 2, on releases and putts. Composure, Stamina, Swagger, Disc IQ do nothing yet.
- *(suggestion)* Tap-ins and lay-ups ignore character modifiers.

## Done when
- [x] No roll builds chances outside modifier sources (`modifiers.ts` pipeline; each roll file supplies its own base source and composes it with `characterSource`).
- [x] `pnpm typecheck && pnpm test && pnpm lint` pass, old tests unchanged (golden hashes in `golden.test.ts` recorded before the refactor).
