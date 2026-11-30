---
status: ready
size: S
path: critical
ideas: []
depends-on: []
---
# How agents build the game: one common flow

## Problem seen in the repo
- Four workflows exist (`idea-overview`, `implementation-planning`, `course-generation-dev`, plus ad-hoc dev). Each has its own rules, and an agent has to guess which applies.
- Work ran on two parallel branches (path A and path B) against a "contract" file. Merging produced stale sections in `plans/overview.md` (it says so itself) and fixtures that were later swapped for real code.
- 47 idea files and 27 plan notes (about 1500 lines) with very little marked accepted (11 of 47 ideas). Agents build from drafts, so the game fills with unreviewed numbers and names ("Touchy" vs "Big Brained" is already a failing test).
- Agents commit without a shared "done" check. Today `pnpm test` has 1 failing test, `pnpm lint` fails, and 13 files are uncommitted on master.
- Nothing tells a new agent what the game is *now*. It has to infer from code.

## The flow (every task, every agent)
```
1 Pick     one card from plans/overview.md "Ready". One card = one branch = one reviewable change.
2 Read     engine.md (the one-page truth), the card's note, and only the code the note names.
3 Slice    write the player-visible outcome as one sentence plus 1 to 3 scenarios
           ("beginner, rain, backhand drive into rough: breakdown shows these 4 lines").
4 Test     write the scenario tests first (sim level, no browser). They fail.
5 Build    smallest change that passes. New mechanics are Effects (see engine-tags), not new branches.
6 Check    `pnpm check` = typecheck + lint + test + build, all green. Fail means not done.
7 Show     update the note (what changed, how to see it in the game), move the card to Review.
8 Review   the user plays it and accepts or rejects. Only the user marks ideas accepted or cards Done.
```

### Rules that make it work
1. **Build only from accepted ideas.** Draft ideas can be discussed, never coded. If a card needs an undecided number, the agent uses a named constant in `tuning.ts` and lists it under "Placeholders" in the note.
2. **One agent writes code per area at a time.** Parallel agents only on disjoint packages (e.g. renderer perf vs sim engine). No two branches that share a "contract" file.
3. **Vertical slices, not layers.** A card ends with something playable or a scenario test the user can read. No "build the models now, use later" cards (that created fixtures and stale contracts).
4. **Trunk-based.** Small branches merged within a day. Master always passes `pnpm check`.
5. **Docs have one owner each.** `docs/engine.md` (how the engine works, current), `plans/overview.md` (what is next), `ideas/` (what might be), `plans/notes/*` (per card, deleted or archived when Done). An agent that changes behaviour updates `engine.md` in the same commit.
6. **No new public concept without a glossary line** in `docs/engine.md` (tag, effect, hook, situation, shot, roll). Names used in code, docs and UI must match, or the glossary says how they differ ("Planned Shot" in code, "Big Brained Shot" in UI, one constant for the display name).
7. **Agents report in a fixed format**: What changed (3 lines). How to see it. Tests added. Placeholders and assumptions. Decisions needed from you. Anything else is cut.

### Agent roles (reduce to two, plus a reviewer)

| Role | Does | Never |
|---|---|---|
| `dgrpg-dev` | steps 2 to 7 for one card | accepts ideas, edits other cards, starts parallel work on shared files |
| `dgrpg-planner` (replaces the `idea-overview` and `implementation-planning` skills) | keeps `ideas/overview.md`, `plans/overview.md` current; writes cards when the user accepts ideas | writes code |
| reviewer (`semantic_reviewer`, on request) | reads a diff against the card and scenarios | edits code |

The course-generation agent and skill are retired. Its hard rules now sit in `plans/notes/course-generation.md`, and the work follows this same flow if it resumes.

## Adoption status (2026-12-01)
Done:
- `.kiro/steering/workflow.md` holds the flow and is the single source for agents.
- `.kiro/skills/planning/SKILL.md` replaces three skills.
- `.kiro/agents/dgrpg-dev.json` updated (follows the flow, `pnpm check` approved); `dgrpg-planner.json` added; `dgrpg-coursegen.json` and the `.bak` removed.
- `pnpm check` added to root `package.json`.
- `plans/overview.md` rewritten (max 5 Ready); old one kept as `plans/archive.md`.
- Stale references in `ideas/` and `plans/notes/course-generation.md` fixed.
- `renderer.md` and `ui.md` are kept: short, still true, and scoped to their package paths.

Still to do:
- Green master (card 1 in `plans/overview.md`). `pnpm check` fails today.
- `docs/engine.md` (card 4).
- Done 2026-12-01: parallel-path notes moved to `plans/archive/notes/`; old review bookkeeping files removed.

## Open questions for the user
1. OK with the two-role setup, and with "only accepted ideas get built"? That is stricter than today and will slow feature count and speed up clarity.
2. Do you want to review in the browser each card (step 8), or review the scenario tests and the breakdown text instead? The second is much faster.
3. Should I merge the existing branches' leftovers (path-a/path-b) and archive them now?
