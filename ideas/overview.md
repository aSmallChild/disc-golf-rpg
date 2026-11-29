---
tags: []
status: draft
related: [README.md, review-todo.md]
---
# Ideas Overview (review progress)

One page that shows where every idea stands in review. Maintained by the **idea-overview** skill (`.kiro/skills/idea-overview/SKILL.md`). Only the user accepts or rejects. AI keeps this page, the tags and the counts up to date.

Last updated: 2026-11-30 (tidy pass: links, tags, flags. Plan column filled by the first planning round, see [../plans/overview.md](../plans/overview.md)). Readiness for implementation planning: [review/planning-readiness.md](review/planning-readiness.md).

## Totals
| Status | Count |
|---|---|
| accepted | 11 |
| draft (waiting for user review) | 33 |
| reviewed | 0 |
| rejected | 0 |

**Review progress:** 11 of 44 ideas accepted (25%). Tags only exist on accepted ideas.

## Needs the user next
Ordered by how much it unblocks. Each is a decision for you, not for AI.

1. **Course generation** is `accepted` but still has open questions (CG-28, CG-31, CG-40 to CG-42 in [review/course-generation.md](review/course-generation.md)).
2. **Character stats** and **Skill tree**: nearly every gear, disc and skill idea waits on these. Plan work (`plans/overview.md`) also treats them as the biggest blockers.
3. **Shot types**: Planned Shot lines, heights and throw types already exist in code. The idea file has not caught up.
4. **Disc schema** (with durability, familiarity, brands): the sim has `disc.ts` with 6 lines and no disc data.
5. **Skill progression** and **Progression lenses**: don't build the tree before you review these.
6. **Accepted ideas that need numbers** (nerve-meter, tilt-anger, luck, shot-clock, skill-scoring, weather, player-stats): see [review/planning-readiness.md](review/planning-readiness.md) for the specific question per idea.

