---
tags: []
status: draft
related: [../ideas/overview.md, ../docs/plan.md]
---
# Plan archive (read only)

Snapshot of the old `plans/overview.md` taken 2026-12-01 before the reset. Kept for history. It mentions agents, skills and branches (`dgrpg-coursegen`, `implementation-planning`, path A and B) that no longer exist. Current plan: [overview.md](overview.md).

# Implementation Plan Overview

Maintained by the **implementation-planning** skill (`.kiro/skills/implementation-planning/SKILL.md`). Only accepted ideas are planned. Last updated: 2026-11-30 (bootstrap round).

## Status review (after path A and B merged)
Checked on master: 31 test files, 250 tests, typecheck, lint and build all pass. The sections below this one describe the state *before* the merge and are partly stale. What is true now:
- **Built and in `review` (needs a browser check by you):** `course-files`, `round-loop` (in `packages/career/src/game.ts`), `local-saves` (`packages/save`), A1 to A4 (modifiers, skill tree, gear, weather), B1 to B6 (menu, character and course select, skills, inventory, shop, stats, career prototype).
- **Still ready and unbuilt:** `luck-v1`, `shot-clock-ap`, `nerve-meter-v1`, `tilt-v1`, `player-stats-v1` (B5 covers a first version), `course-editor`, `course-generation`.
- **Still open:** `round-log-and-tone` (in progress), `controllers-and-bot` (blocked on your decision), `RoundState` to `HoleState` rename (skipped during the two-path work).
- **UI polish (2026-12-01, user request):** shared theme tokens in `theme.css`, new `ScreenFrame`, `MainMenu` and `ShopScreen` (slot filters, buy/sell tabs, money counter tween, trade-off styling). The other screens inherit the new `.btn` and `.card` look. Remaining menu screens (landing, character and course select, skills, inventory, stats, career) still use their old layouts and are the next polish pass.
- **Next code step:** `shot-clock-ap`. `luck-v1` (seam, effects off) was built 2026-12-01.

## Next biggest step (before the merge, kept for history)
**Make the game a whole round on real course files.** The single hole plays well, but it is the only hole, it lives in code, and nothing carries over after the hole is holed. `course-files` then `round-loop` turn the prototype into a game that can hold every later mechanic (stats, nerves, saves, bots). Luck v1 can start in parallel because it touches only the sim.

## Two parallel paths (user direction, 2026-11-30)
The user wants the game ready for the overarching mechanics and wants the menus to take shape. Two branches run in parallel. They share one contract: [character-contract](archive/notes/character-contract.md) and `packages/sim/src/character.ts`. Several ideas below are still `draft`. The user directed this work, so they are planned, and every rule that is not from an accepted idea is marked *(suggestion)* in its note.

**Path A, systems** (branch `path-a/systems`): a character exists, chances come from skills, gear and weather.
| Order | Note | Size | Ideas |
|---|---|---|---|
| 1 | [a1-modifiers-and-character](archive/notes/a1-modifiers-and-character.md) | L | skill-scoring, skill-feedback, luck |
| 2 | [a2-skill-tree-v1](archive/notes/a2-skill-tree-v1.md) | L | skill-tree (draft) |
| 3 | [a3-inventory-and-gear](archive/notes/a3-inventory-and-gear.md) | L | item-design-principle, gear-* (draft) |
| 4 | [a4-weather-v1](archive/notes/a4-weather-v1.md) | L | weather |

