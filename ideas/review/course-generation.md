# Review: Course Design and Generation

Current focus. Source: `ideas/course-generation.md`, `todo.md` (T-14, T-15, T-90), `docs/plan.md`, `.kiro/steering/course-format.md`.
Already accepted by the user: build courses by hand first; generated courses use the same format as hand-built ones; themes driven by conditions.
Everything else below is a question for the user. Each item needs 2+ links to other mechanics.

States: `todo` · `asked` · `clarify` · `accepted` · `rejected`

## 1. Scope
| ID | Question | Links | State |
|---|---|---|---|
| CG-01 | Hand-built courses first, generation later | course-format, editor | accepted |
| CG-02 | Generated courses share the hand-built format | course-format, editor | accepted |
| CG-03 | Themes: wooded, open field, mountain, lakeside, winter ice bowl | weather, ground-surfaces, tournaments | accepted |
| CG-04 | Does "design" support in the editor include the analysis below (zones, flow), or only generation does? | editor, course-format | accepted: the editor shows the designer the analysis (user, session 3) |

## 1b. Decisions recorded from the user (session 2)
| ID | Decision | Links | State |
|---|---|---|---|
| CG-D1 | Ground has three purposes. (1) **Ground play** when a disc lands (roll, skip, stick). (2) **Which throw types are possible** from a lie, assessed at the **start of a turn**. (3) **Desirability** of being there | ground-surfaces, shot-types, shot-clock | accepted |
| CG-D2 | Desirability = closeness to the pin **and** a clear line to the pin relative to adjacent positions. The line need not be direct (a hyzer line counts) | shot-types, terrain-height, trees | accepted |
| CG-D3 | Throw-type availability (run-up, tombstone, etc.) is assessed at the start of a turn | skill-tree, T-90 run-ups, T-17 tombstone | accepted |
| CG-D4 | Requirement is that each analysis piece (desirability, shot availability, rollaway rating) **is calculated at some point and correctly applied** in the game. When and where (stored, load time, turn start, on the fly) is an implementation choice, decided by cost and accuracy. Some path tracing of disc flights is likely | course-format, sim | accepted (principle, user, session 3) |
| CG-D5 | Cost/accuracy check. **Done for line tests** (see 1c). Still to do for any Monte-Carlo or rollaway bake | course-format, sim | partly done |

## 1c. What the code allows (investigated session 3)
Code read: `course-format/src/index.ts`, `sim/src/{throw,trees,flight,round}.ts`, bots, renderer aim/regions. Benchmark run in /tmp (no repo files changed).

**Already there**
- `resolveThrow` is pure and deterministic with a seeded `Rng`. A Standard Shot with 7 trees costs about 0.94 ms, and about 0.006 ms with no trees. Nearly all cost is tree contact sampling (`findContact`, 0.2 m steps, every tree).
- `findContact` can test a flight line against trunk and canopy with no dice. That is a ready-made "is this line clear" check, including curved (hyzer/anhyzer) lines through `lineBulge`.
- `elevationAt` gives height anywhere, and the roll-out already uses a slope term.
- `Grid<T>` + `sampleGrid` fit a per-cell value. A hole grid is about 3,300 cells at 2 m.
- `previewChance` / `previewReasons` are the aim UI hook. The renderer already drapes a 1 m fill mesh over regions, so a heatmap follows the same pattern.

**Missing or blocking**
| ID | Gap | Why it matters | Links | State |
|---|---|---|---|---|
| CG-C1 | Nothing reads `Surface` (`hole.surface`). Every test cell is 'fairway' | Ground play (CG-D1 role 1) does nothing yet | ground-surfaces, T-17 | todo |
| CG-C2 | Roll-out runs in the throw direction, only its length uses slope. It never follows the slope | A rollaway rating (CG-14) has nothing real to rate until the roll follows the ground | terrain-height, shot-types | todo |
| CG-C3 | No run-up, step, standstill or tombstone concept in `Player`, `ThrowStyle` or `checkPlannedShot` | Turn-start throw availability (CG-D3) has nowhere to plug in | skill-tree, T-90, T-17 | todo |
| CG-C4 | Kick direction is a random side (`trees.ts` ~line 510). Luck only changes pass/fail | Steering kicks toward good ground (CG-16) needs a hook there | luck, trees | todo |
| CG-C5 | Bots package is an empty stub | Bot use of desirability (CG-16) has no controller yet | bots, aimed-shots | todo |
| CG-C6 | No wind or weather in the sim | Wind-aware desirability (CG-17) can't exist yet | weather | todo |
| CG-C7 | No spatial index for trees. Every line test scans all trees | Fine for one hole at 2 m. Needed before running many tests per cell on large holes | trees, renderer | todo |
| CG-C8 | Flight is a cosmetic parabola with a symmetric sideways bulge, not a spin model | "Clear line" means clear along that visual curve. This fits dice-over-physics, but hyzer flips need a new curve | shot-types, T-91 | todo |

