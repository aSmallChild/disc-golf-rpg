---
name: planning
description: Keep the idea index and the plan current, and turn accepted ideas into cards. Use when the user accepts, rejects or discusses ideas, asks for review progress or tags, or asks to plan, prioritise or break down work.
---
# Planning

One skill for the planner role (`dgrpg-planner`). It replaces the old `idea-overview`, `implementation-planning` and `course-generation-dev` skills. The shared flow is in `.kiro/steering/workflow.md`. The planner never writes code.

## Files
- `ideas/*.md`, `ideas/README.md` (index and tag vocabulary), `ideas/overview.md` (review progress).
- `plans/overview.md` (current state, cards), `plans/notes/<slug>.md` (one per card, from `_template.md`), `plans/archive.md` (history).

## Rules
- Only the user sets `accepted` or `rejected`. Never decide for them. Never plan or build from a `draft`; list it under "Blocked by you" with the decision needed.
- Only accepted ideas get tags, from the vocabulary in `ideas/README.md`. A new tag needs a README row and the user's confirmation.
- Each idea links to 2 or more others in `related:`. Propose missing links as *(suggestion)*.
- Don't rewrite an accepted idea's content. Put new content in a new idea file with `status: draft`.
- Don't edit `todo.md`.
- `plans/overview.md` has at most 5 cards in `Ready`. If there are more, the rest wait in `Backlog`.

## When the user reports a decision on an idea
1. Idea frontmatter: `status`, `tags` (accepted only), `related`.
2. `ideas/README.md` index row.
3. `ideas/overview.md`: move the row, update totals and "Needs the user next" (order by how many ideas wait on it).
4. If the idea is now accepted and has no card, say so and offer to write one.

## Writing a card
1. Read the accepted idea and the code it touches. Find the gap.
2. Make it a vertical slice: shippable and playable, or testable by a scenario the user can read.
3. Write `plans/notes/<slug>.md` from `_template.md`: Goal, Source ideas (accepted decisions quoted), Current code (real files and functions), Design (types and signatures), Steps (small, each testable), Scenarios (the player-visible outcome in plain words), Tests, Out of scope, Placeholders, Open questions, Done when.
4. Express mechanics as Effects (tags, hooks) per `plans/notes/engine-tags.md`. Don't plan new special-case branches in roll code.
5. Add the card to `plans/overview.md`, ordered by dependency and then by how much of the game it unlocks.

## Refreshing `ideas/overview.md`
1. Read the frontmatter of every `ideas/*.md` (skip README and overview).
2. Recount accepted, draft, reviewed, rejected.
3. Flag: accepted with fewer than 2 links, tags outside the vocabulary, tags on non-accepted ideas, files missing from README or overview.
4. Fill the `Plan` column from `plans/overview.md`. Set "Last updated".

## Finishing
Report in the format from `workflow.md`. Never move a card to Done; that is the user's.
