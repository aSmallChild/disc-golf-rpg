---
name: course-generation-dev
description: "Workflow 3. Develop course generation one gated stage at a time from plans/notes/course-generation.md. Use when asked to work on course generation, course analysis (desirability), or generated holes."
---
# Course Generation Development (workflow 3)

Runs by the `dgrpg-coursegen` agent (`.kiro/agents/dgrpg-coursegen.json`). Stages and gates live in `plans/notes/course-generation.md`. This skill is the loop around them.

## Inputs
- `plans/notes/course-generation.md` (stages G0 to G6, gates, status per stage).
- `plans/notes/course-desirability.md`, `plans/notes/course-files.md`.
- `ideas/course-generation.md` and `ideas/review/course-generation.md` (decisions, open items). Only `accepted` rows are decisions. `asked`, `todo`, `clarify` rows are not.
- Steering: `coding-standards.md`, `course-format.md`, `sim.md`, `tech.md`.

## Loop (one stage per session)
1. Read the course-generation note. Pick the first stage whose status is `ready`. If none, report which gate blocks the first `blocked` stage and what the user must decide. Stop.
2. Check the gate list for that stage against the review file. A gate is met only if the review row says `accepted` (or the dependency note is `done`). Never decide an open row yourself.
3. Re-read the code the stage touches. If the note disagrees with the code, fix the note first.
4. Write failing tests with fixed seeds, then the code. Pure functions, seeded `Rng` passed explicitly, no `Math.random`, no `Date.now`.
5. Run `pnpm typecheck && pnpm test && pnpm lint`. Fix what you broke.
6. Update: stage status in the note, the kanban card in `plans/overview.md`, the changelog line, and `ideas/review/course-generation.md` only where a row's code-side state changed (for example CG-C1 `todo` to `done`). Do not change a row's accepted/rejected state.
7. Report: what shipped, what the next stage needs, and any new question for the user (max 3, each with a recommended default).

## Hard rules
- Generated output is a normal `Course` in the shared format. It must pass `parseCourse` and load through the same path as a hand-built course.
- Analysis and generation use their own fixed seeds. Never touch a player's `RoundState.rng`.
- Same seed and params give byte-identical output. Test it.
- Bump `COURSE_FORMAT_VERSION` only in the single bundled change CG-F1 (with migration). No other format edits.
- No new package without user approval. `packages/course-gen` is approved for G3 (user, 2026-11-30): depends on `course-format` and `sim`, only `apps/*` import it.
- No editor UI in this flow. The editor shows analysis later (`plans/notes/course-editor.md`).
- Items marked *(suggestion)* are not decisions. Mark new ones the same way.

## Stop and ask when
- A gate needs an unanswered review row (CG-28, CG-31, CG-40 to CG-42 today).
- A stage would change a rule that exists in an accepted idea file.
- The cost of an analysis step (measured, not guessed) is over 2 s for one hole at 2 m cells.