**Format change task**
| ID | Task | Links | State |
|---|---|---|---|
| CG-F1 | One `COURSE_FORMAT_VERSION` bump (with migration) to carry: new surfaces (asphalt, gravel, dirt, leaf-litter), OB polygons, building obstacles, and bushes if CG-23 is accepted. Bundle them so the version bumps once | course-format, editor | todo |

**Constraints from the code and rules**
- Analysis must be pure, in `packages/sim`, with a type in `course-format`. Never import upward.
- Any Monte-Carlo run uses its own fixed seed and never touches `RoundState.rng`, or replays and multiplayer desync.
- Player skill changes the answer, so the stored/computed grid should be **player-neutral** (distance, clear line, slope). Player skill is applied when it is used.

**Recommendations *(suggestion)*, for the user to accept or change**
- **CG-10:** One player-neutral value per cell. Build it first from what exists: effective distance (uses elevation), and the best clear line to the basket among straight, hyzer and anhyzer lines using `findContact`. Expected-strokes by Monte-Carlo is possible later but needs a bot policy (CG-C5), so it comes second.
- **CG-11:** No separate shadow rule. A spot behind a tree gets a worse value because every line to the basket is blocked, which the line test already finds.
- **CG-14:** Do the sim change first. Make the roll-out follow the slope (CG-C2), then rate each rollaway by comparing the value at the landing point with the value at the rest point (helpful, unhelpful or neutral with a tolerance band). Rating it before that would rate a rule that doesn't exist.
- **Order (accepted):** CG-C1 and CG-C2 (ground behaves) before the heatmap. CG-C3 before throw availability. CG-C4 and CG-C5 when the value exists.

Note: the user accepted the order above. Whether CG-C1 to CG-C8 are scheduled as tasks or folded into the design questions is unanswered. They stay listed as tasks for now.

## 2. "Good" and "bad" ground (favourable outcomes)
| ID | Question | Links | State |
|---|---|---|---|
| CG-10 | Every point of the fairway gets a desirability value. Basket is the best. Is it one number or several (per disc/shot type, per condition)? | luck (T-15), shot-types, weather | accepted: one player-neutral value per cell, built first from effective distance and best clear line (straight/hyzer/anhyzer). Monte-Carlo expected strokes later |
| CG-11 | Obstacles create "shadow" zones behind them (relative to the basket). Is the shadow size a fixed rule or computed from obstacle height and tee angle? | terrain-height, trees (trunk/canopy) | accepted: no separate shadow rule, falls out of the line check |
| CG-12 | Trace paths backward from basket to tee to find the directions a disc can approach from. Not always straight at the basket (C-shaped fairway example, pit in the middle) | terrain-height, shot-types | accepted as part of CG-10 (implementation detail of the same calculation; confirm if you disagree) |
| CG-13 | Uphill shots play longer. So desirability must use "effective distance", not straight distance. What adjustment model? | terrain-height, T-11 aim circle, Strength | accepted as part of CG-10 (effective distance uses elevation; confirm if you disagree) |
| CG-14 | Slope rating for rollaways: helpful, unhelpful, neutral. Per landing point, per shot direction? | ground-surfaces, T-15, shot-types (tombstone) | accepted: roll-out follows slope first (CG-C2), then rate by value at landing vs rest point, with a neutral band |
| CG-15 | Is desirability computed in the editor and stored in the course file, or computed at load time? (Affects the course format version.) | course-format, bots | clarify: superseded by CG-D4 (when is an implementation choice). Close once the first analysis piece is built |
| CG-16 | Who uses desirability? Luck rolls on kicks (steer toward good zones), bots (pick targets), aim UI hints for high-Perception players. Confirm all three | luck, bots, aimed-shots | accepted |
| CG-17 | Weather changes desirability (wind pushes a good zone off target). Does the map get recomputed per round, or only luck/bot code looks at wind? | weather, luck | todo |

## 3. Map content
Base list from the idea file: buildings, roads/car parks, asphalt, gravel, water (rivers, ponds, lakes, sea), sand, grass, mud, dirt, leafy forest floor, bush, trees. Later: ice, snow.

