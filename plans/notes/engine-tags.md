---
status: in-progress
size: L
path: critical
ideas: [item-design-principle.md, skill-feedback.md, skill-scoring.md]
depends-on: []
---
# Engine: tags, effects and hooks

## Goal
One mechanism decides how anything (skill, attribute, gear, weather, ground, status like tilt) changes anything the player does. Adding a mechanic means adding data (an Effect), never a new branch in `throw.ts`, `putt.ts` or `trees.ts`.

## Why now
`modifiers.ts` already implements about 60% of this, but three things stop it scaling:
- **Closed lists.** `RollKind` is a fixed union and `ConditionTest` is a fixed struct (rain, time, temperature, wind). A new condition (ground type, disc type, nerve level, shot height) means editing the type and every `switch`.
- **Three effect shapes** that mean the same thing: `ItemHook` (`gear.ts`), `SkillEffect` (`skill-tree.ts`) and `Modifier` (`modifiers.ts`). Each has its own conversion code, and tooltips (`hookText` in `gear.ts`) duplicate the logic.
- **Modifiers only change numbers on rolls.** Reactions (a bad shot raises tilt, a long putt raises nerve), costs (AP) and unlocks (Planned Shots) each have their own special-case code.

## Design

### 1. Tags are strings with a path
`'disc/putter'`, `'weather/rain/heavy'`, `'shot/drive/backhand'`, `'ground/rough'`, `'state/tilt/high'`, `'roll/release'`.
- **Hierarchy is data, not inheritance.** A tag *implies* its path ancestors: having `weather/rain/heavy` also means having `weather/rain` and `weather`. Extra links (a DAG) live in one table: `implies: { 'disc/putter': ['disc/understable'] }`.
- Closure is computed once per situation into a `ReadonlySet<Tag>`. Matching is then set lookups.
- Tags are an open list. Adding one is adding a string to the registry (`tags.ts`) so typos fail typecheck or a startup validation test.

### 2. Situation: what is true right now
`situationOf(state, action): ReadonlySet<Tag>` is the only function that reads the world. It gathers tags from:
- the action (`roll/release`, `shot/drive`, `shot/forehand`, `shot/planned`)
- the disc (`disc/putter`, `disc/worn`)
- the hole and lie (`ground/rough`, `ground/water-near`, `distance/long`)
- conditions (`weather/rain`, `weather/wind/strong`, `time/dusk`). Numeric inputs become tags through thresholds in one table (`wind >= 4 -> weather/wind/strong`). This replaces `ConditionTest`.
- character state (`state/nerve/high`, `state/tilt/meltdown`)

Nothing else reads the world to decide an effect. That keeps "why did this happen" answerable in one place.

### 3. Effect: the one data shape
```ts
type Effect = {
  id: string;                    // 'gear:chalk-bag#dry-grip'
  source: Source;                // { type: 'skill'|'gear'|'attribute'|'weather'|'ground'|'state', id }
  hook: HookName;                // when it runs, see 4
  when: TagMatch;                // { all?: Tag[]; any?: Tag[]; none?: Tag[] }
  change: Change;                // what it does, see 5
  label: string;                 // shown in the breakdown (transparent feedback)
  scaling?: { skill: GolfSkill; perStroke: number; backfireAt?: { score: number; value: number } };
};
```
Skills, items, weather rules, ground rules and statuses all compile to `Effect[]` (`effectsOf(skill)`, `effectsOf(item)`). `ItemHook`, `SkillEffect` and `Modifier.when` are removed once migrated. `item-design-principle` becomes a test: every item yields at least two effects and one with a negative value.

### 4. Hooks: a short, closed list of moments
Closed on purpose. It is the engine's API, and a reader can learn it in a minute.

| Hook | Runs | Effect `change` can |
|---|---|---|
| `available` | building the action menu | unlock or lock an action, shot type, line, height |
| `cost` | before committing | change AP cost |
| `chance` | resolving a roll | add percentage points |
| `distance` / `scatter` | resolving a throw | scale by percent |
| `after` | after the outcome is known | emit state changes (tilt, nerve, wear, XP) |

