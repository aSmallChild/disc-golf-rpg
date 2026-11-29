---
tags: []
status: draft
review: ai          # ai | wip | done (set by the user: how far you have reviewed it)
related: [skill-tree.md, skill-scoring.md, character-stats.md, aimed-shots.md, shot-types.md, luck.md, nerve-meter.md, tilt-anger.md, shot-clock.md, gear-chalk-bag.md, gear-disc-retriever.md, progression-lenses.md]
---
# Skill Progression: First-Cut Proposal

*(suggestion)* Everything in this file is an AI proposal for review. Nothing here is decided.

It does three things:
1. Lists every skill-like idea in `ideas/` and `todo.md`, with a category and tags.
2. Points out overlaps, with a suggested merge for each.
3. Proposes a tree and the order players move through it.

A separate analysis of the progression, from a real disc golf learner's view and a gamer's view, is in `progression-lenses.md`.

## 1. Proposed structure: tracks, milestones, perks

The ideas mention two skill kinds: chance skills and unlock skills (`skill-tree.md`). Treating them as separate nodes would give a very large tree. The proposal is to combine them:

- **Track**: a golf-scored skill (`skill-scoring.md`), from Triple bogey (+3) to Albatross (−3). Raising it improves chances and reduces gear backfires. This is the "chance skill".
- **Milestone**: an unlock granted automatically when a track reaches a level. Example: Putting reaches Bogey, which unlocks Planned Putt. This is the "unlock skill", without spending a separate point.
- **Perk**: a node you choose and pay for, with prerequisites on one or more tracks. Perks are where cross-branch combinations happen ("skills that unlock other skills").

Why: the tree stays readable, every point spent on a track moves you toward something concrete, and perks give the build choices.

## 2. Proposed tags

Under the current README rule, tags only go on accepted ideas, so I have not changed any frontmatter. These are candidate tags for skills and for the idea files they come from.

| Tag | Meaning |
|---|---|
| `range-putt` / `range-upshot` / `range-drive` | Which throw distance the skill affects |
| `shot-shape` | Lines, throw types, shot types |
| `reading` | Wind, lines, terrain, finding discs (the Read stat) |
| `head-game` | Nerves (before the shot) and tilt (after the shot) |
| `gear-handling` | Skill that scales one gear item's upside and backfire |
| `recovery` | Finding and retrieving discs, bad lies |
| `luck` | Luck skill, flukes |
| `conditions` | Weather and surfaces |
| `shot-clock` | Changes AP costs or time extensions |
| `career` | Money, sponsors, tournaments, stamina |
| `kind-track` / `kind-milestone` / `kind-perk` | The node kind from section 1 |

## 3. Skill inventory and categories

Source = where the idea came from. Stat = the candidate attribute from `character-stats.md` that scales it.

### A. Throwing (the three core tracks)
| Skill | Kind | Tags | Stat | Source |
|---|---|---|---|---|
| Putting | track | range-putt | Touch | code (`player.ts`), aimed-shots |
| Approach | track | range-upshot | Touch, Read | next-throw-aim-putt |
| Driving | track | range-drive | Arm | code |
| Planned Putt / Upshot / Drive | milestone | per range | | aimed-shots (decided: beginner has none) |

### B. Shot shaping
| Skill | Kind | Tags | Source |
|---|---|---|---|
| Hyzer line, Anhyzer line | milestone | shot-shape | code (`lines.ts`) |
| Forehand | perk, then its own track | shot-shape | code (`throwTypes`) |
| Spike hyzer | perk | shot-shape, conditions | shot-types, todo |
| Hyzer flip | perk | shot-shape | shot-types |
| Roller | perk | shot-shape, conditions | shot-types |
| Skip shot | perk | shot-shape, conditions | shot-types |
| Overhand (thumber, tomahawk, turbo putt) | perk | shot-shape | shot-types |
| Straddle putt | perk | range-putt, conditions | shot-types |
| Scramble shot | perk | shot-shape, recovery | shot-types |

### C. Reading
| Skill | Kind | Tags | Source |
|---|---|---|---|
| Wind Reading | track | reading, conditions | chalk bag, character-stats (Read) |
| Line Spotting | milestone of Approach/Driving, or of Wind Reading | reading, shot-shape | character-stats, plan.md (lines depend on skill) |

