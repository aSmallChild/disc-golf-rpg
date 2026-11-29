---
status: ready
size: L
path: nice
ideas: [course-generation.md]
depends-on: [course-files]
---
# Course editor (short note)

## Goal
In-game editing of height, surfaces, trees and aim regions, with play-testing, saving to the same files `course-files` loads.

## Source ideas
- `ideas/course-generation.md` (accepted): "Be able to design courses", the editor shows the designer the analysis. Generated courses open in the editor.
- `docs/plan.md` roadmap 5 and "Authoring maps" step 2. Lives in `apps/editor/` (coding standards).

## Why it is not on the critical path
Courses can be hand-edited in files and PNGs (`course-files`), and hot reload covers the edit loop. The editor does not gate any mechanic.

## Sketch
`apps/editor` reuses `packages/renderer` and `packages/course-format` (`parseCourse`, layer converters). Tools: height brush, surface paint, tree place, region polygon draw, tee/basket move. Writes through the File System Access API (download fallback).

## Open questions for the user
- Start the editor before or after the first three holes are built by hand? Recommend after, so the pain points are known.
