# Link Map

Rule: every idea links to **at least two** other mechanics or aspects. This list shows the current picture. Links added in the 2026-11-30 tidy pass are *(suggestion)* until the user confirms them.

Links below use the `related:` field of each existing idea file. Intake items (T-xx) are in [todo-intake.md](todo-intake.md).

## Ideas below the two-link minimum
None. Every idea file has 2 or more entries in `related:` (lowest: `freeze-map`, `gear-chalk-bag`, `gear-hat`, `gear-mini-marker`, `gear-sunglasses` with 3).

## Links added in the tidy pass *(suggestion)*
Each is a real mechanical connection. Confirm or remove.

| Idea | Added | Why |
|---|---|---|
| player-stats | skill-feedback, character-stats, luck, skill-scoring, disc-loss-and-economy | Stats count rolls decided by luck vs skill, skill levels as time series, discs won and lost |
| skill-feedback, luck | player-stats | Reciprocal |
| multiplayer | nerve-meter, sportsmanship, underdog | Spectators and rivals raise nerves, opponents' view of you |
| tournaments | nerve-meter, course-generation, sportsmanship | Stakes, event courses, opponent mood |
| disc-loss-and-economy | disc-durability, caddies, disc-schema, player-stats | Destroyed discs, caddies cost money, what a disc is, disc accounting |
| gear-disc-retriever | shot-clock, skill-scoring, luck | Search time budget, the "lesson learned" skill, a stranger returns the disc |
| terrain-height | course-generation, weather, stances, gear-shoes | Desirability and uphill, hilltop wind, run-up checks, slipping on slopes |
| weather | skill-feedback, freeze-map, gear-rain-gear, gear-sunglasses | Conditions shown in the breakdown, ice/snow thresholds, rain and sun gear |
| ground-surfaces | course-generation, disc-durability, gear-disc-retriever, gear-shoes, freeze-map, disc-schema | Surfaces list, wear by surface, retrieval from water, slipping, ice, affinities (skipper) |
| shot-types | stances, disc-schema | Which throws a stance allows, roller/skipper affinities |
| character-stats | faith, focus, caddies | Candidate attributes |
| faith, focus | character-stats | Reciprocal |
| disc-familiarity | shot-types | Heavy reuse unlocks a shot type |
| disc-durability | disc-familiarity | Damage reduces familiarity |
| skill-tree | skill-scoring, aimed-shots, disc-familiarity, caddies, stances | Skill scale, Planned Shot unlocks, reuse unlocks, caddy and stance unlocks |
| dual-wield | disc-schema | Disc choice |
| sportsmanship, underdog | each other | Both change the opponent's composure |
| course-generation | freeze-map, stances | Reciprocal |

## Hub mechanics (most linked)
These tie the game together. New ideas should link into one of them.
- **Nerve / Composure**: luck, tilt, shot clock, gear (hat, sunglasses, chalk), tournaments, multiplayer, T-54 pray, T-30 caddies.
- **Luck**: aimed shots, skill feedback, nerve, player-stats, gear-disc-retriever, T-15 collisions, T-16 zero-chance actions.
- **Shot clock / action points**: aimed shots, tilt, gear, gear-disc-retriever, T-13 rangefinder, T-53 fingertips, T-25 endurance.
- **Ground surfaces** (9 links): shot types, weather, terrain, course-generation, disc-durability, gear-shoes, freeze-map, disc-schema, T-17 tombstone.
- **Character stats** (7) and **skill tree** (9): the draft hubs most gear and disc ideas wait on.

## Chains worth checking (idea A -> B -> C)
- Course generation -> desirability zones -> luck on kicks -> skill feedback log. (T-14, T-15)
- Weather heat -> drink bottle -> composure -> tilt. (T-41)
- Anger -> destroyed disc -> disc loss -> economy -> game over. (T-51)
- Faith -> disc names -> composure; Faith -> pray -> meltdown prevention. (T-26, T-66, T-54)
- Strength -> carry weight -> stamina -> action points -> tournaments. (T-23, T-25)
- Disc use -> familiarity -> unlocked shot -> skill tree. (T-64, T-02)
- Ground surface -> tombstone chance -> durability -> disc stability. (T-17, T-63)

## Housekeeping flags
- `weather.md` is now `status: accepted` in the working copy (the index and overview said draft until this pass). Its `tags: [perception, overarching-mechanic]` includes `perception`, which is the user's own tag and is not yet in the README vocabulary (added there as a *(suggestion)* row). `overarching-mechanic` was added in this pass *(suggestion)*.
- `player-stats.md` is tagged `design-principle`, which fits loosely. A tag for meta/progression features might fit better. User decides.
- `course-generation.md` is `accepted` but carries the note "manually edited, needs review and discussion". Review state in `review-todo.md` is `clarify`.
- Attribute naming conflict between `character-stats.md` and `todo.md` is unresolved.
- `ground-surfaces.md` (draft) says discs in water "may sink or float". The user decided discs do not float (CG-24). The file is not updated yet.
- `freeze-map.md` is parked; it has three links (weather, ground-surfaces, course-generation).
- Readiness of every idea for implementation planning: [planning-readiness.md](planning-readiness.md).