### D. Head game (all scale with Composure)
| Skill | Kind | Tags | Source |
|---|---|---|---|
| Routine (pre-shot routine, breathing, chalk clap, cool-off breath) | track | head-game, shot-clock | nerve-meter, tilt-anger, shot-clock |
| Ice in the Veins | perk | head-game | nerve-meter |
| Camera Ready | perk | head-game, career | nerve-meter |
| Tunnel Vision | perk | head-game | nerve-meter |
| Underdog | perk | head-game | nerve-meter |
| Next Shot Only | perk | head-game | nerve-meter |
| Clutch | perk | head-game, range-putt | nerve-meter |
| Short Memory | perk | head-game | tilt-anger |
| Walk It Off | perk | head-game | tilt-anger |
| Controlled Rage | perk | head-game, range-drive | tilt-anger |

### E. Gear handling
| Skill | Kind | Tags | Source |
|---|---|---|---|
| Chalk Work (grip, spin, wind puff, clap) | track | gear-handling, conditions | gear-chalk-bag |
| Retrieval | track | gear-handling, recovery | gear-disc-retriever, todo |
| Sunglasses, hat | no skill (see overlap 9) | gear-handling | gear-sunglasses, gear-hat |

### F. Recovery
| Skill | Kind | Tags | Source |
|---|---|---|---|
| Disc Finding (tall grass, snow, search time) | milestone of Wind Reading/Read, or own track | recovery, reading | ground-surfaces, weather, shot-clock |
| Retrieval | see E | | |
| Bad lies (sand stance, ice slip) | folded into Scramble shot | recovery, conditions | ground-surfaces |

### G. Luck
| Skill | Kind | Tags | Source |
|---|---|---|---|
| Luck (concentrated) | track | luck | luck, todo |
| Luck Charge | milestone | luck | luck |
| Flukes | milestone, with perk variants | luck | luck |
| Lost and Found | milestone | luck, recovery | disc-loss-and-economy |

### H. Career and clock
| Skill | Kind | Tags | Source |
|---|---|---|---|
| Quick Routine | merged into Routine | shot-clock | shot-clock |
| Time Extension | perk | shot-clock | shot-clock |
| Stamina-type perks (late-round, multi-round) | perk | career | character-stats, tournaments |
| Sponsors, prices | Swagger attribute only, no skill for now | career | character-stats, economy |

## 4. Overlaps and suggested merges

1. **Wind reading appears three times.** The chalk bag puff, the Read stat, and the grass toss action all read the wind. *Merge:* one **Wind Reading** track. The chalk bag and grass toss are ways to trigger a read. Chalk gives a better read, and Wind Reading decides how precise it is.
2. **Five routine-style actions.** Pre-shot routine, Breathing Routine, Quick Routine, cool-off breath, and the chalk clap all mean "spend AP to calm down". *Merge:* one **Routine** track. It lowers AP cost and raises effect for both nerves (before the shot) and tilt (after it). The chalk clap stays a gear-flavoured version of the tilt half.
3. **Next Shot Only and Short Memory.** One stops a streak raising nerves, the other makes tilt from a bad shot fade. Both are about staying in the present. *Keep both,* but place them as a pair (same tier, one nerves, one tilt) so players see the symmetry. A single "Present Moment" perk with both effects is the alternative.
4. **Underdog and cheap gear.** Both reward low expectation. *Merge:* Underdog amplifies the existing low-expectation bonus rather than adding a second rule.
5. **Controlled Rage and adrenaline.** Tilt and nerves both give drive distance in the current ideas. *Pick one owner:* adrenaline is the built-in nerves upside, Controlled Rage is the perk that turns tilt into distance. Don't let them stack fully, or Composure-free bomber builds become dominant.
6. **Spike hyzer and overhand both "get over things".** *Differentiate:* spike hyzer clears tall obstacles at range and tombstones on landing. Overhand clears close walls of trees at short range, with low accuracy.
7. **Hyzer flip versus the hyzer/anhyzer lines.** A hyzer flip is a line choice, released on hyzer and flipping flat. *Merge:* make it a third line, unlocked later, rather than a separate shot type.
8. **Approach versus Planned Upshot, and circle 2.** Circle 2 (10–20 m) is unclear in `aimed-shots.md`. *Suggest:* circle 2 uses Putting for the chance, but a Planned Shot there needs Planned Upshot. That makes circle 2 the place where the two tracks meet.
9. **Gear skills multiply.** If every item has its own skill, the tree grows with each new item. *Suggest:* only signature tools that are actions get a track (chalk bag, retriever). Passive wear (hat, sunglasses) scales with the stat or track it affects (Composure, or the throw track).
10. **Finding versus retrieving.** Finding a disc (tall grass, snow) and retrieving it (water, canopy) are different rolls. *Keep separate:* Disc Finding sits under Reading, Retrieval under gear handling. A failed find means the disc is lost without the retriever being involved.
11. **Luck everywhere.** The Luck attribute, Luck track, luck charge, flukes, lucky hat, and lost-and-found overlap. *Rule:* the attribute is passive and small, the track is active and spent (charges), and items only modify one of the two.
12. **Composure attribute versus head-game perks.** All head-game perks reduce nerves or tilt, so they stack with Composure. *Suggest:* each perk removes or halves one *source* (coverage, spectators, a streak), and Composure scales the overall size. They then add up instead of multiplying into immunity.