**Path B, menus and career** (branch `path-b/ui-career`): main menu, characters, courses, skills, inventory with loadouts, stats, shop, then career.
| Order | Note | Size | Ideas |
|---|---|---|---|
| 1 | [b1-app-shell-and-menu](archive/notes/b1-app-shell-and-menu.md) (Review) | M | player-stats |
| 2 | [round-loop](notes/round-loop.md) (existing, Review) | L | skill-scoring |
| 3 | [local-saves](notes/local-saves.md) (existing, Review) | M | player-stats |
| 4 | [b2-character-and-course-select](archive/notes/b2-character-and-course-select.md) (Review) | M | player-stats, course-generation |
| 5 | [b3-skills-inventory-loadout-screens](archive/notes/b3-skills-inventory-loadout-screens.md) (Review, fixtures) | L | item-design-principle |
| 6 | [b4-shop](archive/notes/b4-shop.md) (Review) | M | item-design-principle |
| 7 | [b5-stats-screen](archive/notes/b5-stats-screen.md) (Review; uses [player-stats-v1](notes/player-stats-v1.md)) | L | player-stats |
| 8 | [b6-career-mode](archive/notes/b6-career-mode.md) (Review, prototype) | L | tournaments (draft), blocked until bots are confirmed |

Path A's `luck-v1`, `shot-clock-ap`, `nerve-meter-v1` and `tilt-v1` notes keep their order and come after A1. They are not in either agent's first run.

## 1. Current state
Measured from `packages/*/src` and `apps/game/src` (about 4,900 lines including config). I did not run the test suite in this round (`pnpm` was not on the shell path).

| Area | Built | Gap |
|---|---|---|
| `packages/course-format` | `Course`/`Hole`/`Grid`/`Tree`/`Region`/`Surface` types, `elevationAt`, `pointInPolygon`, `regionAt`, trunk and canopy radius helpers. Version 1 marked "placeholder shape". | No validation, no file loading, no multi-hole course in use. `courses/` is empty. |
| `packages/sim` | Seeded RNG. Standard Shot and Planned Shot throws with release roll, scatter, lines, throw types, low ceiling. Tree trunk and canopy encounters. Putts, Big Brained Putt with basket zones. Out of bounds and penalty. `apply(state, action)` with `checkAction`, `previewChance`, `previewReasons`. Golf-scored skills and luck. Tests for rng, trees, planned, basket zones, round, helpers. | `RoundState` is one player on one hole. `Surface` is ignored by the sim. No wind. No AP, nerves, tilt. Luck only touches trees. `Player` is a placeholder (driving, putting, luck, unlocks). |
| `packages/renderer` | Terrain mesh, trees (trunk and canopy), basket, tee, tilted camera views, orbit and pan, aim marker and regions, disc playback along sim legs, contact effects, lighting, palette. | Scene is built for one hole. Not checked whether it can swap holes. No shake or nerve visuals. |
| `packages/bots` | Empty. | No controller interface. |
| `apps/game` | One `App.svelte` (499 lines) with shot mode, line, throw type, height, putt choice, hover tooltip, `Reasons.svelte` breakdown. Testing profile has everything unlocked, beginner has nothing. | Hole is hard-coded in `apps/game/src/test-hole.ts`. No menu, scorecard, saves, stats. |

Accepted ideas vs code:
- `aimed-shots`: built for putt, upshot, drive. Aim-circle details (T-10 to T-13) are not accepted yet.
- `skill-feedback`: built (v1). Log tone T-18 accepted 2026-11-30, continued in `round-log-and-tone`.
- `skill-scoring`: scale and labels built. Gear backfire has no gear to attach to.
- `luck`: `Player.luck` exists, trees only. Idea fleshed out 2026-11-30 (luck knows desirable and undesirable outcomes). Seam planned in `luck-v1`, effects wait for review.
- `shot-clock`, `nerve-meter`, `tilt-anger`: nothing built. Planned.
- `course-generation`: nothing built. Hand-built files planned. Generation and analysis parked as nice-to-have.
- `player-stats`: nothing built. Planned (v1).
- `item-design-principle`: a rule for gear plans. No gear is accepted yet, so nothing to plan.

## 2. Critical path
Ordered by dependency, then by how much of the game each step unlocks.

