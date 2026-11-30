---
status: review
size: L
path: critical
ideas: [skill-scoring.md, aimed-shots.md]
depends-on: [a1-modifiers-and-character]
---
# A2: Skill tree v1

## Goal
Skills live in a data-driven tree. Buying a node costs skill points, can require other nodes, and either improves a chance (chance skill) or unlocks an ability (unlock skill, such as Planned Putt, hyzer line, forehand). The tester profile stops being a hack: it is a character with the nodes bought.

## Source ideas
- `ideas/skill-tree.md` (draft, user-directed for this round): skills unlock other skills, two kinds (chance and unlock).
- `ideas/aimed-shots.md` (accepted): Planned Shot unlocked separately for putts, upshots and drives. Beginner starts with none.
- `ideas/skill-progression.md` (draft, 12k AI proposal): use only as a node source. Everything in it is *(suggestion)*.
- The user has not reviewed the tree. Keep content small and data-only so it is easy to change.

## Current code
- `packages/sim/src/player.ts`: unlock lists `plannedShots`, `lines`, `throwTypes`, `shotHeights`.
- `packages/sim/src/planned.ts`: `checkPlannedShot` reads those lists.

## Design
`packages/sim/src/skill-tree.ts`:
```ts
type SkillNode = { id: SkillId; name: string; description: string; cost: number; requires: readonly SkillId[]; kind: 'chance' | 'unlock'; effects: readonly SkillEffect[] };
type SkillEffect =
  | { type: 'unlock'; what: 'plannedShot' | 'line' | 'throwType' | 'shotHeight'; value: string }
  | { type: 'modifier'; roll: RollKind; kind: 'chance' | 'distance' | 'scatter'; value: number };
const skillTree: readonly SkillNode[];
const canBuySkill: (c: Character, id: SkillId) => { ok: true } | Refusal;
const buySkill: (c: Character, id: SkillId) => Character | Refusal;
const unlocksOf: (c: Character) => Unlocks;
```
- Modifier effects feed A1's `ModifierSource`.
- First node set *(suggestion)*: about 12 nodes. Unlocks: planned-putt, planned-upshot, planned-drive, line-hyzer, line-anhyzer, throw-forehand, shot-low-ceiling. Chance: driving 1 and 2, putting 1 and 2, touch, rollout. Costs 1 to 3 points.
- Skill points come from levels or progress. Source is undecided (T-01, T-02), so expose `awardSkillPoints(c, n)` and let the career and round code decide when.
- Golf scoring: a chance skill node moves the skill one stroke toward par or under.

## Steps
1. Types and a 12-node tree with validation tests (no cycles, ids unique, requires exist).
2. `canBuySkill` and `buySkill`, `awardSkillPoints`, tests.
3. `unlocksOf` and wire it into `playerFromCharacter` so Planned Shot checks use the character.
4. Modifier effects into A1's sources.
5. `testerCharacter` becomes "beginner plus the unlock nodes".

## Tests
Cycle check, purchase rules (points, requires, already bought), unlock effects reach `checkPlannedShot`, modifier effects appear in reasons.

## Out of scope
Skill progress from use, respecs, the 20-plus skills of `skill-progression.md`, caddies, stances.

## Built (2026-12-01)
- `skill-tree.ts`: 14 nodes (7 unlock, 7 chance), effects `unlock`, `skill` (moves a golf-scored skill one stroke, so labels stay "Bogey" etc.) and `modifier` (plain bonus, named after the node in the reasons). `validateSkillTree` checks unique ids, known requires, cycles, kind versus effects.
- `canBuySkill`, `buySkill` (returns `Character | Refusal`, tell them apart with `'allowed' in result`), `awardSkillPoints`, `unlocksOf`, `skillLevelsOf`, `skillModifiers`.
- `playerFromCharacter` uses the tree. `testerCharacter` is a beginner plus every unlock node; its `Player` is identical to the old `tester` (golden tests unchanged).
- Tests in `skill-tree.test.ts`.

## Open questions for the user
Skill point sources (`awardSkillPoints` is the seam, nothing calls it). Which tree shape (tracks, milestones, perks). Cost scale. *(suggestion)* All 14 nodes, costs, the +5 Soft hands putt bonus, +40% Rollout, one luck node, and that Low ceiling needs Big Brained Upshot.

## Done when
- [x] Beginner cannot Planned Shot until the node is bought.
- [x] Checks green.
