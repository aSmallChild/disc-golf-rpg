---
status: blocked
size: L
path: nice
ideas: [course-generation.md, luck.md]
depends-on: [course-files]
---
# Course analysis: desirability (short note)

## Goal
One player-neutral desirability value per position on a hole, from distance (uphill counts longer) and the best clear line (straight, hyzer, anhyzer). Used by luck rolls on kicks, bots, the aim UI, and the editor.

## Source ideas
- `ideas/course-generation.md` (accepted, status `clarify`): desirability definition and uses (session 2 and 3 decisions). When it is computed is an implementation choice.
- `ideas/luck.md`: luck steers collisions toward good zones (todo-intake T-15, not accepted yet).

## Why it is not on the critical path
Bots v1 and luck v1 work with distance and chance only. This improves them later. Blocked because the course-generation review still has open items CG-28, CG-31, CG-40 to CG-42 (`ideas/review/course-generation.md`).

## Sketch
`packages/sim/src/desirability.ts`: `desirabilityGrid(hole): Grid<number>` (pure, cacheable by hole hash), reusing `flyThroughTrees` for the line check. Rollaway rating compares value at landing and at rest once the roll follows the slope (not built yet).

## Open questions for the user
- Resolve CG-28, CG-31 and CG-40 to CG-42 first.