1. [course-files](notes/course-files.md) (L). Courses live in `courses/`, validated, hot reloaded. Unlocks multi-hole play, the editor, generation.
2. [round-loop](notes/round-loop.md) (L). `GameState` with scorecard and hole flow, `App.svelte` split. Unlocks everything that needs "over a round": stats, nerves, saves, bots.
3. [luck-v1](notes/luck-v1.md) (S). Must-have, scoped down by the user: wire luck into every roll through one strength table, effects switched off until luck is reviewed. Sim-only, can run beside 1 and 2. Effects (`luck-effects`) wait in Blocked.
3b. [round-log-and-tone](notes/round-log-and-tone.md) (M). Must-have, already partly built (last-shot breakdown and 11 fixed messages). Continue with a persistent log and flavour lines from reasons. Can run beside 1 and 2.
4. [local-saves](notes/local-saves.md) (M). Versioned saves, export and import. Needed before stats are worth anything.
5. [player-stats-v1](notes/player-stats-v1.md) (L). Stats record, summary, full page, series drill-in.
6. [shot-clock-ap](notes/shot-clock-ap.md) (M). The AP budget. Every later pre-shot action spends from it.
7. [nerve-meter-v1](notes/nerve-meter-v1.md) (L). Needs the round (streaks, last holes) and AP (cost modifiers). Adds the first variance mechanic.
8. [tilt-v1](notes/tilt-v1.md) (M). Builds on nerves and the same streak data.
9. [controllers-and-bot](notes/controllers-and-bot.md) (M). Parked behind a user decision: no accepted idea describes bots, the item comes from the roadmap. It is cheap to do right after `round-loop` if confirmed.

After step 8 the next real gate is character-stats and skill-tree review (see section 5).

## 3. Kanban
| Blocked (needs review) | Ready | In progress | Review | Done |
|---|---|---|---|---|
| [controllers-and-bot](notes/controllers-and-bot.md) (M, no accepted idea, user confirms) | | [round-log-and-tone](notes/round-log-and-tone.md) (M, skill-feedback, luck), partly built | [course-files](notes/course-files.md) (L, course-generation), built, browser check by hand | |
| luck-effects (in [luck-v1](notes/luck-v1.md), luck, needs luck review) | | | | |
| | [round-loop](notes/round-loop.md) (L, skill-scoring, skill-feedback, aimed-shots), after course-files | | | |
| | [luck-v1](notes/luck-v1.md) (S, luck seam only, luck, skill-scoring, skill-feedback) | | | |
| | [local-saves](notes/local-saves.md) (M, player-stats), after round-loop | | | |
| | [player-stats-v1](notes/player-stats-v1.md) (L, player-stats, luck), after local-saves | | | |
| | [shot-clock-ap](notes/shot-clock-ap.md) (M, shot-clock, aimed-shots), after round-loop | | | |
| | [nerve-meter-v1](notes/nerve-meter-v1.md) (L, nerve-meter, luck), after shot-clock-ap | | | |
| | [tilt-v1](notes/tilt-v1.md) (M, tilt-anger, nerve-meter), after nerve-meter-v1 | | | |

Nice to have lane:
| Card |
|---|
| [course-editor](notes/course-editor.md) (L, course-generation) |
| [course-desirability](notes/course-desirability.md) (L, course-generation, luck), blocked on CG open questions |
| [course-generation](notes/course-generation.md) (L, course-generation), staged flow set up, run with `dgrpg-coursegen`; first stages blocked on gates |

## 4. Nice to have
Nothing else needs these.
- **course-editor**: hand-editing files plus hot reload is enough for the first courses.
- **course-desirability**: improves bots and luck on kicks. Blocked on CG-28, CG-31, CG-40 to CG-42.
- **course-generation**: the user said full generation is a nice-to-have, and on 2026-11-30 asked for a development flow to start it. The flow exists (`.kiro/agents/dgrpg-coursegen.json`, `.kiro/skills/course-generation-dev/SKILL.md`, stages G0 to G6 in the note). It stays off the critical path.
- `course-editor`: see kanban.

Moved to the critical path on 2026-11-30 (user): `round-log-and-tone`, `luck-v1`.

## 5. Blocked by review
Draft ideas worth planning once accepted, with the decision needed.

