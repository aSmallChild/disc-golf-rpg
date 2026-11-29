---
name: idea-overview
description: Workflow 1. Keep ideas/overview.md, idea tags and the README index current while the user reviews ideas by hand. Use when the user accepts, rejects or discusses ideas, asks for review progress, or asks to tag ideas.
---
# Idea Overview (workflow 1: review tracking)

The user reviews ideas manually. AI does the bookkeeping so progress is visible in [ideas/overview.md](../../../ideas/overview.md).

## Rules
- Only the user sets `accepted` or `rejected`. AI never decides.
- Only accepted ideas get tags. Tags come from the vocabulary in `ideas/README.md`. A new tag needs a README row first, and the user confirms it.
- Link rule: every idea needs 2 or more entries in `related:`. Propose missing links as *(suggestion)*, don't write them until the user confirms.
- Don't rewrite an accepted idea's content. Park new content in `ideas/review/todo-intake.md`.
- Follow `.kiro/steering/review-workflow.md` for the question-by-question review of a single list.

## When the user reports a decision
1. Idea file frontmatter: `status`, `tags` (accepted only), `related`.
2. `ideas/README.md` index row (status, tags, summary). Add the row if the file is missing from it.
3. `ideas/overview.md`: move the row between sections, update Totals, "Needs the user next", and the housekeeping flags.
4. `ideas/review/link-map.md` if links changed. `ideas/review-todo.md` row if it tracks this idea.
5. If the idea is now `accepted` and has no plan, say so. Workflow 2 (`implementation-planning`) picks it up.

## Refreshing the whole overview
1. Read frontmatter of every `ideas/*.md` (skip README, review-todo, overview).
2. Recount: accepted, draft, reviewed, rejected. Compute percent accepted.
3. Check flags: accepted with fewer than 2 links, tags not in the vocabulary, tags on non-accepted ideas, files missing from the README index, files missing from the overview.
4. Rebuild the "Needs the user next" list: order by how many other ideas wait on it (see the `Waits on` columns).
5. Fill the `Plan` column from `plans/overview.md` (not planned, planned, in progress, built).
6. Set "Last updated" to today's date.

## Don't
- Don't edit `todo.md`.
- Don't build the skill tree or generators during review.
