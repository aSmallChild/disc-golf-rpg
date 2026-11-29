---
status: review
size: L
path: critical
ideas: [course-generation.md]
depends-on: []
---
# Course files: load hand-built courses from `courses/`

## Goal
A course is a versioned file set in `courses/<id>/`, validated and loaded into the existing `Course` type. The game plays any course in `courses/`, not only the hard-coded test hole. This is the contract the editor and generator will reuse.

## Source ideas
- `ideas/course-generation.md`: "Generated courses use the same format as hand-built ones" (ACCEPTED). "The immediate goal is to build courses manually."
- `docs/plan.md` 2b "Authoring maps": versioned JSON plus image layers, hot reload for hand edits.
- `.kiro/steering/tech.md`: one versioned format for hand files, editor and generator.
- Whether analysis (desirability) is stored in the file or computed is open (course-generation, session 3). This note stores none.

## Current code
- `packages/course-format/src/index.ts`: `Course`, `Hole`, `Grid<T>`, `Surface`, `Tree`, `Region`, `COURSE_FORMAT_VERSION = 1`, plus helpers (`elevationAt`, `pointInPolygon`, `regionAt`, `clampToHole`). Header comment says "placeholder shape".
- `apps/game/src/test-hole.ts`: one hole built in code (hill function, trees, octagon regions). `testCourse` is imported by `App.svelte`.
- `packages/sim/src/test-hole.ts`: a second small hole for sim tests.
- `courses/.gitkeep`: no course files yet.

## Design
Files per course (decision to confirm below):
```
courses/<id>/course.json     id, name, formatVersion, holes[] (tee, basket, par, trees, regions, grid refs)
courses/<id>/<hole>.height.png   grey-scale, metres = value * heightScale + heightOffset (declared in course.json)
courses/<id>/<hole>.surface.png  colour-coded, palette declared in course.json
```
- `packages/course-format/src/validate.ts` (pure): `parseCourse(raw: unknown, layers: ReadonlyMap<string, Grid<number> | Grid<Surface>>): ParseResult` where `ParseResult = { ok: true; course: Course } | { ok: false; errors: readonly string[] }`. Checks version, tee and basket inside the grid, region polygons closed with 3 or more points, tree ids unique, par at least 1. Errors name the hole and field.
- `packages/course-format/src/layers.ts` (pure): `gridFromGrey(pixels, width, height, scale, offset, cellSize)`, `surfaceGridFromColours(pixels, width, height, palette, cellSize)`. Takes raw RGBA arrays, so it runs in Node tests.
- `apps/game/src/course-loader.ts` (edge): `loadCourse(id): Promise<Course>` fetches `course.json` and the PNGs, decodes them with `createImageBitmap` and `OffscreenCanvas`, calls the pure functions. Vite glob import (`import.meta.glob('/courses/**')`) lists courses. Dev server reloads on file change (hot reload goal).
- Format version stays 1 until a field changes. Add `migrate(raw): raw` stub keyed on `formatVersion` so a bump has a place to go.
- Replace the "placeholder shape" comment once settled.