| Idea | Decision needed | Unblocks |
|---|---|---|
| [character-stats](../ideas/character-stats.md) | Which attributes (Int/Str/End/Per/Dex or Arm/Touch/Read/Composure/...) and Faith | Replaces the placeholder `Player` fields (`maxRange`, `composure`, `luck`). Gear, caddies, skills. Biggest blocker. |
| [skill-tree](../ideas/skill-tree.md) and [skill-progression](../ideas/skill-progression.md), [progression-lenses](../ideas/progression-lenses.md) | Skill point sources, how many skills, lenses | Real unlocks instead of the tester profile. Progress stats. |
| [disc-schema](../ideas/disc-schema.md) | Disc fields (speed, glide, turn, fade, plastic) | Disc choice in the shot UI, durability, familiarity, brands, dual wield. `disc.ts` has constants only. |
| [disc-loss-and-economy](../ideas/disc-loss-and-economy.md) | Lost-disc rules, money, game over | The "disc loss, money, game over" half of roadmap step 4. Stats 3 (disc accounting) and career earnings. |
| [shot-types](../ideas/shot-types.md) | Tombstone, hyzer flips, run-up rules. The idea file lags the code (lines, heights, throw types exist). | Stances, surface-dependent shots. |
| [ground-surfaces](../ideas/ground-surfaces.md) and [weather](../ideas/weather.md) | Surface effects, wind model | Sim use of `Surface` (CG-C1), wind (CG-C6), sunglasses, rain gear. |
| [tournaments](../ideas/tournaments.md) and [multiplayer](../ideas/multiplayer.md) | Stakes, coverage, spectators | Strong nerve stakes, deploy and multiplayer roadmap steps. |
| Aim circle notes T-10 to T-13 (in [aimed-shots](../ideas/aimed-shots.md)) | Add to the accepted file | Perception and strength tied aim info. |
| [luck](../ideas/luck.md) open questions (end of the file) | Size of "small passive", whether luck is a stat or also a streak, luck on unseen rolls, luck versus 0% rules, which suggestions are accepted | `luck-effects`. The seam in `luck-v1` is built first with all new strengths at 0. |
| Course-generation review rows CG-28, CG-31, CG-40 to CG-42, plus surface effects in [ground-surfaces](../ideas/ground-surfaces.md) | Answer or accept | Stages G1 (ground behaves) and the stance part of G2 in `course-generation`. |
| All gear ideas (`gear-*.md`), [caddies](../ideas/caddies.md) | Accept after `character-stats` and the item principle checks | Prep actions that make AP, nerves and tilt interesting. |

## 6. Questions for the user (scope-changing)
1. Is **bots and a card-mate** on the critical path (`controllers-and-bot`)? It has no accepted idea, only the roadmap.
2. **PNG layers or inline JSON** for course grids (`course-files`)? Built with the recommended default (PNG height and surface, JSON for the rest, 0.1 m height steps). Change it before more courses exist if you disagree.
3. Luck: answer the open questions at the end of `ideas/luck.md`. The seam is built with effects off, so this does not block anything.
3b. Decided 2026-11-30: log tone T-18 accepted, G0 format bump goes inside `course-files`, `packages/course-gen` approved.
4. `player-stats.md` has `related: []`, which breaks the link rule. Plan assumes links to `skill-feedback.md` and `character-stats.md`.

Nothing here blocks starting `course-files`.