## 5. Proposed tree

Start: Driving, Approach, Putting at Double bogey (+2). Wind Reading, Routine, Chalk Work, Retrieval, and Luck at Triple bogey (+3). Standard Shot, straight line, and backhand only. This matches the decided beginner profile and keeps the three throw tracks as the obvious first spend.

```mermaid
graph LR
  P[Putting] -->|Bogey| PP[Planned Putt]
  P -->|Par| SP[Straddle Putt]
  P -->|Birdie| CL[Clutch]
  A[Approach] -->|Bogey| PU[Planned Upshot]
  A -->|Bogey| HY[Hyzer line]
  A -->|Par| SH[Spike Hyzer]
  D[Driving] -->|Par| PD[Planned Drive]
  D -->|Bogey| AN[Anhyzer line]
  HY & AN --> HF[Hyzer flip line]
  D & A --> FH[Forehand]
  FH --> RL[Roller]
  FH --> OH[Overhand]
  W[Wind Reading] -->|Bogey| DF[Disc Finding]
  W -->|Par| LS[Line Spotting]
  W & D --> SK[Skip shot]
  R[Routine] -->|Bogey| SM[Short Memory]
  R -->|Bogey| NS[Next Shot Only]
  R -->|Par| WI[Walk It Off]
  R -->|Par| TV[Tunnel Vision / Camera Ready / Ice in the Veins]
  CW[Chalk Work] -->|Par| CR[Controlled Rage]
  RT[Retrieval] -->|Bogey| DW[Deep water / high branch]
  A & RT --> SC[Scramble shot]
  L[Luck] -->|Bogey| LC[Luck Charge]
  L -->|Par| FL[Flukes]
  L -->|Birdie| LB[Luck bypass: attempt a locked shot]
```

Edge labels are the track level that grants the milestone. Edges with two parents are perks that need both.

## 6. Proposed order through the game

| Stage | Where the player is | Typical unlocks | Head game |
|---|---|---|---|
| 0. Hacker | First casual rounds | None. Standard Shot only. First disc losses and first gear backfires. | Nerves near zero (casual rounds) |
| 1. Weekend player | A few rounds in | Planned Putt, Hyzer line, Retrieval to Bogey (after losing a disc or two) | First tilt from bad kicks. Routine to Bogey |
| 2. League regular | Local weekly events | Planned Upshot, Anhyzer line, Wind Reading to Bogey, Disc Finding, Luck Charge | Nerves appear. Short Memory or Next Shot Only |
| 3. Am competitor | Regional events | Planned Drive, Spike Hyzer, Forehand, Line Spotting, Scramble shot | Tunnel Vision, Walk It Off |
| 4. Touring pro | Pro tour, coverage | Roller, Overhand, Skip shot, Flukes, Hyzer flip line | Camera Ready, Ice in the Veins, Clutch |
| 5. Legend | Late game | Luck bypass, Albatross tracks, condition specialists | Choosing which pressure sources to ignore |

## 7. Open questions
1. How are skill points earned: per round, per hole played, per tournament, or by practice?
2. Should every shot type exist from the start at a very bad level (e.g. Triple bogey) instead of being locked? `progression-lenses.md` discusses this.
3. Is the track + milestone + perk structure acceptable, or should every unlock be a node bought with points?
4. Should gear-handling tracks exist only for action-based tools (overlap 9)?
5. Circle 2: Putting for the chance, Planned Upshot for planning (overlap 8)?
6. Respec: allowed, costly, or never?