`resolve(state, action, rng)` stays the only entry point. It runs `situationOf`, selects `effects.filter(hook, when)`, folds them, rolls, then runs the `after` hook. Effects never call the RNG and never mutate state. `after` effects return plain `StateChange` values that the reducer applies.

### 5. Change: what an effect can do (discriminated union)
```ts
type Change =
  | { type: 'add'; stat: Stat; value: number }          // chance points
  | { type: 'scale'; stat: Stat; percent: number }      // distance, scatter, AP cost
  | { type: 'unlock'; what: UnlockTarget }
  | { type: 'emit'; change: StateChange };              // after hook only
```
`Stat` is also a tag path (`chance/putt`, `distance/release`, `cost/ap`), so an effect can target a family: `chance` matches every chance roll, `chance/putt` only putts.

### 6. Stacking and order
Fixed phases: base, then all `add`, then all `scale` (summed, then applied once), then clamp. Inside a phase, order is source priority then `id`, so the breakdown is stable and deterministic. An optional `stackGroup` stops duplicates (two hats).

### 7. Explanation falls out of resolution
`resolve` returns `{ outcome, applied: AppliedEffect[] }`. `applied` is what `toReasons` produces today. Transparent feedback (pillar) and the in-game "why" need no extra code. A dev-only `explain(situation)` lists every effect that was considered and why it did or didn't match. This is the answer to "I can't tell what is happening".

### 8. Package layout
New files in `packages/sim/src/engine/`: `tags.ts` (registry, `implies`, closure), `situation.ts`, `effect.ts` (types), `resolve.ts` (select, fold), `thresholds.ts`. Content stays where it is (`gear.ts`, `skill-tree.ts`, `weather.ts`) but only exports data plus `effectsOf`. No imports upward. Pure functions, no classes.

## Prototype status (2026-12-01, steps 1 and 2 built)
Code is in `packages/sim/src/engine/` (not yet used by `throw.ts`, `putt.ts` or `trees.ts`, and not exported from the sim index).
- `tags.ts`: `ancestorsOf`, `closureOf` (path ancestors plus the `implies` table), `validateTagTable`.
- `vocabulary.ts`: the tag list and `tagTable`. Stat tags (`chance/putt`, `distance/release`, ...) are generated from the roll names.
- `effect.ts`: `Effect`, `TagMatch`, `Change`, three hooks.
- `resolve.ts`: `situationOf`, `mismatch`, `resolveStat` (add, then summed scale, then clamp; stable order; stack groups; returns `applied` and `skipped` with reasons), `isUnlocked`, `afterChanges`.
- `weather-effects.ts` (step 3): `weatherRules(perception)` (rain and light as plain tag-conditioned data) and `weatherEffects(ctx)` (rules plus wind, which `windModifiers` in `weather.ts` computes per throw). `weather-parity.test.ts` checks numbers and breakdown lines against `weatherSource` for 3 perception levels, 54 weathers, 4 directions, every roll. One difference: breakdown order is now by source then id, so weather lines sort alphabetically (light, rain, wind) instead of wind, rain, light. The set of lines is identical.
- `adapter.ts`: `conditionTags` (numbers become bucket tags: hot from 25 C, cold to 5 C, strong wind from 6 m/s, all *(suggestion)*), `matchFromTest`, `effectsFromModifiers`. Temporary bridge.
- Tests: `engine.test.ts` (15 cases for hierarchy, matching, folding, unlocks, after) and `parity.test.ts`: for 5 characters (beginner, tester, all skills, with and without all 5 gear items) in 36 weathers for every roll and stat kind, the engine gives the same number as the old `characterSource` pipeline. All pass.