## 7. Changelog
- 2026-12-01: Both paths merged into master. B's fixtures swapped for A's real exports in `apps/game/src/sim-adapter.ts` (only screen change: `SkillsScreen` reads `canBuySkill`'s `{ ok: true }`).
- 2026-12-01 (path A, user feedback): attribute `read` renamed `perception` (name ideas listed in a1). Wind, dusk and weather-dependent gear lines are hidden by perception like rain; numbers unchanged.
- 2026-12-01 (path A, user feedback): weather always present (default fine, no wind). Attribute engine table with checks (`attributes.ts`), `strength` added. Carry weight from Strength. Rain hidden by perception with witty unsure lines. See a1, a3, a4.
- 2026-12-01 (path A): A4 built and in Review. Optional `weather` in the course format (no version bump), `conditionsFor`, `windAt`, `weatherSource`, `describeConditions`, renderer `setWeather`. Path A finished: everything B needs is exported, see [character-contract](archive/notes/character-contract.md). See [a4](archive/notes/a4-weather-v1.md).
- 2026-12-01 (path A): A3 built and in Review. `gear.ts` with 5 starter items, `equip`, `unequip`, `itemEffects`, `ConditionTest`, backfire by skill. See [a3](archive/notes/a3-inventory-and-gear.md).
- 2026-12-01 (path A): A2 built and in Review. `skill-tree.ts` with 14 nodes, `buySkill`, `canBuySkill`, `awardSkillPoints`, `unlocksOf`; `tester` is now a character with the unlock nodes bought. See [a2](archive/notes/a2-skill-tree-v1.md).
- 2026-12-01 (path A): A1 built and in Review. Modifier pipeline, `playerFromCharacter`, `Player.rules`, `RoundState.conditions?`, golden seed tests. See [a1](archive/notes/a1-modifiers-and-character.md).
- 2026-11-30: User answers to the path B questions. Stroke cap par + 5. Career numbers kept as the starting point. Skill point source flagged for review. Five loadouts, two toggleable during a round, gear changes between holes limited to what was brought (`RoundKit`). Fairway hit is a tee shot landing on the fairway surface.
- 2026-11-30: Path B run (branch `path-b/ui-career`). Built B1 to B6 plus `round-loop` and `local-saves` without touching `packages/sim`: new packages `packages/career` (game loop, characters, loadouts, shop, stats, career model) and `packages/save` (versioned save file), screens in `apps/game` (menu, characters, landing, courses, skills, inventory, shop, stats, career, settings with export and import), and `apps/game/src/sim-adapter.ts` with fixtures for path A's skills, gear, weather and `playerFromCharacter`. All moved to Review; browser behaviour still to check by hand. Deviations: `GameState` and stats live in `packages/career` instead of sim, `RoundState` not renamed to `HoleState`, no component test library added. New numbers are *(suggestion)*s in `packages/career/src/data.ts` and `divisions.ts`.
- 2026-11-30: `course-files` built and moved to Review (steps 0 to 7). Format v2 with `migrate`, `parseCourse`, layer converters, `courses/test-meadow/` with three holes, loader, course picker, hot reload. Browser behaviour still to be checked by hand. Used the recommended defaults for the two open questions (PNG layers, 0.1 m height scale). Tests run with `node_modules/.bin/vitest` and `tsc`/`svelte-check`/`biome` directly because `pnpm` was not on the PATH.
- 2026-11-30: User feedback. `round-log-and-tone` moved to the critical path (partly built, rewritten with real gaps). `luck-v1` rescoped to a luck seam with effects off, effects held until luck review. Set up the course-generation development flow: agent `dgrpg-coursegen`, skill `course-generation-dev`, staged note G0 to G6.
- 2026-11-30: Decisions. T-18 log tone accepted into `skill-feedback.md`. G0 format bump moved into `course-files` step 0. `packages/course-gen` approved. `ideas/luck.md` rewritten from all notes (desirable/undesirable outcomes, where luck acts, open questions). `luck-v1` and `round-log-and-tone` updated to match.
- 2026-11-30: Bootstrap round. Created this overview and notes for `course-files`, `round-loop`, `controllers-and-bot`, `luck-v1`, `local-saves`, `player-stats-v1`, `shot-clock-ap`, `nerve-meter-v1`, `tilt-v1` (critical) and `course-editor`, `round-log-and-tone`, `course-desirability`, `course-generation` (nice). Filled the Plan column in `ideas/overview.md`.
- 2026-11-30: Added the two parallel paths (A systems, B menus and career), the shared character contract, and notes a1 to a4 and b1 to b6. Base branch: planning/two-paths.
