---
tags: []
status: draft
related: [../ideas/overview.md, ../docs/plan.md]
---
# Plan overview

Kept by the planner (`.kiro/skills/planning/SKILL.md`). Flow and rules: `.kiro/steering/workflow.md`. History before 2026-12-01 is in [archive.md](archive.md). Last updated: 2026-12-01.

## Where we are
The sim, renderer, menus, career prototype, saves and three hand-built holes exist. Most of it was built in two parallel paths and is waiting for a hand check. Before more features, the project is being reset around three things: a green baseline, a browser that runs it smoothly, and one engine mechanism (tags and effects) that all later mechanics use.

## Ready (max 5, in order)
| # | Card | Size | Why now |
|---|---|---|---|
| 1 | [browser-performance](notes/browser-performance.md) (load bug fixed; steady-state fps still unmeasured in Firefox) | S | needs a frame-time overlay and your Firefox numbers |
| 2 | [engine-tags](notes/engine-tags.md) (steps 1 to 3 built: engine, content parity, weather) | L | next: step 4, route the roll code through the engine |
| 3 | engine-docs (write `docs/engine.md`: loop, glossary, one worked example) | S | the agents' and your single reference; after engine-tags step 3 |
| 4 | [shot-clock-ap](notes/shot-clock-ap.md) | M | v1 built (costs and display); the rest waits for the first prep action and the engine `cost/ap` stat |

## Your move (not a card)
- **Playtest** hole 1 against three questions in [game-assessment](notes/game-assessment.md): is there a meaningful choice, does weather or gear change the best choice, can you explain a bad throw in one sentence.
- Answer the open questions in [engine-tags](notes/engine-tags.md), [browser-performance](notes/browser-performance.md) and [agent-workflow](notes/agent-workflow.md).

## Review (built, needs your hand check in the browser)
Moves to Done when you say so. The a1 to a4, b1 to b6 notes and the character contract are in `plans/archive/notes/` (reference only).
[composure-meter](notes/composure-meter.md) (the meter, Strength range, Touch), [disc-shop](notes/disc-shop.md) (six brands, 19 discs, a disc dropdown in play), [prep-actions](notes/prep-actions.md) (chalk up, read the wind, rangefinder in the shop), [play-fixes-2026-12-01](notes/play-fixes-2026-12-01.md) (nothing locked, camera before throw, cheat panel, weather shown), [course-files](notes/course-files.md), [round-loop](notes/round-loop.md), [local-saves](notes/local-saves.md), [a1-modifiers-and-character](archive/notes/a1-modifiers-and-character.md), [a2-skill-tree-v1](archive/notes/a2-skill-tree-v1.md), [a3-inventory-and-gear](archive/notes/a3-inventory-and-gear.md), [a4-weather-v1](archive/notes/a4-weather-v1.md), [b1](archive/notes/b1-app-shell-and-menu.md) to [b6](archive/notes/b6-career-mode.md) (menus, shop, stats, career prototype), [round-log-and-tone](notes/round-log-and-tone.md) (partly built), [luck-v1](notes/luck-v1.md) (seam built, effects off).

## Backlog (not started, in rough order)
Each waits for a free Ready slot and for its ideas to be accepted.
- [nerve-meter-v1](notes/nerve-meter-v1.md), [tilt-v1](notes/tilt-v1.md): after shot-clock-ap, built as effects (`after` hook).
- [player-stats-v1](notes/player-stats-v1.md) (B5 covers a first version).
- [controllers-and-bot](notes/controllers-and-bot.md): no accepted idea, needs your decision.
- Parked, only on request: [course-editor](notes/course-editor.md), [course-desirability](notes/course-desirability.md), [course-generation](notes/course-generation.md).

## Blocked by you (draft ideas)
Decisions that unblock the most: `character-stats`, `skill-tree` and `skill-progression`, `disc-schema`, `disc-loss-and-economy`, `luck` open questions, `weather` and `ground-surfaces`, the gear ideas. See `ideas/overview.md` for status and what waits on what.

## Changelog
- 2026-12-01: Master is green: `pnpm check` passes (formatted `courses/` and agent JSON, scoped lint ignore for the reduced-motion `!important` in `theme.css`). Parallel-path notes moved to `plans/archive/notes/`; review bookkeeping files in `ideas/review/` removed.
- 2026-12-01: Reset. One flow (`.kiro/steering/workflow.md`), two agents (`dgrpg-dev`, `dgrpg-planner`), one planning skill. Removed `dgrpg-coursegen`, the `idea-overview`, `implementation-planning` and `course-generation-dev` skills. Added `pnpm check`. Old overview moved to `archive.md`. New notes: `engine-tags`, `browser-performance`, `agent-workflow`, `game-assessment`.
