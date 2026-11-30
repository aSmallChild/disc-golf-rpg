# Workflow: how work gets done

One flow for every task and every agent. Full reasoning is in `plans/notes/agent-workflow.md`.

## Where truth lives (one owner each)
| What | File | Owner |
|---|---|---|
| What the game is (user's intent) | `todo.md`, `.kiro/steering/product.md` | user |
| What might be | `ideas/*.md` (status draft, accepted, rejected) | user decides status, planner keeps the index |
| What is next | `plans/overview.md` (max 5 Ready cards) | planner |
| How one card is built | `plans/notes/<slug>.md` | planner writes, dev updates |
| How the engine works now | `docs/engine.md` | dev, in the same commit as the behaviour change |
| Old plans and history | `plans/archive.md` | nobody edits |

## The flow
1. **Pick** one card from `Ready` in `plans/overview.md`. One card is one branch and one reviewable change. Do not pick a card whose ideas are not `accepted`.
2. **Read** `docs/engine.md`, the card's note, and only the code the note names.
3. **Slice**: write the player-visible outcome in one sentence and 1 to 3 scenarios (for example "beginner, rain, backhand drive into rough: the breakdown shows these four lines").
4. **Test first**: write the scenario tests in the sim (no browser). They fail.
5. **Build** the smallest change that passes. A new mechanic is an Effect (data matched by tags), not a new branch in a roll function (`plans/notes/engine-tags.md`).
6. **Check**: `pnpm check` (typecheck, lint, test, build) must pass. Failing means not done. Never leave master red.
7. **Show**: update the note (what changed, how to see it in the game, placeholders), update `docs/engine.md` if behaviour changed, move the card to `Review`.
8. **Review** is the user's. Only the user accepts ideas, moves cards to Done, or marks anything final.

## Rules
- **Only accepted ideas are built.** If a card needs an undecided number, use a named constant in `packages/sim/src/tuning.ts` and list it under "Placeholders" in the note. Mark AI additions *(suggestion)*.
- **Trunk-based.** Small branches, merged within a day. No long-lived parallel branches and no shared "contract" files between agents.
- **Vertical slices.** A card ends with something playable or a scenario test a person can read. No layer-only cards.
- **One writer per area.** Parallel agents only on disjoint packages.
- **Names match everywhere.** Code, docs and UI use the glossary in `docs/engine.md`. A display name that differs from the code name (Planned Shot, shown as Big Brained Shot) lives in one constant.
- **Every feature is testable with cheats.** The cheat panel (`apps/game/src/CheatPanel.svelte`, on via Settings or `?cheats`) edits plain data: character attributes, skills, gear, and the hole's weather. Anything stored in a registry (`skillTree`, `catalogue`, `attributeLabels`) shows up there by itself. A card that adds state the panel cannot reach (tilt, nerve, a new weather field) adds the control in the same change, and its note's Scenarios say how to reach it with cheats.
- **Don't expand scope.** Out-of-scope findings go to the note's "Open questions", not into the diff.
- **No new package or dependency** without the user's approval.
- **Course generation is parked.** Don't work on it unless asked; then it follows this same flow, using the stages and gates in `plans/notes/course-generation.md`.

## Report format (end of every task, nothing else)
1. What changed (3 lines).
2. How to see it in the game.
3. Tests added.
4. Placeholders and assumptions.
5. Decisions needed from the user (max 3, each with a recommended default).

## Roles
- `dgrpg-dev` builds cards (steps 2 to 7). Never edits `ideas/` status or marks Done.
- `dgrpg-planner` keeps `ideas/overview.md`, `plans/overview.md` and notes current, and writes cards when the user accepts ideas. Never writes code.
- `semantic_reviewer` reviews a diff on request. Never edits.