## Steps
0. [x] **Format bump CG-F1** (decided): add surfaces asphalt, gravel, dirt, leaf-litter (each with a disc-wear value), explicit OB polygons per hole, building obstacles, and bushes (separate obstacle, no trunk or canopy) to `packages/course-format`. Bump `COURSE_FORMAT_VERSION` to 2 once, with `migrate`. Only the types and validation land here, the sim ignores the new fields until later stages (`course-generation.md` G1).
1. [x] Write `parseCourse` and tests, using the in-code test hole serialised to JSON as the fixture. (Fixture is a small 11 x 11 hole in `test-support/fixture.ts`, plus a test that parses every folder in `courses/`.)
2. [x] Write `layers.ts` converters and tests (round-trip a small grid).
3. [x] Build `courses/test-meadow/` from the current `apps/game/src/test-hole.ts` (script once, then hand-editable). Keep the test hole in code only as a test fixture in `packages/sim`.
4. [x] Write `course-loader.ts`, show load errors in the menu (list of messages), not a blank screen.
5. [x] Course picker in `App.svelte` (list from the plugin's virtual module, not `import.meta.glob`). Remove `testCourse` import.
6. [x] Hot reload: file change in `courses/` reloads the current course and keeps the lie.
7. [x] Add 2 more holes to `test-meadow` by hand to prove multi-hole files (the round loop needs them). (Written by the same one-off script, hand-editable now.)

## Tests
- `validate.test.ts`: valid course passes. Each error case (bad version, basket outside grid, open polygon, duplicate tree id) reports a readable message.
- `layers.test.ts`: grey values map to metres. Unknown surface colour is an error naming the pixel colour.
- Loader is an edge module and is checked by hand in the browser.

## Out of scope
- Course editor (`course-editor.md`), generation and desirability analysis (`course-desirability.md`).
- Ground effects of surfaces (waits on `ground-surfaces.md`, still a draft).
- New obstacle types (bushes, rocks, walls, buildings). Add after the user accepts the CG map-content list. *(suggestion)*

## Open questions for the user
- Decided 2026-11-30 (user): course generation stage G0 (format bump CG-F1) happens inside this note, so the version bumps once before any hand-built file exists. See step 0.
- **Assumed, not answered** (built with the recommended defaults, easy to change before more courses exist): PNG layers for height and surface, JSON for everything else. Height is 8-bit grey with a `scale` per hole, default 0.1 m (0 to 25.5 m range), plus an `offset`. Say so if you want inline number arrays or 16-bit height instead.
- New question: the surface palette is declared once per course in `course.json` (`surfacePalette`). A per-hole palette is possible later. OK?

## Built (2026-11-30)
- Format v2 in `packages/course-format`: surfaces asphalt, gravel, dirt, leaf-litter and `surfaceDiscWear` (provisional numbers: asphalt 3, gravel 2, dirt 1, all others 0), `Hole.outOfBounds`, `Hole.buildings`, `Hole.bushes` (required in the type, optional in files). `migrate.ts` has the v1 to v2 step.
- `validate.ts` (`parseCourse`, `layerFiles`), `layers.ts` (converters in both directions), `result.ts` (small `Result` helpers). Errors name the hole, the item and the field, and all problems are reported at once.
- Deviation from the design above: `parseCourse(raw, images)` takes decoded RGBA images by file name (not ready-made grids), because the grey scale and the palette live in `course.json`. The loader therefore only decodes PNGs.
- `courses/test-meadow/`: three holes. Hole 1 is the old test hole. Hole 2 is a downhill par 3 with a pond (surface water plus an out-of-bounds polygon) and a sand trap. Hole 3 is an uphill par 3 with a path. Made once by `scripts/make-test-meadow.ts`, now hand-editable (do not re-run it).
- `apps/game/vite-plugin-courses.ts` serves `courses/` in dev (`/courses/<id>/<file>`, no cache), lists courses (`virtual:course-list`), copies them to `dist/courses/` in the build, and sends a `courses:changed` event on edits instead of a page reload.
- `apps/game/src/course-loader.ts` (edge), `App.svelte` (course picker, hole buttons, error list, reload), `HoleScreen.svelte` (the old `App.svelte`, now taking the hole as a prop). `apps/game/src/test-hole.ts` is deleted. `packages/sim/src/test-hole.ts` stays as the sim fixture.
- `packages/course-format/tsconfig.json` now has `types: ["node"]` (TS 6 loads no ambient types by default) for the PNG test codec and the test that parses every folder in `courses/`.

## Not checked
- The browser path was not run (no browser in this session): PNG decoding with `createImageBitmap`, the picker, the error list, and the remount that keeps the lie. What was checked: the production build copies the courses, the dev server serves them and refuses paths outside `courses/`, and a file edit sends `courses:changed` over the dev websocket with no full reload.
- Whether Vite 8's watcher always reports edits to files outside the app root on every OS. If an edit does not reload, restart `pnpm dev`.

## Done when
- [x] `courses/test-meadow/` has three holes and the old hard-coded course is gone from `apps/game` (loads in the browser: **to confirm by hand**).
- [x] A broken file shows a readable error in the UI (code in place, **confirm by hand**: break `course.json` and look at the bottom-left panel).
- [x] `parseCourse` and layer converters have tests.
- [x] typecheck, test and lint pass (see changelog for the exact commands used).