## Housekeeping flags (AI found, user decides)
- `weather.md` is `accepted` in its frontmatter (changed in the working copy, not yet committed). Its tags are `perception` (the user's own, now listed in the README vocabulary as a *(suggestion)* row) and `overarching-mechanic` *(suggestion, added in the tidy pass)*. Please confirm both.
- `player-stats.md` was missing links. *(suggestion)* links added: `skill-feedback.md`, `character-stats.md`, `luck.md`, `skill-scoring.md`, `disc-loss-and-economy.md`. Its tag `design-principle` fits loosely.
- All links added in the tidy pass are *(suggestion)* until confirmed. See [review/link-map.md](review/link-map.md).
- Every idea now has 2 or more links (lowest: 3).
- `ground-surfaces.md` still says discs may float in water. CG-24 says they do not.
- Of the 11 accepted ideas, 2 are planning-ready (aimed-shots, skill-feedback), plus the rule item-design-principle. The rest need numbers or a decision. See [review/planning-readiness.md](review/planning-readiness.md).

## Accepted
| Idea | Tags | Links | Plan | Note |
|---|---|---|---|---|
| [item-design-principle](item-design-principle.md) | design-principle | 7 | n/a (rule) | Applies to every gear and disc plan |
| [luck](luck.md) | overarching-mechanic | 5 | [luck-v1](../plans/notes/luck-v1.md) (seam, must; effects after review) | `Player.luck` exists, only sways tree rolls |
| [nerve-meter](nerve-meter.md) | overarching-mechanic | 10 | [nerve-meter-v1](../plans/notes/nerve-meter-v1.md) | Not in sim |
| [tilt-anger](tilt-anger.md) | overarching-mechanic | 5 | [tilt-v1](../plans/notes/tilt-v1.md) | Not in sim |
| [skill-scoring](skill-scoring.md) | overarching-mechanic | 6 | partly built; used by [round-loop](../plans/notes/round-loop.md), [luck-v1](../plans/notes/luck-v1.md) | Golf-scored `skills`, `luck` in `Player` |
| [aimed-shots](aimed-shots.md) | core-loop | 5 | built (v1); AP cost in [shot-clock-ap](../plans/notes/shot-clock-ap.md) | Planned putt/upshot/drive, lines, heights exist. Aim-circle notes T-10 to T-13 pending |
| [shot-clock](shot-clock.md) | core-loop | 6 | [shot-clock-ap](../plans/notes/shot-clock-ap.md) | No action points in sim yet |
| [skill-feedback](skill-feedback.md) | core-loop | 5 | built (v1); continue in [round-log-and-tone](../plans/notes/round-log-and-tone.md) (must) | `Reason` breakdown shown in `Reasons.svelte`. Log tone T-18 pending |
| [course-generation](course-generation.md) | content-pipeline | 6 | [course-files](../plans/notes/course-files.md) (critical); nice: [course-editor](../plans/notes/course-editor.md), [course-desirability](../plans/notes/course-desirability.md), [course-generation](../plans/notes/course-generation.md) (staged dev flow, agent dgrpg-coursegen) | Status `clarify`: see list above |
| [weather](weather.md) | perception, overarching-mechanic | 8 | not set here | Wind engine, rain, snow, lightning. Status read from the file, please confirm |
| [player-stats](player-stats.md) | design-principle | 5 | [player-stats-v1](../plans/notes/player-stats-v1.md), [local-saves](../plans/notes/local-saves.md) | Links added *(suggestion)* |


## Draft, grouped by area
`Links` is the count in `related:`. Move a row up to Accepted only when the user says so.

### Character: stats, skills, mind
| Idea | Links | Waits on | Note |
|---|---|---|---|
| [character-stats](character-stats.md) | 7 | user review | Resolve Int/Str/End/Per/Dex plus Faith (T-20 to T-27) |
| [skill-tree](skill-tree.md) | 9 | character-stats | Add skill-point sources (T-01, T-02) |
| [skill-progression](skill-progression.md) | 12 | user review | 12k of proposals. Don't build the tree first |
| [progression-lenses](progression-lenses.md) | 7 | user review | |
| [faith](faith.md) | 5 | character-stats | |
| [focus](focus.md) | 4 | character-stats | Attribute or meter? Undecided |
| [pray](pray.md) | 4 | faith | |
| [underdog](underdog.md) | 4 | nerve-meter | Humility |
| [sportsmanship](sportsmanship.md) | 4 | | |

### Shots and actions
| Idea | Links | Waits on | Note |
|---|---|---|---|
| [shot-types](shot-types.md) | 5 | user review | Tombstone chance rules, hyzer flips, run-up |
| [stances](stances.md) | 4 | shot-types | |
| [fingertip-blow](fingertip-blow.md) | 4 | shot-clock | Name TBD |
| [dual-wield](dual-wield.md) | 5 | disc-schema | |

### Discs
| Idea | Links | Waits on | Note |
|---|---|---|---|
| [disc-schema](disc-schema.md) | 5 | user review | Root of all disc ideas |
| [disc-durability](disc-durability.md) | 6 | disc-schema | |
| [disc-familiarity](disc-familiarity.md) | 4 | disc-schema | |
| [disc-brands](disc-brands.md) | 4 | disc-schema | Names and brands only: check the item principle |
| [disc-loss-and-economy](disc-loss-and-economy.md) | 6 | disc-schema | Game-over loop |

### Gear
| Idea | Links | Waits on | Note |
|---|---|---|---|
| [gear-chalk-bag](gear-chalk-bag.md) | 3 | character-stats | |
| [gear-disc-retriever](gear-disc-retriever.md) | 5 | disc-loss-and-economy | |
| [gear-sunglasses](gear-sunglasses.md) | 3 | weather | |
| [gear-hat](gear-hat.md) | 3 | nerve-meter | |
| [gear-rangefinder](gear-rangefinder.md) | 4 | shot-clock | |
| [gear-drink-bottle](gear-drink-bottle.md) | 4 | character-stats | |
| [gear-rain-gear](gear-rain-gear.md) | 4 | weather | |
| [gear-shoes](gear-shoes.md) | 4 | stances | |
| [gear-mini-marker](gear-mini-marker.md) | 3 | | |
| [caddies](caddies.md) | 4 | skill-tree | |

### World and conditions
| Idea | Links | Waits on | Note |
|---|---|---|---|
| [ground-surfaces](ground-surfaces.md) | 9 | course-generation | Sim ignores `Surface` today (CG-C1) |
| [terrain-height](terrain-height.md) | 6 | | Elevation exists in format and sim |
| [freeze-map](freeze-map.md) | 3 | weather | Parked by the user |

### Game modes
| Idea | Links | Waits on | Note |
|---|---|---|---|
| [tournaments](tournaments.md) | 5 | single-player loop | |
| [multiplayer](multiplayer.md) | 4 | | Links added *(suggestion)* |

## Brain-dump coverage
`todo.md` items are tracked in [review/todo-intake.md](review/todo-intake.md). Groups still all `todo`: skill points, attributes, caddies, gear, actions, discs, social/mental, flight shapes.

## How this file is kept current
See the skill. Short version: after any change to an idea's `status`, `tags` or `related`, update its row and the totals here, then the README index.
