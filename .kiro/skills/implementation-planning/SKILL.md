---
name: implementation-planning
description: Workflow 2. Turn accepted ideas into implementation plans (an overview with critical path and kanban, plus detailed notes per plan) that AI can refer back to while building. Use when asked to plan, prioritise or break down accepted ideas, or when starting implementation work.
---
# Implementation Planning (workflow 2)

Reads accepted ideas, looks at the actual code, and writes plans that keep later AI sessions focused. Output lives in `plans/`.

## Inputs
- `ideas/overview.md` and the `ideas/*.md` files with `status: accepted`. Draft ideas are never planned, only listed as "blocked on review".
- The code: `packages/*/src`, `apps/game/src`, `courses/`. Plans must name real files and functions.
- `docs/plan.md` roadmap and `.kiro/steering/*` (coding standards, tech decisions). Plans must obey them (pure functions, no upward imports, seeded RNG, dice over physics).

## Outputs
```
plans/
  overview.md          roadmap, critical path, kanban, nice-to-haves, blocked list
  notes/<slug>.md      one detailed plan per work item (slug = kebab-case)
```
Use `plans/notes/_template.md` for new notes.

### plans/overview.md contains
1. **Current state**: what is built, per package, in a few lines.
2. **Critical path**: ordered list of work items, each with one line of why it is next and what it unlocks.
3. **Kanban**: table with columns `Blocked (needs review)`, `Ready`, `In progress`, `Review`, `Done`. Each card is `[slug](notes/slug.md) (size S/M/L, idea links)`. Nice-to-haves sit in a separate `Nice to have` lane.
4. **Nice to have**: ideas that don't gate anything, split off the critical path.
5. **Blocked by review**: draft ideas that would be worth planning once accepted, with the decision needed.
6. **Changelog**: dated one-liners.

### notes/<slug>.md contains (loosely follows the idea files)
Frontmatter: `status` (ready | in-progress | review | done | blocked), `size`, `ideas` (idea filenames), `depends-on` (slugs), `path` (critical | nice).
Sections: Goal · Source ideas (accepted decisions quoted briefly, *(suggestion)* items marked) · Current code (files and what exists) · Design (types, functions, where they live, events) · Steps (small, each testable) · Tests · Out of scope · Open questions for the user · Done when.
Notes are reference documentation: concrete names, signatures and file paths, not prose summaries.

## Procedure
1. Refresh `ideas/overview.md` first if stale (workflow 1).
2. Read accepted ideas and the code that touches them. Find the gap between idea and code.
3. Group gaps into work items. Each item should be shippable and playable or testable alone.
4. Order by dependency, then by how much of the game it unlocks. Everything that nothing else needs goes to Nice to have.
5. Write notes for the critical-path items in detail. Nice-to-have items get a short note (goal, links, size).
6. Update the kanban and changelog. Update the `Plan` column in `ideas/overview.md`.
7. Don't implement during planning. Ask the user about anything that changes scope.

## When implementing from a plan
- Read the note first and keep to its steps. If code disagrees with the note, update the note.
- Move the card on the kanban as work starts and finishes. Set `status` in the note.
- Run `pnpm typecheck && pnpm test && pnpm lint` before marking Review.
- Never mark an idea accepted. That is the user's job.