| ID | Question | Links | State |
|---|---|---|---|
| CG-20 | Which surfaces are in the first version? `ground-surfaces.md` lacks asphalt, gravel, dirt, leafy floor, bush. Add them? | ground-surfaces, T-17 tombstone, T-63 durability | accepted: split path into asphalt and gravel, add dirt and leaf-litter, ice stays in the type but unused until weather exists. Bushes are obstacles (CG-23) |
| CG-21 | Gravel and asphalt scratch discs (durability). Confirm the surface table carries a durability-wear value | disc durability, ground-surfaces | accepted as part of CG-20: every surface carries a disc-wear value |
| CG-22 | Buildings and car parks: solid obstacles, out of bounds, or kick surfaces? OB rules exist? | disc-loss-and-economy, tournaments | accepted: car park = asphalt surface, building = solid obstacle (kicks like a trunk), out of bounds becomes explicit polygons in the course file. Format change, see CG-F1 |
| CG-23 | Bushes: separate obstacle type from trees (no trunk/canopy)? Affects lost-disc rolls | terrain-height, T-16 | accepted with change: bushes are a separate obstacle (no trunk/canopy). A disc entering one is caught, deflected, or threads through (mirrors canopy encounters). Caught means find-disc roll. Goes in the CG-F1 format bump |
| CG-24 | Water: out of bounds with a penalty stroke, or retrieval roll only? | gear-disc-retriever, disc-loss-and-economy | accepted with change: discs do not float. Water is a surface with a retrieval roll, retrieval is likelier near the edge, skipping is possible. Not automatic OB. A designer can overlay an OB polygon for a penalty hazard |
| CG-25 | Hand-drawn aim regions per hole (already in the format). Does a generated course get them auto-made? | aimed-shots, course-format | accepted: generator proposes regions as connected high-desirability areas, designer edits them. Hand-built holes keep hand-drawn regions |
| CG-26 | Freeze map: a map of the temperature at which snow or ice forms in each part of the course. Dynamic, feeds weather. User will decide later whether it is a good idea. Filed as `freeze-map.md` (draft) | weather, ground-surfaces, course-generation | parked (decide later) |

## 4. Tee pads and run-ups (T-90)
| ID | Question | Links | State |
|---|---|---|---|
| CG-30 | Three stances: run-up, step-in, standstill. Confirm | skill-tree, shot-types | accepted: run-up, step-in, standstill. More stances come later (see CG-27) |
| CG-31 | Run-up needs a flat-ish strip behind the lie of a minimum length. What slope and length? Is the strip a property of the tee pad in the file, or computed from terrain? | terrain-height, course-format | clarify: strip measured from terrain and obstacles, tunable minimum length and maximum slope, applies to every lie (accepted). User wonders if it can be precomputed per position so it feeds landing desirability (CG-28) |
| CG-32 | Obstacles behind the lie disable run-ups. Does this apply to fairway lies too, not just tees? | terrain-height, trees | todo |
| CG-33 | Run-up: less accuracy at low skill, only a chance of more distance. Skill unlocks and shoes (T-43) affect it. Confirm the links | skill-tree, T-43 shoes, T-23 Strength | todo |
| CG-27 | Later stances: wide stance (to the side of the tee, facing forward or backward) and taking a knee. Filed as `stances.md` (draft) | shot-types, terrain-height, skill-tree | filed (draft) |
| CG-28 | Stance availability per position, computed ahead of play from terrain and obstacles, so desirability can count the best stance a spot allows. The same function is used at turn start for the real lie, so both agree. Needs only terrain and obstacle data, no flight tracing, so it is cheap | terrain-height, skill-tree, CG-10 desirability | asked |

## 5. Wind and terrain (shared with weather)
| ID | Question | Links | State |
|---|---|---|---|
| CG-40 | Wind engine reads terrain contours and "groups of objects above a size" to create still zones. Does the course file store tree groups, or does the wind engine detect them? | weather, course-format | asked |
| CG-41 | Prevailing wind direction and min/max per condition: part of the course file or the round's conditions? | weather, tournaments | asked |
| CG-42 | Lightning and falling trees (from `weather.md`): which trees can fall, and does the course file mark them? | weather, luck | asked |

## 6. Tournaments and variety
| ID | Question | Links | State |
|---|---|---|---|
| CG-50 | Do tournaments use fixed hand-built courses, or the same course with different conditions or tee positions? | tournaments, weather | todo |
| CG-51 | Multiple tee and basket positions per hole in one course file? | course-format, tournaments | todo |

## Suggested order
1. CG-04, CG-15, CG-16 (done or superseded, except CG-04). Then the code gaps in 1c.
2. CG-10 to CG-14 (the desirability model).
3. CG-20 to CG-25 (content list).
4. CG-30 to CG-33, then CG-40 onward.

*(suggestion)* Groups 2 and 3 block the course-format version bump, so they come before any editor work.
