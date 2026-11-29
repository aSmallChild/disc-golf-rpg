---
tags: []
status: draft
related: []
---
# Idea Review: High-Level To-Do

Game-wide checklist. The user resets this file from time to time. Not an idea itself.

## Rules
- **Every idea goes through the user.** Only the user moves an item to `accepted` or `rejected`. AI only proposes.
- **Link rule:** every idea must connect to **at least two other mechanics or aspects** of the game. An idea with fewer than two links is not done.
- Link proposals are *(suggestion)* until the user confirms them. Confirmed links go into the idea file's `related:` list.
- Work happens in the granular lists in `ideas/review/`. This file only shows the big picture.
- Resuming in a new session: follow `.kiro/steering/review-workflow.md`.

## Item states
`todo` (not yet put to the user) · `asked` (question open) · `clarify` (accepted, details needed) · `accepted` · `rejected`

## Granular lists
| List | Purpose | State |
|---|---|---|
| [review/course-generation.md](review/course-generation.md) | **Current focus.** Design questions for course design and generation | in progress |
| [review/todo-intake.md](review/todo-intake.md) | Every item from `todo.md`, with a proposed home idea file and links | in progress |
| [review/link-map.md](review/link-map.md) | Which mechanic connects to which, and which ideas still have fewer than two links | in progress |

## A. Existing idea files (`ideas/`)
Status column mirrors the file's frontmatter. "Links" counts entries in `related:` (needs 2 or more, and the user must confirm they make sense).

| Idea | File status | Links | Review | Next step |
|---|---|---|---|---|
| Item design principle | accepted | 7 | accepted | none |
| Luck | accepted | 11 | accepted | **fleshed out 2026-11-30** from all notes. Open questions at the end of luck.md |
| Nerve meter | accepted | 10 | accepted | none |
| Tilt and meltdowns | accepted | 5 | accepted | none |
| Skill scoring | accepted | 6 | accepted | none |
| Aimed shots | accepted | 5 | accepted | add aim-circle details from todo (T-10 to T-13) |
| Shot clock | accepted | 6 | accepted | add rangefinder, blowing on fingers, endurance costs |
| Skill feedback | accepted | 5 | accepted | log tone (T-18) added 2026-11-30. Done |
| Course generation | accepted | 6 | clarify | **in progress**: code investigated (section 1c). CG-04, CG-10, CG-11, CG-14, CG-16 accepted. Map content CG-20 to CG-22, CG-24 accepted. CG-23, CG-25, CG-30 accepted. Next: CG-28, CG-31, CG-40 to CG-42 |
| Shot types | draft | 5 | todo | add tombstone chance rules, hyzer flips, run-up/step/standstill |
| Character stats | draft | 7 | todo | resolve attribute names from todo (Int/Str/End/Per/Dex, plus Faith) |
| Skill tree | draft | 9 | todo | add skill-point sources (T-01, T-02) |
| Skill progression | draft | 12 | todo | user review pending, don't build tree before it |
| Progression lenses | draft | 7 | todo | user review pending |
| Gear: chalk bag | draft | 3 | todo | |
| Gear: disc retriever | draft | 5 | todo | |
| Gear: sunglasses | draft | 3 | todo | |
| Gear: hat | draft | 3 | todo | |
| Disc loss and economy | draft | 6 | todo | link to disc durability and anger-destroyed discs |
| Weather | accepted (per file) | 8 | todo | file status is `accepted` with tags `perception`, `overarching-mechanic`. Confirm the status, and the `perception` vocabulary row *(suggestion)* |
| Ground surfaces | draft | 9 | todo | course-generation needs more surfaces than this lists |
| Terrain height | draft | 6 | todo | links to course generation, stances, weather added *(suggestion)* |
| Tournaments | draft | 5 | todo | |
| Multiplayer | draft | 4 | todo | links added *(suggestion)*, confirm |

## B. Ideas from `todo.md`
The user approved creating new idea files. 17 now exist as `draft` (marked `filed (draft)` in the intake). Items whose home is an existing file (accepted ones especially) are still parked in [review/todo-intake.md](review/todo-intake.md) until the user reviews them.

| Group | Items | State |
|---|---|---|
| Skill points | T-01, T-02 | todo |
| Aiming and favourable outcomes | T-10 to T-18 | todo |
| Attributes (incl. Faith, Focus) | T-20 to T-27 | todo |
| Caddies | T-30 | todo |
| Gear | T-40 to T-44 | todo |
| Actions and abilities | T-50 to T-56 | todo |
| Discs (schema, durability, familiarity, brands, names) | T-60 to T-67 | todo |
| Social/mental (humility, sportsmanship) | T-80, T-81 | todo |
| Course generation extras (run-ups) | T-90 | todo, covered in course-generation list |
| Flight physics and shot shapes | T-91 | todo |

## C. Open housekeeping
- [ ] User to confirm the links and tags added in the 2026-11-30 tidy pass (see [review/link-map.md](review/link-map.md)).
- [ ] Read [review/planning-readiness.md](review/planning-readiness.md) and answer the top questions for accepted ideas.
- [x] User confirmed the `ideas/review/` layout and state names.
- [ ] User to review the 17 new draft idea files (see README index).
- [x] README has a note pointing at `review-todo.md` and `review/`.
