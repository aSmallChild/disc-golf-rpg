# Ideas

One idea per file. Frontmatter holds `tags`, `status`, `review`, `related`. `review` (ai, wip, done) is set only by the user and says how far they have reviewed the file. New idea files start at `ai`.
*(suggestion)* marks AI-added content.

## Review tracking (not ideas)
- [overview.md](overview.md): one-page review progress (status, tags, links, blockers). Kept by the `idea-overview` skill.
- [review-todo.md](review-todo.md): high-level to-do for reviewing all ideas. The user resets it now and then.
- [review/](review/): granular lists (`course-generation.md`, `todo-intake.md`, `link-map.md`, `planning-readiness.md`). Rule: every idea links to at least two other mechanics.

## Status
- `draft`: captured, not reviewed.
- `reviewed`: discussed, not yet decided.
- `accepted`: the user confirmed the **core idea**. AI suggestions inside stay unconfirmed until the user picks them.
- `rejected`: kept for reference.

## Tags
Only confirmed (`accepted`) ideas get tags. Add new tags here when needed.
| Tag | Meaning |
|---|---|
| `overarching-mechanic` | Affects every shot or the whole round (luck, nerves, tilt, golf-score skills) |
| `design-principle` | A rule that every feature or item must follow |
| `core-loop` | Part of how a single shot is played (aiming, feedback) |
| `content-pipeline` | How courses and content get made |
| `perception` | *(suggestion, the user's own tag on `weather.md`, awaiting confirmation)* How much of the conditions the player can see |

## Index
| File | Status | Tags | Summary |
|---|---|---|---|
| [item-design-principle.md](item-design-principle.md) | accepted | design-principle | No cosmetic items; every item has several mechanical hooks |
| [luck.md](luck.md) | accepted | overarching-mechanic | Luck as both an attribute and a skill, flukes |
| [nerve-meter.md](nerve-meter.md) | accepted | overarching-mechanic | Pressure rises with stakes and expectation; Composure resists it |
| [tilt-anger.md](tilt-anger.md) | accepted | overarching-mechanic | Tilt after bad shots, meltdowns, cooling off |
| [skill-scoring.md](skill-scoring.md) | accepted | overarching-mechanic | Skills use golf scoring, start above par (bad) |
| [player-stats.md](player-stats.md) | accepted | design-principle | Stats page and progression views |
| [aimed-shots.md](aimed-shots.md) | accepted | core-loop | Standard Shot vs Planned Shot (unlocked per putt, upshot, drive) |
| [shot-clock.md](shot-clock.md) | accepted | core-loop | 30-second clock as action points; Planned Shot costs more |
| [weather.md](weather.md) | accepted | perception, overarching-mechanic | Wind, rain, snow; perception decides how much you see |
| [skill-feedback.md](skill-feedback.md) | accepted | core-loop | Explain why each roll succeeded or failed |
| [course-generation.md](course-generation.md) | accepted | content-pipeline | Hand-designed courses now, generation later |
| [shot-types.md](shot-types.md) | draft | | Spike hyzer, tombstone, roller, etc. |
| [character-stats.md](character-stats.md) | draft | | Disc-golf character attributes (Composure confirmed as an attribute) |
| [skill-tree.md](skill-tree.md) | draft | | Skills improve chances or unlock abilities |
| [skill-progression.md](skill-progression.md) | draft | | First-cut skill inventory, categories, overlaps, and tree proposal |
| [progression-lenses.md](progression-lenses.md) | draft | | Progression seen as a real disc golf learner and as a gamer |
| [gear-chalk-bag.md](gear-chalk-bag.md) | draft | | Grip, spin, wind reading, anger management |
| [gear-disc-retriever.md](gear-disc-retriever.md) | draft | | Telescopic retriever stick, disc recovery |
| [gear-sunglasses.md](gear-sunglasses.md) | draft | | Sun accuracy, night penalty, hides your face |
| [gear-hat.md](gear-hat.md) | draft | | Calms nerves, shade, rain |
| [disc-loss-and-economy.md](disc-loss-and-economy.md) | draft | | Lost discs, money, game over |
| [ground-surfaces.md](ground-surfaces.md) | draft | | Water, rocky, dry grass, tall grass, ice |
| [terrain-height.md](terrain-height.md) | draft | | Elevation, slopes, obstacle heights |
| [tournaments.md](tournaments.md) | draft | | Tournament structure |
| [multiplayer.md](multiplayer.md) | draft | | Multiplayer modes |
| [faith.md](faith.md) | draft | | Faith attribute, low-faith effects |
| [focus.md](focus.md) | draft | | Focus: attribute or meter? |
| [caddies.md](caddies.md) | draft | | Caddy unlock, carry weight, nerves |
| [gear-rangefinder.md](gear-rangefinder.md) | draft | | Landing radius info for action points |
| [gear-drink-bottle.md](gear-drink-bottle.md) | draft | | Stamina, composure, heat |
| [gear-rain-gear.md](gear-rain-gear.md) | draft | | Jackets and umbrellas shield discs |
| [gear-shoes.md](gear-shoes.md) | draft | | Foot faults and slipping |
| [dual-wield.md](dual-wield.md) | draft | | Pre-select two discs, anger tells |
| [gear-mini-marker.md](gear-mini-marker.md) | draft | | Mini disc marks a lie, angry slam |
| [fingertip-blow.md](fingertip-blow.md) | draft | | Blowing on fingertips (name TBD) |
| [pray.md](pray.md) | draft | | Composure and luck via Faith |
| [disc-schema.md](disc-schema.md) | draft | | Flight numbers, plastic, affinities |
| [disc-durability.md](disc-durability.md) | draft | | Wear by surface and impact |
| [disc-familiarity.md](disc-familiarity.md) | draft | | Use builds reliability, damage cuts it |
| [disc-brands.md](disc-brands.md) | draft | | Brand themes, punny names, name effects |
| [underdog.md](underdog.md) | draft | | Humility from cheap gear lowers rivals' composure |
| [sportsmanship.md](sportsmanship.md) | draft | | Supporting opponents helps your composure |
| [freeze-map.md](freeze-map.md) | draft | | Per-area temperature thresholds for snow and ice (parked) |
| [stances.md](stances.md) | draft | | Run-up, step-in, standstill; wide stance and knee later |