Changes to the design made while building:
- **Three hooks, not six.** `available`, `modify`, `after`. Which number a `modify` effect touches is the stat tag (`chance/putt`, `distance/release`, `cost/ap`), so `chance`, `distance` and `scatter` are not separate hooks.
- **Numbers become buckets.** The only numeric test in today's gear is "25 degrees or more". The adapter throws for a threshold with no bucket, so a new threshold forces a decision: add a bucket tag (the design's answer to open question 4).
- **Continuous sources compile to effects per throw.** `weatherSource` (wind head, tail and cross components) needs the hole, lie and direction. It stays code, but returns `Effect`s for this one throw; the effects it returns are still plain data and appear in the breakdown the same way. Not built yet (step 3).
- **Skill scaling** (`perStroke`, `backfire`) stays where `gearModifiers` computes it: it resolves to a number when the character is compiled to effects, so the engine never sees a skill formula.

## Steps (strangler migration, each step keeps `pnpm test` green)
1. **Write the vocabulary.** `tags.ts` with the tag list and `implies`. Test: closure of `weather/rain/heavy` includes `weather/rain` and `weather`. Test: every tag used in content is registered.
2. **Effect types and `resolve` fold** that output the existing `Modifier[]`. Golden test: for each `RollKind` and a spread of players and weather, new fold equals the old `collectModifiers` output. (Freeze the old output into a snapshot first.)
3. **`situationOf` and thresholds.** Replace `ConditionTest`/`conditionHolds`. Weather rules in `weather.ts` become tag-matched effects.
4. **Gear to effects.** `effectsOf(item)`; delete `ItemHook` and `gearModifiers`. Generate tooltips from effects (one `describeEffect`).
5. **Skills to effects.** `SkillEffect` `modifier` and `skill` cases become effects. `unlock` cases become `available`-hook effects. `unlocksOf` reads effects.
6. **Roll kinds to tags.** Remove `RollKind` as a closed union; `throw.ts`, `putt.ts`, `trees.ts` ask `resolve` with a tag.
7. **`after` hook.** Move tilt and nerve updates (`tilt-v1`, `nerve-meter-v1`) onto it. These are the first mechanics written purely as effects. If they are painful, the design is wrong; fix the design here.
8. **`cost` hook** for AP (`shot-clock-ap`).
9. **Dev explain panel** (debug overlay listing situation tags and applied/skipped effects).

## Tests
- `tags.test.ts`: closure, `implies` has no cycles, all content tags registered.
- `resolve.test.ts`: match any/all/none, phase order, stacking group, determinism (same input, same breakdown order).
- `migration.test.ts` (temporary): old pipeline equals new for the golden set. Delete after step 6.
- `items.test.ts`: each item has at least two effects and one negative.

## Out of scope
- Rewriting rolls, RNG or `trees.ts` internals.
- A scripting language or expression strings in data. Effects are plain data; if a case needs logic, add a `Change` type.
- UI redesign.

## Open questions for the user
1. **Tag names.** Are path tags (`weather/rain/heavy`) fine, or do you want a fixed set of categories (`weather`, `disc`, `ground`, `state`, `action`) with plain values? Paths give hierarchy for free; categories read slightly simpler.
2. **Multiple parents.** OK with an `implies` table for non-tree relations (a putter is also understable)? Without it, hierarchy is a strict tree.
3. **Reactions in scope?** Do tilt and nerve go through `after` effects now (step 7), or stay hard-coded until the core is migrated?
4. **Does an effect ever need to read numbers**, like "bonus grows with distance"? Proposed answer: no, bucket it into tags (`distance/long`). Say if you need continuous values.

## Done when
- [ ] No file outside `engine/` and content data mentions a specific skill, item or weather.
- [ ] `ItemHook`, `SkillEffect`, `ConditionTest`, `RollKind` union are gone.
- [ ] Adding "wet-grip gloves" is a data entry plus a test, no logic edits.
- [ ] `explain` shows, for any shot, every tag and every effect considered.
