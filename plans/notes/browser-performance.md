---
status: ready
size: S
path: critical
ideas: []
depends-on: []
---
# Browser performance

## Goal
Smooth play (steady 60 fps on a mid laptop, 30+ on integrated graphics) on every test-meadow hole, in a production build.

## What the code says (not yet measured)
The scene is small: terrain grids are 41x81, 31x61 and 25x51 vertices (about 6k triangles at most), 16 to 28 trees, one basket. That is a few hundred draw calls at worst, so the cost is not geometry volume. Suspects from reading `packages/renderer/src` and `apps/game/src`, most likely first:

1. **Software rendering or dev build.** If the browser has no GPU acceleration, any WebGL scene crawls. `pnpm dev` also runs Svelte and Vite in dev mode. Check `chrome://gpu` and test `pnpm build && pnpm preview` first.
2. **Fill rate.** `index.ts` uses `antialias: true`, `setPixelRatio(min(devicePixelRatio, 2))`, a 2048x2048 `PCFShadowMap` shadow and renders every frame through `setAnimationLoop`, even when nothing moves. On a 4K or retina screen that is about 4x the pixels, plus MSAA, plus a shadow pass that redraws every tree.
3. **Draw calls.** `trees.ts` makes a group of two meshes with fresh geometry and material per tree. 28 trees is about 56 meshes drawn twice (scene and shadow pass). Instancing makes this 2 draws.
4. **Hover work per pointer move.** `onPointerMove` raycasts the un-indexed terrain with no acceleration, then calls Svelte state, which re-runs `previewChance` (collects all modifiers), `regionAt`, and `setAim`. `setAim` removes, disposes and recreates the aim group each time.
5. **Per-frame allocation.** `weather.ts` `write()` builds a new array for every rain streak every frame. `stepPlayback` allocates `Vector3`s. This causes GC hitches rather than low average fps.
6. **Svelte reactivity.** `HoleScreen.svelte` has many `$derived` values and effects tied to `round`. Only matters if the profile shows scripting time.

## Steps
1. **Measure.** Add a dev-only overlay showing fps, frame ms, `renderer.info.render.calls`, `triangles`, and `window.devicePixelRatio`. Record a Chrome Performance trace of: idle, hovering for 10 s, a throw with rain. Write numbers into this note.
2. **Test the cheap suspects, one at a time**, recording fps after each: production build; `setPixelRatio(1)`; `antialias: false`; shadows off; weather off.
3. **Render on demand.** Render only when something changed (camera damping, transition, playback, weather, effects, hover aim). Idle cost drops to zero.
4. **Quality setting.** Pixel ratio cap (1 / 1.5 / 2), shadows on/off, antialias on/off, stored in settings. Default chosen from the measurements, with a simple auto-downgrade if frames run long.
5. **Instance the trees** (one `InstancedMesh` for trunks, one for canopies, per shape). Keep a map from tree id to instance index for contact effects (`effects.ts` currently looks up `tree:<id>` by name).
6. **Throttle hover** to one update per animation frame. Update the aim object in place (move and reshape) instead of recreating it.
7. **Remove per-frame allocation** in `weather.ts` and `stepPlayback`.
8. **Budget test.** A node script that mounts nothing but runs the sim preview for 1000 random targets and asserts under a time budget, so the sim is ruled in or out.

## Tests
- Pure helpers (hover throttle, quality picker) get unit tests. Rendering is checked by the overlay numbers, recorded here.

## Out of scope
- Changing the art style, terrain resolution, or the sim.

## Open questions for the user
1. Which browser, OS and GPU, and are you on `pnpm dev` or a build? Hardware acceleration enabled? Step 1 decides everything, so this answer is worth more than any guess above.
2. Is the slowness constant, or only while hovering, throwing, or in rain?

## Measurements
2026-12-01, `pnpm dev`, RX 6800 XT with hardware WebGL (ANGLE, radeonsi), devicePixelRatio 2, measured in the T3 preview browser (Chromium) with the JS Self-Profiling API.

**Finding 1: slow game load (fixed).** Clicking "Quick round" blocked the main thread for 2161 ms.
- Not the course (fetch 4 to 10 ms, `loadCourse` 19 ms), not the sim (`createRound` under 1 ms), not Three.js (`mountHoleView` 32 ms).
- 2009 ms of 3492 ms sampled was Svelte's dev-mode `get_stack`/`get_error`. Svelte records a stack trace on every write to a state source after its 5th write.
- Cause: `HoleScreen.svelte` had `$effect(() => onRound(round))`. The callback in `PlayScreen.svelte` reads and writes `game`, so the effect tracked `game` and re-ran itself. A counter showed `onRound` ran **1001 times** per load (Svelte's loop limit). Each run also re-rendered and called `onProgress` (autosave).
- Fix: read `round`, then call `onRound` inside `untrack`. After the fix: no long tasks on load. Rule added to `.kiro/steering/ui.md`.
- This is a logic bug that also costs in a production build (1000 re-renders and saves per load), dev mode only made it very visible. It matches "smooth until recent changes": `onRound` came in with the round loop and saves.

**Not measured yet:** steady-state fps and hover cost in Firefox. The embedded preview tab did not run `requestAnimationFrame`, so frame times could not be sampled there. Steps 1 to 7 below stay open until a frame-time overlay shows a problem.

## Done when
- [ ] Production build holds the fps target on all three holes with rain on.
- [ ] Idle frames cost near zero.
- [ ] Numbers recorded above.
