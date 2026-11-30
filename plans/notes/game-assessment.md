---
status: ready
size: S
path: critical
ideas: []
depends-on: [engine-tags, browser-performance, agent-workflow]
---
# Game assessment (2026-12-01)

Based on reading `packages/sim`, `packages/renderer`, `apps/game`, and running `pnpm test`, `typecheck`, `lint`. I have not played it in a browser, so anything about feel or speed is a hypothesis.

## What works
- **Sim is cleanly separated and pure.** `packages/sim` (about 5.3k lines, no Svelte or Three imports) with seeded RNG and events. This is the asset to protect. 253 of 254 tests pass; the sim has the most tests.
- **The modifier pipeline is the right idea.** `modifiers.ts` already collects chances from base rule, attributes, skills, gear and weather, and reports why (`Reason`). `engine-tags` generalises it rather than replacing it.
- **Outcome-first, visuals second** is implemented: sim resolves events, the renderer replays them (`mountHoleView(...).play(events)`).
- **Package boundaries hold.** Renderer, sim, course-format, career, save are separate; dependency direction matches the steering file.
- **Course format and files**: versioned JSON plus height and surface PNGs, validated (`validate.ts`). Three holes play.
- **Scene is small.** Terrain grids of 2k to 3k vertices and about 30 trees, so performance should be fixable cheaply.
- **Typecheck is clean** (strict TS, svelte-check 0 errors).

## What will be a problem
| # | Problem | Evidence | Consequence | Fix |
|---|---|---|---|---|
| 1 | **No shared definition of "done"** | master: 1 failing test (`planned.test.ts` expects "Big Brained Upshot", code says "Touchy Upshot"), lint fails (`theme.css` `!important`, `course.json` format), 13 uncommitted files | every agent starts from a broken baseline and can't tell its own breakage | `agent-workflow` steps 1 and 2 |
| 2 | **Effect shapes are triplicated** | `ItemHook` (`gear.ts`), `SkillEffect` (`skill-tree.ts`), `Modifier` (`modifiers.ts`), plus `ConditionTest` and a closed `RollKind` | each new mechanic touches 3 to 5 files; tooltips drift from rules (`hookText` re-implements the logic) | `engine-tags` |
| 3 | **Mechanics beyond rolls aren't in the pipeline** | tilt, nerve, AP, luck planned as separate notes, each with its own state and hooks | the "everything can influence everything" goal fails the moment these land as special cases | `engine-tags` steps 7 and 8, build them as effects |
| 4 | **Plans are far ahead of decisions** | 47 ideas, 11 accepted; 27 plan notes; gear catalogue says "every number is a placeholder" | numbers and names in code look decided but aren't; the game's feel can't be judged | build only accepted ideas; placeholder list per card |
| 5 | **Two-branch parallel build** | path A/B with a "contract" and fixtures later swapped | stale docs (`plans/overview.md` says "before the merge ... partly stale"); integration work | trunk-based, vertical slices |
| 6 | **Gameplay clarity is untested** | you report it "makes no sense" | the decisions the player makes (which shot, which disc, why) may not be meaningful yet | see "Gameplay" below |
| 7 | **Performance** | DPR up to 2, MSAA, 2048 shadow map, render every frame, per-tree meshes, per-move aim rebuild | slow in browser | `browser-performance` |
| 8 | **UI layer is large and tied to round state** | `HoleScreen.svelte` has many `$derived` and `$effect` pushing into the renderer imperatively | hard to reason about, easy to cause redundant work | after perf and engine work, extract a store module as `tech.md` already specifies |
| 9 | **Names diverge** | "Planned Shot" (code) vs "Big Brained Shot" (UI) vs "Touchy" (current strings); `Player` vs `Character`; `Round` vs `Hole` state rename pending | agents and the user talk past each other | glossary in `docs/engine.md` and one display-name table |
| 10 | **Product breadth** | tournaments, bots, multiplayer, editor, course generation, career, shop, stats, tilt, nerve, luck, faith, pray, caddies, stances... | each is a mechanic that must interact with all others; breadth multiplies the interaction cost | pick a core loop (below) and defer the rest |

## Gameplay: a proposed core loop to test first
The pillars imply one decision that matters per throw. Make that decision legible before adding more systems:

> Choose a target and a risk (Standard vs Planned shot, disc, line). The game shows each chance with the lines that make it up. Throw. See a roll explained. Repeat for 3 holes with weather that changes the answer.

Judge the game by three questions, answered with the current code:
1. On hole 1, is there a choice where picking differently gives a clearly different, explainable risk?
2. Does weather or gear ever change which choice is best?
3. After a bad throw, can you say in one sentence why it happened?

If any answer is no, fix that before adding tilt, nerve, shop or career. These are a 30-minute playtest, and I'd rather you do it than I guess.

## `docs/engine.md` (to write; start from this)
1. Loop: `choose action -> situationOf -> effects by hook -> roll (seeded) -> events -> state`.
2. Glossary: tag, situation, effect, hook, stat, source, event, roll.
3. One worked example: beginner, rain, backhand drive; show tags, matched effects, final chance, events.
4. Where each thing lives (package and file).
5. How to add a skill, item, weather, ground type (data only).

## Recommended order
1. Green master and `pnpm check` (hour).
2. `browser-performance` steps 1 and 2: measure. Needs your hardware answer.
3. Playtest the three questions above (you).
4. `engine-tags` steps 1 to 6 with golden tests (behaviour unchanged).
5. `engine.md` and the new flow, then resume feature cards one at a time (`shot-clock-ap` first, as an effect).
