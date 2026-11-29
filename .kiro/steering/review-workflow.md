# Idea Review Workflow (resume here)

The design phase runs on checklists in `ideas/`. Any session must be able to pick up where the last one stopped.

## On session start
1. Read `ideas/review-todo.md` (high level). Find the first non-done item or the list marked "current focus".
2. Open the granular list it points to (`ideas/review/*.md`) and continue from "Suggested order".
3. Tell the user in one or two lines where things stand and which question is next. Don't re-ask answered items.

## Rules
- **All ideas go through the user.** Only the user sets `accepted` or `rejected`. Ask, then record the answer. Never decide for them.
- **Link rule:** every idea links to at least two other mechanics or aspects. If a proposed idea has fewer, propose links before moving on.
- Work from the granular lists. Keep `review-todo.md` high level.
- Ask few questions at a time (about 3), most blocking first, each with a short recommended default.
- Mark AI additions *(suggestion)*. Follow `ideas-workflow.md` for frontmatter, tags and the README index.
- Don't edit `accepted` idea files with new content unless the user agrees. Park such content in the intake list.
- Don't build the skill tree or create generator code during review.

## After each answer, update the files (this is what makes resuming work)
1. Granular list row: set the state (`accepted`, `rejected`, `clarify`) and write the decision in one line. Add follow-up rows if the answer raises new questions.
2. Idea file: record the decision there, update `status`, `related`, and (for accepted ideas) `tags` from the README vocabulary.
3. `ideas/README.md` index if status or tags changed.
4. `ideas/review/link-map.md` if links changed.
5. `ideas/review-todo.md` row state and "Next step" text.

## States
`todo` · `asked` · `clarify` (accepted, details needed) · `accepted` · `rejected` · `filed (draft)` (idea file exists, user hasn't reviewed it)

## Reset
The user resets `review-todo.md` from time to time. If it is missing or empty, rebuild it from `ideas/README.md` and `ideas/review/` and ask the user which list is the focus.

## Source material
`todo.md` is the user's brain dump (source of truth). Don't delete or rewrite it.
